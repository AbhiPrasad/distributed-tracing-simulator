import { useEffect, useRef, useCallback } from 'react';
import { useTopologyStore } from '../stores/topologyStore';
import { useSimulationStore } from '../stores/simulationStore';
import { formatTraceparent } from '../types/trace';
import type {
  Service,
  Connection,
  Span,
  SpanKind,
  TraceContext,
} from '../types';

// Generate random latency within a range
function randomLatency(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Determine if a request should fail based on error rate
function shouldFail(errorRate: number): boolean {
  return Math.random() < errorRate;
}

// Generate a random hex ID
function generateHexId(length: number): string {
  const chars = '0123456789abcdef';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

export interface SimulationEngineOptions {
  onSpanCreated?: (span: Span) => void;
  onSpanEnded?: (span: Span) => void;
  onRequestSent?: (from: string, to: string, context: TraceContext) => void;
}

export class SimulationEngine {
  private intervalId: number | null = null;
  private lastTickTime: number = 0;
  private options: SimulationEngineOptions;

  constructor(options: SimulationEngineOptions = {}) {
    this.options = options;
  }

  start(
    topology: { services: Service[]; connections: Connection[]; entryPoint: string },
    store: ReturnType<typeof useSimulationStore.getState>
  ) {
    if (this.intervalId !== null) {
      this.stop();
    }

    this.lastTickTime = performance.now();

    // Start the simulation loop
    const tick = () => {
      const now = performance.now();
      const deltaMs = (now - this.lastTickTime) * store.speed;
      this.lastTickTime = now;

      this.processTick(topology, store, deltaMs);

      if (store.status === 'running') {
        this.intervalId = requestAnimationFrame(tick) as unknown as number;
      }
    };

    this.intervalId = requestAnimationFrame(tick) as unknown as number;
  }

  stop() {
    if (this.intervalId !== null) {
      cancelAnimationFrame(this.intervalId);
      this.intervalId = null;
    }
  }

  private processTick(
    topology: { services: Service[]; connections: Connection[]; entryPoint: string },
    store: ReturnType<typeof useSimulationStore.getState>,
    deltaMs: number
  ) {
    const { currentTime, activeSpans, pendingRequests, status } = store;

    if (status !== 'running') return;

    const newTime = currentTime + deltaMs;
    store.advanceTime(deltaMs);

    // Process pending requests that are now due
    const dueRequests = pendingRequests.filter((r) => r.scheduledTime <= newTime);

    for (const request of dueRequests) {
      this.processRequest(topology, store, request);
    }

    // Process active spans - check if any should end
    for (const span of activeSpans) {
      const service = topology.services.find((s) => s.id === span.serviceId);
      if (!service) continue;

      const spanDuration = newTime - span.startTime;
      const expectedDuration = randomLatency(
        service.config.latencyMs.min,
        service.config.latencyMs.max
      );

      // Check if this span should end
      if (spanDuration >= expectedDuration) {
        const shouldError = shouldFail(service.config.errorRate);

        // End the span
        store.endSpan(span.spanId, {
          code: shouldError ? 'ERROR' : 'OK',
          message: shouldError ? 'Service error occurred' : undefined,
        });

        this.options.onSpanEnded?.(span);

        // If not errored, spawn child requests for outgoing connections
        if (!shouldError) {
          const outgoingConnections = topology.connections.filter(
            (c) => c.sourceId === span.serviceId
          );

          for (const conn of outgoingConnections) {
            this.scheduleOutgoingRequest(topology, store, span, conn);
          }
        }
      }
    }

    // Check if simulation is complete (no active spans and no pending requests)
    const currentState = useSimulationStore.getState();
    if (
      currentState.activeSpans.length === 0 &&
      currentState.pendingRequests.length === 0 &&
      currentState.completedSpans.length > 0
    ) {
      // Mark simulation as complete
      useSimulationStore.setState({ status: 'complete' });
      this.stop();
    }
  }

  private processRequest(
    topology: { services: Service[]; connections: Connection[] },
    store: ReturnType<typeof useSimulationStore.getState>,
    request: { id: string; traceContext: TraceContext; targetServiceId: string; parentSpanId: string; connectionId: string }
  ) {
    const targetService = topology.services.find((s) => s.id === request.targetServiceId);
    if (!targetService) return;

    const connection = topology.connections.find((c) => c.id === request.connectionId);
    const protocol = connection?.protocol || 'http';

    // Determine span kind based on protocol
    let spanKind: SpanKind = 'SERVER';
    if (protocol === 'amqp') {
      spanKind = 'CONSUMER';
    }

    // Create a new span for this request
    const span = store.createSpan({
      traceId: request.traceContext.traceId,
      parentSpanId: request.parentSpanId,
      name: `${protocol.toUpperCase()} ${targetService.name}`,
      kind: spanKind,
      serviceId: request.targetServiceId,
      attributes: {
        'service.name': targetService.name,
        'service.type': targetService.type,
        [`${protocol}.method`]: 'CALL',
      },
    });

    this.options.onSpanCreated?.(span);

    // Record context propagation
    store.recordContextPropagation({
      timestamp: store.currentTime,
      fromServiceId: request.traceContext.spanId === request.parentSpanId ? 'parent' : 'unknown',
      toServiceId: request.targetServiceId,
      connectionId: request.connectionId,
      headers: {
        traceparent: formatTraceparent({
          ...request.traceContext,
          spanId: span.spanId,
        }),
      },
      traceContext: {
        ...request.traceContext,
        spanId: span.spanId,
      },
    });
  }

  private scheduleOutgoingRequest(
    topology: { services: Service[]; connections: Connection[] },
    store: ReturnType<typeof useSimulationStore.getState>,
    parentSpan: Span,
    connection: Connection
  ) {
    const targetService = topology.services.find((s) => s.id === connection.targetId);
    if (!targetService) return;

    // Create client span for outgoing request
    const clientSpanKind: SpanKind = connection.protocol === 'amqp' ? 'PRODUCER' : 'CLIENT';

    const clientSpan = store.createSpan({
      traceId: parentSpan.traceId,
      parentSpanId: parentSpan.spanId,
      name: `${connection.protocol.toUpperCase()} ${targetService.name}`,
      kind: clientSpanKind,
      serviceId: parentSpan.serviceId,
      attributes: {
        'peer.service': targetService.name,
        [`${connection.protocol}.method`]: 'CALL',
      },
    });

    this.options.onSpanCreated?.(clientSpan);

    // Calculate when request should arrive (network delay simulation)
    const networkDelay = randomLatency(5, 20);
    const arrivalTime = store.currentTime + networkDelay;

    // Schedule the request to arrive at target service
    store.scheduleRequest({
      traceContext: {
        traceId: parentSpan.traceId,
        spanId: clientSpan.spanId,
        traceFlags: 1,
        traceState: '',
      },
      sourceServiceId: parentSpan.serviceId,
      targetServiceId: connection.targetId,
      connectionId: connection.id,
      scheduledTime: arrivalTime,
      parentSpanId: clientSpan.spanId,
    });

    this.options.onRequestSent?.(parentSpan.serviceId, connection.targetId, {
      traceId: parentSpan.traceId,
      spanId: clientSpan.spanId,
      traceFlags: 1,
      traceState: '',
    });

    // End client span after a short delay (it represents just the sending)
    setTimeout(() => {
      store.endSpan(clientSpan.spanId, { code: 'OK' });
      this.options.onSpanEnded?.(clientSpan);
    }, networkDelay);
  }
}

// React hook for using the simulation engine
export function useSimulationEngine(options: SimulationEngineOptions = {}) {
  const engineRef = useRef<SimulationEngine | null>(null);
  const topology = useTopologyStore((state) => state.topology);
  const simulationStatus = useSimulationStore((state) => state.status);

  // Initialize engine
  useEffect(() => {
    engineRef.current = new SimulationEngine(options);
    return () => {
      engineRef.current?.stop();
    };
  }, []);

  // Handle status changes
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;

    const store = useSimulationStore.getState();

    if (simulationStatus === 'running') {
      engine.start(topology, store);
    } else {
      engine.stop();
    }
  }, [simulationStatus, topology]);

  const runSimulation = useCallback(() => {
    const store = useSimulationStore.getState();
    if (topology.entryPoint) {
      store.startSimulation(topology.entryPoint);
    }
  }, [topology.entryPoint]);

  const pauseSimulation = useCallback(() => {
    useSimulationStore.getState().pauseSimulation();
  }, []);

  const resumeSimulation = useCallback(() => {
    useSimulationStore.getState().resumeSimulation();
  }, []);

  const stopSimulation = useCallback(() => {
    engineRef.current?.stop();
    useSimulationStore.getState().stopSimulation();
  }, []);

  return {
    runSimulation,
    pauseSimulation,
    resumeSimulation,
    stopSimulation,
  };
}

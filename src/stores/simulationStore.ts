import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import type {
  Span,
  SpanKind,
  SpanStatus,
  TraceContext,
  SimulationState,
  SimulationStatus,
  PendingRequest,
  ContextPropagationEvent,
  SimulationConfig,
  DEFAULT_SIMULATION_CONFIG,
} from '../types';
import { formatTraceparent } from '../types/trace';

interface SimulationStoreState extends SimulationState {
  config: SimulationConfig;

  // Simulation lifecycle
  startSimulation: (entryServiceId: string) => void;
  pauseSimulation: () => void;
  resumeSimulation: () => void;
  stopSimulation: () => void;
  stepSimulation: () => void;

  // Time management
  advanceTime: (deltaMs: number) => void;
  setSpeed: (speed: number) => void;

  // Span management
  createSpan: (params: CreateSpanParams) => Span;
  endSpan: (spanId: string, status?: SpanStatus) => void;
  addSpanEvent: (spanId: string, name: string, attributes?: Record<string, string | number | boolean>) => void;

  // Request management
  scheduleRequest: (request: Omit<PendingRequest, 'id'>) => void;
  processRequest: (requestId: string) => PendingRequest | undefined;

  // Context propagation
  recordContextPropagation: (event: Omit<ContextPropagationEvent, 'id'>) => void;

  // Selection
  selectSpan: (spanId: string | null) => void;

  // Config
  setConfig: (config: Partial<SimulationConfig>) => void;

  // Getters
  getSpan: (spanId: string) => Span | undefined;
  getTraceSpans: (traceId: string) => Span[];
  getCurrentTrace: () => { traceId: string; spans: Span[] } | null;
}

interface CreateSpanParams {
  traceId: string;
  parentSpanId: string | null;
  name: string;
  kind: SpanKind;
  serviceId: string;
  attributes?: Record<string, string | number | boolean>;
}

// Generate a random hex string of specified length
function generateHexId(length: number): string {
  const chars = '0123456789abcdef';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

// Generate OpenTelemetry-compatible IDs
function generateTraceId(): string {
  return generateHexId(32);
}

function generateSpanId(): string {
  return generateHexId(16);
}

const DEFAULT_SIMULATION_CONFIG_VALUES: SimulationConfig = {
  realTimeMultiplier: 1,
  animationDurationMs: 500,
  stepMode: false,
};

const initialState: SimulationState = {
  status: 'idle',
  currentTime: 0,
  speed: 1,
  activeSpans: [],
  completedSpans: [],
  pendingRequests: [],
  contextPropagationEvents: [],
  selectedSpanId: null,
};

export const useSimulationStore = create<SimulationStoreState>()((set, get) => ({
  ...initialState,
  config: DEFAULT_SIMULATION_CONFIG_VALUES,

  startSimulation: (entryServiceId) => {
    const traceId = generateTraceId();
    const spanId = generateSpanId();

    // Create root span
    const rootSpan: Span = {
      traceId,
      spanId,
      parentSpanId: null,
      name: 'HTTP GET /',
      kind: 'SERVER',
      startTime: 0,
      endTime: null,
      status: { code: 'UNSET' },
      attributes: {
        'http.method': 'GET',
        'http.url': '/',
        'http.target': '/',
      },
      events: [],
      serviceId: entryServiceId,
    };

    // Record initial context
    const initialContext: TraceContext = {
      traceId,
      spanId,
      traceFlags: 1, // sampled
      traceState: '',
    };

    const propagationEvent: ContextPropagationEvent = {
      id: uuidv4(),
      timestamp: 0,
      fromServiceId: 'client',
      toServiceId: entryServiceId,
      connectionId: '',
      headers: {
        traceparent: formatTraceparent(initialContext),
      },
      traceContext: initialContext,
    };

    set({
      status: 'running',
      currentTime: 0,
      activeSpans: [rootSpan],
      completedSpans: [],
      pendingRequests: [],
      contextPropagationEvents: [propagationEvent],
      selectedSpanId: null,
    });
  },

  pauseSimulation: () => {
    set({ status: 'paused' });
  },

  resumeSimulation: () => {
    const { status } = get();
    if (status === 'paused') {
      set({ status: 'running' });
    }
  },

  stopSimulation: () => {
    set(initialState);
  },

  stepSimulation: () => {
    const { status, config } = get();
    if (status === 'idle') return;

    // Advance by a small step
    get().advanceTime(50);
  },

  advanceTime: (deltaMs) => {
    set((state) => {
      const newTime = state.currentTime + deltaMs;
      const pendingToProcess: PendingRequest[] = [];
      const remainingPending: PendingRequest[] = [];

      // Separate pending requests that should be processed
      for (const req of state.pendingRequests) {
        if (req.scheduledTime <= newTime) {
          pendingToProcess.push(req);
        } else {
          remainingPending.push(req);
        }
      }

      return {
        currentTime: newTime,
        pendingRequests: remainingPending,
      };
    });
  },

  setSpeed: (speed) => {
    set({ speed: Math.max(0.1, Math.min(10, speed)) });
  },

  createSpan: (params) => {
    const spanId = generateSpanId();
    const { currentTime } = get();

    const span: Span = {
      traceId: params.traceId,
      spanId,
      parentSpanId: params.parentSpanId,
      name: params.name,
      kind: params.kind,
      startTime: currentTime,
      endTime: null,
      status: { code: 'UNSET' },
      attributes: params.attributes || {},
      events: [],
      serviceId: params.serviceId,
    };

    set((state) => ({
      activeSpans: [...state.activeSpans, span],
    }));

    return span;
  },

  endSpan: (spanId, status) => {
    const { currentTime } = get();

    set((state) => {
      const spanIndex = state.activeSpans.findIndex((s) => s.spanId === spanId);
      if (spanIndex === -1) return state;

      const span = state.activeSpans[spanIndex];
      const endedSpan: Span = {
        ...span,
        endTime: currentTime,
        status: status || { code: 'OK' },
      };

      const newActiveSpans = [...state.activeSpans];
      newActiveSpans.splice(spanIndex, 1);

      return {
        activeSpans: newActiveSpans,
        completedSpans: [...state.completedSpans, endedSpan],
      };
    });
  },

  addSpanEvent: (spanId, name, attributes = {}) => {
    const { currentTime } = get();

    set((state) => ({
      activeSpans: state.activeSpans.map((span) =>
        span.spanId === spanId
          ? {
              ...span,
              events: [
                ...span.events,
                { name, timestamp: currentTime, attributes },
              ],
            }
          : span
      ),
    }));
  },

  scheduleRequest: (request) => {
    const id = uuidv4();

    set((state) => ({
      pendingRequests: [...state.pendingRequests, { ...request, id }],
    }));
  },

  processRequest: (requestId) => {
    const { pendingRequests } = get();
    const request = pendingRequests.find((r) => r.id === requestId);

    if (request) {
      set((state) => ({
        pendingRequests: state.pendingRequests.filter((r) => r.id !== requestId),
      }));
    }

    return request;
  },

  recordContextPropagation: (event) => {
    const id = uuidv4();

    set((state) => ({
      contextPropagationEvents: [
        ...state.contextPropagationEvents,
        { ...event, id },
      ],
    }));
  },

  selectSpan: (spanId) => {
    set({ selectedSpanId: spanId });
  },

  setConfig: (config) => {
    set((state) => ({
      config: { ...state.config, ...config },
    }));
  },

  getSpan: (spanId) => {
    const { activeSpans, completedSpans } = get();
    return (
      activeSpans.find((s) => s.spanId === spanId) ||
      completedSpans.find((s) => s.spanId === spanId)
    );
  },

  getTraceSpans: (traceId) => {
    const { activeSpans, completedSpans } = get();
    return [...activeSpans, ...completedSpans].filter(
      (s) => s.traceId === traceId
    );
  },

  getCurrentTrace: () => {
    const { activeSpans, completedSpans } = get();
    const allSpans = [...activeSpans, ...completedSpans];

    if (allSpans.length === 0) return null;

    const traceId = allSpans[0].traceId;
    return {
      traceId,
      spans: allSpans.filter((s) => s.traceId === traceId),
    };
  },
}));

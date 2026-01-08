// Simulation state and event types

import type { Span, TraceContext } from './trace';

export type SimulationStatus = 'idle' | 'running' | 'paused' | 'complete';

export interface PendingRequest {
  id: string;
  traceContext: TraceContext;
  sourceServiceId: string;
  targetServiceId: string;
  connectionId: string;
  scheduledTime: number; // when the request should arrive
  parentSpanId: string;
}

export interface ContextPropagationEvent {
  id: string;
  timestamp: number;
  fromServiceId: string;
  toServiceId: string;
  connectionId: string;
  headers: Record<string, string>;
  traceContext: TraceContext;
}

export interface SimulationState {
  status: SimulationStatus;
  currentTime: number; // simulation time in ms
  speed: number; // playback speed multiplier (1 = real-time, 2 = 2x speed, etc.)
  activeSpans: Span[];
  completedSpans: Span[];
  pendingRequests: PendingRequest[];
  contextPropagationEvents: ContextPropagationEvent[];
  selectedSpanId: string | null;
}

// Animation state for visual effects
export interface AnimationState {
  activeRequests: ActiveRequestAnimation[];
  spanCreations: SpanCreationAnimation[];
}

export interface ActiveRequestAnimation {
  id: string;
  fromServiceId: string;
  toServiceId: string;
  progress: number; // 0-1
  startTime: number;
  endTime: number;
}

export interface SpanCreationAnimation {
  spanId: string;
  serviceId: string;
  startTime: number;
}

// Simulation configuration
export interface SimulationConfig {
  realTimeMultiplier: number; // How many simulation ms per real ms
  animationDurationMs: number; // Duration for request travel animations
  stepMode: boolean; // If true, advance one step at a time
}

export const DEFAULT_SIMULATION_CONFIG: SimulationConfig = {
  realTimeMultiplier: 1,
  animationDurationMs: 500,
  stepMode: false,
};

// Simulation events for logging and debugging
export type SimulationEventType =
  | 'request_sent'
  | 'request_received'
  | 'span_started'
  | 'span_ended'
  | 'error_occurred'
  | 'retry_attempted';

export interface SimulationEvent {
  type: SimulationEventType;
  timestamp: number;
  serviceId: string;
  spanId?: string;
  traceId?: string;
  details: Record<string, unknown>;
}

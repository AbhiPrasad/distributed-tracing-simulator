// Trace data models aligned with OpenTelemetry

export type SpanKind = 'CLIENT' | 'SERVER' | 'INTERNAL' | 'PRODUCER' | 'CONSUMER';

export type SpanStatusCode = 'UNSET' | 'OK' | 'ERROR';

export interface SpanStatus {
  code: SpanStatusCode;
  message?: string;
}

export interface SpanEvent {
  name: string;
  timestamp: number;
  attributes: Record<string, string | number | boolean>;
}

export interface Span {
  traceId: string;
  spanId: string;
  parentSpanId: string | null;
  name: string;
  kind: SpanKind;
  startTime: number;
  endTime: number | null; // null while span is active
  status: SpanStatus;
  attributes: Record<string, string | number | boolean>;
  events: SpanEvent[];
  serviceId: string; // links back to topology service
}

export interface Trace {
  traceId: string;
  spans: Span[];
  rootSpanId: string;
}

export interface TraceContext {
  traceId: string;
  spanId: string;
  traceFlags: number; // 0 = not sampled, 1 = sampled
  traceState: string;
}

// W3C Trace Context header format
export interface W3CTraceContextHeaders {
  traceparent: string; // version-traceId-spanId-traceFlags
  tracestate?: string;
}

// Helper to create W3C traceparent header value
export function formatTraceparent(ctx: TraceContext): string {
  const flags = ctx.traceFlags.toString(16).padStart(2, '0');
  return `00-${ctx.traceId}-${ctx.spanId}-${flags}`;
}

// Helper to parse W3C traceparent header
export function parseTraceparent(traceparent: string): TraceContext | null {
  const parts = traceparent.split('-');
  if (parts.length !== 4) return null;

  const [version, traceId, spanId, flags] = parts;
  if (version !== '00') return null;
  if (traceId.length !== 32) return null;
  if (spanId.length !== 16) return null;

  return {
    traceId,
    spanId,
    traceFlags: parseInt(flags, 16),
    traceState: '',
  };
}

// Span kind descriptions for educational content
export const SPAN_KIND_DESCRIPTIONS: Record<SpanKind, string> = {
  CLIENT: 'Indicates that the span covers the client-side wrapper around an RPC or other remote request.',
  SERVER: 'Indicates that the span covers server-side handling of an RPC or other remote request.',
  INTERNAL: 'Indicates that the span represents an internal operation within an application.',
  PRODUCER: 'Indicates that the span describes the initiation of an asynchronous request.',
  CONSUMER: 'Indicates that the span describes a child of an asynchronous producer request.',
};

// Status code descriptions
export const STATUS_CODE_DESCRIPTIONS: Record<SpanStatusCode, string> = {
  UNSET: 'The default status, indicating no explicit status was set.',
  OK: 'The operation completed successfully.',
  ERROR: 'The operation contained an error.',
};

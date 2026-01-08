import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Clock,
  Tag,
  Activity,
  AlertCircle,
  CheckCircle,
  Info,
  ChevronRight,
  Copy,
} from 'lucide-react';
import * as Tabs from '@radix-ui/react-tabs';
import { useSimulationStore } from '../../stores/simulationStore';
import { useTopologyStore } from '../../stores/topologyStore';
import {
  SPAN_KIND_DESCRIPTIONS,
  STATUS_CODE_DESCRIPTIONS,
  formatTraceparent,
} from '../../types/trace';
import type { Span, SpanEvent } from '../../types';

function copyToClipboard(text: string) {
  navigator.clipboard.writeText(text);
}

interface SpanInspectorProps {
  span: Span;
  onClose: () => void;
  onNavigateToSpan: (spanId: string) => void;
}

function AttributeRow({ name, value }: { name: string; value: string | number | boolean }) {
  return (
    <div className="flex items-start py-2 border-b border-slate-700/50 last:border-0">
      <span className="text-slate-400 text-sm w-1/3 flex-shrink-0 font-mono">{name}</span>
      <span className="text-white text-sm font-mono break-all">{String(value)}</span>
    </div>
  );
}

function EventRow({ event, baseTime }: { event: SpanEvent; baseTime: number }) {
  return (
    <div className="py-2 border-b border-slate-700/50 last:border-0">
      <div className="flex items-center justify-between mb-1">
        <span className="text-white text-sm font-medium">{event.name}</span>
        <span className="text-slate-400 text-xs">+{event.timestamp - baseTime}ms</span>
      </div>
      {Object.keys(event.attributes).length > 0 && (
        <div className="ml-4 text-xs">
          {Object.entries(event.attributes).map(([key, value]) => (
            <div key={key} className="text-slate-400">
              <span className="font-mono">{key}</span>:{' '}
              <span className="text-slate-300">{String(value)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function SpanInspector({ span, onClose, onNavigateToSpan }: SpanInspectorProps) {
  const topology = useTopologyStore((state) => state.topology);
  const { getSpan, activeSpans, completedSpans } = useSimulationStore();

  // Find service name
  const service = topology.services.find((s) => s.id === span.serviceId);
  const serviceName = service?.name || 'Unknown Service';

  // Calculate duration
  const duration = span.endTime !== null ? span.endTime - span.startTime : null;

  // Find parent span
  const parentSpan = span.parentSpanId ? getSpan(span.parentSpanId) : null;

  // Find child spans
  const childSpans = useMemo(() => {
    const allSpans = [...activeSpans, ...completedSpans];
    return allSpans.filter((s) => s.parentSpanId === span.spanId);
  }, [activeSpans, completedSpans, span.spanId]);

  // Generate trace context headers
  const traceContext = {
    traceId: span.traceId,
    spanId: span.spanId,
    traceFlags: 1,
    traceState: '',
  };
  const traceparentHeader = formatTraceparent(traceContext);

  const isActive = span.endTime === null;
  const hasError = span.status.code === 'ERROR';

  return (
    <motion.div
      initial={{ x: 300, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 300, opacity: 0 }}
      className="w-96 h-full bg-slate-800 border-l border-slate-700 flex flex-col"
    >
      {/* Header */}
      <div className="flex-shrink-0 px-4 py-3 border-b border-slate-700">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <h3 className="text-white font-semibold truncate">{span.name}</h3>
            <p className="text-sm text-slate-400">{serviceName}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-slate-700 rounded transition-colors ml-2"
          >
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        {/* Status badges */}
        <div className="flex items-center gap-2 mt-3">
          <span
            className={`
              inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium
              ${hasError ? 'bg-red-500/20 text-red-400' : isActive ? 'bg-amber-500/20 text-amber-400' : 'bg-green-500/20 text-green-400'}
            `}
          >
            {hasError ? (
              <AlertCircle className="w-3 h-3" />
            ) : isActive ? (
              <Activity className="w-3 h-3 animate-pulse" />
            ) : (
              <CheckCircle className="w-3 h-3" />
            )}
            {hasError ? 'Error' : isActive ? 'Active' : 'OK'}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-slate-700 text-slate-300">
            {span.kind}
          </span>
          {duration !== null && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-slate-700 text-slate-300">
              <Clock className="w-3 h-3" />
              {duration}ms
            </span>
          )}
        </div>
      </div>

      {/* Tabs */}
      <Tabs.Root defaultValue="overview" className="flex-1 flex flex-col min-h-0">
        <Tabs.List className="flex-shrink-0 flex border-b border-slate-700">
          <Tabs.Trigger
            value="overview"
            className="flex-1 px-4 py-2 text-sm text-slate-400 hover:text-white data-[state=active]:text-white data-[state=active]:border-b-2 data-[state=active]:border-cyan-500 transition-colors"
          >
            Overview
          </Tabs.Trigger>
          <Tabs.Trigger
            value="attributes"
            className="flex-1 px-4 py-2 text-sm text-slate-400 hover:text-white data-[state=active]:text-white data-[state=active]:border-b-2 data-[state=active]:border-cyan-500 transition-colors"
          >
            Attributes
          </Tabs.Trigger>
          <Tabs.Trigger
            value="context"
            className="flex-1 px-4 py-2 text-sm text-slate-400 hover:text-white data-[state=active]:text-white data-[state=active]:border-b-2 data-[state=active]:border-cyan-500 transition-colors"
          >
            Context
          </Tabs.Trigger>
        </Tabs.List>

        {/* Overview Tab */}
        <Tabs.Content value="overview" className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Timing */}
          <div>
            <h4 className="text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Timing
            </h4>
            <div className="bg-slate-900 rounded-lg p-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Start Time</span>
                <span className="text-white font-mono">{span.startTime}ms</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">End Time</span>
                <span className="text-white font-mono">
                  {span.endTime !== null ? `${span.endTime}ms` : 'In progress...'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Duration</span>
                <span className="text-white font-mono">
                  {duration !== null ? `${duration}ms` : '-'}
                </span>
              </div>
            </div>
          </div>

          {/* Span Kind Info */}
          <div>
            <h4 className="text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
              <Info className="w-4 h-4" />
              Span Kind: {span.kind}
            </h4>
            <p className="text-sm text-slate-400 bg-slate-900 rounded-lg p-3">
              {SPAN_KIND_DESCRIPTIONS[span.kind]}
            </p>
          </div>

          {/* Status */}
          {span.status.message && (
            <div>
              <h4 className="text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                Status Message
              </h4>
              <p className="text-sm text-red-400 bg-slate-900 rounded-lg p-3">
                {span.status.message}
              </p>
            </div>
          )}

          {/* Related Spans */}
          <div>
            <h4 className="text-sm font-medium text-slate-300 mb-2">Related Spans</h4>
            <div className="space-y-2">
              {parentSpan && (
                <button
                  onClick={() => onNavigateToSpan(parentSpan.spanId)}
                  className="w-full flex items-center justify-between p-2 bg-slate-900 rounded-lg hover:bg-slate-700 transition-colors text-left"
                >
                  <div>
                    <span className="text-xs text-slate-400">Parent</span>
                    <p className="text-sm text-white">{parentSpan.name}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
              )}
              {childSpans.length > 0 && (
                <div>
                  <span className="text-xs text-slate-400 mb-1 block">
                    Children ({childSpans.length})
                  </span>
                  {childSpans.map((child) => (
                    <button
                      key={child.spanId}
                      onClick={() => onNavigateToSpan(child.spanId)}
                      className="w-full flex items-center justify-between p-2 bg-slate-900 rounded-lg hover:bg-slate-700 transition-colors text-left mb-1"
                    >
                      <p className="text-sm text-white">{child.name}</p>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Events */}
          {span.events.length > 0 && (
            <div>
              <h4 className="text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
                <Activity className="w-4 h-4" />
                Events ({span.events.length})
              </h4>
              <div className="bg-slate-900 rounded-lg p-3">
                {span.events.map((event, i) => (
                  <EventRow key={i} event={event} baseTime={span.startTime} />
                ))}
              </div>
            </div>
          )}
        </Tabs.Content>

        {/* Attributes Tab */}
        <Tabs.Content value="attributes" className="flex-1 overflow-y-auto p-4">
          <div className="bg-slate-900 rounded-lg p-3">
            {Object.entries(span.attributes).length > 0 ? (
              Object.entries(span.attributes).map(([key, value]) => (
                <AttributeRow key={key} name={key} value={value} />
              ))
            ) : (
              <p className="text-sm text-slate-500 text-center py-4">No attributes</p>
            )}
          </div>
        </Tabs.Content>

        {/* Context Tab */}
        <Tabs.Content value="context" className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* IDs */}
          <div>
            <h4 className="text-sm font-medium text-slate-300 mb-2">Identifiers</h4>
            <div className="bg-slate-900 rounded-lg p-3 space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-slate-400">Trace ID</span>
                  <button
                    onClick={() => copyToClipboard(span.traceId)}
                    className="p-1 hover:bg-slate-700 rounded"
                    title="Copy"
                  >
                    <Copy className="w-3 h-3 text-slate-400" />
                  </button>
                </div>
                <code className="text-xs text-cyan-400 font-mono break-all">
                  {span.traceId}
                </code>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-slate-400">Span ID</span>
                  <button
                    onClick={() => copyToClipboard(span.spanId)}
                    className="p-1 hover:bg-slate-700 rounded"
                    title="Copy"
                  >
                    <Copy className="w-3 h-3 text-slate-400" />
                  </button>
                </div>
                <code className="text-xs text-green-400 font-mono">{span.spanId}</code>
              </div>
              {span.parentSpanId && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-slate-400">Parent Span ID</span>
                    <button
                      onClick={() => copyToClipboard(span.parentSpanId!)}
                      className="p-1 hover:bg-slate-700 rounded"
                      title="Copy"
                    >
                      <Copy className="w-3 h-3 text-slate-400" />
                    </button>
                  </div>
                  <code className="text-xs text-amber-400 font-mono">
                    {span.parentSpanId}
                  </code>
                </div>
              )}
            </div>
          </div>

          {/* W3C Trace Context */}
          <div>
            <h4 className="text-sm font-medium text-slate-300 mb-2">
              W3C Trace Context Headers
            </h4>
            <div className="bg-slate-900 rounded-lg p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-slate-400">traceparent</span>
                <button
                  onClick={() => copyToClipboard(traceparentHeader)}
                  className="p-1 hover:bg-slate-700 rounded"
                  title="Copy"
                >
                  <Copy className="w-3 h-3 text-slate-400" />
                </button>
              </div>
              <code className="text-xs text-purple-400 font-mono break-all block">
                {traceparentHeader}
              </code>
              <div className="mt-3 text-xs text-slate-500">
                <p>Format: version-traceId-spanId-traceFlags</p>
                <p className="mt-1">
                  • version: <span className="text-slate-400">00</span> (current version)
                </p>
                <p>
                  • traceFlags: <span className="text-slate-400">01</span> (sampled)
                </p>
              </div>
            </div>
          </div>
        </Tabs.Content>
      </Tabs.Root>
    </motion.div>
  );
}

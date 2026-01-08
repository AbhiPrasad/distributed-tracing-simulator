import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Copy, CheckCircle } from 'lucide-react';
import { useState } from 'react';
import { useSimulationStore } from '../../stores/simulationStore';
import { useTopologyStore } from '../../stores/topologyStore';
import type { ContextPropagationEvent } from '../../types';

function copyToClipboard(text: string) {
  navigator.clipboard.writeText(text);
}

interface PropagationEventItemProps {
  event: ContextPropagationEvent;
  getServiceName: (id: string) => string;
}

function PropagationEventItem({ event, getServiceName }: PropagationEventItemProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const headerText = Object.entries(event.headers)
      .map(([key, value]) => `${key}: ${value}`)
      .join('\n');
    copyToClipboard(headerText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const fromName = event.fromServiceId === 'client' ? 'Client' : getServiceName(event.fromServiceId);
  const toName = getServiceName(event.toServiceId);

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="bg-slate-800 rounded-lg p-3 border border-slate-700"
    >
      {/* Service flow */}
      <div className="flex items-center gap-2 mb-2">
        <span className="text-sm font-medium text-white truncate max-w-[80px]">
          {fromName}
        </span>
        <ArrowRight className="w-4 h-4 text-cyan-400 flex-shrink-0" />
        <span className="text-sm font-medium text-white truncate max-w-[80px]">
          {toName}
        </span>
        <span className="text-xs text-slate-500 ml-auto">
          @{event.timestamp}ms
        </span>
      </div>

      {/* Headers */}
      <div className="bg-slate-900 rounded p-2 relative group">
        <button
          onClick={handleCopy}
          className="absolute top-1 right-1 p-1 opacity-0 group-hover:opacity-100 hover:bg-slate-700 rounded transition-all"
          title="Copy headers"
        >
          {copied ? (
            <CheckCircle className="w-3 h-3 text-green-400" />
          ) : (
            <Copy className="w-3 h-3 text-slate-400" />
          )}
        </button>
        {Object.entries(event.headers).map(([key, value]) => (
          <div key={key} className="text-xs font-mono">
            <span className="text-purple-400">{key}</span>
            <span className="text-slate-500">: </span>
            <span className="text-green-400 break-all">{value}</span>
          </div>
        ))}
      </div>

      {/* Trace context details */}
      <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
        <div>
          <span className="text-slate-500">Trace ID:</span>
          <div className="text-cyan-400 font-mono truncate" title={event.traceContext.traceId}>
            {event.traceContext.traceId.slice(0, 8)}...
          </div>
        </div>
        <div>
          <span className="text-slate-500">Span ID:</span>
          <div className="text-green-400 font-mono truncate" title={event.traceContext.spanId}>
            {event.traceContext.spanId.slice(0, 8)}...
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function ContextPanel() {
  const contextPropagationEvents = useSimulationStore(
    (state) => state.contextPropagationEvents
  );
  const topology = useTopologyStore((state) => state.topology);

  const getServiceName = (id: string): string => {
    const service = topology.services.find((s) => s.id === id);
    return service?.name || id;
  };

  // Get recent events (last 10)
  const recentEvents = useMemo(() => {
    return [...contextPropagationEvents].reverse().slice(0, 10);
  }, [contextPropagationEvents]);

  return (
    <div className="h-full flex flex-col bg-slate-900">
      {/* Header */}
      <div className="flex-shrink-0 px-4 py-3 border-b border-slate-700">
        <h3 className="text-white font-semibold">Context Propagation</h3>
        <p className="text-xs text-slate-400 mt-1">
          Watch trace context flow between services
        </p>
      </div>

      {/* W3C Trace Context explanation */}
      <div className="flex-shrink-0 px-4 py-3 bg-slate-800/50 border-b border-slate-700">
        <h4 className="text-sm font-medium text-slate-300 mb-2">
          W3C Trace Context Format
        </h4>
        <div className="text-xs text-slate-400 space-y-1">
          <p>
            <code className="text-purple-400">traceparent</code>: version-traceId-spanId-flags
          </p>
          <p className="text-slate-500">
            Example: <code className="text-green-400">00-abc123...-def456...-01</code>
          </p>
        </div>
      </div>

      {/* Events list */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {recentEvents.length === 0 ? (
          <div className="text-center text-slate-500 text-sm py-8">
            <p>No context propagation events yet</p>
            <p className="text-xs mt-1">Run a simulation to see trace context flow</p>
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            {recentEvents.map((event) => (
              <PropagationEventItem
                key={event.id}
                event={event}
                getServiceName={getServiceName}
              />
            ))}
          </AnimatePresence>
        )}
      </div>

      {/* Legend */}
      <div className="flex-shrink-0 px-4 py-3 border-t border-slate-700 bg-slate-800/50">
        <div className="text-xs text-slate-500">
          <p className="font-medium text-slate-400 mb-1">Header Colors:</p>
          <div className="flex gap-4">
            <span>
              <span className="text-purple-400">Key</span>
            </span>
            <span>
              <span className="text-green-400">Value</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useMemo, useRef, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSimulationStore } from '../../stores/simulationStore';
import { useTopologyStore } from '../../stores/topologyStore';
import type { Span, SpanKind } from '../../types';

// Colors for different span kinds
const SPAN_KIND_COLORS: Record<SpanKind, string> = {
  CLIENT: '#3b82f6', // blue
  SERVER: '#22c55e', // green
  INTERNAL: '#8b5cf6', // purple
  PRODUCER: '#f59e0b', // amber
  CONSUMER: '#ec4899', // pink
};

// Calculate the display position of a span
function calculateSpanPosition(
  span: Span,
  timelineStart: number,
  timelineEnd: number,
  containerWidth: number
): { left: number; width: number } {
  const duration = timelineEnd - timelineStart;
  if (duration === 0) return { left: 0, width: containerWidth };

  const spanStart = span.startTime - timelineStart;
  const spanEnd = (span.endTime ?? span.startTime + 50) - timelineStart;

  const left = (spanStart / duration) * containerWidth;
  const width = Math.max(((spanEnd - spanStart) / duration) * containerWidth, 4);

  return { left, width };
}

interface SpanRowProps {
  span: Span;
  serviceName: string;
  timelineStart: number;
  timelineEnd: number;
  containerWidth: number;
  isSelected: boolean;
  onSelect: (spanId: string) => void;
  depth: number;
}

function SpanRow({
  span,
  serviceName,
  timelineStart,
  timelineEnd,
  containerWidth,
  isSelected,
  onSelect,
  depth,
}: SpanRowProps) {
  const { left, width } = calculateSpanPosition(
    span,
    timelineStart,
    timelineEnd,
    containerWidth
  );

  const isActive = span.endTime === null;
  const hasError = span.status.code === 'ERROR';
  const color = SPAN_KIND_COLORS[span.kind];

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative h-8 flex items-center"
      style={{ paddingLeft: depth * 16 }}
    >
      {/* Service label */}
      <div className="w-32 flex-shrink-0 pr-2 text-sm text-slate-400 truncate">
        {serviceName}
      </div>

      {/* Timeline area */}
      <div className="flex-1 relative h-full">
        <motion.div
          className={`
            absolute top-1 h-6 rounded cursor-pointer
            transition-all duration-150
            ${isSelected ? 'ring-2 ring-white ring-offset-1 ring-offset-slate-900' : ''}
            ${hasError ? 'bg-red-500/80' : ''}
            ${isActive ? 'animate-pulse' : ''}
          `}
          style={{
            left,
            width,
            backgroundColor: hasError ? undefined : color,
          }}
          onClick={() => onSelect(span.spanId)}
          whileHover={{ scale: 1.02 }}
          title={`${span.name} (${span.kind})`}
        >
          {/* Span label */}
          {width > 60 && (
            <div className="absolute inset-0 flex items-center px-2 overflow-hidden">
              <span className="text-xs text-white truncate font-medium">
                {span.name}
              </span>
            </div>
          )}

          {/* Error indicator */}
          {hasError && (
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-slate-900" />
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}

export function TraceTimeline() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(600);

  const { activeSpans, completedSpans, selectedSpanId, selectSpan, currentTime } =
    useSimulationStore();
  const topology = useTopologyStore((state) => state.topology);

  // Get all spans sorted by start time
  const allSpans = useMemo(() => {
    return [...completedSpans, ...activeSpans].sort(
      (a, b) => a.startTime - b.startTime
    );
  }, [activeSpans, completedSpans]);

  // Build span hierarchy
  const spanHierarchy = useMemo(() => {
    const spanMap = new Map<string, Span>();
    const childrenMap = new Map<string, string[]>();
    const rootSpans: string[] = [];

    // Build maps
    for (const span of allSpans) {
      spanMap.set(span.spanId, span);
      if (span.parentSpanId === null) {
        rootSpans.push(span.spanId);
      } else {
        const children = childrenMap.get(span.parentSpanId) || [];
        children.push(span.spanId);
        childrenMap.set(span.parentSpanId, children);
      }
    }

    // Flatten hierarchy with depth
    const result: { span: Span; depth: number }[] = [];
    const traverse = (spanId: string, depth: number) => {
      const span = spanMap.get(spanId);
      if (span) {
        result.push({ span, depth });
        const children = childrenMap.get(spanId) || [];
        // Sort children by start time
        children.sort((a, b) => {
          const spanA = spanMap.get(a);
          const spanB = spanMap.get(b);
          return (spanA?.startTime || 0) - (spanB?.startTime || 0);
        });
        for (const childId of children) {
          traverse(childId, depth + 1);
        }
      }
    };

    for (const rootId of rootSpans) {
      traverse(rootId, 0);
    }

    return result;
  }, [allSpans]);

  // Calculate timeline bounds
  const { timelineStart, timelineEnd } = useMemo(() => {
    if (allSpans.length === 0) {
      return { timelineStart: 0, timelineEnd: 1000 };
    }

    const starts = allSpans.map((s) => s.startTime);
    const ends = allSpans.map((s) => s.endTime ?? currentTime);

    const start = Math.min(...starts);
    const end = Math.max(...ends, currentTime);

    // Add some padding
    const duration = end - start;
    return {
      timelineStart: start,
      timelineEnd: end + duration * 0.1,
    };
  }, [allSpans, currentTime]);

  // Get service name for a span
  const getServiceName = (serviceId: string): string => {
    const service = topology.services.find((s) => s.id === serviceId);
    return service?.name || 'Unknown';
  };

  // Handle resize
  useEffect(() => {
    const updateWidth = () => {
      if (containerRef.current) {
        setContainerWidth(containerRef.current.offsetWidth - 140); // Subtract label width
      }
    };

    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  // Time axis markers
  const timeMarkers = useMemo(() => {
    const duration = timelineEnd - timelineStart;
    const markerCount = 5;
    const markers: { time: number; position: number }[] = [];

    for (let i = 0; i <= markerCount; i++) {
      const time = timelineStart + (duration * i) / markerCount;
      const position = (i / markerCount) * containerWidth;
      markers.push({ time: Math.round(time), position });
    }

    return markers;
  }, [timelineStart, timelineEnd, containerWidth]);

  if (allSpans.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-slate-500">
        <div className="text-center">
          <p className="text-lg mb-2">No trace data yet</p>
          <p className="text-sm">Run a simulation to see spans appear here</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-slate-900">
      {/* Header */}
      <div className="flex-shrink-0 px-4 py-3 border-b border-slate-700">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-white font-semibold">Trace Timeline</h3>
            <p className="text-xs text-slate-400">
              {allSpans.length} span{allSpans.length !== 1 ? 's' : ''} •{' '}
              {Math.round(timelineEnd - timelineStart)}ms total
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            {Object.entries(SPAN_KIND_COLORS).map(([kind, color]) => (
              <div key={kind} className="flex items-center gap-1">
                <div
                  className="w-3 h-3 rounded"
                  style={{ backgroundColor: color }}
                />
                <span className="text-slate-400">{kind}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Time axis */}
      <div
        className="flex-shrink-0 h-6 border-b border-slate-700 relative"
        style={{ marginLeft: 140 }}
      >
        {timeMarkers.map((marker, i) => (
          <div
            key={i}
            className="absolute top-0 h-full flex flex-col items-center"
            style={{ left: marker.position }}
          >
            <div className="h-2 w-px bg-slate-600" />
            <span className="text-xs text-slate-500">{marker.time}ms</span>
          </div>
        ))}
      </div>

      {/* Span rows */}
      <div ref={containerRef} className="flex-1 overflow-y-auto px-4 py-2">
        <AnimatePresence mode="popLayout">
          {spanHierarchy.map(({ span, depth }) => (
            <SpanRow
              key={span.spanId}
              span={span}
              serviceName={getServiceName(span.serviceId)}
              timelineStart={timelineStart}
              timelineEnd={timelineEnd}
              containerWidth={containerWidth}
              isSelected={selectedSpanId === span.spanId}
              onSelect={selectSpan}
              depth={depth}
            />
          ))}
        </AnimatePresence>
      </div>

      {/* Current time indicator */}
      <div
        className="absolute top-0 bottom-0 w-px bg-cyan-500 pointer-events-none"
        style={{
          left:
            140 +
            ((currentTime - timelineStart) / (timelineEnd - timelineStart)) *
              containerWidth,
        }}
      />
    </div>
  );
}

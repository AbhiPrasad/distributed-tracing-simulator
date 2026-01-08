import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';

import { TopologyEditor } from '../components/topology';
import { TraceTimeline } from '../components/timeline';
import { SpanInspector } from '../components/inspector';
import { ControlPanel } from '../components/controls';
import { TemplateSelector } from '../components/templates';
import { ContextPanel } from '../components/context';
import { useSimulationStore } from '../stores/simulationStore';

export const Route = createFileRoute('/')({ component: App });

function App() {
  const [leftPanelOpen, setLeftPanelOpen] = useState(true);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);

  const { selectedSpanId, selectSpan, getSpan } = useSimulationStore();
  const selectedSpan = selectedSpanId ? getSpan(selectedSpanId) : null;

  return (
    <div className="h-screen flex flex-col bg-slate-900 overflow-hidden">
      {/* Main content area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left panel - Context Propagation */}
        <AnimatePresence mode="wait">
          {leftPanelOpen && (
            <div className="w-80 flex-shrink-0 border-r border-slate-700">
              <ContextPanel />
            </div>
          )}
        </AnimatePresence>

        {/* Toggle left panel button */}
        <button
          onClick={() => setLeftPanelOpen(!leftPanelOpen)}
          className="absolute left-0 top-1/2 -translate-y-1/2 z-10 p-1 bg-slate-700 hover:bg-slate-600 rounded-r-lg transition-colors"
          style={{ left: leftPanelOpen ? '320px' : '0' }}
        >
          {leftPanelOpen ? (
            <PanelLeftClose className="w-4 h-4 text-slate-400" />
          ) : (
            <PanelLeftOpen className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {/* Center area - Topology and Timeline */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top toolbar */}
          <div className="flex-shrink-0 px-4 py-2 border-b border-slate-700 bg-slate-800/50 flex items-center gap-4">
            <TemplateSelector />
            <div className="flex-1" />
            <div className="text-sm text-slate-400">
              Distributed Tracing Simulator
            </div>
          </div>

          {/* Topology Editor */}
          <div className="flex-1 min-h-0">
            <TopologyEditor />
          </div>

          {/* Timeline */}
          <div className="h-64 flex-shrink-0 border-t border-slate-700 relative">
            <TraceTimeline />
          </div>
        </div>

        {/* Toggle right panel button */}
        <button
          onClick={() => setRightPanelOpen(!rightPanelOpen)}
          className="absolute right-0 top-1/2 -translate-y-1/2 z-10 p-1 bg-slate-700 hover:bg-slate-600 rounded-l-lg transition-colors"
          style={{ right: rightPanelOpen && selectedSpan ? '384px' : '0' }}
        >
          {rightPanelOpen ? (
            <PanelRightClose className="w-4 h-4 text-slate-400" />
          ) : (
            <PanelRightOpen className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {/* Right panel - Span Inspector */}
        <AnimatePresence mode="wait">
          {rightPanelOpen && selectedSpan && (
            <SpanInspector
              span={selectedSpan}
              onClose={() => selectSpan(null)}
              onNavigateToSpan={selectSpan}
            />
          )}
        </AnimatePresence>
      </div>

      {/* Bottom control panel */}
      <ControlPanel />
    </div>
  );
}

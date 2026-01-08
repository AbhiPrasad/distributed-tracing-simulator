import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutTemplate,
  ChevronDown,
  Sparkles,
  Zap,
  Rocket,
} from 'lucide-react';
import { TOPOLOGY_TEMPLATES, type TopologyTemplate } from '../../data/templates';
import { useTopologyStore } from '../../stores/topologyStore';
import { useSimulationStore } from '../../stores/simulationStore';

const CATEGORY_ICONS = {
  basic: <Sparkles className="w-4 h-4" />,
  intermediate: <Zap className="w-4 h-4" />,
  advanced: <Rocket className="w-4 h-4" />,
};

const CATEGORY_COLORS = {
  basic: 'text-green-400',
  intermediate: 'text-amber-400',
  advanced: 'text-red-400',
};

interface TemplateSelectorProps {
  className?: string;
}

export function TemplateSelector({ className = '' }: TemplateSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const loadTopology = useTopologyStore((state) => state.loadTopology);
  const stopSimulation = useSimulationStore((state) => state.stopSimulation);

  const handleSelectTemplate = (template: TopologyTemplate) => {
    // Stop any running simulation
    stopSimulation();

    // Clone the topology to avoid mutating the template
    const clonedTopology = JSON.parse(JSON.stringify(template.topology));

    // Load the topology
    loadTopology(clonedTopology);

    setIsOpen(false);
  };

  const groupedTemplates = {
    basic: TOPOLOGY_TEMPLATES.filter((t) => t.category === 'basic'),
    intermediate: TOPOLOGY_TEMPLATES.filter((t) => t.category === 'intermediate'),
    advanced: TOPOLOGY_TEMPLATES.filter((t) => t.category === 'advanced'),
  };

  return (
    <div className={`relative ${className}`}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium rounded-lg border border-slate-700 transition-colors"
      >
        <LayoutTemplate className="w-4 h-4" />
        Load Template
        <ChevronDown
          className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 z-40"
              onClick={() => setIsOpen(false)}
            />

            {/* Dropdown */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
              className="absolute top-full left-0 mt-2 w-80 bg-slate-800 border border-slate-700 rounded-lg shadow-xl overflow-hidden z-50"
            >
              <div className="p-2 border-b border-slate-700">
                <p className="text-xs text-slate-400 px-2">
                  Choose a pre-built topology to explore
                </p>
              </div>

              <div className="max-h-96 overflow-y-auto">
                {(['basic', 'intermediate', 'advanced'] as const).map((category) => (
                  <div key={category}>
                    <div className="px-3 py-2 bg-slate-900/50 border-b border-slate-700/50">
                      <div className={`flex items-center gap-2 text-xs font-medium uppercase ${CATEGORY_COLORS[category]}`}>
                        {CATEGORY_ICONS[category]}
                        {category}
                      </div>
                    </div>
                    {groupedTemplates[category].map((template) => (
                      <button
                        key={template.id}
                        onClick={() => handleSelectTemplate(template)}
                        className="w-full flex flex-col gap-1 px-4 py-3 hover:bg-slate-700 transition-colors text-left border-b border-slate-700/30 last:border-0"
                      >
                        <span className="text-white font-medium text-sm">
                          {template.name}
                        </span>
                        <span className="text-slate-400 text-xs">
                          {template.description}
                        </span>
                        <div className="flex gap-2 mt-1 text-xs text-slate-500">
                          <span>
                            {template.topology.services.length} services
                          </span>
                          <span>•</span>
                          <span>
                            {template.topology.connections.length} connections
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

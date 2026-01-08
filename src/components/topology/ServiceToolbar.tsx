import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Server,
  Database,
  Globe,
  MessageSquare,
  Shield,
  ChevronDown,
} from 'lucide-react';
import type { ServiceType } from '../../types';

interface ServiceToolbarProps {
  onAddService: (type: ServiceType) => void;
}

const SERVICE_OPTIONS: { type: ServiceType; label: string; icon: React.ReactNode; description: string }[] = [
  {
    type: 'api-gateway',
    label: 'API Gateway',
    icon: <Shield className="w-4 h-4" />,
    description: 'Entry point for requests',
  },
  {
    type: 'service',
    label: 'Service',
    icon: <Server className="w-4 h-4" />,
    description: 'Backend microservice',
  },
  {
    type: 'database',
    label: 'Database',
    icon: <Database className="w-4 h-4" />,
    description: 'Data storage',
  },
  {
    type: 'queue',
    label: 'Message Queue',
    icon: <MessageSquare className="w-4 h-4" />,
    description: 'Async messaging',
  },
  {
    type: 'external',
    label: 'External API',
    icon: <Globe className="w-4 h-4" />,
    description: 'Third-party service',
  },
];

export function ServiceToolbar({ onAddService }: ServiceToolbarProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium rounded-lg border border-slate-700 transition-colors"
      >
        <Plus className="w-4 h-4" />
        Add Service
        <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full left-0 mt-2 w-64 bg-slate-800 border border-slate-700 rounded-lg shadow-xl overflow-hidden z-50"
          >
            {SERVICE_OPTIONS.map((option) => (
              <button
                key={option.type}
                onClick={() => {
                  onAddService(option.type);
                  setIsOpen(false);
                }}
                className="w-full flex items-start gap-3 px-4 py-3 hover:bg-slate-700 transition-colors text-left"
              >
                <div className="text-slate-400 mt-0.5">{option.icon}</div>
                <div>
                  <div className="text-white font-medium text-sm">{option.label}</div>
                  <div className="text-slate-400 text-xs">{option.description}</div>
                </div>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Click outside to close */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
}

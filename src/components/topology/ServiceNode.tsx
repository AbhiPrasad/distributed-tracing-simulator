import { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { motion } from 'framer-motion';
import {
  Server,
  Database,
  Globe,
  MessageSquare,
  Shield,
} from 'lucide-react';
import type { Service, ServiceType } from '../../types';

// Icons for each service type
const SERVICE_ICONS: Record<ServiceType, React.ReactNode> = {
  'api-gateway': <Shield className="w-6 h-6" />,
  'service': <Server className="w-6 h-6" />,
  'database': <Database className="w-6 h-6" />,
  'queue': <MessageSquare className="w-6 h-6" />,
  'external': <Globe className="w-6 h-6" />,
};

// Colors for each service type
const SERVICE_COLORS: Record<ServiceType, { bg: string; border: string; text: string }> = {
  'api-gateway': { bg: 'bg-green-500/20', border: 'border-green-500', text: 'text-green-400' },
  'service': { bg: 'bg-blue-500/20', border: 'border-blue-500', text: 'text-blue-400' },
  'database': { bg: 'bg-amber-500/20', border: 'border-amber-500', text: 'text-amber-400' },
  'queue': { bg: 'bg-purple-500/20', border: 'border-purple-500', text: 'text-purple-400' },
  'external': { bg: 'bg-red-500/20', border: 'border-red-500', text: 'text-red-400' },
};

export interface ServiceNodeData {
  service: Service;
  isEntryPoint: boolean;
  isActive: boolean;
  onSelect: (id: string) => void;
}

function ServiceNodeComponent({ data, selected }: NodeProps<ServiceNodeData>) {
  const { service, isEntryPoint, isActive, onSelect } = data;
  const colors = SERVICE_COLORS[service.type];
  const icon = SERVICE_ICONS[service.type];

  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={`
        relative px-4 py-3 rounded-lg border-2 min-w-[140px]
        ${colors.bg} ${colors.border}
        ${selected ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900' : ''}
        ${isActive ? 'animate-pulse' : ''}
        cursor-pointer transition-all duration-200
        hover:shadow-lg hover:shadow-${service.type === 'api-gateway' ? 'green' : service.type === 'service' ? 'blue' : service.type === 'database' ? 'amber' : service.type === 'queue' ? 'purple' : 'red'}-500/20
      `}
      onClick={() => onSelect(service.id)}
    >
      {/* Entry point indicator */}
      {isEntryPoint && (
        <div className="absolute -top-2 -right-2 bg-cyan-500 text-white text-xs px-2 py-0.5 rounded-full font-medium">
          Entry
        </div>
      )}

      {/* Input handle */}
      <Handle
        type="target"
        position={Position.Left}
        className="!w-3 !h-3 !bg-slate-400 !border-2 !border-slate-600"
      />

      {/* Content */}
      <div className="flex items-center gap-3">
        <div className={colors.text}>{icon}</div>
        <div>
          <div className="font-semibold text-white text-sm">{service.name}</div>
          <div className="text-xs text-slate-400 capitalize">
            {service.type.replace('-', ' ')}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="mt-2 flex gap-2 text-xs text-slate-400">
        <span>{service.config.latencyMs.min}-{service.config.latencyMs.max}ms</span>
        {service.config.errorRate > 0 && (
          <span className="text-red-400">{(service.config.errorRate * 100).toFixed(0)}% err</span>
        )}
      </div>

      {/* Output handle */}
      <Handle
        type="source"
        position={Position.Right}
        className="!w-3 !h-3 !bg-slate-400 !border-2 !border-slate-600"
      />
    </motion.div>
  );
}

export const ServiceNode = memo(ServiceNodeComponent);

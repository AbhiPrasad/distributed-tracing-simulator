import { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Settings, Zap, AlertTriangle, Clock } from 'lucide-react';
import * as Slider from '@radix-ui/react-slider';
import * as Select from '@radix-ui/react-select';
import type { Service, ServiceType } from '../../types';

interface ServiceConfigPanelProps {
  service: Service;
  onUpdate: (updates: Partial<Service>) => void;
  onClose: () => void;
}

export function ServiceConfigPanel({ service, onUpdate, onClose }: ServiceConfigPanelProps) {
  const [name, setName] = useState(service.name);
  const [latencyMin, setLatencyMin] = useState(service.config.latencyMs.min);
  const [latencyMax, setLatencyMax] = useState(service.config.latencyMs.max);
  const [errorRate, setErrorRate] = useState(service.config.errorRate * 100);
  const [timeout, setTimeout] = useState(service.config.timeout);

  const handleSave = () => {
    onUpdate({
      name,
      config: {
        latencyMs: { min: latencyMin, max: latencyMax },
        errorRate: errorRate / 100,
        timeout,
      },
    });
  };

  return (
    <motion.div
      initial={{ x: 300, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 300, opacity: 0 }}
      className="absolute top-0 right-0 w-80 h-full bg-slate-800 border-l border-slate-700 shadow-xl overflow-y-auto"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700">
        <div className="flex items-center gap-2">
          <Settings className="w-5 h-5 text-slate-400" />
          <h3 className="font-semibold text-white">Service Config</h3>
        </div>
        <button
          onClick={onClose}
          className="p-1 hover:bg-slate-700 rounded transition-colors"
        >
          <X className="w-5 h-5 text-slate-400" />
        </button>
      </div>

      {/* Content */}
      <div className="p-4 space-y-6">
        {/* Name */}
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Service Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
          />
        </div>

        {/* Service Type (read-only) */}
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Type
          </label>
          <div className="px-3 py-2 bg-slate-900/50 border border-slate-700 rounded-lg text-slate-400 text-sm capitalize">
            {service.type.replace('-', ' ')}
          </div>
        </div>

        {/* Latency */}
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-3">
            <Zap className="w-4 h-4 text-amber-400" />
            Latency Range (ms)
          </label>
          <div className="space-y-3">
            <div className="flex items-center gap-4">
              <span className="text-xs text-slate-400 w-8">Min</span>
              <Slider.Root
                className="relative flex items-center select-none touch-none w-full h-5"
                value={[latencyMin]}
                onValueChange={([v]) => setLatencyMin(v)}
                max={500}
                step={5}
              >
                <Slider.Track className="bg-slate-700 relative grow rounded-full h-1">
                  <Slider.Range className="absolute bg-amber-500 rounded-full h-full" />
                </Slider.Track>
                <Slider.Thumb className="block w-4 h-4 bg-white rounded-full shadow focus:outline-none focus:ring-2 focus:ring-amber-500" />
              </Slider.Root>
              <span className="text-sm text-white w-12 text-right">{latencyMin}ms</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-xs text-slate-400 w-8">Max</span>
              <Slider.Root
                className="relative flex items-center select-none touch-none w-full h-5"
                value={[latencyMax]}
                onValueChange={([v]) => setLatencyMax(Math.max(v, latencyMin))}
                max={2000}
                step={10}
              >
                <Slider.Track className="bg-slate-700 relative grow rounded-full h-1">
                  <Slider.Range className="absolute bg-amber-500 rounded-full h-full" />
                </Slider.Track>
                <Slider.Thumb className="block w-4 h-4 bg-white rounded-full shadow focus:outline-none focus:ring-2 focus:ring-amber-500" />
              </Slider.Root>
              <span className="text-sm text-white w-12 text-right">{latencyMax}ms</span>
            </div>
          </div>
        </div>

        {/* Error Rate */}
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-3">
            <AlertTriangle className="w-4 h-4 text-red-400" />
            Error Rate
          </label>
          <div className="flex items-center gap-4">
            <Slider.Root
              className="relative flex items-center select-none touch-none w-full h-5"
              value={[errorRate]}
              onValueChange={([v]) => setErrorRate(v)}
              max={100}
              step={1}
            >
              <Slider.Track className="bg-slate-700 relative grow rounded-full h-1">
                <Slider.Range className="absolute bg-red-500 rounded-full h-full" />
              </Slider.Track>
              <Slider.Thumb className="block w-4 h-4 bg-white rounded-full shadow focus:outline-none focus:ring-2 focus:ring-red-500" />
            </Slider.Root>
            <span className="text-sm text-white w-12 text-right">{errorRate}%</span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Percentage of requests that will fail
          </p>
        </div>

        {/* Timeout */}
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-3">
            <Clock className="w-4 h-4 text-blue-400" />
            Timeout (ms)
          </label>
          <input
            type="number"
            value={timeout}
            onChange={(e) => setTimeout(Number(e.target.value))}
            min={100}
            max={30000}
            step={100}
            className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
          />
        </div>

        {/* Service ID (read-only) */}
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Service ID
          </label>
          <div className="px-3 py-2 bg-slate-900/50 border border-slate-700 rounded-lg text-slate-500 text-xs font-mono truncate">
            {service.id}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="sticky bottom-0 px-4 py-3 bg-slate-800 border-t border-slate-700">
        <button
          onClick={handleSave}
          className="w-full px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-medium rounded-lg transition-colors"
        >
          Save Changes
        </button>
      </div>
    </motion.div>
  );
}

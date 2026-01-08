import { useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Play,
  Pause,
  Square,
  SkipForward,
  RotateCcw,
  Gauge,
  Clock,
} from 'lucide-react';
import * as Slider from '@radix-ui/react-slider';
import { useSimulationStore } from '../../stores/simulationStore';
import { useTopologyStore } from '../../stores/topologyStore';
import { useSimulationEngine } from '../../simulation';

export function ControlPanel() {
  const topology = useTopologyStore((state) => state.topology);
  const {
    status,
    currentTime,
    speed,
    setSpeed,
    activeSpans,
    completedSpans,
    startSimulation,
    pauseSimulation,
    resumeSimulation,
    stopSimulation,
    stepSimulation,
  } = useSimulationStore();

  const { runSimulation } = useSimulationEngine();

  const canStart = topology.entryPoint && status === 'idle';
  const canPause = status === 'running';
  const canResume = status === 'paused';
  const canStop = status !== 'idle';
  const canStep = status === 'paused';

  const handlePlayPause = useCallback(() => {
    if (status === 'idle') {
      runSimulation();
    } else if (status === 'running') {
      pauseSimulation();
    } else if (status === 'paused') {
      resumeSimulation();
    } else if (status === 'complete') {
      stopSimulation();
      setTimeout(() => runSimulation(), 50);
    }
  }, [status, runSimulation, pauseSimulation, resumeSimulation, stopSimulation]);

  const handleStop = useCallback(() => {
    stopSimulation();
  }, [stopSimulation]);

  const handleStep = useCallback(() => {
    if (status === 'idle') {
      runSimulation();
      setTimeout(() => pauseSimulation(), 10);
    } else {
      stepSimulation();
    }
  }, [status, runSimulation, pauseSimulation, stepSimulation]);

  const handleReset = useCallback(() => {
    stopSimulation();
  }, [stopSimulation]);

  // Status indicator color
  const statusColors = {
    idle: 'bg-slate-500',
    running: 'bg-green-500',
    paused: 'bg-amber-500',
    complete: 'bg-cyan-500',
  };

  return (
    <motion.div
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="bg-slate-800 border-t border-slate-700 px-4 py-3"
    >
      <div className="flex items-center justify-between gap-4">
        {/* Left section: Status and Time */}
        <div className="flex items-center gap-4">
          {/* Status indicator */}
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${statusColors[status]} ${status === 'running' ? 'animate-pulse' : ''}`} />
            <span className="text-sm text-slate-400 capitalize">{status}</span>
          </div>

          {/* Current time */}
          <div className="flex items-center gap-2 text-sm">
            <Clock className="w-4 h-4 text-slate-500" />
            <span className="font-mono text-white">{Math.round(currentTime)}ms</span>
          </div>

          {/* Span counts */}
          <div className="flex items-center gap-3 text-sm">
            <span className="text-slate-400">
              Active: <span className="text-amber-400">{activeSpans.length}</span>
            </span>
            <span className="text-slate-400">
              Completed: <span className="text-green-400">{completedSpans.length}</span>
            </span>
          </div>
        </div>

        {/* Center section: Playback controls */}
        <div className="flex items-center gap-2">
          {/* Reset button */}
          <button
            onClick={handleReset}
            disabled={status === 'idle'}
            className="p-2 rounded-lg bg-slate-700 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors"
            title="Reset"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Stop button */}
          <button
            onClick={handleStop}
            disabled={!canStop}
            className="p-2 rounded-lg bg-slate-700 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors"
            title="Stop"
          >
            <Square className="w-4 h-4" />
          </button>

          {/* Play/Pause button */}
          <button
            onClick={handlePlayPause}
            disabled={!topology.entryPoint}
            className={`
              p-3 rounded-lg transition-colors
              ${status === 'running'
                ? 'bg-amber-600 hover:bg-amber-700'
                : 'bg-green-600 hover:bg-green-700'}
              disabled:opacity-50 disabled:cursor-not-allowed text-white
            `}
            title={status === 'running' ? 'Pause' : 'Play'}
          >
            {status === 'running' ? (
              <Pause className="w-5 h-5" />
            ) : (
              <Play className="w-5 h-5" />
            )}
          </button>

          {/* Step button */}
          <button
            onClick={handleStep}
            disabled={status === 'running' || status === 'complete'}
            className="p-2 rounded-lg bg-slate-700 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors"
            title="Step"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>

        {/* Right section: Speed control */}
        <div className="flex items-center gap-3">
          <Gauge className="w-4 h-4 text-slate-500" />
          <span className="text-sm text-slate-400">Speed:</span>
          <Slider.Root
            className="relative flex items-center select-none touch-none w-24 h-5"
            value={[speed]}
            onValueChange={([v]) => setSpeed(v)}
            min={0.1}
            max={5}
            step={0.1}
          >
            <Slider.Track className="bg-slate-700 relative grow rounded-full h-1">
              <Slider.Range className="absolute bg-cyan-500 rounded-full h-full" />
            </Slider.Track>
            <Slider.Thumb className="block w-4 h-4 bg-white rounded-full shadow focus:outline-none focus:ring-2 focus:ring-cyan-500" />
          </Slider.Root>
          <span className="text-sm text-white font-mono w-10">{speed.toFixed(1)}x</span>
        </div>
      </div>

      {/* Entry point warning */}
      {!topology.entryPoint && (
        <div className="mt-2 text-sm text-amber-400">
          Set an entry point service to run the simulation
        </div>
      )}
    </motion.div>
  );
}

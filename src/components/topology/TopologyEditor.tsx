import { useCallback, useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  type Connection as FlowConnection,
  type Edge,
  type Node,
  type OnNodesChange,
  type OnEdgesChange,
  type OnConnect,
  MarkerType,
  Panel,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Plus, Trash2, Play, RotateCcw } from 'lucide-react';

import { ServiceNode, type ServiceNodeData } from './ServiceNode';
import { ServiceToolbar } from './ServiceToolbar';
import { ServiceConfigPanel } from './ServiceConfigPanel';
import { useTopologyStore } from '../../stores/topologyStore';
import { useSimulationStore } from '../../stores/simulationStore';
import type { Service, ServiceType, Protocol } from '../../types';

const nodeTypes = {
  service: ServiceNode,
};

// Convert our service to React Flow node
function serviceToNode(
  service: Service,
  entryPoint: string,
  activeServiceIds: Set<string>,
  onSelect: (id: string) => void
): Node<ServiceNodeData> {
  return {
    id: service.id,
    type: 'service',
    position: service.position,
    data: {
      service,
      isEntryPoint: service.id === entryPoint,
      isActive: activeServiceIds.has(service.id),
      onSelect,
    },
  };
}

// Convert our connection to React Flow edge
function connectionToEdge(conn: { id: string; sourceId: string; targetId: string; protocol: Protocol }): Edge {
  const protocolColors: Record<Protocol, string> = {
    http: '#3b82f6',
    grpc: '#22c55e',
    amqp: '#8b5cf6',
    database: '#f59e0b',
  };

  return {
    id: conn.id,
    source: conn.sourceId,
    target: conn.targetId,
    type: 'smoothstep',
    animated: true,
    style: { stroke: protocolColors[conn.protocol], strokeWidth: 2 },
    markerEnd: {
      type: MarkerType.ArrowClosed,
      color: protocolColors[conn.protocol],
    },
    label: conn.protocol.toUpperCase(),
    labelStyle: { fill: protocolColors[conn.protocol], fontWeight: 600, fontSize: 10 },
    labelBgStyle: { fill: '#1e293b', fillOpacity: 0.8 },
    labelBgPadding: [4, 2] as [number, number],
  };
}

export function TopologyEditor() {
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);

  const {
    topology,
    addService,
    updateService,
    removeService,
    moveService,
    addConnection,
    removeConnection,
    setEntryPoint,
    resetTopology,
  } = useTopologyStore();

  const { status: simStatus, startSimulation, activeSpans } = useSimulationStore();

  // Get active service IDs from active spans
  const activeServiceIds = useMemo(() => {
    return new Set(activeSpans.map((s) => s.serviceId));
  }, [activeSpans]);

  // Convert topology to React Flow format
  const nodes = useMemo(
    () =>
      topology.services.map((service) =>
        serviceToNode(service, topology.entryPoint, activeServiceIds, setSelectedServiceId)
      ),
    [topology.services, topology.entryPoint, activeServiceIds]
  );

  const edges = useMemo(
    () => topology.connections.map(connectionToEdge),
    [topology.connections]
  );

  const [flowNodes, setNodes, onNodesChange] = useNodesState(nodes);
  const [flowEdges, setEdges, onEdgesChange] = useEdgesState(edges);

  // Sync nodes when topology changes
  useMemo(() => {
    setNodes(nodes);
  }, [nodes, setNodes]);

  useMemo(() => {
    setEdges(edges);
  }, [edges, setEdges]);

  // Handle node position change
  const handleNodesChange: OnNodesChange = useCallback(
    (changes) => {
      onNodesChange(changes);

      // Update store when node is dragged
      changes.forEach((change) => {
        if (change.type === 'position' && change.position) {
          moveService(change.id, change.position);
        }
      });
    },
    [onNodesChange, moveService]
  );

  // Handle edge changes
  const handleEdgesChange: OnEdgesChange = useCallback(
    (changes) => {
      onEdgesChange(changes);

      changes.forEach((change) => {
        if (change.type === 'remove') {
          removeConnection(change.id);
        }
      });
    },
    [onEdgesChange, removeConnection]
  );

  // Handle new connections
  const handleConnect: OnConnect = useCallback(
    (connection: FlowConnection) => {
      if (connection.source && connection.target) {
        addConnection({
          sourceId: connection.source,
          targetId: connection.target,
          protocol: 'http',
          config: { retries: 0, async: false },
        });
      }
    },
    [addConnection]
  );

  // Add a new service
  const handleAddService = useCallback(
    (type: ServiceType) => {
      const name =
        type === 'api-gateway'
          ? 'Gateway'
          : type === 'database'
          ? 'Database'
          : type === 'queue'
          ? 'Queue'
          : type === 'external'
          ? 'External API'
          : `Service ${topology.services.length + 1}`;

      addService({
        name,
        type,
        position: {
          x: 100 + (topology.services.length % 3) * 200,
          y: 100 + Math.floor(topology.services.length / 3) * 150,
        },
        config: {
          latencyMs: { min: 10, max: type === 'database' ? 50 : 100 },
          errorRate: 0,
          timeout: 5000,
        },
      });
    },
    [addService, topology.services.length]
  );

  // Delete selected service
  const handleDeleteSelected = useCallback(() => {
    if (selectedServiceId) {
      removeService(selectedServiceId);
      setSelectedServiceId(null);
    }
  }, [selectedServiceId, removeService]);

  // Set selected service as entry point
  const handleSetEntryPoint = useCallback(() => {
    if (selectedServiceId) {
      setEntryPoint(selectedServiceId);
    }
  }, [selectedServiceId, setEntryPoint]);

  // Start simulation
  const handleStartSimulation = useCallback(() => {
    if (topology.entryPoint) {
      startSimulation(topology.entryPoint);
    }
  }, [topology.entryPoint, startSimulation]);

  const selectedService = topology.services.find((s) => s.id === selectedServiceId);

  return (
    <div className="relative w-full h-full">
      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
        onNodesChange={handleNodesChange}
        onEdgesChange={handleEdgesChange}
        onConnect={handleConnect}
        nodeTypes={nodeTypes}
        fitView
        className="bg-slate-900"
        defaultEdgeOptions={{
          type: 'smoothstep',
          animated: true,
        }}
      >
        <Background color="#334155" gap={20} />
        <Controls className="!bg-slate-800 !border-slate-700 !rounded-lg [&>button]:!bg-slate-700 [&>button]:!border-slate-600 [&>button]:!text-white [&>button:hover]:!bg-slate-600" />
        <MiniMap
          className="!bg-slate-800 !border-slate-700 !rounded-lg"
          nodeColor={(node) => {
            const service = (node.data as ServiceNodeData).service;
            const colors: Record<ServiceType, string> = {
              'api-gateway': '#22c55e',
              service: '#3b82f6',
              database: '#f59e0b',
              queue: '#8b5cf6',
              external: '#ef4444',
            };
            return colors[service.type];
          }}
        />

        {/* Top toolbar */}
        <Panel position="top-left" className="flex gap-2">
          <ServiceToolbar onAddService={handleAddService} />
        </Panel>

        {/* Action buttons */}
        <Panel position="top-right" className="flex gap-2">
          {selectedServiceId && (
            <>
              <button
                onClick={handleSetEntryPoint}
                className="flex items-center gap-2 px-3 py-2 bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-medium rounded-lg transition-colors"
              >
                Set Entry Point
              </button>
              <button
                onClick={handleDeleteSelected}
                className="flex items-center gap-2 px-3 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            </>
          )}
          <button
            onClick={handleStartSimulation}
            disabled={!topology.entryPoint || simStatus === 'running'}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-slate-600 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
          >
            <Play className="w-4 h-4" />
            Run Simulation
          </button>
          <button
            onClick={resetTopology}
            className="flex items-center gap-2 px-3 py-2 bg-slate-700 hover:bg-slate-600 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
        </Panel>

        {/* Topology name */}
        <Panel position="bottom-left" className="text-slate-400 text-sm">
          {topology.name} • {topology.services.length} services • {topology.connections.length} connections
        </Panel>
      </ReactFlow>

      {/* Service config panel */}
      {selectedService && (
        <ServiceConfigPanel
          service={selectedService}
          onUpdate={(updates) => updateService(selectedService.id, updates)}
          onClose={() => setSelectedServiceId(null)}
        />
      )}
    </div>
  );
}

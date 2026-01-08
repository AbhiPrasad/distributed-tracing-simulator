import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import type {
  Service,
  Connection,
  Topology,
  ServiceType,
  Protocol,
  DEFAULT_SERVICE_CONFIG,
  DEFAULT_CONNECTION_CONFIG,
} from '../types';

interface TopologyState {
  // Current topology
  topology: Topology;

  // Actions for services
  addService: (service: Omit<Service, 'id'>) => string;
  updateService: (id: string, updates: Partial<Service>) => void;
  removeService: (id: string) => void;
  moveService: (id: string, position: { x: number; y: number }) => void;

  // Actions for connections
  addConnection: (connection: Omit<Connection, 'id'>) => string;
  updateConnection: (id: string, updates: Partial<Connection>) => void;
  removeConnection: (id: string) => void;

  // Topology management
  setEntryPoint: (serviceId: string) => void;
  setTopologyName: (name: string) => void;
  loadTopology: (topology: Topology) => void;
  resetTopology: () => void;

  // Helper getters
  getService: (id: string) => Service | undefined;
  getConnection: (id: string) => Connection | undefined;
  getOutgoingConnections: (serviceId: string) => Connection[];
  getIncomingConnections: (serviceId: string) => Connection[];
}

const createEmptyTopology = (): Topology => ({
  id: uuidv4(),
  name: 'Untitled Topology',
  services: [],
  connections: [],
  entryPoint: '',
});

const DEFAULT_SERVICE_CONFIG_VALUES = {
  latencyMs: { min: 10, max: 100 },
  errorRate: 0,
  timeout: 5000,
};

const DEFAULT_CONNECTION_CONFIG_VALUES = {
  retries: 0,
  async: false,
};

export const useTopologyStore = create<TopologyState>()(
  persist(
    (set, get) => ({
      topology: createEmptyTopology(),

      addService: (serviceData) => {
        const id = uuidv4();
        const service: Service = {
          id,
          ...serviceData,
          config: {
            ...DEFAULT_SERVICE_CONFIG_VALUES,
            ...serviceData.config,
          },
        };

        set((state) => ({
          topology: {
            ...state.topology,
            services: [...state.topology.services, service],
            // Set as entry point if it's the first service
            entryPoint: state.topology.services.length === 0 ? id : state.topology.entryPoint,
          },
        }));

        return id;
      },

      updateService: (id, updates) => {
        set((state) => ({
          topology: {
            ...state.topology,
            services: state.topology.services.map((s) =>
              s.id === id ? { ...s, ...updates } : s
            ),
          },
        }));
      },

      removeService: (id) => {
        set((state) => ({
          topology: {
            ...state.topology,
            services: state.topology.services.filter((s) => s.id !== id),
            // Remove connections involving this service
            connections: state.topology.connections.filter(
              (c) => c.sourceId !== id && c.targetId !== id
            ),
            // Clear entry point if it was this service
            entryPoint: state.topology.entryPoint === id ? '' : state.topology.entryPoint,
          },
        }));
      },

      moveService: (id, position) => {
        set((state) => ({
          topology: {
            ...state.topology,
            services: state.topology.services.map((s) =>
              s.id === id ? { ...s, position } : s
            ),
          },
        }));
      },

      addConnection: (connectionData) => {
        const id = uuidv4();
        const connection: Connection = {
          id,
          ...connectionData,
          config: {
            ...DEFAULT_CONNECTION_CONFIG_VALUES,
            ...connectionData.config,
          },
        };

        set((state) => ({
          topology: {
            ...state.topology,
            connections: [...state.topology.connections, connection],
          },
        }));

        return id;
      },

      updateConnection: (id, updates) => {
        set((state) => ({
          topology: {
            ...state.topology,
            connections: state.topology.connections.map((c) =>
              c.id === id ? { ...c, ...updates } : c
            ),
          },
        }));
      },

      removeConnection: (id) => {
        set((state) => ({
          topology: {
            ...state.topology,
            connections: state.topology.connections.filter((c) => c.id !== id),
          },
        }));
      },

      setEntryPoint: (serviceId) => {
        set((state) => ({
          topology: {
            ...state.topology,
            entryPoint: serviceId,
          },
        }));
      },

      setTopologyName: (name) => {
        set((state) => ({
          topology: {
            ...state.topology,
            name,
          },
        }));
      },

      loadTopology: (topology) => {
        set({ topology });
      },

      resetTopology: () => {
        set({ topology: createEmptyTopology() });
      },

      getService: (id) => {
        return get().topology.services.find((s) => s.id === id);
      },

      getConnection: (id) => {
        return get().topology.connections.find((c) => c.id === id);
      },

      getOutgoingConnections: (serviceId) => {
        return get().topology.connections.filter((c) => c.sourceId === serviceId);
      },

      getIncomingConnections: (serviceId) => {
        return get().topology.connections.filter((c) => c.targetId === serviceId);
      },
    }),
    {
      name: 'distributed-tracing-topology',
    }
  )
);

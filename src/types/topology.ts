// Topology data models for the distributed tracing simulator

export type ServiceType = 'api-gateway' | 'service' | 'database' | 'queue' | 'external';

export type Protocol = 'http' | 'grpc' | 'amqp' | 'database';

export interface ServiceConfig {
  latencyMs: { min: number; max: number };
  errorRate: number; // 0-1
  timeout: number;
}

export interface Service {
  id: string;
  name: string;
  type: ServiceType;
  position: { x: number; y: number };
  config: ServiceConfig;
}

export interface ConnectionConfig {
  retries: number;
  async: boolean;
}

export interface Connection {
  id: string;
  sourceId: string;
  targetId: string;
  protocol: Protocol;
  config: ConnectionConfig;
}

export interface Topology {
  id: string;
  name: string;
  services: Service[];
  connections: Connection[];
  entryPoint: string; // service id that receives initial request
}

// Default configurations
export const DEFAULT_SERVICE_CONFIG: ServiceConfig = {
  latencyMs: { min: 10, max: 100 },
  errorRate: 0,
  timeout: 5000,
};

export const DEFAULT_CONNECTION_CONFIG: ConnectionConfig = {
  retries: 0,
  async: false,
};

// Service type metadata for UI
export const SERVICE_TYPE_META: Record<ServiceType, { label: string; color: string; icon: string }> = {
  'api-gateway': { label: 'API Gateway', color: '#22c55e', icon: 'gateway' },
  'service': { label: 'Service', color: '#3b82f6', icon: 'service' },
  'database': { label: 'Database', color: '#f59e0b', icon: 'database' },
  'queue': { label: 'Message Queue', color: '#8b5cf6', icon: 'queue' },
  'external': { label: 'External Service', color: '#ef4444', icon: 'external' },
};

export const PROTOCOL_META: Record<Protocol, { label: string; color: string }> = {
  'http': { label: 'HTTP', color: '#3b82f6' },
  'grpc': { label: 'gRPC', color: '#22c55e' },
  'amqp': { label: 'AMQP', color: '#8b5cf6' },
  'database': { label: 'Database', color: '#f59e0b' },
};

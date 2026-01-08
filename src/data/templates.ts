import { v4 as uuidv4 } from 'uuid';
import type { Topology, Service, Connection } from '../types';

export interface TopologyTemplate {
  id: string;
  name: string;
  description: string;
  category: 'basic' | 'intermediate' | 'advanced';
  topology: Topology;
}

// Helper to create a service with default config
function createService(
  id: string,
  name: string,
  type: Service['type'],
  x: number,
  y: number,
  config?: Partial<Service['config']>
): Service {
  return {
    id,
    name,
    type,
    position: { x, y },
    config: {
      latencyMs: { min: 10, max: type === 'database' ? 50 : 100 },
      errorRate: 0,
      timeout: 5000,
      ...config,
    },
  };
}

// Helper to create a connection
function createConnection(
  id: string,
  sourceId: string,
  targetId: string,
  protocol: Connection['protocol'] = 'http',
  config?: Partial<Connection['config']>
): Connection {
  return {
    id,
    sourceId,
    targetId,
    protocol,
    config: {
      retries: 0,
      async: false,
      ...config,
    },
  };
}

// Template 1: Hello World - Single service
const helloWorldTopology: Topology = (() => {
  const gatewayId = uuidv4();
  return {
    id: uuidv4(),
    name: 'Hello World',
    services: [createService(gatewayId, 'API Gateway', 'api-gateway', 250, 150)],
    connections: [],
    entryPoint: gatewayId,
  };
})();

// Template 2: Client-Server - Two services
const clientServerTopology: Topology = (() => {
  const gatewayId = uuidv4();
  const serviceId = uuidv4();
  return {
    id: uuidv4(),
    name: 'Client-Server',
    services: [
      createService(gatewayId, 'API Gateway', 'api-gateway', 100, 150),
      createService(serviceId, 'Backend Service', 'service', 350, 150),
    ],
    connections: [createConnection(uuidv4(), gatewayId, serviceId, 'http')],
    entryPoint: gatewayId,
  };
})();

// Template 3: API Gateway - Gateway + 3 backend services
const apiGatewayTopology: Topology = (() => {
  const gatewayId = uuidv4();
  const userServiceId = uuidv4();
  const productServiceId = uuidv4();
  const orderServiceId = uuidv4();
  return {
    id: uuidv4(),
    name: 'API Gateway Pattern',
    services: [
      createService(gatewayId, 'API Gateway', 'api-gateway', 100, 200),
      createService(userServiceId, 'User Service', 'service', 350, 50),
      createService(productServiceId, 'Product Service', 'service', 350, 200),
      createService(orderServiceId, 'Order Service', 'service', 350, 350),
    ],
    connections: [
      createConnection(uuidv4(), gatewayId, userServiceId, 'http'),
      createConnection(uuidv4(), gatewayId, productServiceId, 'http'),
      createConnection(uuidv4(), gatewayId, orderServiceId, 'http'),
    ],
    entryPoint: gatewayId,
  };
})();

// Template 4: E-commerce Checkout - 6 services with payment flow
const ecommerceCheckoutTopology: Topology = (() => {
  const gatewayId = uuidv4();
  const cartServiceId = uuidv4();
  const inventoryServiceId = uuidv4();
  const paymentServiceId = uuidv4();
  const notificationServiceId = uuidv4();
  const databaseId = uuidv4();
  return {
    id: uuidv4(),
    name: 'E-commerce Checkout',
    services: [
      createService(gatewayId, 'API Gateway', 'api-gateway', 50, 200),
      createService(cartServiceId, 'Cart Service', 'service', 250, 100),
      createService(inventoryServiceId, 'Inventory Service', 'service', 250, 300),
      createService(paymentServiceId, 'Payment Service', 'service', 450, 100, {
        latencyMs: { min: 100, max: 500 },
      }),
      createService(notificationServiceId, 'Notification Service', 'service', 450, 300),
      createService(databaseId, 'Order Database', 'database', 650, 200, {
        latencyMs: { min: 5, max: 30 },
      }),
    ],
    connections: [
      createConnection(uuidv4(), gatewayId, cartServiceId, 'http'),
      createConnection(uuidv4(), gatewayId, inventoryServiceId, 'http'),
      createConnection(uuidv4(), cartServiceId, paymentServiceId, 'http'),
      createConnection(uuidv4(), cartServiceId, databaseId, 'database'),
      createConnection(uuidv4(), paymentServiceId, notificationServiceId, 'http'),
      createConnection(uuidv4(), inventoryServiceId, databaseId, 'database'),
    ],
    entryPoint: gatewayId,
  };
})();

// Template 5: Async Processing - Queue-based communication
const asyncProcessingTopology: Topology = (() => {
  const gatewayId = uuidv4();
  const producerServiceId = uuidv4();
  const queueId = uuidv4();
  const workerServiceId = uuidv4();
  const databaseId = uuidv4();
  return {
    id: uuidv4(),
    name: 'Async Processing',
    services: [
      createService(gatewayId, 'API Gateway', 'api-gateway', 50, 150),
      createService(producerServiceId, 'Producer Service', 'service', 250, 150),
      createService(queueId, 'Message Queue', 'queue', 450, 150, {
        latencyMs: { min: 5, max: 20 },
      }),
      createService(workerServiceId, 'Worker Service', 'service', 650, 150),
      createService(databaseId, 'Database', 'database', 850, 150),
    ],
    connections: [
      createConnection(uuidv4(), gatewayId, producerServiceId, 'http'),
      createConnection(uuidv4(), producerServiceId, queueId, 'amqp', { async: true }),
      createConnection(uuidv4(), queueId, workerServiceId, 'amqp', { async: true }),
      createConnection(uuidv4(), workerServiceId, databaseId, 'database'),
    ],
    entryPoint: gatewayId,
  };
})();

// Template 6: Broken Trace - Missing context propagation (debug exercise)
const brokenTraceTopology: Topology = (() => {
  const gatewayId = uuidv4();
  const serviceAId = uuidv4();
  const serviceBId = uuidv4();
  const serviceCId = uuidv4();
  return {
    id: uuidv4(),
    name: 'Broken Trace (Debug Exercise)',
    services: [
      createService(gatewayId, 'API Gateway', 'api-gateway', 100, 150),
      createService(serviceAId, 'Service A', 'service', 300, 50),
      createService(serviceBId, 'Service B (Broken)', 'service', 300, 250, {
        errorRate: 0.5, // 50% error rate to simulate issues
      }),
      createService(serviceCId, 'Service C', 'service', 500, 150),
    ],
    connections: [
      createConnection(uuidv4(), gatewayId, serviceAId, 'http'),
      createConnection(uuidv4(), gatewayId, serviceBId, 'http'),
      createConnection(uuidv4(), serviceAId, serviceCId, 'http'),
      createConnection(uuidv4(), serviceBId, serviceCId, 'http'),
    ],
    entryPoint: gatewayId,
  };
})();

// Template 7: Retry Storm - Service failures with retries
const retryStormTopology: Topology = (() => {
  const gatewayId = uuidv4();
  const serviceId = uuidv4();
  const flakyServiceId = uuidv4();
  const databaseId = uuidv4();
  return {
    id: uuidv4(),
    name: 'Retry Storm',
    services: [
      createService(gatewayId, 'API Gateway', 'api-gateway', 100, 150),
      createService(serviceId, 'Main Service', 'service', 300, 150),
      createService(flakyServiceId, 'Flaky Service', 'service', 500, 50, {
        errorRate: 0.7, // 70% error rate
        latencyMs: { min: 50, max: 200 },
      }),
      createService(databaseId, 'Database', 'database', 500, 250),
    ],
    connections: [
      createConnection(uuidv4(), gatewayId, serviceId, 'http'),
      createConnection(uuidv4(), serviceId, flakyServiceId, 'http', { retries: 3 }),
      createConnection(uuidv4(), serviceId, databaseId, 'database'),
    ],
    entryPoint: gatewayId,
  };
})();

// Template 8: Microservices Mesh
const microservicesMeshTopology: Topology = (() => {
  const gatewayId = uuidv4();
  const authServiceId = uuidv4();
  const userServiceId = uuidv4();
  const productServiceId = uuidv4();
  const searchServiceId = uuidv4();
  const cacheId = uuidv4();
  const userDbId = uuidv4();
  const productDbId = uuidv4();
  return {
    id: uuidv4(),
    name: 'Microservices Mesh',
    services: [
      createService(gatewayId, 'API Gateway', 'api-gateway', 50, 200),
      createService(authServiceId, 'Auth Service', 'service', 200, 50),
      createService(userServiceId, 'User Service', 'service', 200, 200),
      createService(productServiceId, 'Product Service', 'service', 200, 350),
      createService(searchServiceId, 'Search Service', 'service', 400, 200),
      createService(cacheId, 'Redis Cache', 'database', 400, 50, {
        latencyMs: { min: 1, max: 5 },
      }),
      createService(userDbId, 'User DB', 'database', 400, 350),
      createService(productDbId, 'Product DB', 'database', 550, 350),
    ],
    connections: [
      createConnection(uuidv4(), gatewayId, authServiceId, 'http'),
      createConnection(uuidv4(), gatewayId, userServiceId, 'http'),
      createConnection(uuidv4(), gatewayId, productServiceId, 'http'),
      createConnection(uuidv4(), authServiceId, cacheId, 'database'),
      createConnection(uuidv4(), userServiceId, userDbId, 'database'),
      createConnection(uuidv4(), userServiceId, searchServiceId, 'grpc'),
      createConnection(uuidv4(), productServiceId, productDbId, 'database'),
      createConnection(uuidv4(), productServiceId, searchServiceId, 'grpc'),
      createConnection(uuidv4(), searchServiceId, cacheId, 'database'),
    ],
    entryPoint: gatewayId,
  };
})();

// All templates
export const TOPOLOGY_TEMPLATES: TopologyTemplate[] = [
  {
    id: 'hello-world',
    name: 'Hello World',
    description: 'Single service, one span - the simplest example',
    category: 'basic',
    topology: helloWorldTopology,
  },
  {
    id: 'client-server',
    name: 'Client-Server',
    description: 'Two services demonstrating basic context propagation',
    category: 'basic',
    topology: clientServerTopology,
  },
  {
    id: 'api-gateway',
    name: 'API Gateway Pattern',
    description: 'Gateway routing to multiple backend services',
    category: 'intermediate',
    topology: apiGatewayTopology,
  },
  {
    id: 'ecommerce-checkout',
    name: 'E-commerce Checkout',
    description: 'Complete payment flow with 6 services',
    category: 'intermediate',
    topology: ecommerceCheckoutTopology,
  },
  {
    id: 'async-processing',
    name: 'Async Processing',
    description: 'Message queue-based communication pattern',
    category: 'intermediate',
    topology: asyncProcessingTopology,
  },
  {
    id: 'broken-trace',
    name: 'Broken Trace',
    description: 'Debug exercise: find the trace propagation issue',
    category: 'advanced',
    topology: brokenTraceTopology,
  },
  {
    id: 'retry-storm',
    name: 'Retry Storm',
    description: 'Observe how retries affect trace complexity',
    category: 'advanced',
    topology: retryStormTopology,
  },
  {
    id: 'microservices-mesh',
    name: 'Microservices Mesh',
    description: 'Complex topology with multiple service interactions',
    category: 'advanced',
    topology: microservicesMeshTopology,
  },
];

export function getTemplateById(id: string): TopologyTemplate | undefined {
  return TOPOLOGY_TEMPLATES.find((t) => t.id === id);
}

export function getTemplatesByCategory(category: TopologyTemplate['category']): TopologyTemplate[] {
  return TOPOLOGY_TEMPLATES.filter((t) => t.category === category);
}

# Distributed Tracing Simulator

An interactive educational tool that visualizes how distributed traces propagate through microservices. Build service topologies, run simulations, and observe trace context (W3C Trace Context format) flowing between services in real-time.

![Distributed Tracing Simulator Screenshot](docs/images/screenshot.png)

## Features

- **Visual Topology Editor** – Drag-and-drop interface to design microservice architectures
- **Real-time Trace Simulation** – Watch requests propagate through your service graph
- **W3C Trace Context** – See `traceparent` headers and context propagation in action
- **OpenTelemetry-Compatible** – Span kinds, attributes, and IDs follow the OTel spec
- **Pre-built Templates** – 8 scenarios from "Hello World" to "Microservices Mesh"
- **Gantt-style Timeline** – Hierarchical span visualization with timing details
- **Span Inspector** – Detailed view of attributes, events, and trace context

## Tech Stack

| Category         | Technology                          |
| ---------------- | ----------------------------------- |
| Framework        | TanStack Start + React 19 + Vite    |
| State Management | Zustand (persisted to localStorage) |
| Graph Editor     | @xyflow/react (React Flow)          |
| Animations       | Framer Motion                       |
| UI Components    | Radix UI primitives                 |
| Styling          | Tailwind CSS v4                     |
| Routing          | TanStack Router (file-based)        |

## Getting Started

```bash
# Install dependencies
npm install

# Start development server (port 3000)
npm run dev

# Run tests
npm run test

# Production build
npm run build

# Preview production build
npm run preview
```

## Project Structure

```
src/
├── components/
│   ├── topology/      # React Flow editor, ServiceNode, configuration UI
│   ├── timeline/      # Gantt-style trace visualization
│   ├── inspector/     # Span details panel
│   ├── context/       # W3C trace context display
│   └── controls/      # Simulation controls
├── data/
│   └── templates.ts   # Pre-built topology scenarios
├── simulation/
│   └── SimulationEngine.ts  # Request propagation & span creation
├── stores/
│   ├── topologyStore.ts     # Service graph state
│   └── simulationStore.ts   # Simulation & span state
├── types/
│   ├── topology.ts    # Service, Connection interfaces
│   ├── trace.ts       # Span, TraceContext interfaces
│   └── simulation.ts  # Simulation state types
└── routes/            # TanStack Router file-based routes
```

## Core Concepts

### Service Types

Services can be configured as:

- `api-gateway` – Entry point for requests
- `service` – General microservice
- `database` – Data storage
- `queue` – Message queue
- `external` – Third-party service

Each service has configurable latency range, error rate, and timeout.

### Span Kinds

Following OpenTelemetry conventions:

- `CLIENT` – Outgoing request
- `SERVER` – Incoming request handler
- `INTERNAL` – Internal operation
- `PRODUCER` – Message producer
- `CONSUMER` – Message consumer

### Data Flow

```
TopologyStore (services/connections)
       ↓
SimulationEngine (processes requests, creates spans)
       ↓
SimulationStore (activeSpans, completedSpans, contextEvents)
       ↓
UI Components (TraceTimeline, SpanInspector, ContextPanel)
```

## License

ISC

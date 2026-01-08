# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

An interactive educational tool that visualizes how distributed traces propagate through microservices. Users can build service topologies, run simulations, and observe trace context (W3C Trace Context format) flowing between services in real-time.

## Commands

```bash
npm run dev      # Start dev server on port 3000
npm run build    # Production build (outputs to .output/)
npm run test     # Run tests with Vitest
npm run preview  # Preview production build
```

## Architecture

### Tech Stack
- **Framework**: TanStack Start with React 19 and Vite
- **State Management**: Zustand (persisted to localStorage)
- **Graph Editor**: @xyflow/react (React Flow)
- **Animations**: Framer Motion
- **UI Components**: Radix UI primitives
- **Styling**: Tailwind CSS v4
- **Routing**: TanStack Router (file-based in `src/routes/`)

### Core Data Flow

```
TopologyStore (services/connections)
       ↓
SimulationEngine (processes requests, creates spans)
       ↓
SimulationStore (activeSpans, completedSpans, contextEvents)
       ↓
UI Components (TraceTimeline, SpanInspector, ContextPanel)
```

### Key Directories

- `src/types/` - TypeScript interfaces for Topology (Service, Connection), Trace (Span, TraceContext), and Simulation state. Data models align with OpenTelemetry spec.
- `src/stores/` - Zustand stores. `topologyStore` manages the service graph, `simulationStore` manages simulation state and spans.
- `src/simulation/` - `SimulationEngine` handles request propagation logic, span creation with OTel-compatible IDs, and timing.
- `src/components/topology/` - React Flow-based editor (`TopologyEditor`), custom node types (`ServiceNode`), and configuration UI.
- `src/components/timeline/` - Gantt-style trace visualization with hierarchical span display.
- `src/components/inspector/` - Span details panel with attributes, events, and W3C trace context headers.
- `src/data/templates.ts` - Pre-built topology scenarios (8 templates from "Hello World" to "Microservices Mesh").

### Service Types
Services can be: `api-gateway`, `service`, `database`, `queue`, `external`. Each has configurable latency range, error rate, and timeout.

### Span Kinds
Following OpenTelemetry: `CLIENT`, `SERVER`, `INTERNAL`, `PRODUCER`, `CONSUMER`.

### Important Patterns

1. **Topology ↔ React Flow sync**: `TopologyEditor` converts between our `Service`/`Connection` models and React Flow's `Node`/`Edge` types.

2. **Simulation lifecycle**: `startSimulation()` creates root span → engine processes pending requests → creates child spans → ends spans when latency elapsed → simulation completes when no active spans remain.

3. **Context propagation**: Each request carries `TraceContext` (traceId, spanId, traceFlags). The `ContextPanel` displays these as W3C `traceparent` headers.

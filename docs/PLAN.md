# Distributed Tracing Simulator - Project Plan

An interactive educational tool that visualizes how traces propagate through microservices, helping developers understand distributed tracing concepts.

## Problem Statement

Distributed tracing is essential for modern observability, but the concepts are abstract and hard to grasp. Developers struggle to understand how trace context propagates, what spans represent, and how to interpret trace data. Existing documentation is dry and theoretical.

## Goals

- Make distributed tracing concepts tangible through interactive visualization
- Teach trace propagation, span relationships, and context passing
- Allow users to experiment with different architectures and failure scenarios
- Serve as a companion resource for conference talks and workshops

## Target Users

- Developers new to distributed tracing
- Teams adopting OpenTelemetry
- Conference attendees (workshop companion)
- Educators teaching observability concepts
- Engineers debugging trace propagation issues

## Core Features

### Phase 1: MVP - Interactive Visualization

1. **Service Topology Builder**
   - Drag-and-drop interface to create microservices
   - Connect services with arrows showing call relationships
   - Pre-built templates (e-commerce, payment flow, API gateway)

2. **Request Simulator**
   - Click to send a request through the system
   - Watch trace context propagate in real-time
   - Animated visualization of span creation

3. **Trace Timeline View**
   - Standard waterfall/Gantt view of spans
   - Show span relationships (parent/child)
   - Display trace context (traceId, spanId, parentSpanId)

4. **Span Inspector**
   - Click any span to see details
   - Show attributes, events, status
   - Explain each field's purpose

### Phase 2: Educational Deep-Dives

5. **Concept Tutorials**
   - Step-by-step lessons on tracing fundamentals
   - Interactive quizzes after each concept
   - Topics: spans, traces, context propagation, sampling, baggage

6. **Context Propagation Visualizer**
   - Show HTTP headers being passed between services
   - Visualize W3C Trace Context format
   - Compare different propagation formats (W3C, B3, Jaeger)

7. **Failure Scenarios**
   - Simulate service failures, timeouts, retries
   - Show how errors propagate through traces
   - Demonstrate orphaned spans and broken traces

8. **Sampling Simulator**
   - Visualize head-based vs tail-based sampling
   - Show what traces get dropped and why
   - Experiment with sampling rates

### Phase 3: Advanced Features

9. **Code Generation**
   - Generate OTel instrumentation code for the topology
   - Support multiple languages (JS, Python, Go, Java)
   - Copy-paste ready examples

10. **Real Trace Import**
    - Import OTLP JSON traces
    - Visualize real production traces
    - Compare with simulated expectations

11. **Challenge Mode**
    - Debugging challenges: "Find the broken trace"
    - Optimization challenges: "Reduce trace cardinality"
    - Timed challenges with leaderboard

12. **Embeddable Widget**
    - Embed simulations in blog posts/docs
    - Configurable scenarios
    - Used for documentation and tutorials

## Technical Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Web Application                          │
│                     (Single Page App)                        │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────────────────────┐  │
│  │  Topology       │  │  Visualization Engine           │  │
│  │  Editor         │  │  - Service graph (React Flow)   │  │
│  │  - Drag/drop    │  │  - Trace timeline (custom)      │  │
│  │  - Templates    │  │  - Animations (Framer Motion)   │  │
│  │  - Connections  │  │  - Span details panel           │  │
│  └─────────────────┘  └─────────────────────────────────┘  │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────┐    │
│  │              Simulation Engine                       │    │
│  │  - Request propagation logic                        │    │
│  │  - Span generation                                  │    │
│  │  - Context passing rules                            │    │
│  │  - Failure injection                                │    │
│  │  - Timing simulation                                │    │
│  └─────────────────────────────────────────────────────┘    │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────┐    │
│  │              State Management (Zustand)              │    │
│  │  - Topology state                                   │    │
│  │  - Simulation state                                 │    │
│  │  - Tutorial progress                                │    │
│  │  - User preferences                                 │    │
│  └─────────────────────────────────────────────────────┘    │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────┐    │
│  │              Persistence Layer                       │    │
│  │  - LocalStorage (topologies, progress)              │    │
│  │  - URL state (shareable configurations)             │    │
│  │  - Optional: Supabase for accounts                  │    │
│  └─────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

## Tech Stack

- **Framework**: Next.js 14 (static export possible)
- **Language**: TypeScript
- **UI Components**: Radix UI primitives
- **Styling**: Tailwind CSS
- **Graph Visualization**: React Flow (topology editor)
- **Timeline Visualization**: Custom React components
- **Animations**: Framer Motion
- **State Management**: Zustand
- **Persistence**: LocalStorage + URL state
- **Hosting**: Vercel (or static hosting anywhere)

## Data Model

### Topology Model

```typescript
interface Service {
  id: string;
  name: string;
  type: 'api-gateway' | 'service' | 'database' | 'queue' | 'external';
  position: { x: number; y: number };
  config: {
    latencyMs: { min: number; max: number };
    errorRate: number;  // 0-1
    timeout: number;
  };
}

interface Connection {
  id: string;
  sourceId: string;
  targetId: string;
  protocol: 'http' | 'grpc' | 'amqp' | 'database';
  config: {
    retries: number;
    async: boolean;
  };
}

interface Topology {
  id: string;
  name: string;
  services: Service[];
  connections: Connection[];
  entryPoint: string;  // service id that receives initial request
}
```

### Trace Model (OpenTelemetry-aligned)

```typescript
interface Span {
  traceId: string;
  spanId: string;
  parentSpanId: string | null;
  name: string;
  kind: 'CLIENT' | 'SERVER' | 'INTERNAL' | 'PRODUCER' | 'CONSUMER';
  startTime: number;
  endTime: number;
  status: { code: 'OK' | 'ERROR'; message?: string };
  attributes: Record<string, string | number | boolean>;
  events: SpanEvent[];
  serviceId: string;  // links back to topology
}

interface SpanEvent {
  name: string;
  timestamp: number;
  attributes: Record<string, string | number | boolean>;
}

interface Trace {
  traceId: string;
  spans: Span[];
  rootSpan: string;  // spanId of root
}

interface TraceContext {
  traceId: string;
  spanId: string;
  traceFlags: number;
  traceState: string;
}
```

### Simulation State

```typescript
interface SimulationState {
  status: 'idle' | 'running' | 'paused' | 'complete';
  currentTime: number;  // simulation time in ms
  speed: number;  // playback speed multiplier
  activeSpans: Map<string, Span>;
  completedSpans: Span[];
  pendingRequests: Request[];
  contextPropagation: ContextPropagationEvent[];
}

interface ContextPropagationEvent {
  timestamp: number;
  fromService: string;
  toService: string;
  headers: Record<string, string>;
  traceContext: TraceContext;
}
```

## UI Components

### 1. Topology Canvas
- React Flow-based graph editor
- Custom node types for different service types
- Animated edges showing request flow
- Minimap for large topologies

### 2. Trace Timeline
- Horizontal Gantt-style chart
- Spans grouped by service
- Color-coded by status (success/error)
- Zoom and pan controls
- Hover for details, click to select

### 3. Context Panel
- Shows current trace context headers
- Formats: W3C, B3, Jaeger
- Live updates during simulation
- Copy button for headers

### 4. Span Details
- Full span information
- Attributes table
- Events timeline
- Parent/child navigation

### 5. Control Panel
- Play/pause/step controls
- Speed adjustment
- Reset button
- Scenario selector

## Educational Content Structure

### Module 1: Tracing Basics
1. What is a trace?
2. What is a span?
3. Trace and span IDs
4. Parent-child relationships
5. Quiz: Identify span relationships

### Module 2: Context Propagation
1. Why context must propagate
2. HTTP header injection
3. W3C Trace Context format
4. What happens when context is lost
5. Exercise: Fix a broken trace

### Module 3: Span Attributes & Events
1. Standard vs custom attributes
2. Semantic conventions
3. Span events vs logs
4. Exercise: Add meaningful attributes

### Module 4: Sampling
1. Why sampling is necessary
2. Head-based sampling
3. Tail-based sampling
4. Sampling decisions
5. Exercise: Configure sampling

### Module 5: Real-World Patterns
1. API Gateway pattern
2. Async message queues
3. Database calls
4. External service calls
5. Exercise: Build a realistic topology

## Implementation Steps

### Step 1: Project Setup
- Initialize Next.js with TypeScript
- Set up Tailwind and Radix UI
- Configure React Flow
- Create basic layout structure

### Step 2: Topology Editor
- Implement service node components
- Add drag-and-drop functionality
- Create connection drawing
- Build service configuration panel
- Add template topologies

### Step 3: Simulation Engine
- Implement request propagation logic
- Generate spans with proper IDs
- Handle timing and delays
- Support failure injection
- Create simulation controls

### Step 4: Trace Visualization
- Build timeline component
- Implement span rendering
- Add selection and hover states
- Create span details panel
- Add zoom/pan controls

### Step 5: Context Propagation Viz
- Show headers panel
- Animate context passing
- Support multiple formats
- Highlight active propagation

### Step 6: Animations
- Animate requests moving through topology
- Span creation animations
- Error state animations
- Timeline playback sync

### Step 7: Educational Content
- Write tutorial content
- Build lesson components
- Implement progress tracking
- Create quiz system

### Step 8: Polish & Share
- Add URL state for sharing
- Create embeddable mode
- Write documentation
- Create demo scenarios
- Record demo video

## Pre-built Scenarios

1. **Hello World** - Single service, one span
2. **Client-Server** - Two services, basic propagation
3. **API Gateway** - Gateway + 3 backend services
4. **E-commerce Checkout** - 6 services, payment flow
5. **Async Processing** - Queue-based communication
6. **Broken Trace** - Missing context propagation (debug exercise)
7. **Retry Storm** - Service failures with retries
8. **Sampling Demo** - High-traffic with sampling

## Success Metrics

- Users complete at least 3 tutorial modules on average
- Time to understand basic concepts reduced (qualitative feedback)
- Used in at least 2 conference workshops
- 50+ unique topologies created and shared
- Positive feedback from OTel community

## Risks & Mitigations

| Risk | Mitigation |
|------|------------|
| Complex UI overwhelms beginners | Progressive disclosure, guided tutorials |
| Simulation doesn't match reality | Align closely with OTel spec, note simplifications |
| Performance with large topologies | Virtualization, limit node count, optimize renders |
| Maintenance of educational content | Keep content evergreen, version alongside OTel |

## Inspiration & References

- **Jaeger UI** - Trace timeline visualization
- **Excalidraw** - Topology editor UX
- **Algorithm visualizers** (VisuAlgo, etc.) - Educational approach
- **React Flow examples** - Graph editor patterns
- **OTel documentation** - Accurate terminology

## Future Ideas

- Multiplayer mode (collaborative debugging)
- VR/AR trace visualization
- Integration with actual OTel collectors
- Mobile app version
- Certification program with badges
- Community-created scenarios marketplace


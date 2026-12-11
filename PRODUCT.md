# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Distributed engineering program teams across four active roles:
- **Release Train Engineer (RTE)** — Elena Vance: PI orchestration, dependency escalation, and critical path governance.
- **Engineering Manager** — Marcus Chen: cross-timezone capacity balancing, team load saturation, and risk ownership.
- **Tech Lead** — Priya Nair: API contracts, blocker resolution, and blast-radius triage.
- **VP / Executive** — Devon Brooks: portfolio health index, SLA compliance, and bottleneck telemetry.

## Product Purpose

NexusGrid is an enterprise Distributed Multi-Team Agile Dependency & Risk Tracker for planning and governing Program Increments (PI-2026-Q4) across 6 globally distributed engineering teams spanning US-West, US-East, UK, EU, and APAC. Success means teams immediately spot blocked items, critical-path chains, capacity overloads, and cross-timezone handoff bottlenecks without fighting cramped tables or cluttered SaaS chrome.

## Positioning

Combines live critical-path calculation (CPM with earliest/latest start & finish, zero-slack detection, and cross-timezone handoff lag), cycle-enforced dependency graphing with downstream blast-radius computation, a 5×5 ROAM risk matrix, and real-time SSE audit synchronization in a single interactive workspace.

## Operating Context

- Desktop-first working application (`1280px`–`1440px+`) with responsive fallback for smaller viewports, used continuously during PI planning, daily standups, dependency triage, and executive reviews.
- Supports both Light and Dark workspace themes (`nexusgrid-theme` persistence).
- Live Server-Sent Events (`/api/events`) broadcast real-time mutations and toast notifications across connected sessions.

## Capabilities and Constraints

- **Preserve all existing core functionality and backend API contracts (`/api/*`) untouched**:
  - **Program Board**: 6 team swimlanes × 5 sprint columns, HTML5 drag-and-drop card rescheduling across sprints/teams, inline status updates (`BACKLOG`, `IN_PROGRESS`, `IN_REVIEW`, `BLOCKED`, `DONE`), Critical Path (`CP`) indicators, dependency counts linking directly to Blast Radius, team capacity saturation bars, and New Work Item modal.
  - **Dependency Graph**: Interactive SVG DAG showing sprint columns, team swimlanes, directional dependency edges (`HEALTHY`, `AT_RISK`, `BREACHED`, `RESOLVED`), Critical Path toggle, Show Resolved toggle, click-to-inspect Blast Radius banner & node highlighting, Link Dependency modal with automatic cycle detection (`409 Conflict`), and active cross-team dependency register table with inline status editing and deletion.
  - **ROAM Risks**: Interactive 5×5 Probability × Impact matrix with cell filtering, ROAM category filters (`ALL`, `OPEN_ESCALATED`, `OWNED`, `MITIGATED`, `ACCEPTED`, `RESOLVED`), inline ROAM status updates, risk deletion, and Log Enterprise Risk modal.
  - **Executive Telemetry**: Program Health Index (0–100), SLA breach & at-risk counts, Critical Path duration & zero-slack node count, average timezone handoff lag, team capacity saturation bars, cross-team bottleneck leaderboard, and distributed timezone offset reference.
  - **Global Controls**: Role switcher (auto-switching Executive to Telemetry), Team Scope filter, Audit Feed slide-over drawer with live log count, Reset Demo action, Light/Dark mode switcher, and real-time toast alerts.
- Frontend stack: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, plus GSAP for fluid motion.
- All UI changes must keep the interface minimal, spacious, uncluttered, highly interactive, and free of generic AI-generated SaaS box-in-box clutter.

## Brand Commitments

- Name: **NexusGrid** (PI-2026-Q4).
- Dual Light and Dark theme support is required.

## Evidence on Hand

- Live SQLite-backed Express 5 API (`server/src/`) seeded with 6 distributed teams, 5 sprints, work items, dependencies, risks, and audit logs.
- Existing backend tests (`npm --prefix server test`) and build pipeline (`npm run build`).

## Product Principles

1. **Clarity over chrome**: Every container, divider, and badge must earn its space; eliminate cramped box-in-box nesting and repetitive KPI clutter.
2. **Spatial & interactive legibility**: Dependencies, timezone offsets, critical paths, and risk heatmaps are spatial relationships — make them effortless to scan and manipulate.
3. **Purposeful, fluid motion**: Motion guides attention across state changes, view switches, drawers, and data updates without slowing down daily triage.
4. **Honest precision**: Preserve every real figure, SLA metric, team color, and workflow affordance with crisp hierarchy.

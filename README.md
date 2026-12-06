# NexusGrid — Distributed Multi-Team Agile Dependency & Risk Tracker

An enterprise full-stack application for managing cross-team dependencies, critical paths, ROAM risks, and distributed timezone handoff bottlenecks across Agile Release Trains (ARTs).

## Tech Stack
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js (v24), Express 5, TypeScript, Zod, Server-Sent Events (SSE)
- **Database**: SQLite (via Node 24 built-in `node:sqlite`)
- **Testing**: Vitest

## Core Capabilities
1. **Multi-Team PI / Sprint Program Board**: Drag-and-drop work items across sprints, monitor team capacity saturation, and spot blocked items or Critical Path (`CP`) work.
2. **Interactive Dependency Graph & Critical Path Engine**:
   - **Cycle Detection**: Prevents circular cross-team dependencies (`409 Conflict`).
   - **Critical Path Method (CPM)**: Computes earliest/latest start & finish, slack, and total critical path hours including cross-timezone handoff lag.
   - **Blast Radius Analysis**: Click any node to compute all downstream impacted work items, teams, and story points at risk.
3. **ROAM Risk Register & 5×5 Heatmap**: Interactive Probability × Impact matrix with `OPEN_ESCALATED`, `OWNED`, `MITIGATED`, `ACCEPTED`, and `RESOLVED` workflows.
4. **Executive Telemetry & Bottleneck Analytics**: Program Health Index (0–100), SLA breach tracking, team capacity saturation bars, and cross-team bottleneck leaderboard.
5. **Role-Based Views & Live Audit Log**: Role switcher (`RTE`, `ENG_MANAGER`, `TECH_LEAD`, `EXECUTIVE`) with real-time SSE notifications and an audit drawer.

## Running Locally
```bash
npm run dev
```
- Web UI: `http://localhost:5173`
- API Server: `http://localhost:4000`

## Running Tests & Build
```bash
npm --prefix server test
npm run build
```

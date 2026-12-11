---
version: 1
slug: "client-src-app-tsx"
primary_target: "client/src/App.tsx"
related_targets: []
---

# Surface Brief — NexusGrid Workspace (`client/src/App.tsx`)

- **Scope & Mode**: Primary multi-view enterprise workspace (`Operate` mode).
- **Audience & Job**: RTE, Engineering Manager, Tech Lead, and VP/Executive triaging PI-2026-Q4 sprint capacity, cross-team dependencies, critical paths, ROAM risks, and executive health telemetry across 6 global timezone teams.
- **Constraints**: Preserve 100% of existing core functionality, API endpoints, SSE sync, role switching, Light/Dark themes, and interactive workflows.

## Direction contract

- **THESIS**: NexusGrid is re-architected around the **Live Gate Board & Pass** visual system — replacing cramped, generic SaaS rounded boxes with high-contrast mineral chalk / obsidian gate-board clarity, perforated segmented summary strips, and persistent alert states for blocked or changed items.
- **OWN-WORLD**: Light mode grounds on warm mineral paper (`#F2F0EB`), crisp white work sheets (`#FFFFFF`), structural hairlines (`#D8D5CD`), deep charcoal ink (`#0B0D10`), and committed dark command bar (`#0B0D10`), paired with Signal Gold (`#FFD400` / `#EAB308`) for live gate changes and Critical Crimson (`#DC2626`) / Emerald (`#059669`) for SLA/health states. Dark mode mirrors the nocturnal departure board (`#0B0D10` ground, `#13161C` elevated panels, `#232833` 1px seams, `#F3F4F6` chalk ink, and glowing `#FFD400` active gate pills). Typography pairs `Archivo` (tight tracking, clear weight hierarchy) with `JetBrains Mono` (`tabular-nums`) for item keys, story points, dates, and UTC offsets.
- **STORY**: An engineering leader opens NexusGrid and immediately reads PI health on the segmented pass header, spots active bottlenecks lit in amber/crimson without box clutter, drags items seamlessly across sprints, clicks any node to dim noise and illuminate its downstream blast radius, triages risks on a clean 5×5 matrix, and reviews live SSE audit activity in a fluid slide-over drawer.
- **FIRST VIEWPORT**: Top committed `#0B0D10` command header (`56px`) holding brand mark, 4 view tabs with a GSAP sliding indicator, live SSE sync beacon, Role & Team filters, Light/Dark toggle, Audit drawer trigger, and Reset Demo; directly beneath, a full-width segmented pass KPI strip divided by dashed/hairline seams with animated `countUp` figures; below that, the spacious 6-team × 5-sprint Program Board matrix with generous cell padding and clear drag-and-drop affordances.
- **FORM**: Live Gate Board & Pass (`vernacular-ephemera-boarding-pass-and-gate-board`), chosen in Bolder round 1 (`seed:e2b0db99c564ab7b`).
- **FINISH**: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

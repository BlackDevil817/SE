---
name: "NexusGrid"
description: "Enterprise distributed agile dependency, critical-path, and ROAM risk workspace styled as a Warm Mineral Paper & Charcoal Obsidian Live Gate Board."
world: "vernacular-ephemera-boarding-pass-and-gate-board"
colors:
  signal-gate-gold: "#ffd400"
  signal-gold-hover: "#f5c400"
  electric-sky: "#38bdf8"
  cobalt-blue: "#1d4ed8"
  dark-ground-obsidian: "#0b0d10"
  dark-surface-panel: "#13161c"
  dark-surface-sub: "#181c24"
  dark-surface-hover: "#1e232e"
  dark-header-void: "#07090b"
  dark-header-seam: "#1e232d"
  dark-ink-chalk: "#f4f6fb"
  dark-ink-muted: "#9aa4b5"
  dark-ink-subtle: "#8892a4"
  dark-hairline: "#232833"
  dark-hairline-strong: "#32394a"
  dark-critical-rose: "#fb7185"
  dark-warning-gold: "#fbbf24"
  dark-healthy-mint: "#34d399"
  dark-review-teal: "#2dd4bf"
  ground-mineral-paper: "#f2f0eb"
  surface-sheet: "#ffffff"
  surface-recessed: "#f7f5f0"
  surface-hover: "#eae6dd"
  header-obsidian: "#0b0d10"
  header-obsidian-hover: "#1c2230"
  header-seam: "#1e232d"
  header-control-bg: "#121620"
  header-control-border: "#232a3b"
  header-reset-border: "#2d3548"
  header-reset-icon: "#d1d5db"
  ink-charcoal: "#0b0d10"
  ink-slate: "#4b515c"
  ink-graphite: "#575e6b"
  hairline-paper: "#d8d5cd"
  hairline-perforation: "#bfbab0"
  critical-vermilion: "#d92d20"
  warning-amber: "#b45309"
  healthy-emerald: "#047857"
  review-teal: "#0d9488"
typography:
  hero:
    fontFamily: "Archivo, system-ui, -apple-system, sans-serif"
    fontSize: "clamp(2.375rem, 4vw, 3.875rem)"
    fontWeight: 600
    lineHeight: 0.98
    letterSpacing: "-0.035em"
  display:
    fontFamily: "Archivo, system-ui, -apple-system, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.33
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Archivo, system-ui, -apple-system, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Archivo, system-ui, -apple-system, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "Archivo, system-ui, -apple-system, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.5
  metric:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.025em"
    fontFeature: '"tnum"'
  label:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.625rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.1em"
    fontFeature: '"tnum"'
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.6875rem"
    fontWeight: 600
    lineHeight: 1.4
    fontFeature: '"tnum"'
rounded:
  xs: "3px"
  sm: "4px"
  md: "5px"
  lg: "6px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  2xl: "24px"
  3xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.header-obsidian}"
    textColor: "{colors.surface-sheet}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  button-primary-hover:
    backgroundColor: "{colors.header-obsidian-hover}"
    textColor: "{colors.surface-sheet}"
  button-primary-dark:
    backgroundColor: "{colors.signal-gate-gold}"
    textColor: "{colors.header-obsidian}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  button-secondary:
    backgroundColor: "{colors.surface-sheet}"
    textColor: "{colors.ink-charcoal}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "8px 16px"
  nav-tab:
    backgroundColor: "transparent"
    textColor: "{colors.dark-ink-subtle}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "8px 10px"
  nav-tab-active:
    backgroundColor: "transparent"
    textColor: "{colors.surface-sheet}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "8px 10px"
  pass-strip:
    backgroundColor: "{colors.dark-surface-panel}"
    textColor: "{colors.dark-ink-chalk}"
    rounded: "{rounded.lg}"
    padding: "16px 20px"
  ticket-card:
    backgroundColor: "{colors.dark-surface-panel}"
    textColor: "{colors.dark-ink-chalk}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "12px"
  ticket-card-alert:
    backgroundColor: "{colors.dark-surface-sub}"
    textColor: "{colors.dark-ink-chalk}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "12px"
  input-field:
    backgroundColor: "{colors.dark-surface-sub}"
    textColor: "{colors.dark-ink-chalk}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "8px 12px"
  badge-signal:
    backgroundColor: "{colors.signal-gate-gold}"
    textColor: "{colors.header-obsidian}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
    padding: "2px 6px"
  badge-status:
    backgroundColor: "transparent"
    textColor: "{colors.dark-ink-muted}"
    typography: "{typography.label}"
    rounded: "0px"
    padding: "0px"
---

# Design System: NexusGrid

## Overview

**Creative North Star: "Live Gate Board & Pass"**

NexusGrid is an enterprise planning and dependency-governance workspace built around the precision of an airport gate departure board and a perforated boarding pass, rendered across a **Charcoal Obsidian** (`#0b0d10` ground, `#13161c` panels, `#181c24` recessed corridors) dark default and a **Warm Mineral Paper** (`#f2f0eb` ground, `#ffffff` sheets, `#f7f5f0` sub-surfaces) light theme. Both themes anchor beneath a solid committed nocturnal command bar (`#07090b` dark / `#0b0d10` light) over a `24px × 24px` architectural dot grid (`--ng-grid-dot`).

Information organizes along `1px` structural hairlines (`#232833` / `#d8d5cd`), dashed perforation seams (`#32394a` / `#bfbab0`), and machined `5px`-radius draggable ticket cards rather than resting drop shadows. **Signal Gate Gold** (`#ffd400`) cuts across both themes as the primary spotlight (`rgba(255, 212, 0, 0.12)` light / `0.08` dark), hero display underline accent, active sprint header top-border (`Sprint 24.3 NOW`), critical-path (`CP`) badges, sliding command-bar indicator, grip hover accent, and dark-mode `MagneticButton` CTAs—paired with **Cobalt Blue / Electric Sky** (`#1d4ed8` light / `#38bdf8` dark) for interactive telemetry links, blast-radius cascades, and hover card borders.

On the Program Board, a collapsible **`HeroStage`** opens directly with bold `38px`–`62px` GPU-masked display typography (`global release trains.` underlined in `4px` Signal Gate Gold), a concise PI summary, primary/secondary actions alongside a compact `Minimize` trigger, an interactive `400×400` Live Meridian Constellation SVG, and a seamless corridor marquee ticker—with zero redundant kicker pills or duplicated KPI strips. Every view uses GPU-only GSAP choreography (`maskedHeadingReveal`, `attachGpuSpotlight` child orbs via `translate3d`, `Flip` filter glides, `attachMagnetic`, SVG draw-in, and radial gauge sweeps) gated cleanly behind `prefersReducedMotion()` and `finePointer()`.

**Key Characteristics:**
- Charcoal Obsidian (`#0b0d10` / `#13161c` / `#181c24`) default dark canvas paired with Warm Mineral Paper (`#f2f0eb` / `#ffffff` / `#f7f5f0`) light sheets over a `24px` dot-grid ground.
- Solid committed nocturnal command header (`#07090b` / `#0b0d10`) with a GSAP-animated `2px` Signal Gate Gold (`#ffd400`) tab underline, `Hero` stage toggle, `#d1d5db` `Reset Demo` trigger, and live SSE sync beacon.
- Clean `HeroStage` pairing `38px`–`62px` display lines (`4px` `#ffd400` underline accent on line 3) with an interactive `400×400` Live Meridian Constellation SVG and GPU `corridorMarquee` ticker.
- Signal Gate Gold (`#ffd400`) spotlight/accent paired with Cobalt Blue / Electric Sky (`#1d4ed8` / `#38bdf8`) and four calibrated operational statuses (`#d92d20`/`#fb7185`, `#b45309`/`#fbbf24`, `#047857`/`#34d399`, `#0d9488`/`#2dd4bf`).
- Self-hosted variable `Archivo` (`400–700`) headings paired with `JetBrains Mono` (`tabular-nums`) for KPI numerals, item keys, story points, UTC offsets, and micro-labels.
- GPU-only GSAP primitive layer (`maskedHeadingReveal`, `attachGpuSpotlight`, `Flip`, `attachMagnetic`, `moveTabIndicator`, `animateNumericValue`, `flashGateAlert`) with `prefers-reduced-motion` fallbacks.

## Colors

The palette balances Charcoal Obsidian and Warm Mineral Paper neutrals with high-visibility Signal Gate Gold (`#ffd400`), Cobalt Blue / Electric Sky telemetry accents, and four calibrated operational status hues.

### Primary
- **Signal Gate Gold** (`#ffd400`): GPU-only `360px` `--ng-spotlight` cursor orb (`rgba(255, 212, 0, 0.12)` light / `rgba(255, 212, 0, 0.08)` dark), `HeroStage` `<h1>` line-3 text (dark mode) and `4px` underline accent (both themes), brand `NG` monogram, active `Sprint 24.3 NOW` `2px` top-border rule and `NOW`/`CP`/`SLA` pills, sliding command-bar tab indicator, dark-mode primary `MagneticButton` CTAs, active mobile tabs, active `Hero` header toggle, ticket grip hover accent, focus outlines (`2px`), caret color, `35%` selection tint, and transient `flashGateAlert` pulses.
- **Signal Gold Hover** (`#f5c400`): Hover fill for primary Signal Gate Gold buttons in dark mode.

### Secondary
- **Cobalt Blue / Electric Sky** (`#1d4ed8` light / `#38bdf8` dark): `IN_PROGRESS` status tokens, average handoff lag telemetry, blast-radius impacted nodes and edges, active ROAM axis highlights, ticket card hover borders, and command-bar focus borders.
- **Critical Vermilion / Rose** (`#d92d20` light / `#fb7185` dark): Blocked item counters, overloaded (`>100%`) capacity readouts, `.hatch-overload` diagonal danger stripes, breached dependency edges and orbital chords (`#f43f5e` in SVG), solid `BLOCKED` pills, blocked ticket card framing, and high-score ROAM badges.
- **Warning Amber / Gold** (`#b45309` light / `#fbbf24` dark): SLA breach metrics on the Board strip, `85%–100%` load warnings, `AT_RISK` dependency edges (`#f59e0b`), and `OWNED` ROAM badges.
- **Healthy Emerald / Mint** (`#047857` light / `#34d399` dark): Healthy program index (`>= 75`), `DONE` status tokens, `HEALTHY` dependency edges (`#10b981`), and normal-range load bars.
- **In-Review Teal** (`#0d9488` light / `#2dd4bf` dark): `IN_REVIEW` flat status underline tokens on the Program Board.

### Neutral
- **Dark Ground Obsidian / Ground Mineral Paper** (`#0b0d10` dark / `#f2f0eb` light): Root viewport canvas carrying the `24px` radial `--ng-grid-dot` matrix, plus recessed inactive sprint cells (`45%` opacity).
- **Dark Surface Panel / Surface Sheet** (`#13161c` dark / `#ffffff` light): `HeroStage` canvas, primary pass strips, schedule matrices, desktop ticket cards, SVG DAG canvas, ROAM heatmap/register, telemetry panels, modals, and `AuditFeedDrawer`.
- **Dark Surface Sub / Surface Recessed** (`#181c24` dark / `#f7f5f0` light): `HeroStage` constellation panel and marquee bar, swimlane headers, table headers, hover readout bars, modal form inputs, and meridian track background.
- **Dark Surface Hover / Surface Hover** (`#1e232e` dark / `#eae6dd` light): Subtle surface hover state across controls and table rows.
- **Dark Header Void / Header Obsidian** (`#07090b` dark / `#0b0d10` light): Sticky top command bar, light-mode primary CTA buttons (`#1c2230` hover), and audit drawer header.
- **Dark Header Seam / Header Seam** (`#1e232d`): `1px` bottom border separating the sticky command header from the workspace canvas.
- **Header Control Surface** (`#121620` fill / `#232a3b` border; `#2d3548` border and `#d1d5db` icon on `Reset Demo`): Recessed dark Role, Team Scope, Theme Switcher, `Hero` toggle, `Audit`, and `Reset Demo` triggers inside the command bar.
- **Dark Ink Chalk / Ink Charcoal** (`#f4f6fb` dark / `#0b0d10` light): Primary headings, `HeroStage` line-3 text in light mode, ticket keys, active readout text, and primary metrics.
- **Dark Ink Muted / Ink Slate** (`#9aa4b5` dark / `#4b515c` light): Subtitles, table headers, form labels, resting `GripVertical` handles (`80%` opacity), and secondary metadata.
- **Dark Ink Subtle / Ink Graphite** (`#8892a4` dark / `#575e6b` light): UTC axis ticks, timestamps, inactive header tabs, and secondary icons.
- **Dark Hairline / Hairline Paper** (`#232833` dark / `#d8d5cd` light): Standard `1px` structural borders, grid cell dividers, internal card footers, and capacity track backgrounds.
- **Dark Hairline Strong / Hairline Perforation** (`#32394a` dark / `#bfbab0` light): Dashed `.pass-seam` dividers, default ticket card borders (`80%` opacity), modal borders, input strokes, and SVG node strokes.

### Named Rules
**The Signal Gold Scarcity Rule.** Reserve Signal Gate Gold (`#ffd400`) exclusively for the GPU pointer spotlight, `HeroStage` headline underline, brand monogram, active `Sprint 24.3 NOW` `2px` top-border rule, `NOW`/`CP`/`SLA` pills, active dark-mode CTAs, focus rings, and transient gate-update highlights—never use it as a large container background.

**The Persistent Gate Alert Rule.** Blocked tickets and breached SLAs retain continuous crimson/rose surface tints and borders at rest; Signal Gold flashes are strictly transient (`0.75s`) to announce a live move or state change.

## Typography

**Display Font:** Archivo (fallback: `system-ui, -apple-system, sans-serif`)
**Body Font:** Archivo (fallback: `system-ui, -apple-system, sans-serif`)
**Label/Mono Font:** JetBrains Mono (fallback: `ui-monospace, SFMono-Regular, monospace`, `font-variant-numeric: tabular-nums`)

**Character:** Self-hosted variable `Archivo` (`400–700`) anchors the editorial `HeroStage` headline and workspace view titles with tight tracking and GPU clip-path entrances (`maskedHeadingReveal`), while `JetBrains Mono` (`tabular-nums`) locks every KPI figure, key, story point, date range, and UTC offset into rigid columns.

### Hierarchy
- **Hero Display** (`600`, `clamp(2.375rem, 4vw, 3.875rem)` / `38px`–`62px`, `line-height: 0.98`, `letter-spacing: -0.035em`): `HeroStage` 3-line opening headline (`Orchestrate every / critical path across / global release trains.`), with line 3 carrying `underline decoration-[#FFD400] decoration-4 underline-offset-8`.
- **Display** (`600`, `22px`–`24px` / `1.375rem`–`1.5rem`, `line-height: 1.33`, `letter-spacing: -0.025em`): Primary view headings animated via GPU-only `SplitHeading` (`PI-2026-Q4 Program Schedule`, `Cross-Team Dependency Network`, `ROAM Risk Register & Matrix`, `Executive Telemetry & Bottlenecks`).
- **Metric** (`600`, `30px` / `1.875rem`, `line-height: 1.2`, `letter-spacing: -0.025em`, `JetBrains Mono`, `tabular-nums`): Segmented pass KPI figures driven by `CountUpNumber` (`animateNumericValue`).
- **Headline** (`600`, `16px` / `1rem`, `line-height: 1.5`, `letter-spacing: -0.01em`): Modal dialog headings (`Create Distributed Work Item`, `Link Cross-Team Dependency`, `Log Enterprise ROAM Risk`).
- **Title** (`600`, `13px`–`14px` / `0.8125rem`–`0.875rem`, `line-height: 1.4`): Section panel headers, swimlane team names, audit drawer header, and ROAM risk titles.
- **Body** (`400`–`500`, `12px`–`12.5px` / `0.75rem`, `line-height: 1.5`; `14px`–`15px` in Hero lead with `54ch` max width, `70ch` max width on risk descriptions): Work item titles, helper subtitles, table notes, and audit summaries (`14px` / `0.875rem` inside modal text inputs).
- **Label** (`600`–`700`, `10px` / `0.625rem`, `line-height: 1.2`, `letter-spacing: 0.1em`, `uppercase`, `JetBrains Mono`): Segmented pass cell titles, matrix corridor headers, marquee metadata, and uppercase form field labels (`11px` `tracking-wider`).
- **Mono** (`500`–`700`, `11px` / `0.6875rem`, `line-height: 1.4`, `JetBrains Mono` with `tabular-nums`): Work item keys (`CORE-101`), story point badges (`5pt`), sprint date ranges, load percentages, UTC offsets, and status `<select>` controls.

### Named Rules
**The Tabular Telemetry Rule.** Every KPI metric, key, story point, percentage, hour readout, date, and uppercase micro-label uses `JetBrains Mono` with `tabular-nums` so numbers never shift width during `CountUpNumber` animations or SSE sync updates.

## Layout

The workspace uses a full-bleed sticky command header (`1px` bottom border, `max-w-[1560px]` inner container, `16px` mobile / `24px` tablet+ horizontal padding, `8px` vertical padding) above an optional collapsible full-bleed `HeroStage` (shown on `Program Board` when expanded) and a centered `1560px` main canvas (`px-4 py-6 sm:px-6 lg:px-8`) with `24px` (`space-y-6`) vertical rhythm between view sections.

- **Hero Stage (`HeroStage`):** Full-bleed `--ng-surface` band (`border-b`) containing a `SpotlightPanel` (`enableSpotlight`, `max-w-[1560px]`, `pt-8 pb-6 lg:pt-12 lg:pb-8`) split into an asymmetric 2-column grid (`lg:grid-cols-[1.2fr_0.9fr]`, `gap-8 lg:gap-12`) pairing the editorial headline, `54ch` summary, and action row (`Enter Program Board`, `Inspect Dependency Graph`, `Minimize`) with a `6px`-radius orbital constellation container (`400×400` SVG capped at `360px` width), anchored by a full-width `.marquee-wrap` corridor ticker (`py-2`) along the bottom edge.
- **Segmented Pass Telemetry Strips:** Full-width 4-column `SpotlightPanel` (`enableSpotlight`) strips (`grid-cols-2 lg:grid-cols-4` on Program Board; `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4` on Executive Telemetry) with `16px`–`20px` cell padding and dashed `.pass-seam` internal dividers (`whitespace-nowrap` on unit labels such as `nodes`).
- **Program Board Schedule Matrix & Mobile Gate List:** Below `768px` (`md`), teams stack vertically as `6px`-radius corridor cards (`md:hidden`) with full-width header load meters and `divide-y` work-item rows. From `md` upward, a horizontal scroll container (`min-w-[1140px]`) pairs a `228px` fixed team/corridor rail (`16px` padding) with 5 equal sprint columns (`repeat(5, minmax(182px, 1fr))`), `10px` (`p-2.5`) sprint cell padding, `10px` (`space-y-2.5`) card gap, and `140px` minimum drop-zone height.
- **Dependency Network & Register:** Full-width interactive SVG DAG canvas (`152px` left team rail, `228px` column width, collision-free dynamic row height >= `106px`, interactive `75%`–`130%` zoom) stacked above a full-width cross-team dependency register table (`20px` horizontal, `14px` vertical cell padding).
- **ROAM Risk Matrix & Register:** Asymmetric 2-column split (`lg:grid-cols-[380px_1fr]`, `24px` gap) placing the interactive 5×5 Probability × Impact `SpotlightPanel` (`enableSpotlight`) alongside the divided risk feed (`20px` row padding).
- **Executive Telemetry:** Two-column `lg:grid-cols-2` (`24px` gap) panel layout for Capacity Saturation bars and Cross-Team Bottleneck Leaderboard above a full-width Distributed Timezone Meridian (`maxMeridianLanes * 34 + 12px` collision-free beacon stage above a `UTC-10` to `UTC+10` axis, plus a `sm:grid-cols-2 lg:grid-cols-3` team card grid with `12px` gap).
- **Responsive Collapse:** Below `1024px` (`lg`), primary view tabs shift into a compact sub-header row (`grid-cols-4` with short labels `'Board'`, `'Graph'`, `'ROAM'`, `'Health'` below `640px`, expanding to full labels from `sm` upward); below `640px` (`sm`), Role and Team Scope selectors stack into a two-column mobile control strip while the `LIVE` beacon and `Hero` toggle hide.

## Elevation & Depth

NexusGrid uses **flat tonal layering, `1px` structural hairlines, and a GPU-only `360px` cursor-tracked Signal Gold spotlight orb (`attachGpuSpotlight`)** rather than ambient drop shadows. Depth comes from stepping surface luminance—from `#0b0d10` ground up to `#13161c` panels and `#181c24` recessed sub-surfaces in dark mode (or `#f2f0eb` -> `#ffffff` -> `#f7f5f0` in light mode)—and from the `SpotlightPanel` child orb (`translate3d` via `gsap.quickTo`, zero parent CSS-variable paint thrash and zero 3D tilt). Resting panels, KPI strips, matrices, and tables carry zero box-shadow.

### Shadow Vocabulary
- **Modal, Drawer & Toast Overlay** (`shadow-2xl`, `0 25px 50px -12px rgba(0, 0, 0, 0.25)`): Reserved strictly for modal dialogs (`Create Distributed Work Item`, `Link Cross-Team Dependency`, `Log Enterprise ROAM Risk`), the slide-over `AuditFeedDrawer` over `rgba(0,0,0,0.55)`–`0.6` backdrops (`backdrop-blur-[3px]`), and the floating bottom-right SSE `Gate Event` toast.
- **Transient Gate Flash** (`box-shadow: 0 0 0 2px #FFD400` decaying to `0 0 0 0px rgba(255, 212, 0, 0)` over `0.75s` `power2.out`): Temporary GSAP `flashGateAlert` pulse on moved or updated ticket cards.
- **Hover Micro-Lift** (`transform: translateY(-1px)`): Subtle upward lift on resting desktop ticket cards on pointer hover, paired with `--ng-accent` border highlight.

### Named Rules
**The Flat-By-Default Rule.** Workspace containers, pass strips, and ticket cards are completely flat at rest; heavy shadows appear only on floating modal/drawer/toast overlays or transient `0.75s` Signal Gold gate-update flashes.

## Shapes

Every surface follows a **machined, ticket-stub corner language** (`3px`–`6px`) without soft rounded cards:
- **`3px` (`xs`):** Micro-pills (`CP`, `NOW`, `Gate Event`), inline `BLOCKED` status badge, ROAM score/team/item tags, theme toggle buttons, graph zoom buttons, and header tab counter chips.
- **`4px` (`sm`):** Command header controls (`Hero`, `Audit`, `Reset Demo`, Role/Team selects), navigation tabs, form inputs/selects, secondary modal buttons, drag drop-zone placeholders, ROAM 5×5 matrix cells, meridian beacons, and timezone offset cards.
- **`5px` (`md`):** Desktop draggable ticket cards, quick-triage filter wrappers, Hero action buttons (`Enter Program Board`, `Inspect Dependency Graph`, `Minimize`), graph zoom container, meridian track container, SVG work-item nodes (`rx={5}`), cycle-error banner, and primary `MagneticButton` CTAs.
- **`6px` (`lg`):** Structural containers—`HeroStage` orbital constellation frame, Segmented Pass strips, Program Board matrix frame, mobile team corridor cards, SVG DAG canvas, ROAM matrix/register panels, Telemetry cards, modals, `AuditFeedDrawer`, and SSE toast.
- **`full` (`9999px`):** Strictly limited to `6px`–`8px` capacity progress bar tracks, `8px`–`12px` team/priority/status dots, and the `2px` sliding tab indicator.

**Recurring Structural Motifs:**
- **Perforated Seam (`.pass-seam`):** `1px dashed` dividers (`--ng-hairline-strong`) separating KPI segments and risk mitigation footers.
- **Overload Hatch (`.hatch-overload`):** `-45deg` `5px` diagonal danger stripes (`#e11d48` / `#fb7185`) signaling team saturation above `100%`.
- **Active Sprint Top-Border Rule:** `border-t-2 border-t-[#FFD400]` on the active `Sprint 24.3 NOW` column header, paired with subtle `#FFD400` header and lane washes.

### Named Rules
**The Machined Ticket Radius Rule.** Keep all interactive controls and sheet containers within `3px`–`6px` radii; reserve `full` pill geometry strictly for `<=12px` status dots, progress tracks, and `2px` indicator bars.

## Components

Every component pairs tight `3px`–`6px` machined edges with crisp `1px` borders, `JetBrains Mono` telemetry, explicit `:focus-visible` `2px` Signal Gate Gold outlines (`outline-offset: 2px`), and GPU-only GSAP motion primitives gated by `prefersReducedMotion()` and `finePointer()`.

### Hero Stage (`HeroStage`)
- **Structure:** Collapsible full-bleed `--ng-surface` showcase (`SpotlightPanel` with `enableSpotlight`) above the Program Board, toggled via the header `Hero` button or action-row `Minimize` trigger (`localStorage` key `nexusgrid-hero-open`).
- **Editorial & Actions:** Three `[data-hero-line]` display spans (`38px`–`62px`, `clipPath` + `y: 24 -> 0` stagger `0.08s`, line 3 underlined with `4px` `#FFD400` and `8px` offset), concise PI summary paragraph (`54ch` max), and action row (`Enter Program Board` `MagneticButton`, `Inspect Dependency Graph` with `hover:border-[#FFD400]`, and `Minimize`).
- **Constellation & Marquee:** Interactive `400×400` orbital SVG (`r=144` / `r=102` `.orbit-spin` / `r=58`) rendering live team hubs and quadratic cross-team chords (highlighting on hub hover), grounded by a seamless `.marquee-wrap` corridor ticker (`34s linear infinite`, pausing on hover/focus).

### Buttons
- **Shape:** Gently machined corners (`5px` on `MagneticButton` CTAs and Hero buttons, `4px` on modal/header controls).
- **Primary (`MagneticButton`):** Solid obsidian (`#090b10`) with white text (`#ffffff`) in light mode, flipping to Signal Gate Gold (`#ffd400`) with `#090b10` ink in dark mode (`8px 16px` padding on workspace views, `12px 20px` in `HeroStage`, `12px` semibold). Attaches `attachMagnetic` (`strength: 0.22`, `inner: 0.4`, `0.3s power3.out`) plus a vertical dual-copy label rollover (`yPercent: -115` / `115 -> 0`, `0.28s` enter / `0.26s` leave `power3.out`).
- **Hover / Focus:** Light mode shifts to `#1c2230`; dark mode shifts to `#f5c400`; keyboard focus triggers a `2px` solid `#ffd400` outline (`2px` offset).
- **Secondary / Filter / Destructive:** Secondary buttons use `1px` `--ng-hairline-strong` borders on `--ng-surface` or `--ng-surface-sub` backgrounds (`8px 16px` padding); quick-triage filter wrappers (`ALL`, `BLOCKED`, `CRITICAL_PATH`) invert the active button to `#090b10` / `#ffd400` and trigger `captureFlipState` / `playFlipState` (`0.32s power3.out`, `simple: true`); destructive delete triggers stay subtle until hover shifts border, fill, and icon crimson.

### Chips & Status Badges
- **Style:** Compact `3px` radius tags in `JetBrains Mono` (`9px`–`11px` bold/semibold). `NOW`, `CP`, and `Gate Event` pills use solid `#ffd400` with `#090b10` text; `SCORE` badges step from neutral recessed (`<10`) to Signal Gold (`10–15`) to crimson/rose (`>=16`).
- **State:** On the Program Board, standard work-item status `<select>` controls (`BACKLOG`, `IN_PROGRESS`, `IN_REVIEW`, `DONE`) render as flat transparent gate-board text tokens with a `1px dashed` bottom underline (`--ng-ink-muted` / `--ng-hairline-strong` for `BACKLOG`, `#0284c7`/`#38bdf8` for `IN_PROGRESS`, `#0d9488`/`#2dd4bf` for `IN_REVIEW`, `#059669`/`#34d399` for `DONE`), reserving solid `3px`-radius pill fills exclusively for `BLOCKED` (`#e11d48` white-on-crimson light / `#fb7185` dark-on-rose `#07080c`).

### Cards / Containers
- **Corner Style:** `6px` radius on `SpotlightPanel` strips, mobile team gate sections, and panel frames; `5px` radius on desktop draggable work-item ticket cards.
- **Draggable Ticket Card Pattern (Desktop):** Every desktop sprint work item renders as a tactile `5px`-radius draggable card (`p-3`, `1px` border, `cursor-grab active:cursor-grabbing`, `transition-all duration-150`) featuring a leading `GripVertical` drag handle (`14px`, `--ng-ink-muted`, `opacity-80` rising to `100%` `#FFD400` on group hover), a `border-t` internal owner footer (`mt-2 pt-2`), and hover micro-lift (`hover:-translate-y-[1px] hover:border-[var(--ng-accent)]` on baseline cards). While dragging, the source card dims (`opacity-40 scale-[0.98]`), empty/target sprint cells expose a `4px` dashed `Drop zone` / `Drop to move` slot, and dropping commits an optimistic move plus `flashGateAlert` (`0.75s` `#ffd400` ring).
- **Ticket & Sprint Framing Variants:** Baseline cards sit on `--ng-surface` with `1px` `--ng-hairline-strong/80` borders; `BLOCKED` cards shift to rose framing (`border-rose-400/75 bg-rose-50/90` light, `border-rose-500/50 bg-rose-950/35` dark); `Critical Path` or recently changed cards shift to amber/gold framing (`border-[#eab308]/85 bg-[var(--ng-surface)]` light, `border-[#ffd400]/55 bg-[#ffd400]/[0.07]` dark). The active `Sprint 24.3 NOW` column header receives `border-t-2 border-t-[#FFD400]` with a `#FFD400` wash (`12%` light / `9%` dark), and its lane cells carry a `4%` / `3%` gold wash (inactive cells carry `bg-[var(--ng-ground)]/45`).
- **Mobile Corridor Cards (`< md`):** Stack as `6px`-radius team containers with `divide-y` item rows (`px-4 py-3.5`) tinted softly for `BLOCKED` and `Critical Path` states.
- **GPU Spotlight (`SpotlightPanel`):** When `enableSpotlight` is enabled (on `HeroStage`, Program Board KPI strip, Executive KPI strip, and ROAM 5×5 Matrix), `attachGpuSpotlight` moves a `360×360` Signal Gold radial child orb via `gsap.quickTo` `translate3d` (`0.28s power3.out`) with zero parent repainting.

**The Draggable Ticket Card Rule.** Desktop sprint items are `5px`-radius bordered ticket cards with `opacity-80` `GripVertical` drag affordances (turning `#FFD400` on hover), hover elevation (`-1px` / `--ng-accent`), and optimistic drop + `0.75s` `flashGateAlert` confirmation; reserve rose and Signal Gold card fills strictly for `BLOCKED`, `Critical Path`, and live gate-change alerts.

### Inputs / Fields
- **Style:** `4px` radius, `1px` solid `--ng-hairline-strong`, `--ng-surface-sub` background (`#181c24` dark / `#f7f5f0` light), `8px 12px` padding (`14px` body or `12px` monospace).
- **Focus:** Border shifts to `--ng-accent` (`#38bdf8` / `#1d4ed8`), reinforced by the global `:focus-visible` `2px` `#ffd400` outline.
- **Error / Disabled:** Cycle-detection errors render in a `5px`-radius rose alert banner (`border-rose-400/60 bg-rose-500/10`) with an `AlertOctagon` icon above the dependency form; submitting buttons drop to `opacity: 0.5`.

### Navigation
- **Style & Typography:** Solid sticky `1px`-bordered nocturnal command bar (`#07090b` dark / `#0b0d10` light) containing the `28px` square `NG` `#ffd400` monogram, `NexusGrid` title, `4` primary workspace tabs (`Program Board`, `Dependency Graph`, `ROAM Risks`, `Telemetry`), `LIVE`/`SYNC` SSE beacon (`live-pulse` ring), Role & Team `<select>` controls (`#121620` fill / `#232a3b` border), Light/Dark segmented toggle, `Hero` stage toggle button, `Audit` drawer button with live count, and `Reset Demo` icon button (`#121620` fill, `#2d3548` border, `#d1d5db` icon).
- **States & Motion:** Active desktop tabs highlight in white with a `2px` `#ffd400` GSAP sliding bar (`moveTabIndicator`: `0.11s power2.in` stretch + `0.24s back.out(1.5)` settle) and a `#ffd400` alert counter chip when blocked/breached items exist; below `1024px`, the sub-bar switches to a 4-column grid (`grid-cols-4`) with compact short labels (`Board`, `Graph`, `ROAM`, `Health`) below `640px` and `#ffd400` fill with `#090b10` text on the active tab. View swaps animate via `animatePanelEnter` (`0.28s power3.out`, `18px` directional slide).

### Signature Components
- **Interactive SVG Dependency DAG:** Sprint-column × team-swimlane SVG network (dashed column guides, curved Bézier edges) with initial GSAP `strokeDashoffset` solid-edge draw-in (`0.48s power2.out`), node opacity stagger (`0.28s power2.out`), `edgeDashFlow` (`1s` linear infinite) on breached/critical/blast paths, interactive `75%`–`130%` zoom, and click-to-isolate Blast Radius dimming (`opacity: 0.2` on non-impacted nodes, `0.14` on unrelated edges, `0.32s` opacity pulse on impacted nodes).
- **Executive Telemetry Gauge & UTC Meridian:** Radial SVG health ring (`r=18`, `strokeDashoffset` sweep over `0.9s power3.out`), `scaleX` capacity saturation bar reveals (`0.72s`, `stagger: 0.06`), bottleneck row entrance (`x: -14 -> 0`, `0.42s`), and collision-free multi-lane UTC meridian (`UTC-10` to `UTC+10`) where team beacons sweep outward from center (`0.75s back.out(1.3)`).
- **5×5 ROAM Probability × Impact Matrix:** Color-stepped `P1–P5` × `I1–I5` interactive grid (`48px` tall `4px`-radius cells, `hover:scale-[1.06]`, `2px` selection ring, `0.25s` `grid: [5, 5]` reveal) inside a `SpotlightPanel` (`enableSpotlight`) coupled with a `Flip`-animated `Risk Register` feed (`0.28s`).
- **Slide-Over Audit Feed Drawer & SSE Gate Toast:** Full-height `max-w-md` right-edge drawer (`0.36s power3.out` `xPercent: 100->0` over `0.24s` backdrop fade, `0.32s` row stagger) and bottom-right `Gate Event` toast (`0.34s back.out(1.4)` entrance, `3.7s` linear countdown bar).

## Do's and Don'ts

### Do:
- **Do** anchor every view beneath the solid committed nocturnal command bar (`#07090b` / `#0b0d10`) and resolve all surfaces, inks, and hairlines through `--ng-*` CSS custom properties across Charcoal Obsidian (`#0b0d10`) and Warm Mineral Paper (`#f2f0eb`) themes.
- **Do** separate summary KPIs with dashed `.pass-seam` lines inside a single `6px`-radius `SpotlightPanel` pass strip instead of rendering disconnected floating stat cards.
- **Do** use `JetBrains Mono` with `tabular-nums` (`.font-mono-tabular`) on every KPI figure, item key, story point, percentage, date range, UTC offset, and uppercase `10px`–`11px` label.
- **Do** mark the active sprint header (`Sprint 24.3 NOW`) with `border-t-2 border-t-[#FFD400]` and render desktop board items as `5px`-radius draggable ticket cards with `opacity-80` `GripVertical` handles, reserving rose and Signal Gold surface fills for `BLOCKED`, `Critical Path`, and live gate-change alerts.
- **Do** keep resting panels flat (`box-shadow: none`) and use GPU-only `maskedHeadingReveal` (`clipPath` + `translateY`) and `attachGpuSpotlight` (`360px` Signal Gold child orb via `translate3d`) instead of DOM character splitting or parent background repainting.
- **Do** guard every GSAP entrance, `Flip`, magnetic pointer effect, counter, and CSS animation with `prefersReducedMotion()`, `finePointer()`, and `@media (prefers-reduced-motion: reduce)`.

### Don't:
- **Don't** add redundant kicker pills or duplicate mini KPI strips inside `HeroStage`; let the `38px`–`62px` headline, `4px` Signal Gold underline, and live orbital constellation carry the opening beat.
- **Don't** run GSAP `Flip` during native HTML5 drag-and-drop or mutate `transform` directly on SVG `<g>` elements that already carry layout `translate(x, y)` attributes.
- **Don't** use Signal Gate Gold (`#ffd400`) as a full card, modal, or page background; keep it scarce so the `HeroStage` underline, `Sprint 24.3` top border, `NOW`/`CP` pills, focus rings, and `0.75s` gate flashes command immediate attention.
- **Don't** apply soft SaaS corner radii (`12px`–`24px`) or resting drop shadows to cards, tables, or swimlane containers; stay within the `3px`–`6px` machined ticket scale.
- **Don't** replace Lucide SVG icons with emoji/glyph icons or substitute system display faces for `Archivo` and `JetBrains Mono`.
- **Don't** introduce un-tokenized accent hues or stale literal hexes (such as one-off indigo badges or `#0284c7`/`#e11d48`/`#eab308` literals where `--ng-*` tokens belong) on new surfaces; resolve all surface, ink, hairline, and status colors through `--ng-*` tokens.

# Independent Projects Corridor Implementation Plan

**Goal:** Build the user-specified dark, bilingual portfolio at `projects.html` with three shelves, walking/focus navigation, a list and case pages.

**Architecture:** A second Vite HTML entry shares the existing language provider and navigation. Separate data/artwork, Three.js room/controller, React page state/Flyer, and case/list panels. Existing homepage particle scene and `/projects/:slug` case routes remain intact.

**Tech Stack:** Existing React, TypeScript, Three.js 0.170, CSS, Canvas 2D, Web Animations API. No new dependencies.

The user's supplied Zestwell recreation document is a behavioral reference; its commerce UI, warm colors, image atlas, fonts and repeated prints are superseded by the explicit portfolio requirements.

## Implementation

- [x] Data/artwork: `src/catalog/data.ts`, `artwork.ts`; 15 unique bilingual items, five per shelf, independent replaceable cover/video paths and three case accordions.
- [x] Spatial room: `CorridorScene.tsx`, `CorridorWorld.ts`, `corridorMath.ts`; 18/12 available wall slots, 15 occupied slots, 120° sectors, specified radii/fog/materials.
- [x] Input/camera: 0.36 s walk damping; 0.95 s independent pose easing; first click focus/second click case; shelf shortcuts; pointer, wheel, keyboard and touch.
- [x] Case/list: `CatalogPanels.tsx`, `catalog-panels.css`; stable media target, controlled video, image failure fallback, shelf recommendations and native accessible accordions.
- [x] Entry/UI: `projects.html`, `src/projects-main.tsx`, `ProjectsGalleryPage.tsx`, `catalog.css`; shared navigation, current shelf, focus pill, Gallery/List state, URL hash/back navigation, 300 ms WAAPI Flyer.
- [x] Build/navigation: Vite multi-page input and Navbar project link with base-path-aware URLs.
- [x] Verify: TypeScript, focused math/data/lifecycle tests, production build, desktop/mobile browser checks, media fallback, keyboard, reduced-motion, navigation and no console errors.

## Acceptance details

- Background `#040504`, panel background `#070908`, text `#f2f5f3`, muted `#808782`, accent `#2dff7a`, film grain .045.
- Reference small-screen query: max-width 819 px, portrait up to 1100 px, landscape height up to 500 px.
- A page change suspends the room renderer. Reduced-motion performs immediate cuts and no Flyer. Resource/event cleanup is required.
- All concept placeholders are labeled previews; no invented measured results or commercial controls.
- Do not deploy as part of this implementation request.

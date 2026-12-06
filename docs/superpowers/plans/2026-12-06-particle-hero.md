# Hayden Particle Hero Implementation Plan

**Goal:** Replace the portfolio hero with the supplied 66,000-dot botanical portrait, keeping Hayden identity, bilingual content, navigation and every section/detail page below it.

**Architecture:** Stream a self-hosted copy of the supplied GLB with real byte progress. Parse its first mesh and transfer geometry to a sampling Worker. A lazy Three.js scene owns shaders, pointer light, assembly, resize and lifecycle. The React hero owns accessible progress, bilingual text, links and a pause control.

**Tech Stack:** Existing React, TypeScript, Three.js 0.170, motion/react, CSS; no new dependencies.

## Approved scope

- The user explicitly selected the Hayden adaptation of the provided visual specification. This replaces the previous Hero preservation constraint for HeroSection only. Existing AttentionScene/AttentionHeatmap remain intact, unmounted.
- The supplied fictional model is visual artwork, not Hayden's likeness. Preserve navigation, use Hayden name and human-factors tagline, replace the reference creation pill with a working portfolio link.
- Use a viewport-height scrolling section rather than a fixed full-page wrapper. Keep touch vertical scrolling and keyboard focus visible. The reference moss-black blends into the lab background.

## Tasks

- [x] Download/inspect the provided model and fonts; verify geometry bounds and attributes.
- [x] Implement typed Worker sampler: 330,000 candidates, even voxel density, leaf/visor parts, exactly 66,000 outputs and local depth shading.
- [x] Implement lazy WebGL scene: streaming progress, assembly, light/head tracking, one shine sweep, periodic visor/leaf glint and dust.
- [x] Replace hero layout/styles with Hayden bilingual identity, progress ring, navigation-friendly spacing, work link and pause control.
- [x] Validate reduced motion, visibility pausing, cleanup, load failure and narrow-screen scrolling.
- [x] Run type check/build and inspect desktop/mobile browser output and four existing detail routes.

## Acceptance

Exactly 66,000 finite bust samples; no added dependencies; real model bytes drive progress; Worker keeps main UI responsive; animations pause offscreen/in background; reduced motion has static pose and no continuous RAF; links and original routes preserved. Validate the supplied silhouette, visor, leaves, lighting and 375px layout visually. Publish only when requested.

## Verified results

- Real model: 1,481,612 bytes, 40,476 vertices and 30,887 triangles. Pure sampler: 361–377 ms on this workstation; all values finite. Body 53,916 + leaf 8,974 + visor frame 1,610 + lens 1,500 = 66,000.
- Browser: desktop 1440×900, mobile viewport 375×812, Chinese/English, no horizontal document overflow. Pointer lighting/head turn, pause, and offscreen `data-render-state` confirmed.
- Isolated lifecycle fixture: reduced mode stays at 1 rendered frame; paused mode stays at 26 frames; mode changes keep model download count at 1; unmount removes canvas; forced 404 calls error fallback with no console errors.
- Production preview renders the 66,000-dot scene; all four original detail URLs render their expected headings. Browser warning/error logs empty.
- TypeScript check and root/subpath Vite builds pass. Three.js stays lazy, split into math (73.18 kB) and rendering (468.48 kB), with no increased warning threshold.
- New visual assets are self-hosted; Google Fonts OFL notices accompany the fonts. No dependency or detail-page changes.

# Gallery Spatial Upgrade Implementation Plan

**Goal:** Apply the user's specified larger panels, readable double-sided wing signs, graphite architecture and three shelf accents to the existing projects page.

**Architecture:** Keep the existing independent Vite entry and interaction controller. Shelf dimensions/colors remain data-driven; Canvas textures supply the art, signs and baked lighting. The camera retains independent focus easing and demand-driven rendering.

**Tech Stack:** Existing React, Three.js, Canvas 2D and CSS; no new dependencies.

The user's four-point design is the approved implementation scope. Preserve the homepage, navigation structure, case routes, Flyer and three-column index.

- [x] `data.ts`, `artwork.ts`: exact panel dimensions and shelf colors, brighter artwork, 640 × 840 bilingual wing-label textures.
- [x] `CorridorWorld.ts`: remove bottom labels, add paired non-mirrored wing faces, accent strips, wall wash, graphite wall/floor textures and ceiling rings. Retain texture disposal and both-wall picking.
- [x] `corridorMath.ts`, `CorridorScene.tsx`: raise panel height to 2.35, focus at 5.05 / 6.0, background #0e1312 and fog 14–54. Verify the portrait camera crossing the 5.8 m corridor does not reveal obstructing geometry.
- [x] `ProjectsGalleryPage.tsx`, `catalog.css`: animate shelf colors on selected controls and kicker; brighten secondary text and soften the bottom gradient.
- [x] `scripts/check-corridor.ts`: verify panel/sign spacing, two independent readable faces, focus framing, picking and cleanup; inspect desktop/mobile pixels and existing interactions.
- [x] Run `npm run lint`, `node --import tsx scripts/check-corridor.ts`, `npm run build`; finish with a production preview. Do not publish.

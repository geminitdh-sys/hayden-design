# Light Museum Implementation Plan

**Goal:** Apply the user's specified white-ceiling/white-floor and warm-beige-wall museum design across the independent projects page.

**Architecture:** Keep the Three.js controller, enlarged panel dimensions, paired wing faces, Flyer and React case/index pages. Change baked Canvas materials and scoped page styles; no new dependencies or homepage edits.

**Tech Stack:** Existing Three.js, React, Canvas 2D, CSS and Web Animations API.

- [x] World: exact separate wall gradients, plain white floor with no strokes, white ceiling and fog, no luminous rings; natural shadows, restrained warm-white wall wash and 0.04 m hover float.
- [x] Signs/artwork: opaque ivory signs with dark typography; deep green/copper/blue shelf accents; dark UI/video screens and light engineering product covers.
- [x] UI: scoped light navigation and controls, list/detail ivory backgrounds, beige media pads and soft shadows. Preserve bilingual content and responsive layouts.
- [x] Align the requested 15/10 slot configuration (the source still had 18/12); keep fifteen distinct works and three 120-degree sectors with breathing room.
- [x] Verify slot sectors/spacing, opaque signs, both-wall picking, floating artwork Flyer rectangles, mobile framing, browser appearance, reduced-motion and resource cleanup.
- [x] Run TypeScript, focused checks and production build; leave a local preview, without publishing.

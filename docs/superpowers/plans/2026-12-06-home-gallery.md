# Homepage gallery integration

**Goal:** Hero → light museum gallery → capabilities → method → about → contact, with the inner-wall signs on the far side of the works.

**Architecture:** Reuse ProjectsGalleryPage in an embedded mode. Keep standalone projects.html history and wheel controls unchanged. Embedded mode uses local view state, container-scoped panels and horizontal gestures, allowing normal vertical page scrolling. Load the gallery near the viewport and pause its existing render loop offscreen.

**Tech stack:** Existing React, Three.js, CSS, motion/react; no dependencies.

- [x] Replace ResearchSection and ProjectsSection mounts with HomeGallerySection.
- [x] Add embedded layout, local navigation and scroll-safe input handling to the shared gallery.
- [x] Move inner-wall wing signs to local +X; validate far-side placement for both walls.
- [x] Update homepage anchors and six-section telemetry.
- [x] Run type check, corridor validation, production build and browser checks for homepage, standalone gallery, mobile scroll and case transitions.

Verification: production preview shows the six retained homepage sections in order; no horizontal overflow at 375 × 812. Embedded list/detail stay absolute inside the museum, retain #projects and the homepage title, and complete their Flyer transition. Native vertical wheel scroll reaches capabilities and the corridor becomes inactive. Narrow-screen focus displays the whole exhibit with its sign at the far edge; touch-action is pan-y pinch-zoom. Standalone wheel navigation, category buttons and fixed list panel retain their existing behavior. Browser consoles have no errors/warnings.

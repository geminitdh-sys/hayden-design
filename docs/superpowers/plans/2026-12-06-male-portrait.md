# Male particle portrait revision

The user requested a male appearance in place of the previous botanical figure. Keep Hayden identity, the 66,000-point renderer and all portfolio content. Replace the bun, leaves and hanging strands with a short swept hairstyle, a broader rounded jaw, a thicker neck and wider shoulders. Keep the smooth sculptural face, dotted visor and linen collar.

## Implementation

- Build `public/models/male-portrait.glb` with `scripts/create-male-portrait.mjs`. Retain the supplied source model only for the lower linen shirt; author the head, neck, ears and short hair as new geometry.
- Store hair/skin region IDs in `_PORTRAIT_PART`. Transfer them to the Worker with the geometry, sample them with the surface colors, and keep a restrained darker hair response.
- Remove the botanical leaf classification/density override. Keep 330,000 candidates, voxel thinning and exactly 66,000 final dots. The periodic glint now belongs to the visor.
- Raise the model placement to compensate for the removed tall bun, preserving camera framing and the existing animation rig.

## Validation

- Check the generated asset, finite normals/positions and point counts through the real GLTFLoader and Worker sampler.
- Inspect the new face, hair and collar in the browser at desktop and mobile sizes; confirm pointer light and pause.
- Run TypeScript and the production build. The revision remains local until publication is requested.

## Results

- Authored GLB: 1,737,252 bytes; 33,658 vertices; 66,146 triangles; no invalid or zero normals.
- Final sampler check: 66,000 finite points, 381 ms on the development machine. Surface 54,526 + short hair 8,364 + visor frame 1,610 + lens 1,500.
- Desktop 1440×900 and mobile 375×812 inspected in the production preview. Male silhouette, short side part, rounded square jaw and broad neck/shoulders confirmed. Visor tracking and pause work; console warnings/errors empty; mobile document width equals scroll width.
- Extended lower shirt fabric so the raised portrait does not expose the bottom of its mesh on narrow screens.
- TypeScript and production build pass. No added dependencies or edits to portfolio routes/detail pages.

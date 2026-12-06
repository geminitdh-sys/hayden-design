# Local model particle pipeline — 2026-12-06

## Source and scope

The homepage uses the owner-provided `assets/model/model.glb` (70,581,332 bytes), served through `MODEL_URL = "./assets/model/model.glb"`. The source file has no author or license metadata supplied for attribution; do not label it as Lee Perry-Smith's scan or assign it the archived scan's CC BY license.

Apply each mesh's world transform, then combine and sample **all meshes in the loaded model scene**. Rotate as configured, center using the combined bounding box, and normalize model height to `MODEL_HEIGHT = 1.9`. The original geometry supplies all human, hair, clothing and eye forms. Do not generate or replace any person, hairstyle, eye or body geometry. Add only the specified particle visor. Green eye-position accents are shader lighting on the lens, not separate eyeball geometry.

`public/models/male-portrait.glb`, `botanist.glb` and the Lee Perry-Smith records are historical archives and are not loaded by this pipeline. Preserve their attribution, with that scope explicit in the source notes.

## Alignment defaults

Source of truth: `src/lib/portrait/config.ts`.

| Setting | Default | Meaning |
| --- | ---: | --- |
| `modelRotY` | `0` | Y rotation in radians, before bounding-box normalization |
| `modelScale` | `2.7` | Normalized model-to-world scale |
| `modelYOffset` | `-0.48` | World-space vertical placement after scaling |
| `visorYOffset` | `0.0` | Additional visor vertical offset in normalized model coordinates |
| `visorWidth` | `0.235` | Visor half-width in normalized model coordinates |
| `visorClearance` | `0.028` | Visor clearance from the sampled face surface |

The shader receives `uModelScale`, `uModelYOffset`, `uVisorYOffset` and `uVisorWidth`. The lens lighting center is `0.33 + visorYOffset` in normalized model space, so the green light effects follow visor alignment changes.

## Exact point budget

| Part | Content | Points |
| --- | --- | ---: |
| `1` | Samples from all original model meshes | 62,890 |
| `3` | Visor frame: 950 upper + 380 lower + 140 end + 140 arm points | 1,610 |
| `4` | Visor lens | 1,500 |
| **Total** | **Portrait point cloud** | **66,000** |

Surface sampling uses 330,000 candidates and a 0.022-unit voxel grid to distribute the 62,890 model points. Local depth values are calculated in normalized model coordinates, before world placement. Only parts `3` and `4` receive visor color and glint. There are no separate scalp, shirt, iris or eyebrow part budgets. The cursor light and ambient dust are separate point sets and do not change the 66,000 portrait count.

## Rendering and lifecycle

Use three GPU point sets: portrait, light and dust. Do not render the high-density source mesh as an additional depth prepass. Stream the model with real byte progress, parse it, transfer sampling data to a Worker, and dispose source geometries and materials after extraction. Keep the ring assembly, pointer light and gentle head turn.

The exact palette is night `#040504`, paper `#f2f5f3`, dots `#dce2df`, tech `#2dff7a`, muted `#808782`. The lens mixes 85% toward the tech color, with a restrained sinusoidal light filament and two soft eye-position glows. Both are shader effects. With reduced motion, time is frozen and pointer lighting renders on demand; leaving the viewport or hiding the document stops RAF.

## Validation plan

These are completion checks, not claims that they have already passed.

- [ ] Run `npm run lint` and `npm run build`; resolve TypeScript and production bundling failures.
- [ ] Confirm the production build serves `assets/model/model.glb` and the browser fetches that file, without requesting archived GLBs.
- [ ] Confirm every source scene mesh contributes through the combined sampling surface, including its world transform.
- [ ] Check output lengths: 198,000 positions, 198,000 normals, 66,000 parts, 66,000 random values and 132,000 shade values; all entries must be finite.
- [ ] Check exact part counts: 62,890 / 1,610 / 1,500, with no other part IDs.
- [ ] Inspect desktop and narrow screens: original-model silhouette, visible facial form, aligned green visor, no newly generated human features, no horizontal overflow.
- [ ] Verify real download progress, ring-to-model assembly, pointer interaction, shine and visor glint without browser console or WebGL errors.
- [ ] Verify reduced motion, manual pause, document visibility, offscreen pause, unmount cleanup and failure/retry behavior.
- [ ] Confirm the Footer source link opens the bilingual current-model notes and clearly labels Lee Perry-Smith attribution as archived only.

## 中文记录

当前首屏直接采样用户提供的 `assets/model/model.glb` 全部原模型网格，不再使用 Lee Perry-Smith 改编模型，不生成任何人物、发丝或眼球。只补充粒子护目镜，并通过镜片着色器表现绿色光丝与眼位光斑。主体 62,890 点、镜框 1,610 点、镜片 1,500 点，合计 66,000 点。`CONFIG` 默认值以上表为准；构建、点数、可视效果及生命周期检查按上方计划执行，未验证前不标记通过。

## Completed verification / 已完成验证

- `npm run lint` and `npm run build` passed without TypeScript or Vite errors.
- `node --import tsx scripts/check-portrait.ts` passed using both mixed indexed/non-indexed test meshes and the actual 1,199,135-vertex asset. Exact part counts and finite attributes confirmed.
- Source and built GLB SHA-256 match: `74d00688c7965967b528af97ce7e6c1a824bda54b37d0699cc1f43a2b3dea839`.
- Browser reported normalized height `1.899999976158142`, 66,000 points, 96 ring dots and the five exact CSS colors. No console/WebGL errors in the production preview.
- Desktop 1440 × 900 and mobile 375 × 812 inspected; mobile document width does not exceed the viewport. All four original project links remain intact.
- Actual streamed progress observed at 48% and then 100%. Reduced-motion idle frame count stayed unchanged; unmount removed the canvas; failure fixture reported the error state. Manual pause and offscreen suspension verified.
- The supplied model already includes glasses. Their original white-particle geometry is retained; the configurable green visor is added as requested. All CONFIG defaults remain unchanged.
- Production deployment was not part of this revision; output is available in the local preview.

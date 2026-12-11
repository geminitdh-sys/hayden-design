# Portrait model sources / 肖像模型来源

## Current homepage asset / 当前首页素材

The offline bake reads the owner-provided `assets/model/model.glb`. Run `npm run bake:portrait` after editing the model, alignment, or sampling rules. The homepage streams `hero-particles.bin` and then loads `hero-mask.bin` for the card wall. Its author and license were not supplied with this file; this repository does not assign either. The local file is 70,581,332 bytes.

The offline sampler applies each mesh's world transform and samples all meshes from the model's scene. Only orientation, bounding-box normalization and display placement are adjusted. The current pipeline does **not** generate or replace a person, hair strands, clothing, eyelids or eyeballs. The original model supplies those forms. The only additional geometry is the particle visor: 1,610 frame points and 1,500 lens points, alongside 62,890 model-surface points, for exactly 66,000 portrait points. The green filament and eye-position glow are shader effects on the lens, not generated eye geometry.

离线处理使用网站所有者提供的 `assets/model/model.glb`。更改模型、对齐参数或采样规则后运行 `npm run bake:portrait`。首页先流式读取 `hero-particles.bin`，再为后方卡墙加载 `hero-mask.bin`。作者与许可信息未随该文件提供，此处不为其虚构署名或指定许可。程序直接采样原模型场景中的全部网格，只做朝向、包围盒归一化及显示位置调整；不生成或替换人物、发丝、服装、眼睑或眼球。另加 1,610 个镜框粒子与 1,500 个镜片粒子，与 62,890 个主体粒子合计 66,000 点。镜片上的绿光丝与眼位光斑完全由着色器实现。

Alignment defaults and validation steps are recorded in [`../../docs/superpowers/plans/2026-12-06-local-model-pipeline.md`](../../docs/superpowers/plans/2026-12-06-local-model-pipeline.md). Visitor-facing source notes are in [`../model-credits.html`](../model-credits.html).

## Historical archive only / 仅历史归档

The GLB files in this `public/models/` directory are historical experiments. They are **not loaded by the current homepage**. Their original source and license records remain for attribution; those licenses do not describe the current owner-provided model.

本目录的旧 GLB 仅为历史实验归档，**当前首屏不加载它们**。下列作者与许可只适用于对应归档素材，不适用于现在的本地模型。

### Lee Perry-Smith scan and derivative

The archived `male-portrait.glb` was derived from **Infinite, 3D Head Scan by Lee Perry-Smith**, under [Creative Commons Attribution 3.0 Unported (CC BY 3.0)](https://creativecommons.org/licenses/by/3.0/). The supplied license identifies [Triplegangers](https://www.triplegangers.com/) as the source and [ir-ltd.net](http://www.ir-ltd.net/) for additional permissions. The original text is retained unchanged in [`LeePerrySmith_License.txt`](LeePerrySmith_License.txt).

That archived experiment adjusted the scan, added eye apertures and a T-shirt, and used procedural hair and eye particles. Those geometry generators have now been removed from the codebase. Attribution does not imply endorsement by the original author.

### Supplied botanical reference

`botanist.glb` is the earlier fictional botanical bust supplied in the project brief, retained unchanged as an archive. It is not used by the current homepage.

Source: https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261115_071021_742152ba-5554-4270-9dc5-286bcff36a1a.glb

Downloaded 2026-12-06. 1,481,612 bytes; 40,476 vertices; 30,887 triangles.

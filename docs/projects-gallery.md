# 作品陈列页编辑指南

首页作品展厅入口是 `/#projects`，独立目录入口是 `projects.html#list`。作品由 `src/catalog/data.ts` 顶部的 `SHELVES` 配置管理：UI/UX、产品、视频三个展架各占 120°，依次有 6、4、3 项，共 13 项。走廊采用外墙 15 槽、内墙 10 槽配置，`src/catalog/corridorMath.ts` 的 `wallSlots` 按行走顺序指定展位。增删展品时同步更新槽位、编号与 `scripts/check-corridor.ts`，运行 `node --import tsx scripts/check-corridor.ts` 核对展品顺序和间距。

展架的 `accent`、`width` 和 `height` 控制识别色与展板尺寸：UI/UX 为深绿 `#0D8A4B`、3.10 × 1.94；产品为铜棕 `#A66328`、2.75 × 2.06；视频为深蓝 `#1B6B8A`、3.20 × 1.80。侧翼立牌使用象牙白底、石墨色文字与对应分类色，不使用发光文字。内墙立牌置于作品局部 +X，外墙为 -X，使正常前行时的介绍牌位于作品远侧。

首页通过 `GalleryRunwaySection` 展示同一套作品，滚动或使用箭头即可切换展位。手机直接展示作品索引。Silicolife 的编号为 01.01，打开 `/projects/silicolife/` 即可体验控制台。英文版使用 `?lang=en`，两种语言共用 `public/silicolife/cover.webp`。

占位封面按内容区分材质：UI/UX 和视频保持 `#121715` 深色科技屏幕，使用清晰冷白线条；屏幕内少量强调色采用同色系较亮色阶，确保小图形可辨识。产品展架改用 `#EDEAE3` 浅色工程图纸、`#151817` 深石墨线条与铜棕强调。每张 Canvas 独立设置配色，不影响其他分类或真实媒体。

展板中心高为 2.35 m，聚焦距墙为桌面 5.05 m / 手机竖屏 6.0 m。竖屏聚焦会略微跨过 5.8 m 的走廊宽度，因此相机靠近对面墙时平滑提高近裁剪距离（最多 1.2 m），避免对面展板和立牌挡住作品。非常窄的竖屏会自动扩大视角，保持完整展板与侧翼的留白；这些参数集中在 `src/catalog/corridorMath.ts`。

## 编辑作品内容

每个项目包含以下字段：

| 字段 | 用途 |
| --- | --- |
| `id`、`shelf`、`code` | 唯一标识、所属展架、展板编号。`shelf` 为 `uiux`、`product` 或 `video`。 |
| `title`、`subtitle`、`role`、`summary` | 中英文对象，格式为 `{ zh: "中文", en: "English" }`。 |
| `year`、`tools` | 年份字符串、工具名称数组。 |
| `cover` | 独立封面路径；`null` 使用按分类绘制的屏幕图或工程图占位封面。 |
| `videoUrl`、`duration` | 视频路径和显示时长，例如 `"01:24"`。无视频时保留 `null`。 |
| `accordions` | 三组案例内容：设计背景、核心方案、工具与产出；每组有 `id`、双语 `title` 和双语 `body`。 |
| `caseHref` | 可选的原有完整案例入口。 |

替换真实作品时，同时更新双语简介、职责、工具和折叠内容。当前新增概念项已注明占位性质；视频时长仅用于展示排版，并非实际媒体时长。

## 替换一张封面

将图片放入 `public/catalog/conning-display.webp`，然后在对应项目中设置：

```ts
cover: "catalog/conning-display.webp",
videoUrl: null,
duration: null,
```

路径从 `public/` 内部起写，不包含 `public/`。3D 展板和 DOM 列表共用这一条路径，自动按展板比例 cover 裁切。UI/UX、产品、视频的比例分别约为 16:10、4:3、16:9；尽量用接近比例的图片，并把重要内容放在中央。封面替换整张图案，侧翼项目立牌独立保留。

侧翼立牌由 `createLabelCanvas()` 生成，尺寸为 640 × 840，并填充不透明 `#FAF9F6` 象牙白底。顶部为深分类色编号与分类，中部为 `#151817` 粗体标题（最多两行），下部使用 `#636966` 展示年份、职责、工具与副标题摘要，细线为 `#DEDAD2`，底部是“点击查看”提示。标题从 72 px 起自动适配过长文字；保持标题简练可提高远处可读性。

图片加载中或失败时使用原占位封面。远程图片也可填写完整 HTTPS 地址，但用于 WebGL 的资源需要允许跨域读取。

## 接入一段视频

例如，将文件放入 `public/videos/attention-study.mp4`，封面放入 `public/catalog/attention-study.webp`，更新 `video` 展架中的相应条目：

```ts
cover: "catalog/attention-study.webp",
videoUrl: "videos/attention-study.mp4",
duration: "01:24", // 填写实际时长
```

视频在案例页使用 `controls playsInline` 播放器，由访问者主动播放。未填 `videoUrl` 时显示预览框；视频加载失败时显示回退提示与封面。移动端建议使用可流式加载、压缩适当的媒体文件。

## 子路径部署与原案例

页面通过 `src/lib/assetUrl.ts` 中的 `assetUrl()` 处理本地封面、视频和原案例路径，自动加入 Vite 的 `BASE_URL`。不要把当前部署前缀写进数据，例如部署在 `/hayden-design-repo/` 时，仍填写 `"catalog/attention-study.webp"`。完整 HTTPS、data、blob 地址保持原样。

四条原案例入口仍为 `/projects/conning-display`、`/projects/pawmind`、`/projects/haier` 和 `/projects/ctc-device`。修改陈列页不需要改变现有 `ProjectDetail.tsx` 或这些路由。

## 检查

```sh
npm run lint
node --import tsx scripts/check-corridor.ts
npm run build
```

运行开发服务后打开 `/projects.html`，检查滚轮/拖拽、展架快捷切换、点击聚焦、案例 Flyer、Gallery/List、视频播放和手机端布局。构建产物包含独立的 `dist/projects.html`；构建本身不会发布网站。

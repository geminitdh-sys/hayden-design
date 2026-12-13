# Aeris One · 注意力感知 VR 头显

「产品设计」展架的 02.04 使用 `aeris` 作为项目 ID。首页漫游画廊、列表和独立作品目录共用 `src/catalog/data.ts` 的中英文资料与封面。

- `/projects/aeris/` 打开中文交互原型，英文链接为 `/projects/aeris/?lang=en`。左上角返回首页作品画廊。
- `/projects.html#case/aeris` 包含设计记录和原型入口，原占位链接 `/projects.html#case/modular-sensor` 仍可访问。

## 实现

`projects/aeris/index.html` 是独立的 Vite 入口，复用网站的 Three.js 和 Geist。执行 `npm run build` 后，Netlify 从 `dist/` 发布。所有运行时资源均由本站托管。

`projects/aeris/src/viewer.js` 管理视角、佩戴开场与指针模拟。使用触控或鼠标指定视线位置，滑块控制专注度，原型不接入任何眼动或生理传感器。`shell.js`、`hardware.js` 和 `headband.js` 构建头显几何。`optics.js`、`etching.js`、`studio.js` 和 `composite.js` 负责折射、光波导、灯光和渲染合成。

`wear.js` 在打开作品时加载 `mannequin.bin`。人台改自 [MakeHuman hm08 基础网格](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj)，使用 [CC0 1.0](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md#c-the-license-for-the-bundled-assets)。截取头颈后重做眼球和底座，按头显佩戴位置调整并烘焙阴影。头显及三张 4∶3 渲染图均由本项目生成。

`public/aeris/cover.webp` 用于展架和设计记录。三维场景无法启动时，`fallback.js` 显示佩戴、棚拍、暗场三张图片及语言切换按钮。

## 发布检查

执行 `npm run lint`、`node --import tsx scripts/check-corridor.ts`、`npm run build`。预览构建后分别从桌面漫游展厅、手机列表和英文设计记录进入，检查开场播放与跳过、旋转缩放、专注度、暗场和扫描开关。禁用 WebGL 2 后检查图片与语言切换。

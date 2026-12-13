# LUMINA · 光之雕塑

产品设计展架 02.05 使用 `lumina` 作为项目 ID。首页漫游画廊与列表共用 `src/catalog/data.ts` 里的中英文资料和封面。独立作品目录的旧链接 `projects.html#case/desktop-light` 仍然有效。

- `/projects/lumina/` 直接进入互动展厅。英文链接为 `/projects/lumina/?lang=en`。切换语言保留当前灯具、灯光与视角。
- `/projects.html#case/lumina` 包含设计记录及展厅入口。

## 文件与构建

`projects/lumina/index.html` 是独立的 Vite 入口，和作品集共用 Three.js、Geist 及 Instrument Serif。样式只在展厅中加载。使用本站原有的 `npm run build`，Netlify 发布 `dist/`。作品页及所有运行时资源均由本站托管。

`projects/lumina/src/lamps/` 存放三件作品的程序化几何。`main.js` 管理铭牌、语言及调光控件。`gallery.js` 管理视角、缓动、帧率调节与资源回收。`finish.js`、`studio.js`、`optics.js` 分别控制材质、灯光环境和后期泛光。

`public/lumina/cover.webp` 是三盏灯的 4∶3 合照，供展架和案例页使用。另三张单灯渲染图仅在 WebGL 2 不可用时加载。这时仍然可以切换作品与语言，页面会隐藏需要实时渲染的控件。

## 发布检查

运行 `npm run lint`、`node --import tsx scripts/check-corridor.ts`、`npm run build` 和 `npm run preview`。从首页产品设计展架、手机列表和独立目录进入展厅，检查灯具切换、拖动、调光、语言和左上角返回链接。关闭 WebGL 2 时检查静态预览。

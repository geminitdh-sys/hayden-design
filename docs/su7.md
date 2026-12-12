# 视线之内 · SU7 座舱

## 入口

- 首页画廊和 `/projects.html` 共用 `src/catalog/data.ts`。产品设计 02.02 沿用原展位 ID `mobility-console`。
- `/projects/su7` 是中文案例，`/projects/su7?lang=en` 是英文案例。页面由 `src/pages/Su7Case.tsx` 和 `src/pages/su7-case.css` 实现。可用 `#tasks`、`#inspect`、`#light`、`#test` 直达章节。
- `/su7/` 为独立的中文交互演示。P 挡左上角的「设计手记」回到案例。从英文案例进入时，返回链接保留语言选项。

## 修改内容

`public/su7/` 存放画廊封面、影棚主图、案例截图和模型署名。封面为 4∶3，界面截图为 16∶10。更换设计稿时请保留初版对照图，并核对文案中的演示数值与交互反馈。

`su7/index.html` 是网站的独立 Vite 入口，样式限定在这份 HTML 内。React 组件和着色器在 `su7/src/`。原型通过 Vite 从 `su7/xiaomi_su7.glb` 导入模型，进入原型后才发起请求。模型与脚本均由本站提供。展示模型时保留案例页和 `public/su7/credits.txt` 中的作者、许可和改动说明。

## 本地检查

```sh
npm install
npm run dev
```

从首页「产品设计」选择 SU7，尝试切换语言、场景和视觉对比。进入演示后点前轮查看 150 mm，选择运动后才降到 110 mm。进入 D 挡和夜间专注分别触发接管，确认静音只停止提示音，解除预警后恢复原状态。若浏览器不支持 WebGL 2，可以通过演示页链接回到四种场景的图解。

```sh
npm run lint
node --import tsx scripts/check-corridor.ts
npm run build
npm run preview
```

现有 Netlify 配置使用 `npm run build` 并发布 `dist`。构建同时生成首页、独立目录和 `dist/su7/index.html`。案例链接走 React Router 的 SPA 回退，演示链接走静态 HTML。维护此版本时直接修改网站仓库中的文件。

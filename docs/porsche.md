# Porsche 911 GT3 · 3D 交互式选配器

首页 UI/UX 展廊左侧第一幅与手机列表共用 01.04。展廊只请求 16∶10 的 `public/porsche/cover.webp`，在选择作品后才加载选配器和车辆。

- `/projects/porsche/` 打开中文体验，`/projects/porsche/?lang=en` 打开英文体验。页内切换语言保留镜头和配置，左上角箭头返回首页作品区。
- `/projects.html#case/porsche` 展示设计记录、模型署名、8.6 秒演示和体验入口。原链接 `/projects.html#case/attention-atlas` 也指向这里。
- 入口位于 `projects/porsche/index.html`。车漆拖尾由 `src/paintSweep.js` 控制，卡钳凝聚效果见 `src/caliperParticles.js`。保存的配置只写入本机浏览器。
- `public/porsche/gt3.glb` 和 `occlusion.bin` 的顶点顺序一一对应。替换模型时需要重新生成遮蔽数据，校准网格索引、灯组、车轮与热点。原始模型为 kjxws 的 Porsche 911 GT3 RS，修改和许可见 [CREDITS.txt](../public/porsche/CREDITS.txt)。
- 设备无法启动 WebGL 2 或无法加载模型时，显示可点播的 `finishes.mp4` 及返回入口。

运行 `npm run lint`、`node --import tsx scripts/check-corridor.ts` 和 `npm run build`。预览时分别从展墙、窄屏列表和设计记录进入，检查换色、制动特写、灯光、保存、截图和返回路径。

# SOMA · 空间智能住宅

首页的 UI/UX 设计展架和作品列表共用编号 01.06。点击作品打开实时住宅。展廊和列表只加载 16∶10 晨雾封面，住宅代码和两张天空贴图通过独立的 Vite 入口加载。

- `/projects/soma/` 打开中文原型，`/projects/soma/?lang=en` 打开英文原型。切换语言会保留当前视角、天色和自主权限。点击左上角的 SOMA 返回首页作品区。
- `/projects.html#case/soma` 展示中英设计记录、20 秒静音演示与交互入口。原占位链接 `/projects.html#case/field-notes` 同样指向这条记录。
- `public/soma/cover.webp` 和 `public/soma/tour.mp4` 均来自该场景的实际渲染。当 WebGL 2 无法启动时，`projects/soma/src/fallback.js` 使用同一组封面和视频，访客点按后开始播放。
- `projects/soma/src/horizon.js` 使用两张生成的山湖和星空贴图，按山脊轮廓合成动态云层、湖面反光与夜空。`roof.js` 负责八段顶棚的可逆行程。`scene.js` 把开度同步到室内光照、植被、微尘和悬浮体。空间响应和传感读数均为本地模拟。

## 空间音乐

点击右上角音符，选择慢速钢琴改编的《D 大调卡农》、竖琴与钢琴的《湖面微光》或钟琴与弦乐的《星河入梦》。首次进入保持静音。曲目和音量保存在本机，三首单曲按需加载，切换时交叉淡化。暂停时音频时钟停止。更换意图或语言保留音乐，开启天穹时混入轻风。

音频位于 `projects/soma/src/music/`，钢琴来自 Gonzalo 和 Roberto 录制的 [FreePats Upright Piano KW](https://freepats.zenvoid.org/Piano/acoustic-grand-piano.html#UprightKW) 单音采样，按 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 发布。竖琴、弦乐和钟琴采用程序合成。

## 验证

运行 `npm run lint`、`node --import tsx scripts/check-corridor.ts` 和 `npm run build`。预览时检查首页内墙、手机列表、设计记录和旧链接。开顶后切换至极夜星空，再切换语言，确认机位和天穹状态不变。禁用 WebGL 2 时检查视频播放与返回链接。

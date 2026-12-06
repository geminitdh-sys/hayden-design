# 首屏弧形项目卡墙

## 替换内容

编辑 `src/lib/portrait/projectGalleryConfig.ts` 中的 `PROJECTS`：

```ts
{
  id: "conning-display",
  code: "03",
  title: "CONNING DISPLAY",
  titleZh: "船舶驾控台",
  category: "NAVIGATION / CONTROL",
  categoryZh: "导航 / 控制",
  image: "./projects/wave-radar/cover.png", // 对应 public 下的图片
  href: "/projects/conning-display",
}
```

`image: null` 使用自动生成的 960 × 560 暗色矢量卡片。图片下载中或失败时仍显示占位卡；成功后自动 cover 裁切，使用相同的暗调、悬停和光源效果。替换图片后请检查文字是否已包含在图片内，因为实图会替换整张纹理。

标题、分类同时提供中英文，跟随全站语言状态。默认七项均跳转 `#projects`；`PortraitScene` 也支持 `onProjectSelect(project)` 回调，提供回调时优先执行回调。

## 调整弧墙

同文件的 `CAROUSEL_CONFIG` 控制半径、弧心、纵向位置、卡片尺寸、总弧度和漂移速度。窄屏自动缩小卡片；姓名和标语附近局部淡出，保留原来的文字位置。

## 渲染与交互

- 完整 GLB 的归一化合并网格用作背景色剪影，复用粒子的头部旋转和入场 uniforms。
- 相同 Three.js group-order 下，卡片、剪影、人物、微尘/光斑的 `renderOrder` 依次为 1、2、3、4。
- 卡片复用现有 RAF；离屏或隐藏标签页停止。暂停及减少动态模式静止，只在输入、尺寸或语言变化时重绘。
- 指针命中使用真实人物采样点形成的缓存剪影，避免穿过人物点击背景卡片。Tab 可访问对应的双语链接。
- 没有新增人物几何体或修改原 GLB。

## 验证

```sh
npm run lint
node --import tsx scripts/check-portrait.ts
node --import tsx scripts/check-gallery.ts
npm run build
```

另需在浏览器检查着色器画面、点击/触摸、1440 px 桌面和 375 px 手机布局。自动化检查中的 Canvas 桩只测试数据、布局和资源生命周期，不替代实际画面验证。

import { useEffect, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowUpRight, ChevronsLeftRight } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { assetUrl } from "../lib/assetUrl";
import "./su7-case.css";

const media = (file: string) => assetUrl("/su7/" + file);
type Frame = { image: string; label: string; title: string; note: string };

function Walkthrough({ frames, label, initial = 0, reverse = false }: {
  frames: Frame[]; label: string; initial?: number; reverse?: boolean;
}) {
  const [current, select] = useState(initial);
  return (
    <div className={reverse ? "story reverse" : "story"}>
      <div className="choices" role="group" aria-label={label}>
        {frames.map(({ image, label, title, note }, index) => (
          <button key={image} aria-pressed={index === current} onClick={() => select(index)}>
            <small>{label}</small><b>{title}</b><span>{note}</span>
          </button>
        ))}
      </div>
      <figure className="screen">
        <img loading="lazy" decoding="async" src={media(frames[current].image + ".webp")}
          alt={frames[current].label + " · " + frames[current].title} />
      </figure>
    </div>
  );
}

function FinishComparison({ en }: { en: boolean }) {
  const [split, setSplit] = useState(44);
  const colors = [
    ["#05080F", en ? "Studio black" : "影棚黑"], ["#00B8FF", en ? "Bay blue" : "海湾电光蓝"],
    ["#5CE1FF", en ? "Markers" : "高亮标注"], ["#F59E0B", en ? "Takeover" : "接管预警"],
  ];
  return (
    <>
      <div className="palette">{colors.map(([color, name]) => (
        <span key={color} style={{ "--swatch": color } as CSSProperties}>{name}<code>{color}</code></span>
      ))}</div>
      <div className="compare screen" style={{ "--split": split + "%" } as CSSProperties}>
        <img loading="lazy" src={media("ride-inspect.webp")} alt={en ? "Revised blue highlights" : "精修后的蓝色高光与深色玻璃面板"} />
        <img loading="lazy" className="old" src={media("ride-color-before.webp")} alt={en ? "Original grey-blue surfaces" : "初版灰蓝车漆与面板"} />
        <i aria-hidden="true"><ChevronsLeftRight size={21} /></i>
        <input type="range" min="0" max="100" value={split} onChange={e => setSplit(e.currentTarget.valueAsNumber)}
          aria-label={en ? "Percentage of original design shown" : "显示初版画面的百分比"} />
      </div>
      <div className="compare-tools">
        <button onClick={() => setSplit(100)}>{en ? "Before" : "精修前"}</button>
        <button onClick={() => setSplit(50)}>{en ? "Drag to compare" : "拖动分隔线对比"}</button>
        <button onClick={() => setSplit(0)}>{en ? "After" : "精修后"}</button>
      </div>
    </>
  );
}

export default function Su7Case() {
  const [params, setParams] = useSearchParams();
  const { setLanguage } = useLanguage();
  const en = params.get("lang") === "en";
  const t = (zh: string, english: string) => en ? english : zh;
  const demo = media(en ? "?lang=en" : "");
  useEffect(() => {
    // The app scrolls before this lazy route has mounted on a direct chapter link.
    const chapter = window.location.hash.slice(1);
    if (chapter) document.getElementById(chapter)?.scrollIntoView();
  }, []);
  useEffect(() => {
    const original = document.title;
    document.title = (en ? "In View · SU7 HMI" : "视线之内 · SU7 座舱") + " — Hayden Design";
    setLanguage(en ? "en" : "zh");
    return () => { document.title = original; };
  }, [en, setLanguage]);

  const scenarios: Frame[] = [
    {
      image: "park", label: t("驻车", "Park"), title: t("我要调哪里？", "Where is the control?"),
      note: t("知道功能名，可以从左侧直接操作。只知道部件位置，也可以在车上点一下，先看它的状态。",
        "Use a named shortcut on the left or tap a part on the car to inspect its current setting."),
    },
    {
      image: "drive", label: t("巡航", "Cruise"), title: t("车速多少，往哪开？", "How fast, and where next?"),
      note: t("车速接替左侧车控，前方光带标出路径。周围车辆只保留轮廓，让自己的车更好辨认。",
        "Speed takes the place of controls. A blue ribbon traces the route and simplified traffic keeps the car easy to pick out."),
    },
    {
      image: "zen", label: t("夜间", "Night focus"), title: t("什么可以暂时收起？", "What can fade away?"),
      note: t("车速和路径留在原位，音乐、空调与导航卡片淡出。这样也会暂时丢失下一次转向信息，值得单独验证。",
        "Speed and path stay in place. Media, climate and navigation fade out. The next turn disappears too, a trade-off I want to test."),
    },
    {
      image: "alert", label: t("接管", "Takeover"), title: t("现在需要我做什么？", "What should I do now?"),
      note: t("光带在障碍物前截止，蓝色转为琥珀红。顶部直接写出动作。即使静音，指令和障碍仍在。",
        "The path turns amber and stops before the obstacle. A direct instruction stays visible even with the sound muted."),
    },
  ];
  const iterations: Frame[] = [
    {
      image: "ride-before", label: t("初版 · 点击前轮", "First version · Tap the wheel"),
      title: t("直接切换到 110 mm", "Drops to 110 mm"),
      note: t("查看和调节共用一次点击。想看当前高度，却先改变了高度。",
        "An inspection tap doubles as a command. Trying to read the height changes it."),
    },
    {
      image: "ride-inspect", label: t("改版 · 同样点击前轮", "Revision · Tap the same wheel"),
      title: t("保持标准 150 mm", "Stays at 150 mm"),
      note: t("圆点只负责定位。当前高度和另一个可选高度同时出现。",
        "The camera moves in. Both heights are visible, with the current one selected."),
    },
    {
      image: "ride-low", label: t("改版 · 选择低趴运动", "Revision · Select Sport"),
      title: t("选定后再下降 40 mm", "Lowers by 40 mm on request"),
      note: t("从标注进入时多一次选择。熟悉功能的人仍可通过左侧快捷键一步切换。",
        "Inspection now takes one extra tap to make a change. The named shortcut still works in a single tap."),
    },
  ];
  const enter = <a className="enter" href={demo}>{t("体验座舱", "Try demo")}<ArrowUpRight size={17} /></a>;
  return (
    <div className="su7-case" id="su7-top">
      <header className="wrap">
        <Link className="back" to="/#projects"><ArrowLeft size={16} />{t("返回画廊", "Gallery")}</Link>
        <nav aria-label={t("设计手记目录", "Case contents")}>
          <a href="#tasks">{t("场景拆解", "Scenarios")}</a>
          <a href="#inspect">{t("交互迭代", "Iteration")}</a>
          <a href="#light">{t("视觉推敲", "Color")}</a>
          <a href="#test">{t("验证记录", "Review")}</a>
        </nav>
        <div className="actions">
          <button className="lang" onClick={() => setParams(en ? {} : { lang: "en" }, { replace: true })}
            aria-label={t("Switch to English", "切换到中文")}>{t("EN", "中文")}</button>
          {enter}
        </div>
      </header>
      <main>
        <section className="hero wrap">
          <img fetchPriority="high" src={media("studio.jpg")} alt={t("海湾蓝 SU7 在影棚灯带下的实时渲染", "Realtime render of a bay blue SU7 in the studio")} />
          <div className="intro">
            <div className="tag">SU7　/　{t("座舱 HMI 概念设计", "COCKPIT CONCEPT")}</div>
            <h1>{t("视线之内", "In View")}</h1>
            <p>{t("车开起来以后，屏幕上还该留下什么？", "What belongs on screen once the car starts moving?")}</p>
            <p>{t("我用一段从驻车到夜间接管的行程，推敲驾驶者每次看向中控时，最先需要找到的信息。",
              "I followed one journey from parking to a nighttime takeover to decide what a driver should see first at each glance.")}</p>
          </div>
        </section>
        <dl className="wrap facts">
          <div><dt>{t("项目定位", "Context")}</dt><dd>{t("独立概念作品 · 非官方", "Independent, unofficial concept")}</dd></div>
          <div><dt>{t("我的工作", "My role")}</dt><dd>{t("信息层级、车控交互、原型开发", "Information hierarchy, interaction, code")}</dd></div>
          <div><dt>{t("原型载体", "Medium")}</dt><dd>{t("16∶10 中控屏 · 实时 3D", "16∶10 display · Real-time 3D")}</dd></div>
        </dl>

        <section id="tasks" className="wrap chapter">
          <div className="tag">01　/　{t("场景拆解", "Scenarios")}</div>
          <h2>{t("同一块屏幕，四个不同的问题", "One display, four questions")}</h2>
          <p className="lead">{t("我把每个场景压缩成一句驾驶者会问的话，用它决定什么应该留在前景。驻车时，车身是操作对象。挂入 D 挡后，镜头绕到车尾，车身就成了判断道路位置的参照。",
            "I framed each scene as a question. In Park, the car is a surface to interact with. In Drive, the camera swings behind it and the car becomes a reference for lane position.")}</p>
          <Walkthrough label={t("切换场景截图", "Explore scenarios")} frames={scenarios} />
        </section>
        <section id="inspect" className="wrap chapter">
          <div className="tag">02　/　{t("交互迭代", "Iteration")}</div>
          <h2>{t("只想看看前轮，车身却降了 40 mm", "I tapped the wheel and the car dropped 40 mm")}</h2>
          <p className="lead">{t("初版让车身圆点和左侧按钮执行同一条指令。走查时，我点了一下前轮，镜头拉近的同时悬架从 150 mm 降到 110 mm。圆点没有文字，很难提前判断这次点击会改变车身高度。",
            "In my first walkthrough, the wheel marker and the suspension shortcut ran the same command. As the camera zoomed in, the height changed from 150 to 110 mm. Nothing about the unlabelled dot suggested it would lower the car.")}</p>
          <Walkthrough label={t("对照前轮标注交互", "Compare wheel interactions")} frames={iterations} initial={1} reverse />
        </section>
        <section id="light" className="wrap chapter">
          <div className="tag">03　/　{t("视觉推敲", "Color and material")}</div>
          <h2>{t("让蓝色说明哪里能操作", "Blue points to the controls")}</h2>
          <p className="lead">{t("初版的车漆和面板都带着一层灰。我把影棚暗部压到午夜黑，用薄蓝边勾出当前选择。白色留给功能名，亮蓝色留给图标、数值和车身圆点。夜间专注会收起这层辉光。",
            "The paint and panels shared a grey cast. I deepened the shadows, edged selections in blue and kept labels white. Cyan picks out icons, values and markers. Night focus dials the glow back.")}</p>
          <FinishComparison en={en} />
        </section>
        <section id="test" className="wrap chapter">
          <div className="tag">04　/　{t("验证记录", "Prototype review")}</div>
          <h2>{t("提示音停了，接管请求还在", "Muting the sound leaves the request visible")}</h2>
          <p className="lead">{t("初版出现障碍时，导航和音乐仍占据画面。改版先收起这些内容，把“静音”和“解除预警”分开。前者只影响声音，后者才让画面回到之前的状态。",
            "Navigation and media competed with the warning in the first version. I hid both during takeover and separated muting from dismissal. Only dismissal restores the previous view.")}</p>
          <div className="pair">
            <figure><img loading="lazy" src={media("takeover-before.webp")} alt={t("初版预警仍显示底栏", "Original warning with the dock visible")} />
              <figcaption>{t("初版　/　导航、歌曲与预警同时可见", "Before　/　Directions and music compete with the alert")}</figcaption></figure>
            <figure><img loading="lazy" src={media("takeover-after.webp")} alt={t("改版预警隐藏导航与底栏", "Revised warning without navigation or dock")} />
              <figcaption>{t("改版　/　为指令和路面留出空间", "After　/　Room for the instruction and the road")}</figcaption></figure>
          </div>
          <div className="notes">
            <article><h3>{t("已在浏览器验证", "Checked in the browser")}</h3>
              <p>{t("分别从普通巡航和夜间专注触发预警。静音后提示卡仍然可见，解除后普通巡航恢复底栏，夜间专注继续隐藏底栏。空调设定保留。",
                "I triggered alerts from daytime cruise and night focus. Muting kept the message visible. Dismissing restored the dock only in daytime. The climate setting survived both transitions.")}</p></article>
            <article><h3>{t("还需要驾驶者验证", "Still to test with drivers")}</h3>
              <p>{t("我想在模拟器中对比两版夜间界面，一版隐藏导航，一版保留下一次转向。记录错过出口、主动找回导航的次数和每次看屏的时长。目前只做了原型走查，尚无实车或用户测试数据。",
                "I would compare two night layouts in a simulator, with and without the next turn. I would track missed exits, navigation recalls and glance duration. No driver or on-road studies have been conducted.")}</p></article>
          </div>
          <div className="try"><p>{t("试试点前轮查看悬架，再切到 D 挡模拟接管。", "Try the wheel marker, then switch to Drive and trigger a takeover. The demo uses Chinese controls.")}</p>{enter}</div>
        </section>
      </main>
      <footer className="wrap">
        <p>{t("独立概念原型。车速、续航和悬架高度均为演示值。", "Independent concept. Speed, range and ride height are simulated.")}<br />
          <a href="https://sketchfab.com/3d-models/xiaomi-su7-ca2cda599f5341068c992c9f44551bf9">Xiaomi SU7</a> · GT Cars: Hyperspeed · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
          {t("。场景调整了车漆、灯光与姿态。", ". Paint, lighting and stance adapted in the scene.")}</p>
        <a href="#su7-top">{t("回到开头 ↑", "Back to top ↑")}</a>
      </footer>
    </div>
  );
}

import { useState } from "react";
import { useReducedMotion } from "motion/react";
import { Pause, Play } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { useSessionTelemetry, formatSessionTime } from "../hooks/useSessionTelemetry";
import { assetUrl } from "../lib/assetUrl";
import ContactChannels from "./ContactChannels";
import "./system-footer.css";


export default function SystemFooter() {
  const { language } = useLanguage();
  const en = language === "en";
  const reduced = !!useReducedMotion();
  const { host, seconds, explored, total, running } = useSessionTelemetry();
  const [paused, setPaused] = useState(false);
  return (
    <footer ref={host} id="system-footer" className="system-footer" data-running={running && !reduced && !paused} aria-label={en ? "System status and contact" : "系统状态与联系方式"}>
      <div className="section-width">
        <div className="system-footer-grid">
          <div className="system-footer-brand">
            <p className="system-footer-kicker">{en ? "01 / IDENTITY" : "01 / 设计身份"}</p>
            <a href="#home" className="system-footer-wordmark" aria-label={en ? "Hayden Design — back to top" : "Hayden Design — 返回顶部"}>HAYDEN <span>+</span> DESIGN</a>
            <p>{en ? "Connecting human factors research, engineering thinking, and interface design." : "以人因研究连接工程思维与界面设计。"}</p>
            <nav aria-label={en ? "Footer navigation" : "页脚导航"}>
              <a href="#projects">{en ? "Project gallery" : "作品画廊"}</a>
              <a href="#capabilities">{en ? "Capabilities" : "核心能力"}</a>
              <a href="#about">{en ? "About" : "关于我"}</a>
            </nav>
            <span className="system-footer-coordinate">{en ? "QINGDAO / ZHAOQING" : "青岛 / 肇庆"}</span>
          </div>

          <div className="system-footer-telemetry">
            <p className="system-footer-kicker">02 / SESSION TELEMETRY{!en && <span>本次访问</span>}</p>
            <dl>
              <div><dt>{!en && <span>前台停留</span>}SESSION TIME</dt><dd><time dateTime={`PT${seconds}S`} aria-live="off">{formatSessionTime(seconds)}</time></dd></div>
              <div><dt>{!en && <span>已浏览区块</span>}SECTIONS EXPLORED</dt><dd>{String(explored).padStart(2, "0")} <span>/ {String(total).padStart(2, "0")}</span></dd></div>
            </dl>
            <div className="system-signal-heading">
              <span>{!en && <b>注意力信号</b>}ATTENTION SIGNAL</span>
              <button type="button" onClick={() => setPaused(value => !value)} disabled={reduced} aria-pressed={paused} aria-label={reduced ? (en ? "Signal animation reduced" : "信号动态已简化") : paused ? (en ? "Resume attention signal" : "继续信号动画") : (en ? "Pause attention signal" : "暂停信号动画")}>
                {paused || reduced ? <Play size={12} aria-hidden="true" /> : <Pause size={12} aria-hidden="true" />}
              </button>
            </div>
            <div className="system-signal-track" aria-hidden="true"><span /></div>
            <p className="system-telemetry-note">{en ? "LOCAL ONLY · Visible-page time. Signal is a visual rhythm." : "仅在本地计算 · 前台停留计时，信号为节奏示意。"}</p>
          </div>

          <div className="system-footer-contact">
            <p className="system-footer-kicker">{en ? "03 / CONTACT CHANNEL" : "03 / 联系通道"}</p>
            <ContactChannels />
          </div>
        </div>
        <div className="system-footer-baseline">
          <span>© 2026 HAYDEN DESIGN. {en ? "ALL RIGHTS RESERVED." : "版权所有。"}</span>
          <a href={assetUrl(`/model-credits.html#${en ? "en" : "zh"}`)}>{en ? "PORTRAIT MODEL CREDITS" : "粒子肖像 · 模型鸣谢"}</a>
          <span><i aria-hidden="true" />{en ? "END OF TRANSMISSION / KEEP EXPLORING" : "本页探索告一段落 / 保持好奇"}</span>
        </div>
      </div>
    </footer>
  );
}

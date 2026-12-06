import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, Check, Copy, Download, Pause, Play } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { useSessionTelemetry, formatSessionTime } from "../hooks/useSessionTelemetry";
import { assetUrl } from "../lib/assetUrl";
import { LAB_EASE } from "../lib/labMotion";
import "./system-footer.css";

const EMAILS = ["geminitdh@gmail.com", "gemini_tdh@163.com"];

export default function SystemFooter() {
  const { language } = useLanguage();
  const en = language === "en";
  const reduced = !!useReducedMotion();
  const { host, seconds, explored, total, running } = useSessionTelemetry();
  const [paused, setPaused] = useState(false);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const [copying, setCopying] = useState(false);
  const resetCopy = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; clearTimeout(resetCopy.current); };
  }, []);

  const copyEmails = async () => {
    if (copying) return;
    setCopying(true);
    clearTimeout(resetCopy.current);
    try {
      await navigator.clipboard.writeText(EMAILS.join("\n"));
      if (!mounted.current) return;
      setCopyState("copied");
      resetCopy.current = setTimeout(() => setCopyState("idle"), 2400);
    } catch {
      if (mounted.current) setCopyState("failed");
    } finally {
      if (mounted.current) setCopying(false);
    }
  };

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
              <a href="#method">{en ? "Method" : "设计流程"}</a>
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
            <div className="system-footer-emails">{EMAILS.map(email => <a key={email} href={`mailto:${email}`}>{email}</a>)}</div>
            <div className="system-copy-row">
              <button type="button" className="system-copy-button" onClick={copyEmails} disabled={copying} aria-label={en ? "Copy both email addresses" : "复制两个邮箱地址"}>
                {copyState === "copied" ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                {en ? "Copy emails" : "一键复制邮箱"}
              </button>
              <span className="system-copy-status" role="status" aria-live="polite">
                <AnimatePresence mode="wait" initial={false}>
                  {copyState === "copied" && <motion.span key="copied" initial={{ opacity: 0, y: reduced ? 0 : 3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : .25, ease: LAB_EASE }}>{en ? "COPIED ✓" : "已复制 ✓"}</motion.span>}
                </AnimatePresence>
              </span>
            </div>
            {copyState === "failed" && <p className="system-copy-error" role="status">{en ? "Copy unavailable. Select an email address to copy it manually." : "复制未完成，请选中邮箱地址手动复制。"}</p>}
            <div className="system-footer-actions">
              <a className="system-footer-resume" href={assetUrl("/resume-hayden.pdf")} target="_blank" rel="noopener noreferrer"><Download size={14} aria-hidden="true" />{en ? "Resume PDF" : "下载简历 PDF"}<ArrowUpRight size={15} aria-hidden="true" /></a>
              <a className="system-footer-mail" href={`mailto:${EMAILS[0]}`}>{en ? "Write an email" : "发送邮件"}<ArrowUpRight size={14} aria-hidden="true" /></a>
            </div>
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

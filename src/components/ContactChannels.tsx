import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, ArrowUpRight } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useLanguage } from "../context/LanguageContext";
import { assetUrl } from "../lib/assetUrl";
import { LAB_EASE } from "../lib/labMotion";
import "./system-footer.css";
const EMAILS = ["geminitdh@gmail.com", "gemini_tdh@163.com"];

export default function ContactChannels() {
  const { language } = useLanguage();
  const en = language === "en";
  const reduced = !!useReducedMotion();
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

  return <div className="system-footer-contact">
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
    <a className="runway-social" href="https://github.com/geminitdh-sys" target="_blank" rel="noopener noreferrer">GitHub <ArrowUpRight size={14} /></a>
  </div>;
}

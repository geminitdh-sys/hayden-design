import { motion, useReducedMotion } from "motion/react";
import { LAB_EASE } from "../lib/labMotion";

/** A single reveal over the existing hairline; it never runs an idle animation. */
export default function SectionDivider() {
  const reduced = useReducedMotion();
  return (
    <div className="lab-section-divider" aria-hidden="true">
      <motion.span
        className="section-width"
        initial={reduced ? false : { scaleX: 0, opacity: 0 }}
        whileInView={{ scaleX: 1, opacity: 1 }}
        viewport={{ once: true, amount: 1 }}
        transition={{ duration: reduced ? 0 : 0.95, ease: LAB_EASE }}
      />
    </div>
  );
}

'use client';

import { useRef, type CSSProperties, type ReactNode } from 'react';
import { useInViewport } from './hooks/useInViewport';
import { AirDiagram, FrostDiagram, HeatDiagram } from './PrincipleDiagrams';
import './design-principles.css';

const principles = [
  ['物理属性', 'Physical'],
  ['熟悉行为', 'Familiar'],
  ['产品交互', 'Interaction'],
  ['体验结果', 'Experience'],
];

const studies = [
  {
    product: '冰箱', name: 'Frost Veil', color: '#B4D5F7', Diagram: FrostDiagram,
    title: '物态即状态：隐藏 → 显现 → 消退',
    insight: '霜面变化不仅是视觉装饰，更是系统状态的表达。待机隐匿于机身，触摸擦开显露信息，任务结束后重新归霜，弱化界面存在感。',
    physical: '冰霜融凝', familiar: '雾面画画',
    results: [{ label: '完成任务', count: 9 }, { label: '容易理解', count: 7 }],
    timing: '均时 16s',
  },
  {
    product: '油烟机', name: 'Aroma Field', color: '#E6B87A', Diagram: AirDiagram,
    title: '顺应空气直觉，而非发明新手势',
    insight: '香气不是总要被全部吸走。借用人们原本就会对空气做出的反应，以「前后」调节气流强弱，以「左右」调节气流范围。',
    physical: '气流烟雾', familiar: '扇香与驱散',
    results: [{ label: '手势直观', count: 9 }, { label: '愿意使用', count: 8 }],
  },
  {
    product: '灶台', name: 'Thermal Arc', color: '#FF7A2F', Diagram: HeatDiagram,
    title: '体验前置，参数后置的分层表达',
    insight: '横向选「做什么」，纵向定「到什么程度」。先通过方向直觉完成核心操作，再以数值反馈程度，降低烹饪时的认知成本。',
    physical: '热与边界', familiar: '沿边缘点火',
    results: [{ label: '理解滑动逻辑', count: 8 }],
    reflection: '自然交互不自动等于更易用，触控边界需更明确。',
  },
];
const sampleSize = 9;

function Reveal({ className = '', children, delay = 0 }: {
  className?: string; children: ReactNode; delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInViewport(ref);
  return (
    <div ref={ref} className={`bts-reveal ${className}`} data-visible={visible} style={{ animationDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

function PrincipleFlow() {
  return (
    <>
      <Reveal className="bts-intro">
        <h2>一套原则，三种隐喻语言<span lang="en">One Principle, Three Metaphors</span></h2>
        <p>我们不为厨具统一一套按钮系统，而是让每种交互从产品自身的物理属性与人们已有的行为中自然生长。</p>
      </Reveal>
      <Reveal className="bts-flow" delay={100}>
        <div className="bts-signal" aria-hidden="true"><i /></div>
        <ol>
          {principles.map(([label, english], i) => (
            <li key={english} style={{ animationDelay: `${2 * i}s` }}>
              {label}<span lang="en">{english}</span>
            </li>
          ))}
        </ol>
      </Reveal>
    </>
  );
}

type StudyProps = { study: typeof studies[number]; index: number };

function StudyCard({ study, index }: StudyProps) {
  const { Diagram, product, name, title, insight, physical, familiar, color } = study;
  const ref = useRef<HTMLElement>(null);
  const visible = useInViewport(ref);
  return (
    <article ref={ref} className="bts-card bts-reveal" data-visible={visible}
      style={{ '--bts-accent': color, animationDelay: `${index * 100}ms` } as CSSProperties}>
      <div className="bts-diagram"><Diagram visible={visible}/></div>
      <div className="bts-copy">
        <p className="bts-product"><span>0{index + 1}</span> {product} <span lang="en">{name}</span></p>
        <h3>{title}</h3>
        <p className="bts-insight">{insight}</p>
        <dl>
          <div><dt>物理属性</dt><dd>{physical}</dd></div>
          <div><dt>熟悉行为</dt><dd>{familiar}</dd></div>
        </dl>
      </div>
    </article>
  );
}

function ValidationStrip() {
  return (
    <section className="bts-validation" aria-label="原型验证">
      <Reveal className="bts-validation-title">
        <h3>原型验证</h3>
        <p>{sampleSize} 位同事参与测试</p>
      </Reveal>
      <ul className="bts-columns">
        {studies.map(({ product, results, timing, reflection, color }, i) => (
          <li key={product} className="bts-result">
            <Reveal delay={i * 100}>
              <h4><i style={{ backgroundColor: color }}/>{product} {timing && <span>{timing}</span>}</h4>
              {results.map(({ label, count }, row) => (
                <div key={label} className="bts-measure">
                  <span>{label}</span>
                  <span className="bts-track" aria-hidden="true">
                    <i style={{
                      width: `${count / sampleSize * 100}%`,
                      backgroundColor: color,
                      animationDelay: `${180 + i * 100 + row * 100}ms`,
                    }} />
                  </span>
                  <span className="bts-score"><b>{count}</b>/{sampleSize}</span>
                </div>
              ))}
              {reflection && <p><span>反思</span>{reflection}</p>}
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}

function FinalStatement() {
  return (
    <Reveal className="bts-statement">
      <span lang="en">FINAL STATEMENT</span>
      <h2>超越屏幕 <em>≠</em> 去掉屏幕</h2>
      <p>具有体验感的交互，不是给每件设备装上一块屏幕，而是让交互减少不必要的抽象，重新回归到现实世界，回归到人本身。</p>
    </Reveal>
  );
}

export function DesignPrinciplesSection({ className = '' }: { className?: string }) {
  return (
    <section lang="zh-CN" aria-label="设计点与主题解析" className={`bts-design ${className}`}>
      <PrincipleFlow />
      <ul className="bts-columns">
        {studies.map((study, index) => (
          <li key={study.name}><StudyCard study={study} index={index} /></li>
        ))}
      </ul>
      <ValidationStrip />
      <FinalStatement />
    </section>
  );
}

export default DesignPrinciplesSection;

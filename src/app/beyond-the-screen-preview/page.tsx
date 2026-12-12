'use client';

import { useState } from 'react';
import { AromaFieldDemo, DesignPrinciplesSection, FrostVeilDemo, ThermalArcDemo } from '../../components/beyond-the-screen';

const studies = [
  { Demo: FrostVeilDemo, name: 'Frost Veil', title: '冰箱 · 与冰交互', color: '#B4D5F7',
    hint: '按住划出三笔，擦开冰霜', gesture: 'M3 16C8 3 15 3 9 12S10 22 21 6' },
  { Demo: AromaFieldDemo, name: 'Aroma Field', title: '油烟机 · 与空气交互', color: '#E6B87A',
    hint: '向上轻推留香，左右快挥强排', gesture: 'M3 15h18m-15-3-3 3 3 3m12-6 3 3-3 3M12 12V3M9 6l3-3 3 3' },
  { Demo: ThermalArcDemo, name: 'Thermal Arc', title: '灶台 · 与弧线交互', color: '#FF7A2F',
    hint: '沿底边滑动选模式，沿右边调节程度', gesture: 'M3 19h9a7 7 0 0 0 7-7V3m-3 3 3-3 3 3M6 16l-3 3 3 3' },
];

export default function BeyondTheScreenPreview() {
  const [stacked, setStacked] = useState(false);
  return (
    <main lang="zh-CN" className="min-h-screen bg-[#0a0a0b] font-sans text-[#f4f4f5] antialiased">
      <div className="mx-auto w-[91%] max-w-[1380px] pt-[clamp(32px,6vh,76px)] pb-14 max-[960px]:max-w-[600px]">
        <header className="mb-[clamp(28px,4.6vh,56px)] flex items-end justify-between gap-4">
          <div>
            <div className="mb-4 flex items-center gap-3 font-mono text-[11px] tracking-[.19em] text-[#b8b8be]">
              <svg aria-hidden="true" width="32" height="23" viewBox="0 0 32 23" fill="none" stroke="#FF7A2F" strokeWidth="1.6">
                {[0, 6, 12].map(x => <rect key={x} x={x + 6} y="2" width="11" height="19" rx="3" transform="skewX(-13)"/>)}
              </svg>
              INTERACTION LAB
            </div>
            <h1 className="flex flex-wrap items-baseline gap-x-5 gap-y-2 text-[clamp(36px,4vw,60px)] leading-[1.15] font-semibold tracking-tight">
              超越屏幕
              <span className="text-[.78em] font-normal tracking-[-.045em] text-[#96969c]" style={{ fontFamily: '"Portrait Geist", Arial, sans-serif' }}>Beyond the Screen</span>
            </h1>
          </div>
          <div role="group" aria-label="预览布局" className="flex rounded-xl border border-white/10 bg-white/[.025] p-1 max-[960px]:hidden">
            {['并排', '单列'].map((name, i) => (
              <button key={name} type="button" onClick={() => setStacked(i === 1)} aria-pressed={Number(stacked) === i}
                className="flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-xs text-white/55 transition-colors duration-300 ease-out hover:text-white aria-pressed:bg-white/10 aria-pressed:text-white">
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" fill="none" strokeWidth="1.2">
                  {i === 0 ? <><rect x="1" y="2" width="14" height="12" rx="2" /><path d="M5.7 2v12m4.6-12v12"/></> :
                    <><rect x="1" y="2" width="14" height="5" rx="1.5" /><rect x="1" y="9" width="14" height="5" rx="1.5" /></>}
                </svg>
                {name}
              </button>
            ))}
          </div>
        </header>
        <div className={`grid gap-x-[clamp(16px,1.6vw,28px)] gap-y-12 ${stacked ? 'mx-auto max-w-[860px]' : 'min-[961px]:grid-cols-3'}`}>
          {studies.map(({ Demo, name, title, color, hint, gesture }, i) => (
            <section key={name} className="min-w-0">
              <Demo />
              <div className="mt-5 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <span className="mr-1 font-mono text-[13px]" style={{ color }}>0{i + 1}</span>
                <h2 className="text-[clamp(17px,1.4vw,21px)] font-medium tracking-wide">{title}</h2>
                <span className="text-sm text-[#949498]">{name}</span>
              </div>
              <p className="mt-2.5 flex items-center gap-3 text-[13px] leading-6 text-[#a8a8ae]">
                <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <path d={gesture} />
                </svg>
                {hint}
              </p>
            </section>
          ))}
        </div>
        <p className="mt-10 flex items-center gap-2.5 border-t border-white/10 pt-5 text-xs leading-5 text-[#929298]">
          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.6" strokeLinejoin="round">
            <path d="m4 3 15 8-6 1.5 4.5 6-3 2-4.5-6-3.5 5z"/>
          </svg>
          直接操作即可接管演示，停止操作 5 秒后自动恢复。
        </p>
        <DesignPrinciplesSection />
      </div>
    </main>
  );
}

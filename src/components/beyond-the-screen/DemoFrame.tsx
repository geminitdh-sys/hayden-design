'use client';

import type { ReactNode } from 'react';
import type { DemoController } from './hooks/useDemoController';
import type { DemoProps } from './types';

type FrameProps = Pick<DemoProps, 'className' | 'showControls'> & {
  controller: DemoController;
  label: string;
  children: ReactNode;
};

const button = 'flex h-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/35 text-white/90 backdrop-blur-md transition duration-300 ease-out hover:bg-black/60 focus-visible:outline-2 focus-visible:outline-white active:scale-95';

export function DemoFrame({ controller, className, showControls, label, children }: FrameProps) {
  const { rootRef, playing, toggle, reset, press } = controller;
  const action = playing ? '暂停自动演示' : '开启自动演示';
  return (
    <div ref={rootRef} role="group" aria-label={label} className={`w-full min-w-0 max-w-full [container-type:inline-size] ${className ?? ''}`}>
      <div className="relative isolate h-[clamp(410px,120cqw,560px)] overflow-hidden rounded-2xl border border-white/10 bg-[#0A0A0B] font-sans text-white select-none">
        <div className="absolute inset-0" onPointerDownCapture={event => press(event.pointerId)}>
          {children}
        </div>
        {showControls && (
          <div className="absolute top-3.5 right-3.5 z-30 flex gap-1.5">
            <button type="button" title={action} aria-label={action} onClick={toggle}
              className={`${button} gap-1.5 px-3 text-[11px] tracking-wide`}>
              <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
                {playing ? <path d="M2.5 1.5H5v9H2.5zm4.5 0h2.5v9H7z"/> : <path d="M2.5 1.25 10.4 6l-7.9 4.75z"/>}
              </svg>
              {playing ? '自动演示' : '手动交互'}
            </button>
            <button type="button" title="重置" aria-label="重置" onClick={reset} className={`${button} group w-8`}>
              <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="transition-transform duration-500 ease-out group-hover:-rotate-45">
                <path d="M3.5 10a8.5 8.5 0 1 1 1.7 7M3.5 4.5V10H9"/>
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

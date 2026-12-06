'use client';

import { useState, type ReactNode } from 'react';

/** 스몰 화면·예식 전 화면의 메뉴(탭). 스탠다드·프리미엄 기록 화면의 탭과 같은 모양 */
export function RecordMenu({ items, initial }: { items: { key: string; label: string; content: ReactNode }[]; initial?: string }) {
  const [tab, setTab] = useState(initial ?? items[0]?.key);
  const current = items.find((i) => i.key === tab) ?? items[0];
  return (
    <>
      <div className="wbr-bar">
        <div className="wbr-tabs" role="tablist" aria-label="메뉴">
          {items.map((i) => (
            <button key={i.key} role="tab" id={`tab-${i.key}`} aria-controls={`panel-${i.key}`} aria-selected={tab === i.key} className="wbr-tab" onClick={() => setTab(i.key)}>
              {i.label}
            </button>
          ))}
        </div>
      </div>
      <div id={`panel-${current.key}`} role="tabpanel" aria-labelledby={`tab-${current.key}`} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        {current.content}
      </div>
    </>
  );
}

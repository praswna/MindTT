// 서브 패널 — 12 서브 그리드. 각 서브의 회전을 미리보기.

import React from 'react';
import { SERVES } from '../engine/serves.js';
import { makeSpin } from '../engine/types.js';
import { labelForSpin } from '../engine/labels.js';

const COL_LABEL = ['하회전', '상회전', '횡회전', '너클'];
const COL_COLOR = ['#fb923c', '#34d399', '#60a5fa', '#94a3b8'];

export default function ServePanel({ onServe }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
      {[0, 1, 2, 3].map((col) => (
        <div key={col} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ fontSize: '10px', fontWeight: 700, color: COL_COLOR[col], textAlign: 'center' }}>{COL_LABEL[col]}</div>
          {SERVES.filter((s) => s.col === col).map((s) => {
            const label = labelForSpin(makeSpin(s.spin[0], s.spin[1]));
            return (
              <button key={s.id} onClick={() => onServe(s.id, 0.3 + Math.random() * 0.4)}
                style={{ padding: '8px 4px', borderRadius: '10px', border: `1.5px solid ${COL_COLOR[col]}55`,
                  background: 'rgba(30,41,59,0.95)', color: '#e2e8f0', cursor: 'pointer',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                <span style={{ fontSize: '15px' }}>{label.glyph}</span>
                <span style={{ fontSize: '10px', fontWeight: 700 }}>{s.ko}</span>
                <span style={{ fontSize: '8px', color: 'rgba(148,163,184,0.8)' }}>{s.depth < 0.35 ? '짧게' : '길게'} · {s.speed}km/h</span>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

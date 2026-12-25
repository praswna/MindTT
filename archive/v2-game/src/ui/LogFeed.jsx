// 랠리 로그 피드.

import React from 'react';

const COLOR = { player: '#6ee7b7', opponent: '#fca5a5', system: '#facc15' };

export default function LogFeed({ log }) {
  return (
    <div style={{ background: 'rgba(15,23,42,0.7)', borderRadius: '10px', padding: '8px',
      height: '96px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '3px',
      border: '1px solid rgba(148,163,184,0.15)' }}>
      {log.length === 0 && <span style={{ fontSize: '11px', color: 'rgba(148,163,184,0.5)' }}>경기 기록이 여기 표시됩니다.</span>}
      {log.map((e) => (
        <div key={e.id} style={{ fontSize: '11px', color: COLOR[e.who] || '#cbd5e1', lineHeight: 1.3 }}>
          {e.text}
          {e.prob != null && (
            <span style={{ marginLeft: 4, fontSize: '9px', color: 'rgba(148,163,184,0.6)' }}>({Math.round(e.prob * 100)}%)</span>
          )}
        </div>
      ))}
    </div>
  );
}

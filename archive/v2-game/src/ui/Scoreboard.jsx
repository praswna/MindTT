// 점수판 — 점수, 서버 표시, 랠리 카운트.

import React from 'react';
import { KO } from './ko.js';

function Side({ name, score, serving, mine }) {
  return (
    <div style={{ flex: 1, textAlign: 'center', padding: '6px',
      background: mine ? 'rgba(52,211,153,0.1)' : 'rgba(248,113,113,0.1)', borderRadius: '10px',
      border: serving ? `1.5px solid ${mine ? '#34d399' : '#f87171'}` : '1.5px solid transparent' }}>
      <div style={{ fontSize: '11px', color: mine ? '#6ee7b7' : '#fca5a5', fontWeight: 700 }}>
        {name}{serving && <span style={{ marginLeft: 4, fontSize: '9px', opacity: 0.85 }}>🏓{KO.serverMark}</span>}
      </div>
      <div style={{ fontSize: '30px', fontWeight: 900, color: '#f1f5f9', lineHeight: 1.1 }}>{score}</div>
    </div>
  );
}

export default function Scoreboard({ score, server, rallyShots }) {
  return (
    <div style={{ display: 'flex', gap: '8px', alignItems: 'stretch' }}>
      <Side name={KO.me} score={score.player} serving={server === 'PLAYER'} mine />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minWidth: '44px' }}>
        <span style={{ fontSize: '9px', color: 'rgba(148,163,184,0.8)' }}>{KO.rallyShots}</span>
        <span style={{ fontSize: '18px', fontWeight: 800, color: '#facc15' }}>{rallyShots}</span>
      </div>
      <Side name={KO.opp} score={score.opponent} serving={server === 'OPPONENT'} />
    </div>
  );
}

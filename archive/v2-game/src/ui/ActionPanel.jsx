// 액션 패널 — 문맥 민감 샷 버튼. 각 버튼이 예상 성공%와 나가는 회전을 실시간 표시.

import React, { useState } from 'react';
import { legalStrokes } from '../engine/match.js';
import { strokeSuccessProbability, computeOutgoingSpin } from '../engine/physics.js';
import { labelForSpin } from '../engine/labels.js';
import { PROB_COLOR, KO } from './ko.js';

export default function ActionPanel({ ball, disabled, onStroke }) {
  const [placement, setPlacement] = useState(0.5); // 0=크로스(좌), 1=스트레이트(우) 느낌
  if (!ball) return null;
  const strokes = legalStrokes(ball);

  const attacks = strokes.filter((s) => s.kind === 'ATTACK');
  const defenses = strokes.filter((s) => s.kind === 'DEFENSE');

  const Btn = (stroke) => {
    const p = strokeSuccessProbability(ball, stroke, { skill: 1 });
    const out = labelForSpin(computeOutgoingSpin(ball.spin, stroke));
    const col = PROB_COLOR(p);
    return (
      <button
        key={stroke.id}
        disabled={disabled}
        onClick={() => onStroke(stroke.id, placement)}
        style={{
          flex: '1 1 30%', minWidth: '92px', padding: '8px 6px', borderRadius: '10px',
          border: `1.5px solid ${col}55`, background: disabled ? 'rgba(30,41,59,0.5)' : 'rgba(30,41,59,0.95)',
          color: '#e2e8f0', cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.5 : 1,
          display: 'flex', flexDirection: 'column', gap: '2px', alignItems: 'center',
        }}
      >
        <span style={{ fontSize: '13px', fontWeight: 700 }}>{stroke.glyph} {stroke.ko}</span>
        <span style={{ fontSize: '13px', fontWeight: 800, color: col }}>{Math.round(p * 100)}%</span>
        <span style={{ fontSize: '9px', color: 'rgba(148,163,184,0.9)' }}>→ {out.glyph} {out.short}</span>
      </button>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {/* 코스 선택 */}
      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
        <span style={{ fontSize: '10px', color: 'rgba(148,163,184,0.9)' }}>{KO.placement}:</span>
        {[['크로스', 0.15], ['가운데', 0.5], ['스트레이트', 0.85]].map(([lbl, v]) => (
          <button key={lbl} disabled={disabled} onClick={() => setPlacement(v)}
            style={{ flex: 1, padding: '4px', borderRadius: '8px', fontSize: '10px', fontWeight: 700,
              border: '1px solid rgba(148,163,184,0.3)', cursor: disabled ? 'default' : 'pointer',
              background: Math.abs(placement - v) < 0.01 ? 'rgba(52,211,153,0.25)' : 'rgba(30,41,59,0.8)',
              color: Math.abs(placement - v) < 0.01 ? '#6ee7b7' : '#94a3b8' }}>
            {lbl}
          </button>
        ))}
      </div>
      {attacks.length > 0 && (
        <div>
          <div style={{ fontSize: '10px', color: '#f87171', fontWeight: 700, marginBottom: '4px' }}>공격</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>{attacks.map(Btn)}</div>
        </div>
      )}
      {defenses.length > 0 && (
        <div>
          <div style={{ fontSize: '10px', color: '#60a5fa', fontWeight: 700, marginBottom: '4px' }}>수비 / 컨트롤</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>{defenses.map(Btn)}</div>
        </div>
      )}
    </div>
  );
}

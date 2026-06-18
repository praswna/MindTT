// 스핀 위젯 — 실제 2D 스핀축을 표시 (옛 lookup 각도 테이블 대체).
// 방향 = atan2(lr, tb): 상회전 위 / 하회전 아래 / 횡회전 좌우 / 복합은 대각선.

import React from 'react';
import { SPIN_MAX } from '../engine/types.js';
import { labelForSpin, spinRpm } from '../engine/labels.js';

export default function SpinWidget({ spin, size = 72 }) {
  const label = spin ? labelForSpin(spin) : null;
  const rpm = spin ? spinRpm(spin) : 0;
  const mag = spin ? Math.min(1, Math.hypot(spin.tb, spin.lr) / SPIN_MAX) : 0;
  const knuckle = mag < 0.08;

  const cx = size / 2, cy = size / 2, R = size / 2 - 8;
  // 화면 좌표: tb>0(상회전)이 위(-y), lr>0이 오른쪽(+x)
  const angle = spin ? Math.atan2(spin.lr, spin.tb) : 0; // 0 = 위
  const len = R * (0.35 + 0.65 * mag);
  const tipX = cx + len * Math.sin(angle);
  const tipY = cy - len * Math.cos(angle);
  const color = label ? label.color : 'rgba(148,163,184,0.4)';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ position: 'absolute', inset: 0 }}>
          <circle cx={cx} cy={cy} r={R} fill="rgba(15,23,42,0.6)" stroke="rgba(148,163,184,0.25)" strokeWidth="1.5" />
          {/* 십자 가이드 */}
          <line x1={cx} y1={cy - R} x2={cx} y2={cy + R} stroke="rgba(148,163,184,0.12)" strokeWidth="1" />
          <line x1={cx - R} y1={cy} x2={cx + R} y2={cy} stroke="rgba(148,163,184,0.12)" strokeWidth="1" />
          {!knuckle && spin && (
            <>
              <defs>
                <marker id="spinArrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
                  <polygon points="0,0 7,3.5 0,7" fill={color} />
                </marker>
              </defs>
              <line x1={cx} y1={cy} x2={tipX} y2={tipY} stroke={color} strokeWidth="3"
                strokeLinecap="round" markerEnd="url(#spinArrow)"
                style={{ filter: `drop-shadow(0 0 4px ${color})` }} />
              <circle cx={cx} cy={cy} r="3" fill={color} />
            </>
          )}
          {knuckle && (
            <text x={cx} y={cy + 5} fontSize="16" textAnchor="middle" fill="#94a3b8">✕</text>
          )}
        </svg>
      </div>
      <div style={{ fontSize: '10px', fontWeight: 700, color }}>{label ? label.short : '—'}</div>
      <div style={{ fontSize: '9px', color: 'rgba(148,163,184,0.8)' }}>{rpm} RPM</div>
    </div>
  );
}

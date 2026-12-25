// 속도 위젯 — 반원 스피드미터 (옛 renderSpeedWidget 포팅).

import React from 'react';
import { MAX_SPEED } from '../engine/types.js';
import { SPEED_COLOR } from './ko.js';

export default function SpeedWidget({ speed = 0, size = 72 }) {
  const pct = Math.min(1, speed / MAX_SPEED);
  const cx = size / 2, cy = size * 0.56, R = size / 2 - 10;
  const startDeg = 150, sweepDeg = 240; // 좌하 → 우하
  const toRad = (d) => (d * Math.PI) / 180;
  const arcX = (d) => cx + R * Math.cos(toRad(d));
  const arcY = (d) => cy + R * Math.sin(toRad(d));
  const endDeg = startDeg + sweepDeg * pct;
  const bgPath = `M ${arcX(startDeg)} ${arcY(startDeg)} A ${R} ${R} 0 1 1 ${arcX(startDeg + sweepDeg)} ${arcY(startDeg + sweepDeg)}`;
  const lg = sweepDeg * pct > 180 ? 1 : 0;
  const fgPath = `M ${arcX(startDeg)} ${arcY(startDeg)} A ${R} ${R} 0 ${lg} 1 ${arcX(endDeg)} ${arcY(endDeg)}`;
  const col = SPEED_COLOR(speed);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ position: 'absolute', inset: 0 }}>
          <path d={bgPath} fill="none" stroke="rgba(148,163,184,0.18)" strokeWidth="5" strokeLinecap="round" />
          {pct > 0 && (
            <path d={fgPath} fill="none" stroke={col} strokeWidth="5" strokeLinecap="round"
              style={{ filter: `drop-shadow(0 0 4px ${col})` }} />
          )}
          <text x={cx} y={cy - 2} fontSize="18" fontWeight="800" textAnchor="middle" fill={col}>
            {Math.round(speed)}
          </text>
          <text x={cx} y={cy + 12} fontSize="8" textAnchor="middle" fill="rgba(148,163,184,0.8)">km/h</text>
        </svg>
      </div>
      <div style={{ fontSize: '10px', fontWeight: 700, color: 'rgba(148,163,184,0.9)' }}>속도</div>
    </div>
  );
}

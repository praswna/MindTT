// 탁구대 — 연속 depth/lane 위치 + 경로 화살표. 옛 4x2 격자 렌더 포팅.

import React from 'react';
import { labelForSpin } from '../engine/labels.js';

// owner 가 친 공은 owner 반대편 코트로 날아간다.
// 세로축 y: 0(위, 상대 엔드라인) … 1(아래, 내 엔드라인). 가로축 x = lane.
// 공의 소유자(다음 타구자)가 PLAYER면 내 코트(아래쪽 depth), OPPONENT면 상대 코트(위쪽).
function ballXY(ball) {
  if (!ball) return null;
  const x = ball.lane; // 0..1
  // depth 0 = 네트, 1 = 엔드라인. 소유자 코트 방향으로.
  const y = ball.owner === 'PLAYER'
    ? 0.5 + ball.depth * 0.46   // 네트(0.5) → 내 엔드라인(0.96)
    : 0.5 - ball.depth * 0.46;  // 네트(0.5) → 상대 엔드라인(0.04)
  return { x, y };
}

function fromXY(ball) {
  if (!ball || !ball.from) return null;
  const x = ball.from.lane;
  // 직전 접점은 친 사람(=현재 소유자 반대편) 코트
  const y = ball.owner === 'PLAYER'
    ? 0.5 - ball.from.depth * 0.46
    : 0.5 + ball.from.depth * 0.46;
  return { x, y };
}

export default function Table({ ball }) {
  const W = 200, H = 360;
  const pos = ballXY(ball);
  const from = fromXY(ball);
  const meta = ball ? labelForSpin(ball.spin) : null;

  const cross = ball && ball.from && Math.abs(ball.from.lane - ball.lane) > 0.25;
  const sc = cross ? '#34d399' : '#fbbf24';
  const sc2 = cross ? '#6ee7b7' : '#fde68a';

  return (
    <div style={{ background: '#1a4d8c', borderRadius: '10px', border: '5px solid #0f2a52', boxShadow: '0 8px 32px rgba(0,0,0,0.6)', position: 'relative', aspectRatio: '152.5/274', width: '100%' }}>
      {/* 센터 라인 */}
      <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: '1px', background: 'rgba(255,255,255,0.28)', transform: 'translateX(-50%)' }} />
      {/* 네트 */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: '50%', height: '3px', background: 'rgba(255,255,255,0.85)', transform: 'translateY(-50%)', boxShadow: '0 0 8px rgba(255,255,255,0.4)' }} />
      {/* 코트 라벨 */}
      <span style={{ position: 'absolute', top: '6px', left: '8px', fontSize: '10px', fontWeight: 700, color: 'rgba(255,255,255,0.25)' }}>상대 코트</span>
      <span style={{ position: 'absolute', bottom: '6px', left: '8px', fontSize: '10px', fontWeight: 700, color: 'rgba(255,255,255,0.25)' }}>내 코트</span>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} preserveAspectRatio="none">
        {from && pos && (
          <>
            <defs>
              <linearGradient id="pathGrad" gradientUnits="userSpaceOnUse" x1={from.x * W} y1={from.y * H} x2={pos.x * W} y2={pos.y * H}>
                <stop offset="0%" stopColor={sc} stopOpacity="0.1" />
                <stop offset="60%" stopColor={sc} stopOpacity="0.8" />
                <stop offset="100%" stopColor={sc2} stopOpacity="1" />
              </linearGradient>
              <marker id="pathHead" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                <polygon points="0,0 8,4 0,8" fill={sc2} />
              </marker>
            </defs>
            <line x1={from.x * W} y1={from.y * H} x2={pos.x * W} y2={pos.y * H} stroke={sc} strokeWidth="6" opacity="0.12" strokeLinecap="round" />
            <line x1={from.x * W} y1={from.y * H} x2={pos.x * W} y2={pos.y * H} stroke="url(#pathGrad)" strokeWidth="2.5" strokeLinecap="round" markerEnd="url(#pathHead)" />
          </>
        )}
      </svg>

      {/* 공 */}
      {pos && meta && (
        <div style={{
          position: 'absolute', left: `${pos.x * 100}%`, top: `${pos.y * 100}%`,
          width: '26px', height: '26px', borderRadius: '50%', background: meta.color,
          border: '1.5px solid rgba(255,255,255,0.5)', transform: 'translate(-50%,-50%)',
          boxShadow: `0 0 18px 6px ${meta.color}66`, transition: 'left 0.4s ease, top 0.4s ease',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px',
        }}>{meta.glyph}</div>
      )}
    </div>
  );
}

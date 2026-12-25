// 스핀 벡터 → 한국어 라벨/색/글리프 파생 (옛 이산 enum 대체, 표시 전용)

import { SPIN_MAX } from './types.js';

// 스핀 축 각도(도). atan2(lr, tb): 위=상회전, 아래=하회전, 좌우=횡회전.
export function spinAxisDeg(spin) {
  // 화면 좌표: 상회전(tb>0)이 위쪽(-90°)을 향하도록 매핑
  return (Math.atan2(spin.lr, spin.tb) * 180) / Math.PI;
}

export function spinRpm(spin) {
  return Math.round(Math.hypot(spin.tb, spin.lr));
}

// 들어온/나가는 공의 회전을 사람이 읽는 라벨로
export function labelForSpin(spin) {
  const mag = Math.hypot(spin.tb, spin.lr);
  if (mag < SPIN_MAX * 0.08) {
    return { ko: '무회전', short: '너클', glyph: '⚪', color: '#94a3b8' };
  }
  const tb = spin.tb;
  const lr = spin.lr;
  const tbDom = Math.abs(tb) >= Math.abs(lr) * 0.8;
  const lrDom = Math.abs(lr) >= Math.abs(tb) * 0.8;
  const strong = mag > SPIN_MAX * 0.55 ? '강한 ' : '';

  if (tbDom && lrDom) {
    // 복합 회전
    const v = tb > 0 ? '상' : '하';
    return {
      ko: `${strong}횡${v}회전`,
      short: `횡${v}`,
      glyph: tb > 0 ? '🟢' : '🟠',
      color: tb > 0 ? '#34d399' : '#fb923c',
    };
  }
  if (Math.abs(tb) >= Math.abs(lr)) {
    return tb > 0
      ? { ko: `${strong}상회전`, short: '상회전', glyph: '🌀', color: '#34d399' }
      : { ko: `${strong}하회전`, short: '하회전', glyph: '🔻', color: '#fb923c' };
  }
  return { ko: `${strong}횡회전`, short: '횡회전', glyph: '↔️', color: '#60a5fa' };
}

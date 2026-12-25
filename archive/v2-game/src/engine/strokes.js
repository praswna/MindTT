// 샷 정의 — 선언적 물리 스펙. 성공률/나가는 스핀은 엔진(physics.js)이 이 필드로 계산.
//
// racketAngle: -1 완전 닫힘(상회전을 눌러 덮음) … +1 완전 열림(하회전을 들어올림)
// idealTb:     이 샷이 잘 받는 들어온 tb (정규화 -1..1)
// tbTransfer:  들어온 tb가 부호 포함 얼마나 전달/반전되는가 (음수 = 회전 반전)
// addTb/addLr: 샷 자체가 더하는 스핀 (정규화)
// lrTransfer:  들어온 횡회전이 얼마나 살아남는가
// idealDepth/idealHeight: [lo, hi] 적합 구간
// power:       나가는 속도 계수 (0..1, MAX_SPEED 기준)
// baseRisk:    완벽한 공에서도 남는 최소 리스크
// sidePenalty: 미보정 횡회전에 대한 민감도
// speedSensitivity: 빠른 공에 대한 타이밍 민감도
// 플래그: kill(스매시), makesShort(스톱), makesHigh(로빙)

export const STROKES = {
  // ── 공격 (닫힌 라켓, 상회전 부여) ──
  DRIVE: {
    id: 'DRIVE', ko: '드라이브', glyph: '🔥', kind: 'ATTACK',
    racketAngle: -0.55, idealTb: 0.45, tbTransfer: -0.85, addTb: 0.45, lrTransfer: 0.55,
    idealDepth: [0.55, 1.0], idealHeight: [0.25, 0.8],
    power: 0.62, baseRisk: 0.14, sidePenalty: 0.30, speedSensitivity: 0.30,
  },
  LOOP: {
    id: 'LOOP', ko: '루프', glyph: '🌀', kind: 'ATTACK',
    racketAngle: 0.35, idealTb: -0.6, tbTransfer: -1.0, addTb: 0.45, lrTransfer: 0.5,
    idealDepth: [0.5, 1.0], idealHeight: [0.1, 0.7],
    power: 0.5, baseRisk: 0.12, sidePenalty: 0.30, speedSensitivity: 0.25,
  },
  POWER_DRIVE: {
    id: 'POWER_DRIVE', ko: '파워드라이브', glyph: '💥', kind: 'ATTACK',
    racketAngle: -0.35, idealTb: 0.2, tbTransfer: -0.9, addTb: 0.55, lrTransfer: 0.45,
    idealDepth: [0.5, 1.0], idealHeight: [0.3, 0.85],
    power: 0.9, baseRisk: 0.20, sidePenalty: 0.40, speedSensitivity: 0.30,
  },
  COUNTER_DRIVE: {
    id: 'COUNTER_DRIVE', ko: '카운터', glyph: '🌀', kind: 'ATTACK',
    racketAngle: -0.7, idealTb: 0.7, tbTransfer: -0.7, addTb: 0.5, lrTransfer: 0.6,
    idealDepth: [0.45, 1.0], idealHeight: [0.25, 0.75],
    power: 0.78, baseRisk: 0.18, sidePenalty: 0.35, speedSensitivity: 0.35,
  },
  FLICK: {
    id: 'FLICK', ko: '플릭', glyph: '⚡', kind: 'ATTACK',
    racketAngle: 0.30, idealTb: -0.2, tbTransfer: -0.6, addTb: 0.5, lrTransfer: 0.4,
    idealDepth: [0.0, 0.45], idealHeight: [0.05, 0.5],
    power: 0.55, baseRisk: 0.24, sidePenalty: 0.45, speedSensitivity: 0.30,
  },
  CHIQUITA: {
    id: 'CHIQUITA', ko: '치키타', glyph: '🎯', kind: 'ATTACK',
    racketAngle: 0.30, idealTb: -0.3, tbTransfer: -0.7, addTb: 0.55, addLr: 0.6, lrTransfer: 0.3,
    idealDepth: [0.0, 0.45], idealHeight: [0.05, 0.45],
    power: 0.5, baseRisk: 0.32, sidePenalty: 0.40, speedSensitivity: 0.30,
  },
  SMASH: {
    id: 'SMASH', ko: '스매시', glyph: '💥', kind: 'ATTACK',
    racketAngle: -0.4, idealTb: 0.0, tbTransfer: -0.5, addTb: 0.4, lrTransfer: 0.3,
    idealDepth: [0.3, 1.0], idealHeight: [0.65, 1.0],
    power: 1.0, baseRisk: 0.10, sidePenalty: 0.25, speedSensitivity: 0.20, kill: true,
  },

  // ── 수비 / 컨트롤 ──
  BLOCK: {
    id: 'BLOCK', ko: '블록', glyph: '🛡️', kind: 'DEFENSE',
    racketAngle: -0.45, idealTb: 0.6, tbTransfer: 0.65, addTb: 0.1, lrTransfer: 0.8,
    idealDepth: [0.4, 1.0], idealHeight: [0.15, 0.7],
    power: 0.35, baseRisk: 0.11, sidePenalty: 0.50, speedSensitivity: 0.40,
  },
  SHORT_BLOCK: {
    id: 'SHORT_BLOCK', ko: '쇼트', glyph: '🔷', kind: 'DEFENSE',
    racketAngle: -0.4, idealTb: 0.55, tbTransfer: 0.5, addTb: 0.05, lrTransfer: 0.7,
    idealDepth: [0.0, 0.6], idealHeight: [0.15, 0.6],
    power: 0.4, baseRisk: 0.14, sidePenalty: 0.50, speedSensitivity: 0.35,
  },
  PUSH: {
    id: 'PUSH', ko: '보스커트', glyph: '✂️', kind: 'DEFENSE',
    racketAngle: 0.6, idealTb: -0.6, tbTransfer: 0.7, addTb: -0.35, lrTransfer: 0.6,
    idealDepth: [0.0, 0.7], idealHeight: [0.0, 0.5],
    power: 0.3, baseRisk: 0.09, sidePenalty: 0.55, speedSensitivity: 0.30,
  },
  CUT: {
    id: 'CUT', ko: '맞커트', glyph: '🔻', kind: 'DEFENSE',
    racketAngle: 0.7, idealTb: 0.4, tbTransfer: -0.4, addTb: -0.6, lrTransfer: 0.5,
    idealDepth: [0.5, 1.0], idealHeight: [0.1, 0.7],
    power: 0.35, baseRisk: 0.16, sidePenalty: 0.50, speedSensitivity: 0.35,
  },
  STOP: {
    id: 'STOP', ko: '스톱', glyph: '🅾️', kind: 'DEFENSE',
    racketAngle: 0.5, idealTb: -0.5, tbTransfer: 0.5, addTb: -0.25, lrTransfer: 0.5,
    idealDepth: [0.0, 0.35], idealHeight: [0.0, 0.4],
    power: 0.12, baseRisk: 0.20, sidePenalty: 0.50, speedSensitivity: 0.60, makesShort: true,
  },
  LOB: {
    id: 'LOB', ko: '로빙', glyph: '🪂', kind: 'DEFENSE',
    racketAngle: 0.3, idealTb: 0.3, tbTransfer: -0.3, addTb: 0.5, lrTransfer: 0.3,
    idealDepth: [0.3, 1.0], idealHeight: [0.1, 1.0],
    power: 0.45, baseRisk: 0.13, sidePenalty: 0.30, speedSensitivity: 0.20, makesHigh: true,
  },
};

export const STROKE_LIST = Object.values(STROKES);

// 샷 리졸버 — 옛 executeAttack + 수비 분기 전체를 대체하는 단일 함수.

import { MAX_SPEED, clamp, other, makeBall } from './types.js';
import { strokeSuccessProbability, successTerms, computeOutgoingSpin } from './physics.js';

// 실패 시 가장 나쁜 적합성 항을 읽어 사실적인 한국어 실패 메시지 생성
export function classifyFailure(ball, stroke) {
  const t = successTerms(ball, stroke);
  const entries = [
    ['spin', t.spinTerm],
    ['depth', t.depthTerm],
    ['height', t.heightTerm],
    ['speed', t.speedTerm],
    ['side', t.sideTerm],
    ['knuckle', t.knuckleTerm],
  ];
  const worst = entries.reduce((a, b) => (b[1] < a[1] ? b : a))[0];
  const openRacket = stroke.racketAngle > 0;
  switch (worst) {
    case 'spin':
      return openRacket
        ? '회전을 못 이기고 공이 길게 떴습니다! (오버)'
        : '회전에 눌려 네트에 걸렸습니다!';
    case 'depth':
      return ball.depth < 0.35 ? '짧은 공에 손이 따라가지 못했습니다!' : '깊은 공에 밀렸습니다!';
    case 'height':
      return ball.height > 0.6 ? '뜬공을 끝내지 못하고 빗나갔습니다!' : '낮은 공을 띄우지 못했습니다!';
    case 'speed':
      return '파워에 밀려 라켓이 밀렸습니다!';
    case 'side':
      return '횡회전에 방향이 꺾여 사이드 아웃!';
    case 'knuckle':
      return '무회전에 타이밍이 어긋났습니다!';
    default:
      return '실수로 공이 빗나갔습니다!';
  }
}

// 단일 샷 해결. rng() ∈ [0,1).
export function resolveStroke(ball, stroke, rng, { skill = 1.0, placement = 0.5 } = {}) {
  const prob = strokeSuccessProbability(ball, stroke, { skill });
  if (rng() > prob) {
    return { ok: false, prob, reason: classifyFailure(ball, stroke) };
  }

  const outSpin = computeOutgoingSpin(ball.spin, stroke);
  // 나가는 속도: 들어온 속도를 일부만 이어받고 샷 파워로 결정 (랠리가 무한 가속하지 않도록).
  const outSpeed = clamp(
    ball.speed * 0.25 + stroke.power * MAX_SPEED * (0.5 + 0.28 * rng()),
    14, MAX_SPEED,
  );
  const outHeight = stroke.makesHigh ? 0.85 : stroke.kill ? 0.5 : 0.25 + 0.3 * rng();
  const outDepth = stroke.makesShort ? 0.18 + 0.1 * rng() : 0.6 + 0.35 * rng();

  const nextBall = makeBall({
    spin: outSpin,
    speed: outSpeed,
    depth: outDepth,
    height: outHeight,
    lane: clamp(placement, 0, 1),
    side: placement < 0.5 ? 'BH' : 'FH',
    owner: other(ball.owner),
    from: { lane: ball.lane, depth: ball.depth },
    tag: stroke.kill ? 'KILL' : null,
  });

  return { ok: true, prob, ball: nextBall, isKill: !!stroke.kill && outSpeed > 80 };
}

// 엔진 단위 체크 — `node src/engine/__checks__/physics.checks.js` 로 실행 (프레임워크 불필요).
// 물리 매치업이 의도대로 창발하는지 회귀 가드.

import { makeBall, makeSpin } from '../types.js';
import { STROKES } from '../strokes.js';
import { strokeSuccessProbability, computeOutgoingSpin } from '../physics.js';
import { chooseAiStroke, DIFFICULTY } from '../../ai/opponent.js';
import { mulberry32 } from '../rng.js';

let pass = 0, fail = 0;
function check(name, cond, detail = '') {
  if (cond) { pass++; console.log(`  ✓ ${name}`); }
  else { fail++; console.log(`  ✗ ${name}  ${detail}`); }
}

const heavyBack = makeBall({ spin: makeSpin(-3200, 0), depth: 0.85, height: 0.3, speed: 42 });
const heavyTop  = makeBall({ spin: makeSpin(3000, 0),  depth: 0.8,  height: 0.4, speed: 70 });
const highBall  = makeBall({ spin: makeSpin(1500, 0),  depth: 0.6,  height: 0.9, speed: 45 });
const lowBall   = makeBall({ spin: makeSpin(500, 0),   depth: 0.6,  height: 0.3, speed: 45 });
const shortBack = makeBall({ spin: makeSpin(-3000, 0), depth: 0.2,  height: 0.2, speed: 30 });

const P = (ball, key) => strokeSuccessProbability(ball, STROKES[key]);

console.log('— 성공률 매치업 —');
check('LOOP vs 하회전 > 0.5',  P(heavyBack, 'LOOP')  > 0.5,  `=${P(heavyBack,'LOOP').toFixed(2)}`);
check('DRIVE vs 하회전 < 0.25', P(heavyBack, 'DRIVE') < 0.25, `=${P(heavyBack,'DRIVE').toFixed(2)}`);
check('BLOCK vs 상회전 0.45~0.78', P(heavyTop,'BLOCK') > 0.45 && P(heavyTop,'BLOCK') < 0.78, `=${P(heavyTop,'BLOCK').toFixed(2)}`);
check('PUSH vs 상회전 < 0.25',  P(heavyTop, 'PUSH')  < 0.25, `=${P(heavyTop,'PUSH').toFixed(2)}`);
check('SMASH vs 높은공 > 0.7',  P(highBall, 'SMASH') > 0.7,  `=${P(highBall,'SMASH').toFixed(2)}`);
check('SMASH vs 낮은공 < 0.25', P(lowBall,  'SMASH') < 0.25, `=${P(lowBall,'SMASH').toFixed(2)}`);
check('PUSH vs 하회전 > 0.6',   P(shortBack,'PUSH')  > 0.6,  `=${P(shortBack,'PUSH').toFixed(2)}`);

console.log('— 스핀 반전/보존 —');
check('하회전 + LOOP → 상회전(tb>0)', computeOutgoingSpin(heavyBack.spin, STROKES.LOOP).tb > 0);
check('하회전 + PUSH → 하회전 보존(tb<0)', computeOutgoingSpin(shortBack.spin, STROKES.PUSH).tb < 0);
check('상회전 + CUT → 하회전 반전(tb<0)', computeOutgoingSpin(heavyTop.spin, STROKES.CUT).tb < 0);
check('상회전 + BLOCK → 상회전 유지(tb>0)', computeOutgoingSpin(heavyTop.spin, STROKES.BLOCK).tb > 0);

console.log('— AI 스핀 읽기 (몬테카를로) —');
// "스핀을 읽는다" = 하회전에 열린 라켓(racketAngle>=0) 샷을 골라,
// 네트에 처박히는 닫힌 라켓 샷(드라이브/블록)을 피한다.
const rng = mulberry32(12345);
let open = 0;
for (let i = 0; i < 2000; i++) {
  const s = chooseAiStroke(heavyBack, DIFFICULTY.NORMAL, rng);
  if (s.racketAngle >= 0) open++;
}
check('중급 AI 하회전에 열린 라켓 샷 > 80%', open / 2000 > 0.8, `=${(open / 20).toFixed(0)}%`);

// 고급 AI 는 뜬공을 스매시로 응징해야 한다.
let smash = 0;
for (let i = 0; i < 2000; i++) {
  const s = chooseAiStroke(highBall, DIFFICULTY.HARD, rng);
  if (s.id === 'SMASH') smash++;
}
check('고급 AI 뜬공 스매시 > 50%', smash / 2000 > 0.5, `=${(smash / 20).toFixed(0)}%`);

console.log(`\n결과: ${pass} 통과 / ${fail} 실패`);
if (fail > 0) process.exit(1);

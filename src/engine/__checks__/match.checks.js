// 경기 루프 통합 체크 — AI vs AI 풀 매치를 엔진으로 직접 시뮬레이션.
// 게임이 11점/2점차로 정상 종료되고 예외/무한루프가 없는지 검증.
// `node src/engine/__checks__/match.checks.js`

import { other } from '../types.js';
import { serveToBall } from '../serves.js';
import { resolveStroke } from '../resolve.js';
import { nextServer, isGameOver } from '../match.js';
import { mulberry32 } from '../rng.js';
import { DIFFICULTY, chooseAiStroke, chooseAiServe, chooseAiPlacement } from '../../ai/opponent.js';

function playGame(seed, presetA, presetB) {
  const rng = mulberry32(seed);
  const score = { PLAYER: 0, OPPONENT: 0 };
  const startServer = 'PLAYER';
  let safety = 0;

  while (!isGameOver(score.PLAYER, score.OPPONENT)) {
    if (++safety > 100000) throw new Error('무한 루프');
    const server = nextServer({ pPoints: score.PLAYER, oPoints: score.OPPONENT, startServer });
    const serve = chooseAiServe(server === 'PLAYER' ? presetA : presetB, rng);
    let ball = serveToBall(serve, server, 0.3 + rng() * 0.4);
    let turn = other(server); // 리시버부터
    let pointWinner = null;
    let shots = 0;

    while (pointWinner === null) {
      if (++shots > 500) throw new Error('랠리 무한');
      const preset = turn === 'PLAYER' ? presetA : presetB;
      const stroke = chooseAiStroke(ball, preset, rng);
      const placement = chooseAiPlacement(stroke, rng);
      const res = resolveStroke(ball, stroke, rng, { skill: preset.skill, placement });
      if (!res.ok) { pointWinner = other(turn); break; }
      if (res.isKill && rng() > 0.12) { pointWinner = turn; break; }
      ball = res.ball;
      turn = other(turn);
    }
    score[pointWinner]++;
  }
  return score;
}

let pass = 0, fail = 0;
const check = (n, c, d = '') => { c ? (pass++, console.log(`  ✓ ${n}`)) : (fail++, console.log(`  ✗ ${n}  ${d}`)); };

console.log('— 풀 매치 시뮬레이션 (100경기) —');
let pWins = 0, oWins = 0, maxPts = 0, valid = true;
for (let i = 0; i < 100; i++) {
  let s;
  try { s = playGame(1000 + i, DIFFICULTY.NORMAL, DIFFICULTY.NORMAL); }
  catch (e) { valid = false; console.log('  예외:', e.message); break; }
  if (!isGameOver(s.PLAYER, s.OPPONENT)) valid = false;
  maxPts = Math.max(maxPts, s.PLAYER, s.OPPONENT);
  s.PLAYER > s.OPPONENT ? pWins++ : oWins++;
}
check('모든 경기 정상 종료 (예외/무한루프 없음)', valid);
check('승자 점수 ≥ 11', maxPts >= 11, `최고=${maxPts}`);
check('대칭 난이도 승률 균형 (35~65%)', pWins >= 35 && pWins <= 65, `나 ${pWins} : ${oWins} 상대`);

console.log('— 난이도 비대칭 (고급 vs 초급, 80경기) —');
let hardWins = 0;
for (let i = 0; i < 80; i++) {
  const s = playGame(5000 + i, DIFFICULTY.HARD, DIFFICULTY.EASY);
  if (s.PLAYER > s.OPPONENT) hardWins++;
}
check('고급이 초급에게 우세 (>60%)', hardWins / 80 > 0.6, `고급 승 ${hardWins}/80`);

console.log(`\n결과: ${pass} 통과 / ${fail} 실패`);
if (fail > 0) process.exit(1);

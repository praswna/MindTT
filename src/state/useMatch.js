// 경기 상태 훅 — useReducer. 랠리 루프는 resolveStroke 폴드 (샷별 분기 없음).

import { useReducer, useEffect, useCallback } from 'react';
import { other } from '../engine/types.js';
import { STROKES } from '../engine/strokes.js';
import { SERVE_BY_ID, serveToBall } from '../engine/serves.js';
import { resolveStroke } from '../engine/resolve.js';
import { nextServer, isGameOver } from '../engine/match.js';
import { mulberry32, randomSeed } from '../engine/rng.js';
import { DIFFICULTY, chooseAiStroke, chooseAiServe, chooseAiPlacement } from '../ai/opponent.js';
import { labelForSpin } from '../engine/labels.js';

const TARGET = 11;
const MAX_LOG = 40;

function freshState(difficulty = 'NORMAL', startServer = 'PLAYER', seed = randomSeed()) {
  return {
    phase: 'START',
    score: { player: 0, opponent: 0 },
    startServer,
    server: startServer,
    turn: startServer,
    ball: null,
    rng: mulberry32(seed),
    seed,
    log: [],
    rallyShots: 0,
    difficulty,
    lastResult: null, // { winner, reason }
  };
}

function pushLog(log, entry) {
  return [{ id: Math.random().toString(36).slice(2), ...entry }, ...log].slice(0, MAX_LOG);
}

// 득점 처리 → POINT 단계로
function awardPoint(state, winner, reason) {
  const score = {
    player: state.score.player + (winner === 'PLAYER' ? 1 : 0),
    opponent: state.score.opponent + (winner === 'OPPONENT' ? 1 : 0),
  };
  const over = isGameOver(score.player, score.opponent, TARGET);
  const log = pushLog(state.log, {
    who: 'system',
    text: `${winner === 'PLAYER' ? '내' : '상대'} 득점! (${score.player} : ${score.opponent})${reason ? ' — ' + reason : ''}`,
  });
  if (over) {
    return { ...state, score, log, phase: 'GAME_OVER', ball: null, lastResult: { winner: score.player > score.opponent ? 'PLAYER' : 'OPPONENT' } };
  }
  const server = nextServer({ pPoints: score.player, oPoints: score.opponent, startServer: state.startServer });
  return { ...state, score, log, phase: 'SERVE', server, turn: server, ball: null, rallyShots: 0 };
}

// 한 샷 적용 (플레이어/AI 공통)
function applyStroke(state, stroke, placement) {
  const striker = state.turn;
  const preset = DIFFICULTY[state.difficulty];
  const skill = striker === 'OPPONENT' ? preset.skill : 1.0;
  const res = resolveStroke(state.ball, stroke, state.rng, { skill, placement });
  const who = striker === 'PLAYER' ? 'player' : 'opponent';

  if (!res.ok) {
    const log = pushLog(state.log, {
      who, text: `${striker === 'PLAYER' ? '나' : '상대'}: ${stroke.glyph} [${stroke.ko}] ${res.reason}`, prob: res.prob,
    });
    return awardPoint({ ...state, log }, other(striker), res.reason);
  }

  const outLabel = labelForSpin(res.ball.spin);
  let log = pushLog(state.log, {
    who,
    text: `${striker === 'PLAYER' ? '나' : '상대'}: ${stroke.glyph} [${stroke.ko}] → ${outLabel.glyph} ${outLabel.short} (${Math.round(res.ball.speed)}km/h)`,
    prob: res.prob,
  });

  // 결정타: 받는 쪽이 거의 못 받음 (긴급 리턴 굴림)
  if (res.isKill) {
    const escape = state.rng() < (striker === 'OPPONENT' ? 0.12 : 0.10);
    if (!escape) {
      log = pushLog(log, { who: 'system', text: '💥 강력한 결정타! 받지 못합니다.' });
      return awardPoint({ ...state, log }, striker, '결정타');
    }
    log = pushLog(log, { who: 'system', text: '😮 간신히 받아냅니다!' });
  }

  return { ...state, log, ball: res.ball, turn: other(striker), phase: 'RALLY', rallyShots: state.rallyShots + 1 };
}

function reducer(state, action) {
  switch (action.type) {
    case 'START':
      return { ...freshState(action.difficulty ?? state.difficulty, state.startServer, randomSeed()), phase: 'SERVE' };

    case 'SET_DIFFICULTY':
      return { ...state, difficulty: action.difficulty };

    case 'SERVE': {
      if (state.phase !== 'SERVE') return state;
      const serve = SERVE_BY_ID[action.serveId];
      if (!serve) return state;
      const lane = action.lane ?? 0.5;
      const ball = serveToBall(serve, state.server, lane);
      const label = labelForSpin(ball.spin);
      const log = pushLog(state.log, {
        who: state.server === 'PLAYER' ? 'player' : 'opponent',
        text: `${state.server === 'PLAYER' ? '나' : '상대'}: 🏓 서브 [${serve.ko}] → ${label.glyph} ${label.short}`,
      });
      return { ...state, ball, turn: other(state.server), phase: 'RALLY', log, rallyShots: 0 };
    }

    case 'STROKE': {
      if (state.phase !== 'RALLY' || state.turn !== 'PLAYER') return state;
      const stroke = STROKES[action.strokeId];
      if (!stroke) return state;
      return applyStroke(state, stroke, action.placement ?? 0.5);
    }

    case 'AI_STROKE': {
      if (state.phase !== 'RALLY' || state.turn !== 'OPPONENT') return state;
      const preset = DIFFICULTY[state.difficulty];
      const stroke = chooseAiStroke(state.ball, preset, state.rng);
      const placement = chooseAiPlacement(stroke, state.rng);
      return applyStroke(state, stroke, placement);
    }

    case 'AI_SERVE': {
      if (state.phase !== 'SERVE' || state.server !== 'OPPONENT') return state;
      const preset = DIFFICULTY[state.difficulty];
      const serve = chooseAiServe(preset, state.rng);
      const lane = 0.3 + state.rng() * 0.4;
      const ball = serveToBall(serve, 'OPPONENT', lane);
      const label = labelForSpin(ball.spin);
      const log = pushLog(state.log, {
        who: 'opponent', text: `상대: 🏓 서브 [${serve.ko}] → ${label.glyph} ${label.short}`,
      });
      return { ...state, ball, turn: 'PLAYER', phase: 'RALLY', log, rallyShots: 0 };
    }

    case 'RESET':
      return freshState(state.difficulty, state.startServer, randomSeed());

    default:
      return state;
  }
}

export function useMatch(initialDifficulty = 'NORMAL') {
  const [state, dispatch] = useReducer(reducer, undefined, () => freshState(initialDifficulty));

  // AI 턴 (랠리 중 상대 차례)
  useEffect(() => {
    if (state.phase === 'RALLY' && state.turn === 'OPPONENT') {
      const t = setTimeout(() => dispatch({ type: 'AI_STROKE' }), 1100);
      return () => clearTimeout(t);
    }
  }, [state.phase, state.turn, state.ball]);

  // AI 서브 턴
  useEffect(() => {
    if (state.phase === 'SERVE' && state.server === 'OPPONENT') {
      const t = setTimeout(() => dispatch({ type: 'AI_SERVE' }), 1000);
      return () => clearTimeout(t);
    }
  }, [state.phase, state.server]);

  const start = useCallback((difficulty) => dispatch({ type: 'START', difficulty }), []);
  const serve = useCallback((serveId, lane) => dispatch({ type: 'SERVE', serveId, lane }), []);
  const stroke = useCallback((strokeId, placement) => dispatch({ type: 'STROKE', strokeId, placement }), []);
  const reset = useCallback(() => dispatch({ type: 'RESET' }), []);
  const setDifficulty = useCallback((difficulty) => dispatch({ type: 'SET_DIFFICULTY', difficulty }), []);

  return { state, start, serve, stroke, reset, setDifficulty };
}

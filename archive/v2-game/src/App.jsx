// MindTT 2.0 — 레이아웃 + 훅 와이어링 (옛 MindTT.jsx 대체).

import React from 'react';
import { useMatch } from './state/useMatch.js';
import { KO } from './ui/ko.js';
import Table from './ui/Table.jsx';
import SpinWidget from './ui/SpinWidget.jsx';
import SpeedWidget from './ui/SpeedWidget.jsx';
import Scoreboard from './ui/Scoreboard.jsx';
import LogFeed from './ui/LogFeed.jsx';
import ActionPanel from './ui/ActionPanel.jsx';
import ServePanel from './ui/ServePanel.jsx';
import StartScreen from './ui/StartScreen.jsx';
import GameOver from './ui/GameOver.jsx';

const GLOBAL_CSS = `
@keyframes bpulse { 0%,100%{transform:translate(-50%,-50%) scale(1);} 50%{transform:translate(-50%,-50%) scale(1.12);} }
* { -webkit-tap-highlight-color: transparent; }
::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-thumb { background: rgba(148,163,184,0.3); border-radius: 2px; }
`;

export default function App() {
  const { state, start, serve, stroke, reset } = useMatch('NORMAL');
  const { phase, ball, turn, server, score, log, rallyShots, difficulty, lastResult } = state;

  const playerToServe = phase === 'SERVE' && server === 'PLAYER';
  const playerToHit = phase === 'RALLY' && turn === 'PLAYER';
  const waiting = (phase === 'RALLY' && turn === 'OPPONENT') || (phase === 'SERVE' && server === 'OPPONENT');

  let statusText = '';
  if (playerToServe) statusText = KO.serveTitle;
  else if (phase === 'SERVE') statusText = KO.oppServe;
  else if (playerToHit) statusText = `🎯 ${KO.yourTurn}`;
  else if (waiting) statusText = KO.oppThinking;

  const shell = {
    minHeight: '100vh', background: 'linear-gradient(160deg,#0f172a,#1e293b)', color: '#e2e8f0',
    display: 'flex', justifyContent: 'center', padding: 'env(safe-area-inset-top) 0 env(safe-area-inset-bottom)',
    fontFamily: 'system-ui, -apple-system, sans-serif',
  };
  const panel = { width: '100%', maxWidth: '480px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' };

  return (
    <div style={shell}>
      <style>{GLOBAL_CSS}</style>
      <div style={panel}>
        {phase === 'START' && <StartScreen difficulty={difficulty} onStart={start} />}

        {phase === 'GAME_OVER' && (
          <GameOver score={score} winner={lastResult?.winner} onRematch={() => start(difficulty)} />
        )}

        {(phase === 'SERVE' || phase === 'RALLY') && (
          <>
            <Scoreboard score={score} server={server} rallyShots={rallyShots} />

            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <SpinWidget spin={ball?.spin} />
              <div style={{ flex: 1, maxWidth: '180px', margin: '0 auto' }}>
                <Table ball={ball} />
              </div>
              <SpeedWidget speed={ball?.speed ?? 0} />
            </div>

            <div style={{ textAlign: 'center', fontSize: '13px', fontWeight: 700,
              color: playerToHit || playerToServe ? '#34d399' : '#94a3b8', minHeight: '18px' }}>
              {statusText}
            </div>

            <LogFeed log={log} />

            {playerToServe && <ServePanel onServe={serve} />}
            {(playerToHit || waiting) && (
              <ActionPanel ball={ball} disabled={!playerToHit} onStroke={stroke} />
            )}

            <button onClick={reset}
              style={{ marginTop: '4px', padding: '8px', borderRadius: '10px', border: '1px solid rgba(148,163,184,0.25)',
                background: 'rgba(30,41,59,0.6)', color: '#94a3b8', fontSize: '11px', cursor: 'pointer' }}>
              경기 초기화
            </button>
          </>
        )}
      </div>
    </div>
  );
}

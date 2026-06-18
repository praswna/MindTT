// 종료 화면.

import React from 'react';
import { KO } from './ko.js';

export default function GameOver({ score, winner, onRematch }) {
  const win = winner === 'PLAYER';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '18px', padding: '40px 16px' }}>
      <div style={{ fontSize: '54px' }}>{win ? '🏆' : '😞'}</div>
      <div style={{ fontSize: '30px', fontWeight: 900, color: win ? '#34d399' : '#f87171' }}>
        {win ? KO.win : KO.lose}
      </div>
      <div style={{ fontSize: '40px', fontWeight: 900, color: '#f1f5f9' }}>
        {score.player} : {score.opponent}
      </div>
      <button onClick={onRematch}
        style={{ padding: '14px 40px', borderRadius: '14px', border: 'none', cursor: 'pointer',
          background: 'linear-gradient(135deg,#60a5fa,#3b82f6)', color: '#04121f', fontSize: '16px', fontWeight: 900,
          boxShadow: '0 8px 24px rgba(59,130,246,0.4)' }}>
        {KO.rematch}
      </button>
    </div>
  );
}

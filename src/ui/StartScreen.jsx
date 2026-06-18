// 시작 화면 — 난이도 선택 + 시작.

import React, { useState } from 'react';
import { KO } from './ko.js';

const LEVELS = ['EASY', 'NORMAL', 'HARD'];
const COL = { EASY: '#34d399', NORMAL: '#facc15', HARD: '#f87171' };

export default function StartScreen({ difficulty, onStart }) {
  const [diff, setDiff] = useState(difficulty || 'NORMAL');
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px', padding: '32px 16px' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '40px', fontWeight: 900, color: '#f1f5f9', letterSpacing: '-1px' }}>{KO.title}</div>
        <div style={{ fontSize: '14px', color: '#94a3b8', marginTop: '4px' }}>🏓 {KO.subtitle}</div>
      </div>
      <div style={{ fontSize: '12px', color: '#cbd5e1', textAlign: 'center', maxWidth: '300px', lineHeight: 1.6 }}>
        들어오는 공의 <b style={{ color: '#34d399' }}>회전</b>을 읽고 알맞은 기술로 받아치세요.
        하회전엔 라켓을 열어 들어올리고, 상회전엔 라켓을 닫아 누릅니다. 11점 선취·2점차 승.
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%', maxWidth: '300px' }}>
        {LEVELS.map((lv) => (
          <button key={lv} onClick={() => setDiff(lv)}
            style={{ padding: '12px', borderRadius: '12px', cursor: 'pointer',
              border: `2px solid ${diff === lv ? COL[lv] : 'rgba(148,163,184,0.25)'}`,
              background: diff === lv ? `${COL[lv]}22` : 'rgba(30,41,59,0.9)', color: '#e2e8f0',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '15px', fontWeight: 800, color: diff === lv ? COL[lv] : '#e2e8f0' }}>{KO.difficulty[lv]}</span>
            <span style={{ fontSize: '11px', color: '#94a3b8' }}>{KO.difficultyDesc[lv]}</span>
          </button>
        ))}
      </div>
      <button onClick={() => onStart(diff)}
        style={{ padding: '14px 40px', borderRadius: '14px', border: 'none', cursor: 'pointer',
          background: 'linear-gradient(135deg,#34d399,#10b981)', color: '#04221a', fontSize: '17px', fontWeight: 900,
          boxShadow: '0 8px 24px rgba(16,185,129,0.4)' }}>
        {KO.start}
      </button>
    </div>
  );
}

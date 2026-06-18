// 한국어 문자열 집중 관리

export const KO = {
  title: 'MindTT',
  subtitle: '사실적 스핀 탁구',
  start: '경기 시작',
  difficulty: { EASY: '초급', NORMAL: '중급', HARD: '고급' },
  difficultyDesc: {
    EASY: 'AI 실수 잦음 · 소극적',
    NORMAL: 'AI 안정적 · 균형',
    HARD: 'AI 정확 · 공격적',
  },
  serveTitle: '서브를 선택하세요',
  yourServe: '내 서브',
  oppServe: '상대 서브 준비 중…',
  oppThinking: '상대가 받아칩니다…',
  yourTurn: '받아치세요',
  rallyShots: '랠리',
  predictedSpin: '예상 회전',
  cross: '크로스',
  straight: '스트레이트',
  placement: '코스',
  rematch: '다시 하기',
  win: '승리!',
  lose: '패배',
  serverMark: '서브',
  me: '나',
  opp: '상대',
};

export const SPEED_COLOR = (s) =>
  s >= 70 ? '#ef4444' : s >= 50 ? '#f97316' : s >= 30 ? '#facc15' : '#60a5fa';

export const PROB_COLOR = (p) =>
  p >= 0.6 ? '#34d399' : p >= 0.4 ? '#facc15' : '#f87171';

// 물리 모델이 탁구 상식과 맞는지 확인: npm run check
import assert from 'node:assert/strict';
import { SERVES, STROKES, serve, receive, margin, lab } from '../src/model.js';

const vel = (s, k) => lab(s, k, 3000).out.pts[0].v;
const T = (k) => vel('table', k), Q = (k) => vel('racket', k);
assert(T('top')[2] > T('none')[2] && T('none')[2] > T('back')[2], '테이블: 상회전은 뻗고 하회전은 죽는다');
assert(Math.abs(T('side')[0]) < 0.05 && Math.abs(T('drill')[0]) > 0.5, '테이블: 드릴만 옆으로 꺾인다');
assert(Q('top')[1] > 1 && Q('back')[1] < -1, '라켓: 상회전은 위로, 하회전은 아래로');
assert(Math.abs(Q('side')[0]) > 1 && Math.abs(Q('drill')[0]) < 0.05, '라켓: 횡회전만 옆으로');

for (const length of ['short', 'long']) for (const id in SERVES) {
  const ev = serve(id, length).events;
  assert(ev[0].type === 'bounce' && ev[0].p[2] < 0 && ev[1].type === 'bounce' && ev[1].p[2] > 0, `서브 ${id}/${length}`);
  for (const k in STROKES) if (STROKES[k].len.includes(length)) {
    const r = receive(id, length, k).result;
    assert(r.ok && !r.high, `${id}/${length}/${k}: ${r.text}`);
    if (k === 'stop') assert(r.short, `${id} 스톱은 두 번 튀어야 한다`);
  }
}
// 서로 오른손: 횡회전 서브는 내 왼쪽으로 휘고, 라켓에 대면 오른쪽으로 튄다
const side = serve('sideback', 'long');
assert(side.pts[0].p[0] > 0 && side.pts[0].w[1] < 0, '상대 백핸드 코너에서 넣는 일반 횡회전');
assert(Q('side')[0] > 1, '횡회전은 내 오른쪽으로 튄다');
assert(lab('table', 'side', 3000).out.pts.at(-1).p[0] < 0, '횡회전은 내 왼쪽으로 휜다');
assert(receive('back', 'short', 'chiquita').swing[0] > 0, '오른손 백핸드 치키타는 왼쪽에서 오른쪽으로 감는다');
const w = (k) => margin('back', 'short', k).reduce((a, b) => a + b);
assert(w('push') > w('flick'), '짧은 하회전: 보스커트가 플릭보다 안전');
assert(!receive('back', 'short', 'push', { read: 'top' }).result.ok, '하회전을 상회전으로 읽으면 실패');
console.log('ok');

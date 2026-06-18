// 시드 가능한 결정적 RNG (재현 가능한 테스트/리플레이용)
// mulberry32 — 빠르고 충분히 균등한 32비트 PRNG.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 시간 기반 시드 (실제 플레이용)
export const randomSeed = () => (Date.now() ^ (Math.random() * 0xffffffff)) >>> 0;

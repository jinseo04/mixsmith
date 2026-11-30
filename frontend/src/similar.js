// 비슷한 이름 추천: 한글을 자모 단위로 풀어서 편집 거리로 비교한다.
// 예) '타이래놀' → '타이레놀정500mg' 처럼 오타나 비슷한 글자도 잡는다.

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const JONG = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';

export function toJamo(text) {
  return [...text.toLowerCase().replace(/\s+/g, '')]
    .map((ch) => {
      const c = ch.charCodeAt(0) - 0xac00;
      if (c < 0 || c > 11171) return ch;
      return CHO[Math.floor(c / 588)] + JUNG[Math.floor((c % 588) / 28)] + JONG[c % 28].trim();
    })
    .join('');
}

function distance(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return dp[a.length][b.length];
}

/** query와 비슷한 이름을 가까운 순서로 최대 limit개 돌려준다. */
export function suggestNames(query, candidates, limit = 5) {
  const q = toJamo(query.trim());
  if (!q) return [];
  const allowed = Math.max(2, Math.floor(q.length * 0.4));
  const seen = new Set();
  return candidates
    .filter((n) => n && !seen.has(n) && seen.add(n))
    .map((name) => {
      const j = toJamo(name);
      // 이름 앞부분과 비교하면 '타이레놀정500mg'처럼 긴 이름도 잡힌다
      const score = j.includes(q) ? 0 : Math.min(distance(q, j), distance(q, j.slice(0, q.length + 1)) + 0.5);
      return { name, score };
    })
    .filter((x) => x.score <= allowed)
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map((x) => x.name);
}

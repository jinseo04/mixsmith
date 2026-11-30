// 서버의 영문 값(enum)을 화면용 한글로 바꾸는 표. 여러 화면에서 같이 쓴다.

export const LEVEL = {
  DANGER: { label: '위험', cls: 'danger' },
  CAUTION: { label: '주의', cls: 'caution' },
  SAFE: { label: '안전', cls: 'safe' },
};

/** 모든 공공 API를 확인하지 못했고(complete=false) 문제도 없으면 '안전'이 아니라 '일부 확인 불가' (팀 규칙) */
export const UNKNOWN = { label: '일부 확인 불가', cls: 'unknown' };

export function levelOf(overallLevel, complete, issueCount) {
  if (complete === false && (issueCount === 0 || overallLevel === 'SAFE')) return UNKNOWN;
  return LEVEL[overallLevel] || UNKNOWN;
}

export const TYPE_LABEL = { DRUG: '약', SUPPLEMENT: '영양제', FOOD: '음식' };

const TYPE_ORDER = { DRUG: 0, SUPPLEMENT: 1, FOOD: 2 };

/** 약 → 영양제 → 음식 순서 (같은 종류 안에서는 담은 순서 유지) */
export function byTypeOrder(products) {
  return [...products].sort((a, b) => (TYPE_ORDER[a.type] ?? 9) - (TYPE_ORDER[b.type] ?? 9));
}

/** "2026-11-30T22:30:14" → "11월 30일 22:30" (올해가 아니면 연도도 붙인다) */
export function formatDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const md = `${d.getMonth() + 1}월 ${d.getDate()}일`;
  return d.getFullYear() === new Date().getFullYear() ? `${md} ${hm}` : `${d.getFullYear()}년 ${md} ${hm}`;
}

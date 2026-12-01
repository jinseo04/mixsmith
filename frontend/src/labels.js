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

export const ISSUE_LABEL = {
  DUR_TABOO: '병용금기',
  SAME_INGREDIENT: '같은 성분 중복',
  EFFICACY_DUP: '효능군 중복',
  FOOD_INTERACTION: '음식 상호작용',
};

/** 성분 분해 표의 '관련 경고' 칸에 쓰는 짧은 이름 */
export const ISSUE_SHORT = {
  DUR_TABOO: '병용금기',
  SAME_INGREDIENT: '중복',
  EFFICACY_DUP: '효능 중복',
  FOOD_INTERACTION: '음식',
};

export const EVIDENCE_LABEL = {
  OFFICIAL: '식약처 공식 데이터',
  CALC: '공공데이터 기반 계산',
  TEAM: '팀 키워드 사전(참고)',
};

/** 종합 판정 한 줄 설명 */
export const HEADLINE = {
  danger: '위험 — 함께 먹으면 안 되는 조합이 있어요',
  caution: '주의 — 조심해서 드세요',
  safe: '안전 — 발견된 문제가 없어요',
  unknown: '일부 확인 불가 — 확인하지 못한 항목이 있어요',
};

const TYPE_ORDER = { DRUG: 0, SUPPLEMENT: 1, FOOD: 2 };

/** 약 → 영양제 → 음식 순서 (같은 종류 안에서는 담은 순서 유지) */
export function byTypeOrder(products) {
  return [...products].sort((a, b) => (TYPE_ORDER[a.type] ?? 9) - (TYPE_ORDER[b.type] ?? 9));
}

/** 판정 응답에서 위험·주의 건수, 품목 수, 분석한 성분 수를 센다 */
export function summarize(result) {
  const issues = result.issues || [];
  const products = result.products || [];
  const ingredients = new Set(products.flatMap((p) => p.ingredients || []));
  return {
    danger: issues.filter((i) => i.level === 'DANGER').length,
    caution: issues.filter((i) => i.level === 'CAUTION').length,
    products: products.length,
    ingredients: ingredients.size,
  };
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

/** "2026-11-30T22:30:14" → "2026년 11월 30일" */
export function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
}

/** 판정할 품목 목록 ⇄ 주소(?items=DRUG:123,FOOD:kw:1). 결과 링크 복사와 새로고침에 쓴다 */
export function itemsToQuery(items) {
  return items.map((p) => `${p.type}:${p.externalId}`).join(',');
}

export function queryToItems(query) {
  return (query || '').split(',').filter(Boolean).map((s) => {
    const i = s.indexOf(':');
    return { type: s.slice(0, i), externalId: s.slice(i + 1) };
  }).filter((x) => TYPE_LABEL[x.type] && x.externalId);
}

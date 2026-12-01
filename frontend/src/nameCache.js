// 지금까지 검색해서 본 품목 이름을 브라우저에 기억해 둔다. '비슷한 이름' 추천(오타 교정)의 후보로 쓴다.
// 형식: { DRUG: [이름...], SUPPLEMENT: [...], FOOD: [...] } (종류마다 최대 300개)
const KEY = 'mixsmith.names';
const MAX = 300;

export function loadNames() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}

/** 검색 결과의 이름을 종류별로 기억에 합치고, 합친 결과를 돌려준다 */
export function rememberNames(products) {
  const names = loadNames();
  for (const p of products) {
    const list = names[p.type] || [];
    names[p.type] = [...new Set([p.name, ...list])].slice(0, MAX);
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(names));
  } catch { /* 저장 못 해도 동작에는 문제 없음 */ }
  return names;
}

/** 종류(또는 'ALL')에 해당하는 이름 후보 */
export function poolFor(names, type) {
  if (type === 'ALL') return Object.values(names).flat();
  return names[type] || [];
}

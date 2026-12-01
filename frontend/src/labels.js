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

/* ---- 메인 '한 문장 질문'용 ---- */

/** 문장에 넣을 짧은 이름: 끝의 괄호 속 성분명을 뗀다. "타이레놀정500밀리그람(아세트아미노펜)" → "타이레놀정500밀리그람" */
export function sentenceName(name = '') {
  const short = name.replace(/\s*\([^()]*\)\s*$/, '').trim();
  return short || name;
}

/** 마지막 글자에 받침이 있는지 (한글이 아니면 숫자·영문 읽기로 대강 판단) */
function hasBatchim(word) {
  const ch = word.trim().slice(-1);
  const code = ch.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0;
  if (/[0136780lmnLMN]/.test(ch)) return true; // 영, 일, 삼, 육, 칠, 팔, 공 / 엘, 엠, 엔
  return false;
}

/** '이랑/랑': 타이레놀 → 타이레놀이랑, 우유 → 우유랑 */
export const withRang = (word) => `${word}${hasBatchim(word) ? '이랑' : '랑'}`;

/** '과/와': 술 → 술과, 우유 → 우유와 */
export const withGwa = (word) => `${word}${hasBatchim(word) ? '과' : '와'}`;

/** 문제 하나의 품목 쌍을 "A와 B"로 */
export function pairText(products = []) {
  const names = products.map(sentenceName);
  if (names.length < 2) return names[0] || '';
  return `${names.slice(0, -1).map(withGwa).join(', ')} ${names[names.length - 1]}`;
}

/**
 * 판정 결과를 '예/아니요 + 이유' 문장으로.
 * 의료 안내라 단정은 위험(병용금기 등)일 때만 하고, 나머지는 확인한 범위를 밝힌다.
 * complete=false 이고 문제가 없으면 '안전'이 아니라 '일부 확인 불가' (팀 규칙)
 */
export function answerOf(result) {
  const head = levelOf(result.overallLevel, result.complete, (result.issues || []).length);
  const issues = result.issues || [];
  const notes = result.notCompared || []; // 비교하지 않은 조합 안내 (예전 기록에는 없음)
  const first = issues.find((i) => i.level === result.overallLevel) || issues[0];
  const pair = first ? pairText(first.products) : '';
  const more = issues.length > 1 ? `이 밖에 ${issues.length - 1}건이 더 있어요.` : '';
  // 결과 화면용 안내('아래 근거 문장을…')는 메인의 답 문장에는 맞지 않아 뗀다
  const reason = (first?.description || '').replace(/\s*\(참고:[^)]*\)/g, '').trim();
  switch (head.cls) {
    case 'danger':
      return { head, notes, title: `아니요, ${pair}${hasBatchim(pair) ? '은' : '는'} 함께 드시면 안 돼요.`, body: [reason && !/[.!?]$/.test(reason) ? `${reason}.` : reason, more].filter(Boolean).join(' ') };
    case 'caution':
      return { head, notes, title: `조심해서 드세요. ${pair}에 주의할 점이 있어요.`, body: [reason && !/[.!?]$/.test(reason) ? `${reason}.` : reason, more].filter(Boolean).join(' ') };
    case 'safe':
      // 비교하지 않은 조합(예: 약 ↔ 영양제)이 섞여 있으면 '네'라고 단정하지 않는다
      return notes.length > 0
        ? { head, notes, title: '비교한 조합에서는 문제가 없어요.', body: '다만 아래 조합은 판정 규칙이 없어 비교하지 않았어요.' }
        : { head, notes, title: '네, 확인한 범위에서는 문제가 없어요.', body: '공공데이터와 등록된 규칙으로 확인했을 때 함께 먹으면 안 되는 조합을 찾지 못했어요.' };
    default:
      return { head, notes, title: '일부는 확인하지 못했어요.', body: '공공 API 일부가 응답하지 않아서 전부 확인하지 못했어요. 찾은 문제는 없지만 안전하다고 할 수는 없어요. 잠시 뒤 다시 확인해 주세요.' };
  }
}

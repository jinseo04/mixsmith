import { api } from './api.js';

const TYPES = ['DRUG', 'SUPPLEMENT', 'FOOD'];

/**
 * 품목 검색. type이 'ALL'이면 약·영양제·음식을 한꺼번에 검색해서 합친다.
 * (서버 검색 API가 한 번에 한 종류만 받으므로 3번 나눠 부른다. 일부만 실패하면 성공한 결과만 보여 준다)
 */
export async function searchProducts(type, q) {
  if (type !== 'ALL') {
    const res = await api.get('/products/search', { params: { type, q } });
    return res.data;
  }
  const settled = await Promise.allSettled(TYPES.map((t) => api.get('/products/search', { params: { type: t, q } })));
  if (settled.every((s) => s.status === 'rejected')) throw settled[0].reason;
  return settled.filter((s) => s.status === 'fulfilled').flatMap((s) => s.value.data);
}

export const TYPE_FILTERS = [
  { value: 'ALL', label: '전체' },
  { value: 'DRUG', label: '약' },
  { value: 'SUPPLEMENT', label: '영양제' },
  { value: 'FOOD', label: '음식' },
];

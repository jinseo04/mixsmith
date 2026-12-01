import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { shortName, useToast } from './components/Toast.jsx';

/**
 * 조합에 담은 품목 바구니. 조합 확인·품목 검색 화면이 같이 쓰고, 새로고침해도 남도록 브라우저에 저장한다.
 * (비회원도 쓰므로 서버에는 저장하지 않는다)
 */
const KEY = 'mixsmith.basket';
export const BASKET_MAX = 10;

const BasketContext = createContext(null);

function read() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

const same = (a, b) => a.type === b.type && a.externalId === b.externalId;

export function BasketProvider({ children }) {
  const [items, setItems] = useState(read);
  const toast = useToast();

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* 저장 못 해도 동작에는 문제 없음 */ }
  }, [items]);

  const has = useCallback((p) => items.some((b) => same(b, p)), [items]);

  const add = useCallback((p) => {
    if (items.some((b) => same(b, p))) {
      toast.error('이미 담은 항목이에요.');
      return false;
    }
    if (items.length >= BASKET_MAX) {
      toast.error(`${BASKET_MAX}개까지 담을 수 있어요.`);
      return false;
    }
    const slim = { type: p.type, externalId: p.externalId, name: p.name, ingredients: p.ingredients || [] };
    setItems([...items, slim]);
    toast.success(`'${shortName(p.name)}'을(를) 담았어요 (${items.length + 1}/${BASKET_MAX})`);
    return true;
  }, [items, toast]);

  const remove = useCallback((p) => {
    const index = items.findIndex((b) => same(b, p));
    if (index < 0) return;
    setItems(items.filter((b) => !same(b, p)));
    toast.info(`'${shortName(p.name)}'을(를) 뺐어요`, {
      // 되돌리기: 뺀 자리에 다시 넣는다 (그 사이 같은 품목을 다시 담았으면 그대로 둔다)
      action: {
        label: '되돌리기',
        onClick: () => setItems((cur) => (cur.some((x) => same(x, p)) ? cur : [...cur.slice(0, index), p, ...cur.slice(index)])),
      },
    });
  }, [items, toast]);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(() => ({ items, add, remove, clear, has }), [items, add, remove, clear, has]);
  return <BasketContext.Provider value={value}>{children}</BasketContext.Provider>;
}

export const useBasket = () => useContext(BasketContext);

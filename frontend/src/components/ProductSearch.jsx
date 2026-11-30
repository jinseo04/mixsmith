import { useEffect, useMemo, useState } from 'react';
import { api, errorMessage } from '../api.js';
import { suggestNames } from '../similar.js';

const TYPES = [
  { value: 'DRUG', label: '약', placeholder: '예: 타이레놀' },
  { value: 'SUPPLEMENT', label: '영양제', placeholder: '예: 종합비타민' },
  { value: 'FOOD', label: '음식', placeholder: '예: 맥주' },
];

// 지금까지 검색해서 본 이름을 브라우저에 기억해 두고, 비슷한 이름 추천에 쓴다
const NAMES_KEY = 'mixsmith.names';
const loadNames = () => {
  try { return JSON.parse(localStorage.getItem(NAMES_KEY)) || {}; } catch { return {}; }
};
const saveNames = (names) => {
  try { localStorage.setItem(NAMES_KEY, JSON.stringify(names)); } catch { /* 저장 못 해도 동작에는 문제 없음 */ }
};

/**
 * 품목 검색. actions = [{ label, onClick(product) }] 로 결과마다 버튼을 붙인다.
 * 음식 탭에서는 키워드 빠른 선택(kw:{id})도 보여준다.
 * - 입력하는 동안 비슷한 이름을 칩으로 추천한다.
 * - 결과에서 품목을 하나 고르면 결과 목록을 닫는다.
 */
export default function ProductSearch({ actions }) {
  const [type, setType] = useState('DRUG');
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [keywords, setKeywords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [names, setNames] = useState(loadNames);
  const [showSuggest, setShowSuggest] = useState(true);

  useEffect(() => {
    api.get('/food-keywords').then((res) => setKeywords(res.data)).catch(() => setKeywords([]));
  }, []);

  const suggestions = useMemo(() => {
    if (!showSuggest) return [];
    const pool = [...(names[type] || [])];
    if (type === 'FOOD') pool.push(...keywords.map((k) => k.keyword));
    return suggestNames(q, pool).filter((n) => n !== q.trim());
  }, [showSuggest, q, type, names, keywords]);

  const remember = (list) => {
    const merged = [...new Set([...list.map((p) => p.name), ...(names[type] || [])])].slice(0, 300);
    const next = { ...names, [type]: merged };
    setNames(next);
    saveNames(next);
  };

  const runSearch = async (query) => {
    if (!query.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/products/search', { params: { type, q: query } });
      setResults(res.data);
      remember(res.data);
      if (res.data.length === 0) {
        setError('검색 결과가 없어요.');
        setShowSuggest(true); // 결과가 없으면 비슷한 이름을 보여준다
      } else {
        setShowSuggest(false);
      }
    } catch (err) {
      setResults([]);
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const search = (e) => {
    e.preventDefault();
    runSearch(q);
  };

  const pick = (name) => {
    setQ(name);
    runSearch(name);
  };

  // 결과에서 품목을 하나 고르면 동작을 실행하고 결과 목록을 닫는다
  const choose = (action, product) => {
    action.onClick(product);
    setResults([]);
    setError('');
  };

  const current = TYPES.find((t) => t.value === type);

  return (
    <section className="card">
      <div className="tabs">
        {TYPES.map((t) => (
          <button key={t.value} className={t.value === type ? 'tab active' : 'tab'}
                  onClick={() => { setType(t.value); setResults([]); setError(''); setShowSuggest(true); }}>
            {t.label}
          </button>
        ))}
      </div>

      <form onSubmit={search} className="row">
        <input value={q} placeholder={current.placeholder}
               onChange={(e) => { setQ(e.target.value); setShowSuggest(true); }} />
        <button type="submit" disabled={loading}>{loading ? '검색 중…' : '검색'}</button>
      </form>

      {suggestions.length > 0 && (
        <div className="suggest">
          <span className="muted small">혹시 이 이름인가요?</span>
          {suggestions.map((n) => (
            <button type="button" key={n} onClick={() => pick(n)}>{n}</button>
          ))}
        </div>
      )}

      {type === 'FOOD' && keywords.length > 0 && (
        <div className="chips">
          <span className="muted">빠른 선택:</span>
          {keywords.map((k) => {
            const product = { type: 'FOOD', externalId: `kw:${k.id}`, name: k.keyword, ingredients: [] };
            return (
              <span key={k.id} className="chip">
                {k.keyword}
                {actions.map((a) => (
                  <button key={a.label} className="mini" onClick={() => a.onClick(product)}>{a.label}</button>
                ))}
              </span>
            );
          })}
        </div>
      )}

      {error && <p className="error">{error}</p>}

      <ul className="list">
        {results.map((p) => (
          <li key={p.type + p.externalId}>
            <div>
              <strong>{p.name}</strong> <span className="muted">{p.company}</span>
              <div className="muted small">
                {p.type === 'FOOD' ? `음식 코드 ${p.externalId}` : p.ingredients.length ? `성분: ${p.ingredients.join(', ')}` : '성분 정보 없음'}
              </div>
            </div>
            <div className="actions">
              {actions.map((a) => (
                <button key={a.label} onClick={() => choose(a, p)}>{a.label}</button>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { api, errorMessage } from '../api.js';
import { suggestNames } from '../similar.js';

const TYPES = [
  { value: 'DRUG', label: '약', placeholder: '예: 타이레놀' },
  { value: 'SUPPLEMENT', label: '영양제', placeholder: '예: 종합비타민' },
  { value: 'FOOD', label: '음식', placeholder: '예: 맥주' },
];

// 자동 검색: 입력이 이 시간(ms)만큼 멈추면 검색한다 (디바운스). 글자마다 공공 API를 부르지 않게
const AUTO_SEARCH_DELAY = 300;
const AUTO_SEARCH_MIN_LENGTH = 2;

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
 * - 입력이 0.3초 멈추면 자동으로 검색해 결과 목록을 보여 준다 (검색 버튼·엔터는 바로 검색).
 * - 입력하면 이름에 그 글자가 들어간 품목 중 판정에 많이 쓰인 이름을 칩으로 추천한다 (모든 사용자 기준).
 * - 검색 결과가 없으면 지금까지 본 이름 중 비슷한 이름을 추천한다 (오타 교정).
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
  const [showSuggest, setShowSuggest] = useState(false); // 오타 교정 추천: 결과가 0건일 때만
  const [popular, setPopular] = useState([]); // 많이 찾는 이름
  // 결과 목록 펼침 여부: 품목을 고르면 접고(결과는 남겨 둠), 검색창을 다시 클릭하면 펼친다
  const [listOpen, setListOpen] = useState(true);
  // 마지막으로 보낸 검색 번호. 늦게 도착한 예전 검색 결과가 최신 결과를 덮어쓰지 않게 한다
  const lastRequest = useRef(0);
  const inputRef = useRef(null);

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
    const requestId = ++lastRequest.current;
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/products/search', { params: { type, q: query.trim() } });
      if (requestId !== lastRequest.current) return; // 더 최근 검색이 있으면 이 결과는 버린다
      setResults(res.data);
      setListOpen(true);
      remember(res.data);
      if (res.data.length === 0) {
        setError('검색 결과가 없어요.');
        setShowSuggest(true); // 결과가 없으면 비슷한 이름을 보여준다
      } else {
        setShowSuggest(false);
      }
    } catch (err) {
      if (requestId !== lastRequest.current) return;
      setResults([]);
      setError(errorMessage(err));
    } finally {
      if (requestId === lastRequest.current) setLoading(false);
    }
  };

  // 많이 찾는 이름: 우리 DB에서 판정 횟수 순으로 최대 3개 (공공 API를 부르지 않아 빠르다)
  const loadPopular = async (query) => {
    const requestId = lastRequest.current; // runSearch가 방금 올린 번호 (같은 입력에 대한 요청)
    try {
      const res = await api.get('/products/popular', { params: { type, q: query } });
      if (requestId === lastRequest.current) setPopular(res.data.filter((n) => n !== query));
    } catch {
      if (requestId === lastRequest.current) setPopular([]); // 추천은 없어도 검색에는 문제 없음
    }
  };

  // 디바운스: 입력이 바뀔 때마다 타이머를 새로 걸고, 0.3초 안에 또 바뀌면 이전 타이머를 취소한다
  useEffect(() => {
    const query = q.trim();
    if (query.length < AUTO_SEARCH_MIN_LENGTH) {
      lastRequest.current++; // 진행 중이던 검색 결과도 무시
      setResults([]);
      setPopular([]);
      setShowSuggest(false);
      setError('');
      setLoading(false);
      return undefined;
    }
    const timer = setTimeout(() => {
      runSearch(query);
      loadPopular(query);
    }, AUTO_SEARCH_DELAY);
    return () => clearTimeout(timer);
    // runSearch는 매 렌더마다 새로 만들어지므로 의존성에서 뺀다 (q, type이 바뀔 때만 검색)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, type]);

  const search = (e) => {
    e.preventDefault();
    runSearch(q);
  };

  const pick = (name) => {
    setQ(name); // 입력이 바뀌면 자동 검색이 돈다
  };

  // 결과에서 품목을 하나 고르면 동작을 실행하고 결과 목록을 접는다
  const choose = (action, product) => {
    action.onClick(product);
    setListOpen(false); // 결과는 지우지 않고 접기만 한다 → 검색창을 클릭하면 다시 보인다
    setError('');
  };

  const current = TYPES.find((t) => t.value === type);

  return (
    <section className="card">
      <div className="tabs">
        {TYPES.map((t) => (
          <button key={t.value} className={t.value === type ? 'tab active' : 'tab'}
                  onClick={() => { setType(t.value); setQ(''); setResults([]); setPopular([]); setError(''); setShowSuggest(false); }}>
            {t.label}
          </button>
        ))}
      </div>

      <form onSubmit={search} className="row">
        <div className="search-box">
          <input ref={inputRef} value={q} onFocus={() => setListOpen(true)} onClick={() => setListOpen(true)} placeholder={current.placeholder} aria-label={`${current.label} 검색어`}
                 onChange={(e) => { setQ(e.target.value); setShowSuggest(false); }} />
          {/* 검색창 초기화: 검색어를 지우면 자동 검색 효과가 결과·추천도 같이 비운다 */}
          {q && (
            <button type="button" className="clear" aria-label="검색어 지우기" title="검색어 지우기"
                    onClick={() => { setQ(''); setShowSuggest(false); inputRef.current?.focus(); }}>
              ✕
            </button>
          )}
        </div>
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
          <span className="muted">빠른 선택 (누르면 {actions[0].label}):</span>
          {keywords.map((k) => {
            const product = { type: 'FOOD', externalId: `kw:${k.id}`, name: k.keyword, ingredients: [] };
            // 칩 자체를 누르면 이 화면의 기본 동작(판정 화면: 담기, 내 목록 화면: 내 목록에 추가)을 실행한다
            return (
              <button type="button" key={k.id} className="chip" onClick={() => actions[0].onClick(product)}>
                {k.keyword}
              </button>
            );
          })}
        </div>
      )}

      {error && <p className="error">{error}</p>}

      <ul className={listOpen && results.length > 0 ? 'list search-results' : 'list'}>
        {listOpen && results.map((p) => (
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

      {/* 많이 찾는 이름: 검색 결과 목록 아래에 보여 준다 */}
      {listOpen && popular.length > 0 && (
        <div className="suggest popular">
          <span className="muted small">혹시 이 이름을 찾으시나요?</span>
          {popular.map((n) => (
            <button type="button" key={n} onClick={() => pick(n)}>{n}</button>
          ))}
        </div>
      )}
    </section>
  );
}

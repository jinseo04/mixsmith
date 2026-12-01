import { useEffect, useRef, useState } from 'react';
import { api, errorMessage } from '../api.js';
import { TYPE_LABEL } from '../labels.js';
import { searchProducts } from '../searchApi.js';

const DELAY = 300;     // 입력이 이 시간(ms) 멈추면 검색 (글자마다 공공 API를 부르지 않게)
const MIN_LENGTH = 2;

/** 많이 찾는 이름: 우리 DB에서 판정 횟수 순으로 (공공 API를 부르지 않아 빠르다). '전체'면 종류마다 하나씩 모은다 */
async function loadPopular(type, query) {
  const types = type === 'ALL' ? ['DRUG', 'SUPPLEMENT', 'FOOD'] : [type];
  const settled = await Promise.allSettled(types.map((t) => api.get('/products/popular', { params: { type: t, q: query } })));
  const lists = settled.filter((s) => s.status === 'fulfilled').map((s) => s.value.data);
  const names = type === 'ALL' ? lists.flatMap((l) => l.slice(0, 1)) : lists.flat();
  return [...new Set(names)].filter((n) => n !== query).slice(0, 3);
}

/**
 * 조합 확인 화면의 품목 입력 칸. 입력하면 공공 API 검색 결과가 자동완성 목록으로 뜨고,
 * 하나를 고르거나 '추가'를 누르면 onPick(product)을 부른다.
 * - 목록은 4개 높이만 보이고 나머지는 스크롤해서 찾는다.
 * - 목록 아래에 '혹시 이 이름을 찾으시나요?'로 많이 찾는 이름을 보여 준다 (누르면 그 이름으로 검색).
 */
export default function SearchAutocomplete({ type, onPick, placeholder, hint }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [popular, setPopular] = useState([]);
  const last = useRef(0);       // 늦게 도착한 예전 검색 결과가 최신 결과를 덮어쓰지 않게 번호를 매긴다
  const box = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const query = q.trim();
    if (query.length < MIN_LENGTH) {
      last.current++;
      setResults([]);
      setPopular([]);
      setError('');
      setLoading(false);
      return undefined;
    }
    const timer = setTimeout(async () => {
      const id = ++last.current;
      setLoading(true);
      setError('');
      // 많이 찾는 이름은 DB만 보므로 공공 API 검색보다 먼저 도착한다. 검색을 기다리지 않고 따로 가져온다
      loadPopular(type, query).then((names) => { if (id === last.current) setPopular(names); }).catch(() => {});
      try {
        const list = await searchProducts(type, query);
        if (id !== last.current) return;
        setResults(list); // 전부 담고, 화면에서 4개 높이만 보이게 해서 스크롤로 찾는다
        setOpen(true);
        if (list.length === 0) setError('검색 결과가 없어요. 이름 일부나 성분명으로 검색해 보세요.');
      } catch (err) {
        if (id !== last.current) return;
        setResults([]);
        setError(errorMessage(err));
        setOpen(true);
      } finally {
        if (id === last.current) setLoading(false);
      }
    }, DELAY);
    return () => clearTimeout(timer);
  }, [q, type]);

  // 목록 밖을 누르면 닫는다
  useEffect(() => {
    const close = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const pick = (p) => {
    onPick(p);
    setQ('');
    setResults([]);
    setPopular([]);
    setError('');
    setOpen(false);
    inputRef.current?.focus();
  };

  const submit = (e) => {
    e.preventDefault();
    if (results[0]) pick(results[0]); // 엔터·'추가' = 목록의 첫 번째 항목
  };

  return (
    <div className="autocomplete" ref={box}>
      <form onSubmit={submit} className="row">
        <div className="search-box">
          <input ref={inputRef} value={q} placeholder={placeholder} aria-label="품목 이름" autoComplete="off"
                 onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true); }} />
          {q && (
            <button type="button" className="clear" aria-label="검색어 지우기"
                    onClick={() => { setQ(''); inputRef.current?.focus(); }}>✕</button>
          )}
        </div>
        <button type="submit" className="outline" disabled={!results[0]}>추가</button>
      </form>

      {/* 안내 문구 자리에 결과 목록이 펼쳐진다 (겹쳐 뜨지 않고 아래 내용을 밀어 낸다). 목록이 없을 때는 안내 문구 */}
      {!(open && (loading || error || results.length > 0 || popular.length > 0)) && hint && (
        <p className="muted small autocomplete-hint">{hint}</p>
      )}
      {open && (loading || error || results.length > 0 || popular.length > 0) && (
        <div className="dropdown">
          {/* 목록: 4개 높이만 보이고 나머지는 스크롤. 마지막 줄이 살짝 잘려 보여 스크롤할 수 있다는 걸 알 수 있다 */}
          <div className="dropdown-list" role="listbox">
            {loading && <p className="muted small dropdown-msg">검색 중… (공공 API 조회)</p>}
            {!loading && error && <p className="error small dropdown-msg">{error}</p>}
            {!loading && results.map((p) => (
              <button type="button" key={p.type + p.externalId} className="dropdown-item" role="option" onClick={() => pick(p)}>
                <span className="tag">{TYPE_LABEL[p.type]}</span>
                <span className="dropdown-name">{p.name}</span>
                <span className="muted small">{p.company}</span>
              </button>
            ))}
          </div>
          {popular.length > 0 && (
            <div className="dropdown-suggest">
              <span className="muted small">혹시 이 이름을 찾으시나요?</span>
              {popular.map((n) => (
                <button type="button" key={n} onClick={() => { setQ(n); setOpen(true); inputRef.current?.focus(); }}>{n}</button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

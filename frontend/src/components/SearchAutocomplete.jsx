import { useEffect, useRef, useState } from 'react';
import { errorMessage } from '../api.js';
import { TYPE_LABEL } from '../labels.js';
import { searchProducts } from '../searchApi.js';

const DELAY = 300;     // 입력이 이 시간(ms) 멈추면 검색 (글자마다 공공 API를 부르지 않게)
const MIN_LENGTH = 2;

/**
 * 조합 확인 화면의 품목 입력 칸. 입력하면 공공 API 검색 결과가 자동완성 목록으로 뜨고,
 * 하나를 고르거나 '추가'를 누르면 onPick(product)을 부른다.
 */
export default function SearchAutocomplete({ type, onPick, placeholder }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const last = useRef(0);       // 늦게 도착한 예전 검색 결과가 최신 결과를 덮어쓰지 않게 번호를 매긴다
  const box = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const query = q.trim();
    if (query.length < MIN_LENGTH) {
      last.current++;
      setResults([]);
      setError('');
      setLoading(false);
      return undefined;
    }
    const timer = setTimeout(async () => {
      const id = ++last.current;
      setLoading(true);
      setError('');
      try {
        const list = await searchProducts(type, query);
        if (id !== last.current) return;
        setResults(list.slice(0, 8));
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

      {open && (loading || error || results.length > 0) && (
        <div className="dropdown" role="listbox">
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
      )}
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useBasket } from '../basket.jsx';
import { useToast } from '../components/Toast.jsx';
import { TYPE_LABEL } from '../labels.js';
import { loadNames, poolFor, rememberNames } from '../nameCache.js';
import { TYPE_FILTERS, searchProducts } from '../searchApi.js';
import { suggestNames } from '../similar.js';

const PAGE_SIZE = 5;
const GAP = 'gap';

/**
 * 페이지 번호를 다 보여 주면 결과가 많을 때 버튼이 카드 밖으로 넘친다.
 * 처음·끝 페이지와 지금 페이지 앞뒤 1개만 보여 주고 나머지는 '…'로 줄인다. 예: 1 … 4 5 6 … 12
 */
function pageList(page, count) {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const start = Math.max(2, Math.min(page - 1, count - 4));
  const end = Math.min(count - 1, Math.max(page + 1, 5));
  const list = [1];
  if (start > 2) list.push(GAP);
  for (let n = start; n <= end; n++) list.push(n);
  if (end < count - 1) list.push(GAP);
  list.push(count);
  return list;
}
const DELAY = 300;
const MIN_LENGTH = 2;

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** 상호작용 문구 안에서 음식 키워드(술 등)에 걸리는 말을 표시한다 */
function Highlighted({ text, terms }) {
  const list = [...new Set(terms.filter(Boolean))].sort((a, b) => b.length - a.length);
  if (!text || list.length === 0) return text || null;
  const parts = text.split(new RegExp(`(${list.map(escapeRe).join('|')})`, 'g'));
  return parts.map((part, i) => (list.includes(part) ? <mark key={i}>{part}</mark> : part));
}

function Thumb({ url }) {
  return (
    <div className="thumb" aria-hidden="true">
      <span>이미지</span>
      {url && <img src={url} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} />}
    </div>
  );
}

/** 화면 02 품목 검색: 이름이나 성분으로 검색하고, 고른 품목의 상세를 오른쪽에 보여 준다. 비회원도 가능 */
export default function SearchPage() {
  const { member } = useAuth();
  const basket = useBasket();
  const toast = useToast();
  const navigate = useNavigate();

  const [q, setQ] = useState('');
  const [type, setType] = useState('ALL');
  const [results, setResults] = useState(null); // null = 아직 검색하지 않음
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [keywords, setKeywords] = useState([]);
  const [popular, setPopular] = useState([]);
  const [names, setNames] = useState(loadNames);
  const [taboo, setTaboo] = useState(null);       // null = 불러오는 중, [] = 없음(또는 못 불러옴)
  const last = useRef(0); // 늦게 도착한 예전 검색 결과가 최신 결과를 덮어쓰지 않게
  const lastDetail = useRef(0);

  useEffect(() => {
    api.get('/food-keywords').then((res) => setKeywords(res.data)).catch(() => setKeywords([]));
  }, []);

  const run = async (query, t) => {
    const id = ++last.current;
    setLoading(true);
    setError('');
    try {
      const list = await searchProducts(t, query);
      if (id !== last.current) return;
      setResults(list);
      setPage(1);
      setNames(rememberNames(list));
      if (t !== 'ALL') {
        api.get('/products/popular', { params: { type: t, q: query } })
          .then((res) => { if (id === last.current) setPopular(res.data.filter((n) => n !== query)); })
          .catch(() => { if (id === last.current) setPopular([]); });
      } else {
        setPopular([]);
      }
    } catch (err) {
      if (id !== last.current) return;
      setResults([]);
      setError(err.response?.status === 502
        ? '공공 API 응답이 늦어요. 잠시 후 다시 시도해 주세요.'
        : errorMessage(err));
    } finally {
      if (id === last.current) setLoading(false);
    }
  };

  // 입력이 0.3초 멈추면 자동 검색 (검색 버튼·엔터는 바로 검색)
  useEffect(() => {
    const query = q.trim();
    if (query.length < MIN_LENGTH) {
      last.current++;
      setResults(null);
      setPopular([]);
      setError('');
      setLoading(false);
      return undefined;
    }
    const timer = setTimeout(() => run(query, type), DELAY);
    return () => clearTimeout(timer);
    // run은 매 렌더마다 새로 만들어지므로 의존성에서 뺀다 (q, type이 바뀔 때만 검색)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, type]);

  const submit = (e) => {
    e.preventDefault();
    if (q.trim()) run(q.trim(), type);
  };

  // 결과가 0건이면 지금까지 본 이름 중 비슷한 이름을 추천한다 (오타 교정)
  const similar = useMemo(() => {
    if (!results || results.length > 0 || loading) return [];
    return suggestNames(q, poolFor(names, type)).filter((n) => n !== q.trim());
  }, [results, loading, q, type, names]);

  const select = async (p) => {
    const requestId = ++lastDetail.current; // 다른 품목을 연달아 누르면 늦게 온 응답은 버린다
    setSelected(p);
    setDetail(null);
    setTaboo(null);
    setDetailLoading(true);
    const path = `/products/${p.type}/${encodeURIComponent(p.externalId)}`;
    try {
      const res = await api.get(path);
      if (requestId !== lastDetail.current) return;
      setDetail(res.data);
    } catch (err) {
      if (requestId !== lastDetail.current) return;
      setDetail({ error: errorMessage(err) });
    } finally {
      if (requestId === lastDetail.current) setDetailLoading(false);
    }
    // 병용금기 상대는 DUR 전체 목록을 받느라 처음엔 오래 걸려서, 상세를 먼저 보여 주고 따로 불러온다
    if (p.type === 'DRUG') {
      api.get(`${path}/taboo`)
        .then((res) => { if (requestId === lastDetail.current) setTaboo(res.data); })
        .catch(() => { if (requestId === lastDetail.current) setTaboo([]); });
    }
  };

  const addToMyList = async (p) => {
    if (!member) {
      toast.info('내 목록에 추가하려면 로그인이 필요해요.');
      navigate('/login');
      return;
    }
    try {
      await api.post('/me/items', { type: p.type, externalId: p.externalId });
      toast.success('내 목록에 추가했어요.');
    } catch (err) {
      toast.error(err.response?.status === 409 ? '이미 내 목록에 있는 항목이에요.' : errorMessage(err));
    }
  };

  const total = results?.length || 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const rows = (results || []).slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const terms = keywords.flatMap((k) => [k.keyword, ...(k.aliases || '').split(',').map((s) => s.trim())]);

  return (
    <div className="search-page">
      <h1 className="page-title">품목 검색</h1>

      <section className="card">
        <form onSubmit={submit}>
          <label className="label" htmlFor="search-q">약 · 영양제 · 음식 이름 또는 성분</label>
          <div className="row">
            <div className="search-box">
              <input id="search-q" value={q} autoComplete="off" placeholder="예: 아세트아미노펜, 비타민D, 맥주"
                     onChange={(e) => setQ(e.target.value)} />
              {q && <button type="button" className="clear" aria-label="검색어 지우기" onClick={() => setQ('')}>✕</button>}
            </div>
            <button type="submit" className="primary dark inline" disabled={loading}>{loading ? '검색 중…' : '검색'}</button>
          </div>
          <p className="search-status muted small" aria-live="polite">
            {loading ? '검색 중…' : results === null ? '검색어를 2글자 이상 입력해 주세요.' : `검색 결과 ${total}건`}
          </p>
        </form>
        <div className="filter-row">
          <div className="pills" role="group" aria-label="품목 종류">
            {TYPE_FILTERS.map((t) => (
              <button key={t.value} type="button" className={t.value === type ? 'pill active' : 'pill'}
                      aria-pressed={t.value === type} onClick={() => { setType(t.value); setSelected(null); setDetail(null); }}>
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <p className="search-source muted small">데이터: 약 허가정보·e약은요·DUR / 영양제 건강기능식품 / 음식 식품영양성분 DB (공공 API)</p>
      </section>

      <div className="split">
        <section className="card">
          {results === null && !loading && !error && <p className="muted">검색하면 결과가 여기에 나와요.</p>}
          {error && <p className="error">{error}</p>}
          {results && results.length === 0 && !error && (
            <p className="muted">검색 결과가 없어요. 성분명으로 검색해 보세요.{type === 'FOOD' ? ' (음식은 식품 이름으로 찾아요. 예: 자몽주스, 맥주)' : ''}</p>
          )}
          {similar.length > 0 && (
            <div className="suggest">
              <span className="muted small">혹시 이 이름인가요?</span>
              {similar.map((n) => <button type="button" key={n} onClick={() => setQ(n)}>{n}</button>)}
            </div>
          )}

          <ul className="result-list">
            {rows.map((p) => {
              const ing = p.ingredients || [];
              const summary = ing.length
                ? `주성분 ${ing[0]}${ing.length > 1 ? ` 외 ${ing.length - 1}종` : ''}`
                : p.type === 'FOOD' ? '음식' : '성분 정보 없음';
              const active = selected && selected.type === p.type && selected.externalId === p.externalId;
              return (
                <li key={p.type + p.externalId} className={active ? 'active' : undefined}>
                  <button type="button" className="row-main" onClick={() => select(p)} aria-pressed={active}>
                    <Thumb url={p.imageUrl} />
                    <span className="row-text">
                      <strong>{p.name}</strong>
                      <span className="tag">{TYPE_LABEL[p.type]}</span>
                      {p.category && <span className="tag gray">{p.category}</span>}
                      <span className="muted small block">[{p.company || '제조사 정보 없음'}] · {summary}</span>
                    </span>
                  </button>
                  <div className="actions">
                    <button type="button" className="outline" disabled={basket.has(p)} onClick={() => basket.add(p)}>
                      {basket.has(p) ? '담음' : '조합에 담기'}
                    </button>
                    <button type="button" className="outline dashed" onClick={() => addToMyList(p)}>
                      내 목록에 추가{member ? '' : ' (회원)'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          {popular.length > 0 && (
            <div className="suggest popular">
              <span className="muted small">혹시 이 이름을 찾으시나요?</span>
              {popular.map((n) => <button type="button" key={n} onClick={() => setQ(n)}>{n}</button>)}
            </div>
          )}

          {total > PAGE_SIZE && (
            <nav className="pager" aria-label="검색 결과 페이지">
              <button type="button" className="outline" disabled={page === 1} onClick={() => setPage(page - 1)} aria-label="이전 페이지">‹</button>
              {pageList(page, pageCount).map((n, i) => (n === GAP
                ? <span key={`gap${i}`} className="pager-gap" aria-hidden="true">…</span>
                : (
                  <button key={n} type="button" className={n === page ? 'outline current' : 'outline'}
                          aria-current={n === page ? 'page' : undefined} onClick={() => setPage(n)}>{n}</button>
                )))}
              <button type="button" className="outline" disabled={page === pageCount} onClick={() => setPage(page + 1)} aria-label="다음 페이지">›</button>
            </nav>
          )}
        </section>

        <aside className="card detail">
          {!selected && <p className="muted detail-empty">목록에서 품목을 누르면 효능, 성분, 주의 문구가 여기에 보여요.</p>}
          {selected && (
            <>
              <h2>품목 상세 — {selected.name}</h2>
              {detailLoading && <p className="muted">불러오는 중…</p>}
              {detail?.error && <p className="error">{detail.error}</p>}
              {detail && !detail.error && (
                <>
                  <div className="detail-block">
                    <h4>효능</h4>
                    <p>{detail.efficacy || <span className="muted">효능 문구가 없어요.</span>}</p>
                  </div>
                  <div className="detail-block">
                    <h4>주요 성분</h4>
                    {detail.ingredients.length
                      ? <div className="chips">{detail.ingredients.map((i) => <span key={i} className="chip static">{i}</span>)}</div>
                      : <p className="muted">성분 정보가 없어요.</p>}
                  </div>
                  <div className="detail-block">
                    <h4>상호작용 · 주의 (원문)</h4>
                    {detail.interactionText
                      ? <blockquote className="long"><Highlighted text={detail.interactionText} terms={terms} /></blockquote>
                      : <p className="muted">주의 문구가 없거나 불러오지 못했어요.</p>}
                  </div>
                  {detail.type === 'DRUG' && (
                    <div className="detail-block">
                      <h4>DUR 병용금기</h4>
                      {taboo === null && <p className="muted">병용금기 성분을 불러오는 중이에요. 처음에는 몇 초 걸려요…</p>}
                      {taboo && taboo.length > 0 && (
                        <div className="chips">{taboo.map((i) => <span key={i} className="chip static danger">{i}</span>)}</div>
                      )}
                      {taboo && taboo.length === 0 && (
                        <p className="muted">함께 쓰면 안 되는 성분이 확인되지 않았어요. (불러오지 못했을 수도 있어요)</p>
                      )}
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

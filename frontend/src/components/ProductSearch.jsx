import { useEffect, useState } from 'react';
import { api, errorMessage } from '../api.js';

const TYPES = [
  { value: 'DRUG', label: '약', placeholder: '예: 타이레놀' },
  { value: 'SUPPLEMENT', label: '영양제', placeholder: '예: 종합비타민' },
  { value: 'FOOD', label: '음식', placeholder: '예: 맥주' },
];

/**
 * 품목 검색. actions = [{ label, onClick(product) }] 로 결과마다 버튼을 붙인다.
 * 음식 탭에서는 키워드 빠른 선택(kw:{id})도 보여준다.
 */
export default function ProductSearch({ actions }) {
  const [type, setType] = useState('DRUG');
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [keywords, setKeywords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/food-keywords').then((res) => setKeywords(res.data)).catch(() => setKeywords([]));
  }, []);

  const search = async (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/products/search', { params: { type, q } });
      setResults(res.data);
      if (res.data.length === 0) setError('검색 결과가 없어요.');
    } catch (err) {
      setResults([]);
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const current = TYPES.find((t) => t.value === type);

  return (
    <section className="card">
      <div className="tabs">
        {TYPES.map((t) => (
          <button key={t.value} className={t.value === type ? 'tab active' : 'tab'}
                  onClick={() => { setType(t.value); setResults([]); setError(''); }}>
            {t.label}
          </button>
        ))}
      </div>

      <form onSubmit={search} className="row">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={current.placeholder} />
        <button type="submit" disabled={loading}>{loading ? '검색 중…' : '검색'}</button>
      </form>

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
                <button key={a.label} onClick={() => a.onClick(p)}>{a.label}</button>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

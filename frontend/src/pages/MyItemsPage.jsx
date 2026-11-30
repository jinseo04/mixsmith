import { useEffect, useState } from 'react';
import { api, errorMessage } from '../api.js';
import ProductSearch from '../components/ProductSearch.jsx';
import ResultView from '../components/ResultView.jsx';
import { TYPE_LABEL } from '../labels.js';
import { useToast } from '../components/Toast.jsx';


/** 06 화면: 내 복용 목록 (USER) */
export default function MyItemsPage() {
  const [items, setItems] = useState([]);
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false); // 판정 중에는 버튼을 막아 기록이 중복 저장되지 않게
  const toast = useToast();

  const load = () => api.get('/me/items')
    .then((res) => setItems(res.data))
    .catch((err) => setMessage(errorMessage(err)))
    .finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const add = async (p) => {
    try {
      await api.post('/me/items', { type: p.type, externalId: p.externalId });
      load();
      toast.success('내 목록에 추가했어요.');
    } catch (err) {
      toast.error(err.response?.status === 409 ? '이미 내 목록에 있는 항목이에요.' : errorMessage(err));
    }
  };

  const remove = async (item) => {
    try {
      await api.delete(`/me/items/${item.id}`);
      load();
      toast.info('내 목록에서 삭제했어요.');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const checkAll = async () => {
    if (checking) return;
    setMessage('');
    setResult(null);
    setChecking(true);
    try {
      const res = await api.post('/me/items/check');
      setResult(res.data);
    } catch (err) {
      setMessage(errorMessage(err));
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="grid">
      <ProductSearch actions={[{ label: '내 목록에 추가', onClick: add }]} />
      <section className="card">
        <h2>내 복용 목록 ({items.length})</h2>
        {loading && <p className="muted">불러오는 중…</p>}
        {!loading && items.length === 0 && <p className="muted">아직 없어요. 왼쪽에서 검색해 '내 목록에 추가'를 눌러 주세요.</p>}
        <ul className="list">
          {items.map((it) => (
            <li key={it.id}>
              <div>
                <span className="tag">{TYPE_LABEL[it.product.type]}</span> {it.product.name}
                <div className="muted small">{it.product.ingredients.join(', ')}</div>
              </div>
              <button className="link" onClick={() => remove(it)}>삭제</button>
            </li>
          ))}
        </ul>
        <button className="primary" disabled={items.length < 2 || checking} onClick={checkAll}>
          {checking ? '판정 중… (공공 API 조회)' : '내 목록 전체 판정'}
        </button>
        {message && <p className="error">{message}</p>}
        <ResultView result={result} />
      </section>
    </div>
  );
}

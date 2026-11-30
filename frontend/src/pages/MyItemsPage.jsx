import { useEffect, useState } from 'react';
import { api, errorMessage } from '../api.js';
import ProductSearch from '../components/ProductSearch.jsx';
import ResultView from '../components/ResultView.jsx';
import { shortName, useToast } from '../components/Toast.jsx';

const TYPE_LABEL = { DRUG: '약', SUPPLEMENT: '영양제', FOOD: '음식' };

/** 06 화면: 내 복용 목록 (USER) */
export default function MyItemsPage() {
  const [items, setItems] = useState([]);
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState('');
  const toast = useToast();

  const load = () => api.get('/me/items').then((res) => setItems(res.data)).catch((err) => setMessage(errorMessage(err)));
  useEffect(() => { load(); }, []);

  const add = async (p) => {
    try {
      await api.post('/me/items', { type: p.type, externalId: p.externalId });
      load();
      toast.success(`'${shortName(p.name)}'을(를) 내 목록에 추가했어요.`);
    } catch (err) {
      toast.error(errorMessage(err)); // 예: 이미 내 목록에 있는 품목입니다.
    }
  };

  const remove = async (item) => {
    try {
      await api.delete(`/me/items/${item.id}`);
      load();
      toast.info(`'${shortName(item.product.name)}'을(를) 내 목록에서 삭제했어요.`);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const checkAll = async () => {
    setMessage('');
    setResult(null);
    try {
      const res = await api.post('/me/items/check');
      setResult(res.data);
    } catch (err) {
      setMessage(errorMessage(err));
    }
  };

  return (
    <div className="grid">
      <ProductSearch actions={[{ label: '내 목록에 추가', onClick: add }]} />
      <section className="card">
        <h2>내 복용 목록 ({items.length})</h2>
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
        <button className="primary" disabled={items.length < 2} onClick={checkAll}>내 목록 전체 판정</button>
        {message && <p className="error">{message}</p>}
        <ResultView result={result} />
      </section>
    </div>
  );
}

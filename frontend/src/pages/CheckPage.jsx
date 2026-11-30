import { useState } from 'react';
import { api, errorMessage } from '../api.js';
import { useAuth } from '../auth.jsx';
import ProductSearch from '../components/ProductSearch.jsx';
import ResultView from '../components/ResultView.jsx';

const TYPE_LABEL = { DRUG: '약', SUPPLEMENT: '영양제', FOOD: '음식' };

/** 01~03 화면: 검색해서 담고 → 판정. 비회원도 가능 (회원이면 기록 저장) */
export default function CheckPage() {
  const { member } = useAuth();
  const [basket, setBasket] = useState([]);
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const addToBasket = (p) => {
    setMessage('');
    if (basket.some((b) => b.type === p.type && b.externalId === p.externalId)) {
      setMessage('이미 담은 품목이에요.');
      return;
    }
    if (basket.length >= 10) {
      setMessage('10개까지 담을 수 있어요.');
      return;
    }
    setBasket([...basket, p]);
  };

  const addToMyList = async (p) => {
    try {
      await api.post('/me/items', { type: p.type, externalId: p.externalId });
      setMessage(`'${p.name}'을(를) 내 목록에 추가했어요.`);
    } catch (err) {
      setMessage(errorMessage(err));
    }
  };

  const check = async () => {
    setLoading(true);
    setMessage('');
    setResult(null);
    try {
      const res = await api.post('/check', {
        items: basket.map(({ type, externalId }) => ({ type, externalId })),
      });
      setResult(res.data);
    } catch (err) {
      setMessage(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const actions = [{ label: '담기', onClick: addToBasket }];
  if (member) actions.push({ label: '내 목록에 추가', onClick: addToMyList });

  return (
    <div className="grid">
      <ProductSearch actions={actions} />

      <section className="card">
        <h2>담은 품목 ({basket.length}/10)</h2>
        {basket.length === 0 && <p className="muted">약·영양제·음식을 검색해서 담아 주세요. 2개 이상이면 판정할 수 있어요.</p>}
        <ul className="list">
          {basket.map((b) => (
            <li key={b.type + b.externalId}>
              <div>
                <span className="tag">{TYPE_LABEL[b.type]}</span> {b.name}
              </div>
              <button className="link" onClick={() => setBasket(basket.filter((x) => x !== b))}>빼기</button>
            </li>
          ))}
        </ul>
        <button className="primary" disabled={basket.length < 2 || loading} onClick={check}>
          {loading ? '판정 중… (공공 API 조회)' : '조합 판정하기'}
        </button>
        {!member && <p className="muted small">비회원 판정은 기록이 저장되지 않아요.</p>}
        {message && <p className="error">{message}</p>}
        <ResultView result={result} />
      </section>
    </div>
  );
}

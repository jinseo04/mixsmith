import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../api.js';

const LEVEL = { DANGER: '위험', CAUTION: '주의', SAFE: '안전' };

export default function HistoryPage() {
  const [list, setList] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/checks').then((res) => setList(res.data)).catch((err) => setError(errorMessage(err)));
  }, []);

  return (
    <section className="card">
      <h2>내 판정 기록</h2>
      {error && <p className="error">{error}</p>}
      {list.length === 0 && !error && <p className="muted">아직 기록이 없어요. 로그인한 상태로 판정하면 저장돼요.</p>}
      <ul className="list">
        {list.map((h) => (
          <li key={h.id}>
            <Link to={`/history/${h.id}`}>
              <span className={`badge ${h.overallLevel.toLowerCase()}`}>{LEVEL[h.overallLevel]}</span> #{h.id} {h.productNames}
            </Link>
            <span className="muted small">{h.createdAt?.replace('T', ' ').slice(0, 16)}</span>
          </li>
        ))}
      </ul>
      <p className="muted small">인가 확인: 주소창에서 다른 회원의 기록 번호(/history/번호)를 넣으면 403이 나와야 해요.</p>
    </section>
  );
}

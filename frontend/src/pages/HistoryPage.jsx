import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../api.js';
import { levelOf } from '../labels.js';

export default function HistoryPage() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/checks')
      .then((res) => setList(res.data))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="card">
      <h2>내 판정 기록</h2>
      {loading && <p className="muted">불러오는 중…</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && list.length === 0 && <p className="muted">아직 기록이 없어요. 로그인한 상태로 판정하면 저장돼요.</p>}
      <ul className="list">
        {list.map((h) => {
          // 목록에는 문제 개수가 없으므로 complete=false && SAFE 일 때 '일부 확인 불가'
          const level = levelOf(h.overallLevel, h.complete);
          return (
            <li key={h.id}>
              <Link to={`/history/${h.id}`}>
                <span className={`badge ${level.cls}`}>{level.label}</span> {h.seq}번째 · {h.productNames}
              </Link>
              <span className="muted small">{h.createdAt?.replace('T', ' ').slice(0, 16)}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

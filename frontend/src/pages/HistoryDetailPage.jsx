import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, errorMessage } from '../api.js';
import ResultView from '../components/ResultView.jsx';

export default function HistoryDetailPage() {
  const { id } = useParams();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api.get(`/checks/${id}`)
      .then((res) => setResult(res.data))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <section className="card">
      <p><Link to="/history">← 기록 목록</Link></p>
      {/* 주소의 id는 전체 회원 공용 번호라, 제목에는 내 기록 안 순번(seq)을 보여 준다 */}
      <h2>{result?.seq ? `${result.seq}번째 판정 기록` : '판정 기록'}</h2>
      {loading && <p className="muted">불러오는 중…</p>}
      {error && <p className="error">{error}</p>}
      <ResultView result={result} showSaved={false} />
    </section>
  );
}

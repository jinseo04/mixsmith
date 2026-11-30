import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, errorMessage } from '../api.js';
import ResultView from '../components/ResultView.jsx';

export default function HistoryDetailPage() {
  const { id } = useParams();
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/checks/${id}`).then((res) => setResult(res.data)).catch((err) => setError(errorMessage(err)));
  }, [id]);

  return (
    <section className="card">
      <p><Link to="/history">← 기록 목록</Link></p>
      <h2>판정 기록 #{id}</h2>
      {error && <p className="error">{error}</p>}
      <ResultView result={result} />
    </section>
  );
}

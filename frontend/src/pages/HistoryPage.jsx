import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../api.js';
import { useToast } from '../components/Toast.jsx';
import { formatDateTime, levelOf } from '../labels.js';

/** 지우기 전 확인 문구 (목록·상세 화면 공통) */
export const confirmDeleteHistory = (names) =>
  window.confirm(`'${names}' 판정 기록을 삭제할까요?\n삭제하면 되돌릴 수 없어요.`);

export default function HistoryPage() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const toast = useToast();

  useEffect(() => {
    api.get('/checks')
      .then((res) => setList(res.data))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const remove = async (h) => {
    if (!confirmDeleteHistory(h.productNames)) return;
    setDeletingId(h.id); // 지우는 동안 같은 버튼을 또 누르지 못하게
    try {
      await api.delete(`/checks/${h.id}`);
      setList((prev) => prev.filter((x) => x.id !== h.id));
      toast.success('판정 기록을 삭제했어요.');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setDeletingId(null);
    }
  };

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
                <span className={`badge ${level.cls}`}>{level.label}</span> {h.productNames}
              </Link>
              <span className="actions">
                <span className="muted small nowrap">{formatDateTime(h.createdAt)}</span>
                <button type="button" className="link danger small" disabled={deletingId === h.id}
                        onClick={() => remove(h)} aria-label={`${h.productNames} 기록 삭제`}>
                  {deletingId === h.id ? '삭제 중…' : '삭제'}
                </button>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../api.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { useToast } from '../components/Toast.jsx';
import { formatDateTime, levelOf } from '../labels.js';

/** 삭제 확인 모달 문구 (목록·상세 화면 공통) */
export const deleteDialogText = (names) => ({
  title: '판정 기록을 삭제할까요?',
  message: `'${names}' 기록이 삭제되고, 되돌릴 수 없어요.`,
  confirmLabel: '삭제',
});

export default function HistoryPage() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [target, setTarget] = useState(null); // 삭제 확인 모달에 띄운 기록
  const [deleting, setDeleting] = useState(false);
  const toast = useToast();

  useEffect(() => {
    api.get('/checks')
      .then((res) => setList(res.data))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const remove = async () => {
    const h = target;
    setDeleting(true); // 지우는 동안 모달 버튼을 막아 두 번 눌리지 않게
    try {
      await api.delete(`/checks/${h.id}`);
      setList((prev) => prev.filter((x) => x.id !== h.id));
      toast.success('판정 기록을 삭제했어요.');
      setTarget(null);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setDeleting(false);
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
              <Link to={`/history/${h.id}`} className="history-name">
                <span className={`badge ${level.cls}`}>{level.label}</span> {h.productNames}
              </Link>
              <span className="history-actions">
                <span className="muted small nowrap">{formatDateTime(h.createdAt)}</span>
                <button type="button" className="danger-outline"
                        onClick={() => setTarget(h)} aria-label={`${h.productNames} 기록 삭제`}>
                  삭제
                </button>
              </span>
            </li>
          );
        })}
      </ul>
      <ConfirmDialog open={!!target} {...(target ? deleteDialogText(target.productNames) : {})}
                     busy={deleting} onConfirm={remove} onCancel={() => setTarget(null)} />
    </section>
  );
}

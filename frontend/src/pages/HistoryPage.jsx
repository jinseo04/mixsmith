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
  const [leavingId, setLeavingId] = useState(null); // 지운 줄이 사라지는 효과를 보여 주는 중
  const [leavingHeight, setLeavingHeight] = useState(60);
  const [askAll, setAskAll] = useState(false); // 전체 삭제 확인 모달
  const [deletingAll, setDeletingAll] = useState(false);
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
      setTarget(null);
      toast.success('판정 기록을 삭제했어요.');
      // 줄이 옆으로 빠지고(180ms) 자리가 접히는(160ms) 효과를 보여 준 뒤 목록에서 뺀다.
      // 접힘은 지금 줄 높이에서 시작해야 해서 미리 재 둔다
      const row = document.querySelector(`[data-history-id="${h.id}"]`);
      setLeavingHeight(row ? row.offsetHeight : 60);
      setLeavingId(h.id);
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setTimeout(() => {
        setList((prev) => prev.filter((x) => x.id !== h.id));
        setLeavingId(null);
      }, reduce ? 150 : 340);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const removeAll = async () => {
    setDeletingAll(true);
    try {
      const res = await api.delete('/checks');
      setList([]);
      setAskAll(false);
      toast.success(`판정 기록 ${res.data.deleted}건을 모두 삭제했어요.`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setDeletingAll(false);
    }
  };

  return (
    <section className="card">
      <div className="title-row">
        <h2>내 판정 기록</h2>
        {list.length > 0 && (
          <button type="button" className="danger-outline" onClick={() => setAskAll(true)}>기록 전체 삭제</button>
        )}
      </div>
      {loading && <p className="muted">불러오는 중…</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && list.length === 0 && <p className="muted">아직 기록이 없어요. 로그인한 상태로 판정하면 저장돼요.</p>}
      <ul className="list">
        {list.map((h) => {
          // 목록에는 문제 개수가 없으므로 complete=false && SAFE 일 때 '일부 확인 불가'
          const level = levelOf(h.overallLevel, h.complete);
          return (
            <li key={h.id} data-history-id={h.id} className={leavingId === h.id ? 'leaving' : undefined}
                style={leavingId === h.id ? { '--row-h': `${leavingHeight}px` } : undefined}>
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
      <ConfirmDialog open={askAll} title="판정 기록을 모두 삭제할까요?"
                     message={`판정 기록 ${list.length}건이 모두 삭제되고, 되돌릴 수 없어요. 내 복용 목록은 그대로 남아요.`}
                     confirmLabel="모두 삭제" busy={deletingAll} onConfirm={removeAll} onCancel={() => setAskAll(false)} />
      <ConfirmDialog open={!!target} {...(target ? deleteDialogText(target.productNames) : {})}
                     busy={deleting} onConfirm={remove} onCancel={() => setTarget(null)} />
    </section>
  );
}

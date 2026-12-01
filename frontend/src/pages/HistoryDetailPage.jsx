import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, errorMessage } from '../api.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import ResultView from '../components/ResultView.jsx';
import { useToast } from '../components/Toast.jsx';
import { deleteDialogText } from './HistoryPage.jsx';
import { TYPE_LABEL, byTypeOrder, formatDateTime } from '../labels.js';

export default function HistoryDetailPage() {
  const { id } = useParams();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [asking, setAsking] = useState(false); // 삭제 확인 모달
  const [deleting, setDeleting] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => {
    setLoading(true);
    api.get(`/checks/${id}`)
      .then((res) => setResult(res.data))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  const remove = async () => {
    setDeleting(true);
    try {
      await api.delete(`/checks/${id}`);
      toast.success('판정 기록을 삭제했어요.');
      navigate('/history', { replace: true }); // 지운 기록 주소로 '뒤로 가기' 하지 않게
    } catch (err) {
      toast.error(errorMessage(err));
      setDeleting(false);
    }
  };

  return (
    <section className="card">
      <p><Link to="/history">← 기록 목록</Link></p>
      {/* 주소의 id는 전체 회원 공용 번호라 제목에 쓰지 않고, 어떤 조합을 언제 판정했는지를 보여 준다 */}
      <h2>판정 기록</h2>
      {result?.products?.length > 0 && (
        <div className="combo" aria-label="판정한 조합">
          {byTypeOrder(result.products).map((p, i) => (
            <span key={p.type + p.externalId} className="combo-item">
              {i > 0 && <span className="combo-plus" aria-hidden="true">+</span>}
              <span className="tag">{TYPE_LABEL[p.type] || p.type}</span> {p.name}
            </span>
          ))}
        </div>
      )}
      {result?.createdAt && <p className="muted small">{formatDateTime(result.createdAt)} 판정</p>}
      {loading && <p className="muted">불러오는 중…</p>}
      {error && <p className="error">{error}</p>}
      <ResultView result={result} showSaved={false} />
      {result && !error && (
        <div className="history-detail-actions"><button type="button" className="danger-outline" onClick={() => setAsking(true)}>이 기록 삭제</button></div>
      )}
      <ConfirmDialog open={asking} {...(result ? deleteDialogText(result.productNames) : {})}
                     busy={deleting} onConfirm={remove} onCancel={() => setAsking(false)} />
    </section>
  );
}

import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { api, errorMessage } from '../api.js';
import { useAuth } from '../auth.jsx';
import ResultView from '../components/ResultView.jsx';
import { useToast } from '../components/Toast.jsx';
import { itemsToQuery, queryToItems } from '../labels.js';

/**
 * 화면 03 판정 결과.
 * 메인 화면에서 넘어오면 이미 받은 결과를 그대로 보여 주고(router state),
 * 결과 링크(/result?items=…)로 열면 같은 품목으로 다시 판정한다. 비회원도 볼 수 있다.
 */
export default function ResultPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { member } = useAuth();
  const toast = useToast();
  const [result, setResult] = useState(location.state?.result || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (result) return;
    const items = queryToItems(params.get('items'));
    if (items.length < 2) {
      navigate('/', { replace: true, state: { scrollTo: 'ask' } }); // 판정할 품목이 없으면 메인으로
      return;
    }
    setLoading(true);
    api.post('/check', { items })
      .then((res) => setResult(res.data))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
    // 처음 한 번만 판정한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refs = result ? result.products.map(({ type, externalId }) => ({ type, externalId })) : [];

  const copyLink = async () => {
    const url = `${window.location.origin}/result?items=${encodeURIComponent(itemsToQuery(refs))}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success('결과 링크를 복사했어요. 받은 사람이 열면 같은 조합을 다시 판정해요.');
    } catch {
      toast.error('복사하지 못했어요. 주소창의 주소를 직접 복사해 주세요.');
    }
  };

  // 이 조합의 품목을 내 복용 목록에 한꺼번에 저장 (이미 있는 품목은 건너뜀)
  const saveToMyList = async () => {
    if (!member) {
      toast.info('내 목록에 저장하려면 로그인이 필요해요.');
      navigate('/login');
      return;
    }
    setSaving(true);
    let added = 0;
    let skipped = 0;
    try {
      for (const ref of refs) {
        try {
          await api.post('/me/items', ref);
          added++;
        } catch (err) {
          if (err.response?.status === 409) skipped++;
          else throw err;
        }
      }
      toast.success(`내 목록에 ${added}개를 저장했어요${skipped ? ` (이미 있던 ${skipped}개는 건너뛰었어요)` : ''}.`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="result-page">
      <p className="crumbs"><Link to="/" state={{ scrollTo: 'ask' }}>조합 확인</Link> › 판정 결과</p>
      {loading && (
        <section className="card">
          <p className="muted">공공 API에서 성분을 불러와 비교하고 있어요. 처음에는 조금 걸려요…</p>
        </section>
      )}
      {error && (
        <section className="card">
          <p className="error">{error}</p>
          <Link to="/" state={{ scrollTo: 'ask' }}>← 조합 확인으로 돌아가기</Link>
        </section>
      )}
      {result && (
        <>
          <ResultView result={result} />
          <div className="actions-row">
            <button type="button" className="outline" onClick={() => navigate('/', { state: { scrollTo: 'ask' } })}>다시 확인하기</button>
            <button type="button" className="outline" onClick={copyLink}>결과 링크 복사</button>
            <button type="button" className="primary dark inline" disabled={saving} onClick={saveToMyList}>
              {saving ? '저장 중…' : member ? '이 조합을 내 목록에 저장' : '이 조합을 내 목록에 저장 (로그인 필요)'}
            </button>
          </div>
          <p className="muted small">이 결과는 공공데이터와 등록된 규칙을 바탕으로 한 참고 정보예요. 의사·약사 상담을 대신하지 않아요.</p>
        </>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../api.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import ProductSearch from '../components/ProductSearch.jsx';
import SignalLight from '../components/SignalLight.jsx';
import { useToast } from '../components/Toast.jsx';
import { TYPE_LABEL, formatDateTime, levelOf } from '../labels.js';

const TABS = [
  { value: 'ALL', label: '전체' },
  { value: 'DRUG', label: '약' },
  { value: 'SUPPLEMENT', label: '영양제' },
  { value: 'FOOD', label: '음식' },
];
const TIMINGS = ['아침', '점심', '저녁', '식전', '식후', '취침 전', '필요할 때'];

/** 화면 06 내 복용 목록 (회원 전용) */
export default function MyItemsPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('ALL');
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ dose: '', timing: '' });
  const [saving, setSaving] = useState(false);
  const [check, setCheck] = useState(null);          // 마지막 점검 결과
  const [checkedAt, setCheckedAt] = useState(null);
  const [checking, setChecking] = useState(false);   // 판정 중에는 버튼을 막아 기록이 중복 저장되지 않게
  const [askClear, setAskClear] = useState(false);   // 목록 비우기 확인 모달
  const [clearing, setClearing] = useState(false);
  const [history, setHistory] = useState([]);

  const loadItems = () => api.get('/me/items')
    .then((res) => { setItems(res.data); return res.data; })
    .catch((err) => { setError(errorMessage(err)); return []; })
    .finally(() => setLoading(false));

  const loadHistory = () => api.get('/checks').then((res) => setHistory(res.data.slice(0, 3))).catch(() => setHistory([]));

  useEffect(() => { loadItems(); loadHistory(); }, []);

  // 목록 전체를 다시 판정한다 (서버가 기록도 저장한다)
  const runCheck = async () => {
    if (checking) return;
    setChecking(true);
    try {
      const res = await api.post('/me/items/check');
      setCheck(res.data);
      setCheckedAt(new Date());
      loadHistory();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setChecking(false);
    }
  };

  // 품목을 추가·삭제하면 목록을 다시 불러오고, 2개 이상이면 자동으로 다시 점검한다
  const refresh = async () => {
    const list = await loadItems();
    if (list.length >= 2) runCheck();
    else setCheck(null);
  };

  const add = async (p) => {
    try {
      await api.post('/me/items', { type: p.type, externalId: p.externalId });
      toast.success('내 목록에 추가했어요.');
      refresh();
    } catch (err) {
      toast.error(err.response?.status === 409 ? '이미 내 목록에 있는 항목이에요.' : errorMessage(err));
    }
  };

  const remove = async (item) => {
    if (!window.confirm(`'${item.product.name}'을(를) 내 목록에서 삭제할까요?`)) return;
    try {
      await api.delete(`/me/items/${item.id}`);
      toast.info('내 목록에서 삭제했어요.');
      refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setEditForm({ dose: item.dose || '', timing: item.timing || '' });
  };

  const saveEdit = async (item) => {
    setSaving(true);
    try {
      await api.patch(`/me/items/${item.id}`, { dose: editForm.dose, timing: editForm.timing, memo: item.memo });
      toast.success('수정했어요.');
      setEditingId(null);
      loadItems();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const count = (t) => (t === 'ALL' ? items.length : items.filter((it) => it.product.type === t).length);
  const shown = items.filter((it) => tab === 'ALL' || it.product.type === tab);
  const head = check ? levelOf(check.overallLevel, check.complete, check.issues.length) : null;

  const clearAll = async () => {
    setClearing(true);
    try {
      const res = await api.delete('/me/items');
      setItems([]);
      setCheck(null); // 목록이 비었으니 지난 점검 결과는 더 이상 맞지 않음
      setCheckedAt(null);
      setAskClear(false);
      toast.success(`복용 목록 ${res.data.deleted}개를 모두 비웠어요.`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="my-page">
      <div className="title-row">
        <h1 className="page-title">내 복용 목록</h1>
        <button type="button" className="primary dark inline" onClick={() => setShowAdd(!showAdd)}>
          {showAdd ? '닫기' : '+ 품목 추가'}
        </button>
      </div>
      <ConfirmDialog open={askClear} title="복용 목록을 모두 비울까요?"
                     message={`복용 목록 ${items.length}개가 모두 삭제되고, 되돌릴 수 없어요. 판정 기록은 그대로 남아요.`}
                     confirmLabel="모두 비우기" busy={clearing} onConfirm={clearAll} onCancel={() => setAskClear(false)} />

      <section className={`banner-check ${head ? head.cls : 'unknown'}`}>
        <SignalLight cls={head ? head.cls : 'unknown'} horizontal />
        <div className="banner-text">
          {checking && <strong>점검 중…</strong>}
          {!checking && head && (
            <>
              <strong>현재 목록 점검: {head.label}{check.issues.length > 0 && ` ${check.issues.length}건`}</strong>
              <div className="muted">
                {check.issues[0]?.description || (check.complete ? '발견된 문제가 없어요' : '일부 항목을 확인하지 못했어요')}
                {check.notCompared?.length > 0 && ` · ${check.notCompared[0]}`}
                {checkedAt && ` · 마지막 점검 ${formatDateTime(checkedAt.toISOString())}`}
              </div>
            </>
          )}
          {!checking && !head && (
            <>
              <strong>{items.length < 2 ? '2개 이상 담으면 점검할 수 있어요' : '아직 점검하지 않았어요'}</strong>
              <div className="muted">품목을 추가하거나 삭제하면 서버가 전체 목록을 다시 점검해요.</div>
            </>
          )}
        </div>
        {!checking && head && <Link className="more" to="/result" state={{ result: check }}>자세히 보기 →</Link>}
        {!checking && !head && items.length >= 2 && (
          <button type="button" className="outline" onClick={runCheck}>지금 점검하기</button>
        )}
      </section>

      {showAdd && <div className="add-panel"><ProductSearch actions={[{ label: '내 목록에 추가', onClick: add }]} /></div>}

      <div className="split my">
        <section className="card">
          {/* 탭 줄 오른쪽 끝에 '목록 비우기': 지우는 대상(이 목록) 바로 위에 둔다 */}
          <div className="tabs-bar">
            <div className="tabs-line" role="tablist">
              {TABS.map((t) => (
                <button key={t.value} type="button" role="tab" aria-selected={tab === t.value}
                        className={tab === t.value ? 'tab-line active' : 'tab-line'} onClick={() => setTab(t.value)}>
                  {t.label} <span className="count">{count(t.value)}</span>
                </button>
              ))}
            </div>
            {items.length > 0 && (
              <button type="button" className="danger-outline" disabled={checking} onClick={() => setAskClear(true)}>목록 비우기</button>
            )}
          </div>

          {loading && <p className="muted">불러오는 중…</p>}
          {error && <p className="error">{error}</p>}
          {!loading && !error && items.length === 0 && (
            <p className="muted">아직 추가한 항목 없어요.<br />위의 '+ 품목 추가'를 눌러 검색해 주세요.</p>
          )}
          {!loading && items.length > 0 && shown.length === 0 && <p className="muted">이 종류의 품목이 없어요.</p>}

          {shown.length > 0 && (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>품목</th><th>구분</th><th>1회 용량</th><th>복용 시간</th><th>관리</th></tr>
                </thead>
                <tbody>
                  {shown.map((it) => {
                    const editing = editingId === it.id;
                    return (
                      <tr key={it.id} className={editing ? 'editing' : undefined}>
                        <td>
                          <strong>{it.product.name}</strong>
                          <div className="muted small">{it.product.ingredients.join(', ')}</div>
                        </td>
                        <td className="muted">{TYPE_LABEL[it.product.type]}</td>
                        <td>
                          {editing
                            ? <input className="mini-input" aria-label="1회 용량" placeholder="예: 1정" maxLength={30}
                                     value={editForm.dose} onChange={(e) => setEditForm({ ...editForm, dose: e.target.value })} />
                            : it.dose || <span className="muted">—</span>}
                        </td>
                        <td>
                          {editing
                            ? (
                              <select className="mini-input" aria-label="복용 시간" value={editForm.timing}
                                      onChange={(e) => setEditForm({ ...editForm, timing: e.target.value })}>
                                <option value="">선택 안 함</option>
                                {TIMINGS.map((t) => <option key={t} value={t}>{t}</option>)}
                              </select>
                            )
                            : it.timing || <span className="muted">—</span>}
                        </td>
                        <td className="nowrap">
                          {editing ? (
                            <>
                              <button type="button" className="outline small-btn" disabled={saving} onClick={() => saveEdit(it)}>저장</button>
                              <button type="button" className="outline small-btn" disabled={saving} onClick={() => setEditingId(null)}>취소</button>
                            </>
                          ) : (
                            <>
                              <button type="button" className="outline small-btn" onClick={() => startEdit(it)}>수정</button>
                              <button type="button" className="outline small-btn" onClick={() => remove(it)}>삭제</button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <aside>
          <div className="card">
            <h2>최근 판정 기록</h2>
            {history.length === 0 && <p className="muted small">아직 기록이 없어요.</p>}
            <ul className="history-mini">
              {history.map((h) => {
                const level = levelOf(h.overallLevel, h.complete);
                return (
                  <li key={h.id}>
                    <Link to={`/history/${h.id}`}>
                      <span className="muted small">{formatDateTime(h.createdAt)}</span>
                      <span className="hm-name">{h.productNames}</span>
                    </Link>
                    <strong className={`lvl ${level.cls}`}>{level.label}</strong>
                  </li>
                );
              })}
            </ul>
            <Link className="more" to="/history">전체 기록 보기 →</Link>
          </div>
          <div className="card note-card">
            <strong>자동 점검</strong>
            <p className="muted small">품목을 추가하거나 삭제하면 서버가 전체 목록을 다시 판정하고, 문제가 생기면 위쪽 점검 배너가 바뀌어요.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

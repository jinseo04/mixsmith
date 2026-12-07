import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../api.js';
import { useAuth } from '../auth.jsx';
import Field from '../components/Field.jsx';
import { useToast } from '../components/Toast.jsx';
import { LEVEL, formatDate } from '../labels.js';

const MENU = [
  { id: 'admin-stats', label: 'API 호출 현황' },
  { id: 'admin-keywords', label: '음식 키워드 사전' },
  { id: 'admin-members', label: '회원 관리' },
];

/** 화면 09 관리자: API 호출 현황 · 음식 키워드 사전 · 회원 관리. USER로 열면 서버가 403을 돌려주고 화면은 안내만 보여 준다 */
export default function AdminPage() {
  const { member } = useAuth();
  const toast = useToast();
  const [forbidden, setForbidden] = useState(false);

  // 서버가 403을 돌려주면 (역할이 ADMIN이 아님) 전체 화면을 안내로 바꾼다
  const onError = (err) => {
    if (err.response?.status === 403) {
      setForbidden(true);
      return true;
    }
    return false;
  };

  if (forbidden) {
    return (
      <div className="admin">
        <header className="admin-bar"><strong>관리자 페이지</strong><Link to="/">서비스로 이동</Link></header>
        <section className="card narrow"><h2>관리자 화면</h2><p className="error">관리자만 들어올 수 있는 화면이에요.</p></section>
      </div>
    );
  }

  return (
    <div className="admin">
      <header className="admin-bar">
        <strong>관리자 페이지</strong>
        <Link to="/">서비스로 이동</Link>
      </header>
      <div className="admin-body">
        <aside className="admin-side" aria-label="관리 메뉴">
          <span className="muted small">관리 메뉴</span>
          {MENU.map((m) => (
            <button key={m.id} type="button" className="menu-item"
                    onClick={() => document.getElementById(m.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
              {m.label}
            </button>
          ))}
        </aside>
        <main className="admin-main">
          <StatsSection onError={onError} toast={toast} />
          <KeywordSection onError={onError} toast={toast} />
          <MembersSection onError={onError} toast={toast} />
        </main>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- API 호출 현황

function StatsSection({ onError, toast }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    // 응답이 너무 빨라도 아이콘이 한 바퀴는 도는 게 보이도록 최소 0.7초는 '불러오는 중'으로 둔다
    const minSpin = new Promise((resolve) => setTimeout(resolve, 700));
    api.get('/admin/stats')
      .then((res) => setStats(res.data))
      .catch((err) => { if (!onError(err)) toast.error(errorMessage(err)); })
      .finally(() => minSpin.then(() => setLoading(false)));
  };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  const maxCalls = stats ? Math.max(1, ...stats.hourly.map((h) => h.calls)) : 1;

  return (
    <section id="admin-stats" className="admin-section">
      <div className="title-row">
        <h2>API 호출 현황</h2>
        <div className="actions-row">
          <span className="muted small">{stats ? `${stats.date} (서버를 켠 뒤의 집계)` : ''}</span>
          <button type="button" className={`icon-btn${loading ? ' spinning' : ''}`} disabled={loading} onClick={load} aria-label="새로고침" title="새로고침">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 12a9 9 0 1 1-2.64-6.36" /><path d="M21 3v6h-6" />
            </svg>
          </button>
        </div>
      </div>

      <div className="stat-cards">
        <div className="card stat-card"><span className="muted small">오늘 판정 요청</span><strong>{stats ? stats.checkRequests : '—'}</strong><span className="muted small">POST /api/check</span></div>
        <div className="card stat-card"><span className="muted small">공공 API 실제 호출</span><strong>{stats ? stats.apiCalls : '—'}</strong><span className="muted small">캐시에 없을 때만</span></div>
        <div className="card stat-card"><span className="muted small">캐시 적중률</span><strong>—</strong><span className="muted small">집계하지 않아요</span></div>
        <div className="card stat-card"><span className="muted small">API 오류</span><strong>{stats ? stats.apiErrors : '—'}</strong><span className="muted small">타임아웃 포함</span></div>
      </div>

      <div className="card">
        <h3 className="tight">시간대별 호출 수 (전체 / 오류)</h3>
        {stats ? (
          <div className="bars" role="img" aria-label="시간대별 공공 API 호출 수 막대 그래프">
            {stats.hourly.map((h) => (
              <div key={h.hour} className="bar-col" title={`${h.hour}시: 호출 ${h.calls}회, 오류 ${h.errors}회`}>
                <div className="bar-track">
                  <div className="bar" style={{ height: `${(h.calls / maxCalls) * 100}%` }}>
                    {h.errors > 0 && <div className="bar-err" style={{ height: `${(h.errors / h.calls) * 100}%` }} />}
                  </div>
                </div>
                <span className="bar-label">{h.hour % 6 === 0 ? h.hour : ''}</span>
              </div>
            ))}
          </div>
        ) : <p className="muted">불러오는 중…</p>}
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>공공 API</th><th>호출</th><th>평균 응답</th><th>오류</th><th>상태</th></tr></thead>
            <tbody>
              {stats && stats.byApi.length === 0 && (
                <tr><td colSpan={5} className="muted">아직 호출이 없어요. 검색하거나 판정하면 여기에 쌓여요.</td></tr>
              )}
              {stats && stats.byApi.map((a) => (
                <tr key={a.api}>
                  <td><strong>{a.api}</strong></td>
                  <td>{a.calls}</td>
                  <td>{a.avgMs}ms</td>
                  <td>{a.errors}</td>
                  <td><span className={`status-pill ${a.status}`}>{a.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted small">호출 수는 서버 메모리에만 세요. 서버를 다시 켜면 0부터 시작하고, 날짜가 바뀌면 새로 시작해요.</p>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- 음식 키워드 사전

const EMPTY = { keyword: '', aliases: '', linkedIngredient: '', level: 'CAUTION', description: '', sourceUrl: '' };
const KW_FIELDS = ['keyword', 'aliases', 'linkedIngredient', 'description', 'sourceUrl'];

// 서버 검증(FoodKeywordDtos.FoodKeywordRequest)과 같은 기준
function validateKeyword(form) {
  const errors = {};
  if (!form.keyword.trim()) errors.keyword = '키워드를 입력해 주세요.';
  else if (form.keyword.length > 30) errors.keyword = '키워드는 30자까지 쓸 수 있어요.';
  if (form.aliases.length > 300) errors.aliases = '동의어는 300자까지 쓸 수 있어요.';
  if (form.linkedIngredient.length > 50) errors.linkedIngredient = '연결 성분은 50자까지 쓸 수 있어요.';
  if (!form.description.trim()) errors.description = '설명을 입력해 주세요.';
  else if (form.description.length > 300) errors.description = '설명은 300자까지 쓸 수 있어요.';
  if (!form.sourceUrl.trim()) errors.sourceUrl = '출처 주소를 입력해 주세요.';
  else if (!/^https?:\/\/.+/.test(form.sourceUrl.trim())) errors.sourceUrl = 'http:// 또는 https:// 로 시작하는 주소를 넣어 주세요.';
  return errors;
}

function KeywordSection({ onError, toast }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [touched, setTouched] = useState({});
  const [serverErrors, setServerErrors] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const refs = Object.fromEntries(KW_FIELDS.map((f) => [f, useRef(null)])); // eslint-disable-line react-hooks/rules-of-hooks

  const load = () => api.get('/admin/food-keywords')
    .then((res) => setList(res.data))
    .catch((err) => { if (!onError(err)) setError(errorMessage(err)); })
    .finally(() => setLoading(false));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const clientErrors = validateKeyword(form);
  const errorOf = (name) => (touched[name] ? serverErrors[name] || clientErrors[name] : undefined);
  const validOf = (name) => touched[name] && !clientErrors[name] && !serverErrors[name];
  const change = (name, value) => {
    setForm({ ...form, [name]: value });
    if (serverErrors[name]) setServerErrors({ ...serverErrors, [name]: undefined });
  };
  const touch = (name) => setTouched((t) => ({ ...t, [name]: true }));
  const reset = () => { setForm(EMPTY); setEditingId(null); setTouched({}); setServerErrors({}); setShowForm(false); };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setTouched(Object.fromEntries(KW_FIELDS.map((f) => [f, true])));
    const first = KW_FIELDS.find((f) => clientErrors[f]);
    if (first) {
      refs[first].current?.focus();
      return;
    }
    setSaving(true);
    try {
      const body = { ...form, keyword: form.keyword.trim(), sourceUrl: form.sourceUrl.trim() };
      if (editingId) await api.put(`/admin/food-keywords/${editingId}`, body);
      else await api.post('/admin/food-keywords', body);
      toast.success(editingId ? '키워드를 수정했어요.' : '키워드를 추가했어요.');
      reset();
      load();
    } catch (err) {
      const d = err.response?.data;
      if (err.response?.status === 409) {
        setServerErrors({ keyword: '이미 있는 키워드예요.' });
      } else if (d?.fieldErrors?.length) {
        setServerErrors(Object.fromEntries(d.fieldErrors.map((f) => [f.field, f.reason])));
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setSaving(false);
    }
  };

  const edit = (k) => {
    setEditingId(k.id);
    setTouched({});
    setServerErrors({});
    setShowForm(true);
    setForm({
      keyword: k.keyword, aliases: k.aliases || '', linkedIngredient: k.linkedIngredient || '',
      level: k.level, description: k.description, sourceUrl: k.sourceUrl,
    });
    document.getElementById('kw-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  // 삭제는 되돌릴 수 없으므로 한 번 더 묻는다
  const remove = async (k) => {
    if (!window.confirm(`'${k.keyword}' 키워드를 삭제할까요?\n삭제하면 되돌릴 수 없고, 이 키워드로 하던 음식 판정도 더 이상 하지 않아요.`)) return;
    try {
      await api.delete(`/admin/food-keywords/${k.id}`);
      if (editingId === k.id) reset();
      toast.info(`'${k.keyword}' 키워드를 삭제했어요.`);
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const q = search.trim().toLowerCase();
  const shown = list.filter((k) => !q || [k.keyword, k.aliases, k.linkedIngredient].some((s) => (s || '').toLowerCase().includes(q)));

  return (
    <section id="admin-keywords" className="admin-section">
      <div className="title-row">
        <h2>음식 키워드 사전</h2>
        <div className="actions-row">
          <input className="mini-input search" placeholder="키워드 검색" aria-label="키워드 검색" value={search} onChange={(e) => setSearch(e.target.value)} />
          <button type="button" className="primary dark inline" onClick={() => { if (showForm) reset(); else setShowForm(true); }}>
            {showForm ? '닫기' : '+ 키워드 추가'}
          </button>
        </div>
      </div>
      <p className="muted small">사용자가 검색해 담은 음식이 이 키워드(또는 동의어)에 해당하고, 약의 e약은요 상호작용 문장에도 같은 키워드가 나오면 '주의'로 판정해요. 규칙마다 근거 출처를 반드시 입력해요.</p>

      <div className="card">
        {loading && <p className="muted">불러오는 중…</p>}
        {error && <p className="error">{error}</p>}
        {!loading && !error && list.length === 0 && <p className="muted">등록된 키워드가 없어요. '+ 키워드 추가'로 만들어 주세요.</p>}
        {list.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>키워드</th><th>같은 뜻 (동의어)</th><th>연결 성분</th><th>등급</th><th>근거 출처</th><th>관리</th></tr></thead>
              <tbody>
                {shown.map((k) => (
                  <tr key={k.id} className={editingId === k.id ? 'editing' : undefined}>
                    <td><strong>{k.keyword}</strong></td>
                    <td>{(k.aliases || '').split(',').filter(Boolean).join(', ')}</td>
                    <td>{k.linkedIngredient || <span className="muted">—</span>}</td>
                    <td><span className={`badge ${LEVEL[k.level]?.cls}`}>{LEVEL[k.level]?.label || k.level}</span></td>
                    <td><a href={k.sourceUrl} target="_blank" rel="noreferrer">출처 링크</a></td>
                    <td className="nowrap">
                      <button type="button" className="outline small-btn" onClick={() => edit(k)}>수정</button>
                      <button type="button" className="outline small-btn" onClick={() => remove(k)}>삭제</button>
                    </td>
                  </tr>
                ))}
                {shown.length === 0 && <tr><td colSpan={6} className="muted">검색 결과가 없어요.</td></tr>}
              </tbody>
            </table>
          </div>
        )}

        {showForm && (
          <form id="kw-form" onSubmit={submit} className="form kw-form" noValidate>
            <h3>{editingId ? `키워드 수정 (#${editingId})` : '키워드 추가'}</h3>
            <Field id="kw-keyword" label="키워드" hint="음식 이름에 이 단어가 들어 있으면 이 키워드로 봐요. 예: 술" maxLength={30}
                   value={form.keyword} disabled={saving} inputRef={refs.keyword}
                   onChange={(e) => change('keyword', e.target.value)} onBlur={() => touch('keyword')}
                   error={errorOf('keyword')} valid={validOf('keyword')} />
            <Field id="kw-aliases" label="같은 뜻 (동의어, 쉼표로 구분, 선택)" hint="예: 맥주,소주,와인"
                   value={form.aliases} disabled={saving} inputRef={refs.aliases}
                   onChange={(e) => change('aliases', e.target.value)} onBlur={() => touch('aliases')}
                   error={errorOf('aliases')} />
            <Field id="kw-linked" label="연결 성분 (선택)" hint="이 키워드와 관련된 성분. 예: 알코올" maxLength={50}
                   value={form.linkedIngredient} disabled={saving} inputRef={refs.linkedIngredient}
                   onChange={(e) => change('linkedIngredient', e.target.value)} onBlur={() => touch('linkedIngredient')}
                   error={errorOf('linkedIngredient')} />
            <div className="field">
              <label htmlFor="kw-level">등급</label>
              <select id="kw-level" value={form.level} disabled={saving} onChange={(e) => change('level', e.target.value)}>
                <option value="DANGER">위험</option>
                <option value="CAUTION">주의</option>
              </select>
              <p className="field-msg">{' '}</p>
            </div>
            <Field id="kw-description" label="설명" hint="판정 결과에 그대로 보여요."
                   value={form.description} disabled={saving} inputRef={refs.description}
                   onChange={(e) => change('description', e.target.value)} onBlur={() => touch('description')}
                   error={errorOf('description')} valid={validOf('description')} />
            <Field id="kw-source" label="근거 출처 URL" placeholder="https://" type="url"
                   value={form.sourceUrl} disabled={saving} inputRef={refs.sourceUrl}
                   onChange={(e) => change('sourceUrl', e.target.value)} onBlur={() => touch('sourceUrl')}
                   error={errorOf('sourceUrl')} valid={validOf('sourceUrl')} />
            <div className="actions-row">
              <button className="primary dark inline" type="submit" disabled={saving}>
                {saving ? '저장 중…' : editingId ? '수정 저장' : '추가'}
              </button>
              <button type="button" className="outline" onClick={reset} disabled={saving}>취소</button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- 회원 관리

const STATUS_LABEL = { ACTIVE: '활성', SUSPENDED: '정지' };

function MembersSection({ onError, toast }) {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [detailId, setDetailId] = useState(null);
  const [error, setError] = useState('');

  const load = () => {
    const params = {};
    if (search.trim()) params.q = search.trim();
    if (status) params.status = status;
    return api.get('/admin/members', { params })
      .then((res) => { setMembers(res.data); setError(''); })
      .catch((err) => { if (!onError(err)) setError(errorMessage(err)); })
      .finally(() => setLoading(false));
  };

  // 검색어·상태가 바뀌면 0.3초 뒤에 다시 불러온다
  useEffect(() => {
    const timer = setTimeout(load, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, status]);

  const changeStatus = async (m, next) => {
    if (next === 'SUSPENDED' && !window.confirm(`'${m.email}' 회원을 정지할까요?\n정지하면 이 회원은 로그인할 수 없어요.`)) return;
    try {
      await api.patch(`/admin/members/${m.id}/status`, { status: next });
      toast.success(next === 'SUSPENDED' ? '회원을 정지했어요.' : '정지를 풀었어요.');
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <section id="admin-members" className="admin-section">
      <div className="title-row">
        <h2>회원 관리</h2>
        <div className="actions-row">
          <input className="mini-input search" placeholder="이메일·닉네임 검색" aria-label="회원 검색" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="mini-input" aria-label="회원 상태" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">전체 상태</option>
            <option value="ACTIVE">활성</option>
            <option value="SUSPENDED">정지</option>
          </select>
        </div>
      </div>

      <div className="card">
        {loading && <p className="muted">불러오는 중…</p>}
        {error && <p className="error">{error}</p>}
        {!loading && !error && members.length === 0 && <p className="muted">조건에 맞는 회원이 없어요.</p>}
        {members.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>이메일</th><th>닉네임</th><th>가입일</th><th>역할</th><th>상태</th><th>관리</th></tr></thead>
              <tbody>
                {members.flatMap((m) => {
                  const rows = [(
                    <tr key={m.id}>
                      <td>{m.email}</td>
                      <td>{m.nickname}</td>
                      <td>{formatDate(m.createdAt)}</td>
                      <td>{m.role}</td>
                      <td><strong className={m.status === 'SUSPENDED' ? 'lvl danger' : undefined}>{STATUS_LABEL[m.status] || m.status}</strong></td>
                      <td className="nowrap">
                        <button type="button" className="outline small-btn" onClick={() => setDetailId(detailId === m.id ? null : m.id)}>상세</button>
                        {m.role !== 'ADMIN' && (m.status === 'SUSPENDED'
                          ? <button type="button" className="outline small-btn" onClick={() => changeStatus(m, 'ACTIVE')}>해제</button>
                          : <button type="button" className="outline small-btn" onClick={() => changeStatus(m, 'SUSPENDED')}>정지</button>)}
                      </td>
                    </tr>
                  )];
                  if (detailId === m.id) {
                    rows.push(
                      <tr key={`${m.id}-d`} className="detail-row">
                        <td colSpan={6}>회원 번호 {m.id} · {m.email} · 닉네임 {m.nickname} · 역할 {m.role} · 상태 {STATUS_LABEL[m.status]} · 가입일 {formatDate(m.createdAt)}</td>
                      </tr>,
                    );
                  }
                  return rows;
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="muted small">개인정보 보호: 관리자 화면에서도 회원의 복용 목록과 판정 내용은 보이지 않아요.</p>
      </div>
    </section>
  );
}

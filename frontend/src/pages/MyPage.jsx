import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../api.js';
import { useAuth } from '../auth.jsx';
import Field from '../components/Field.jsx';
import { useToast } from '../components/Toast.jsx';
import { formatDate } from '../labels.js';

const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/;

const MENU = [
  { key: 'profile', label: '회원 정보 수정' },
  { key: 'password', label: '비밀번호 변경' },
  { key: 'consent', label: '건강정보 관리' },
];

/** 서버가 알려 준 칸별 오류(fieldErrors)를 { 칸: 문구 }로 */
const fieldErrorsOf = (err) => Object.fromEntries((err.response?.data?.fieldErrors || []).map((f) => [f.field, f.reason]));

/** 화면 08 마이페이지 (회원 전용) */
export default function MyPage() {
  const { member, updateMember, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [section, setSection] = useState('profile');
  const [me, setMe] = useState(null);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');

  const loadAll = () => {
    api.get('/members/me').then((res) => setMe(res.data)).catch((err) => setError(errorMessage(err)));
    api.get('/members/me/summary').then((res) => setSummary(res.data)).catch(() => setSummary(null));
  };
  useEffect(loadAll, []);

  if (error) return <section className="card"><p className="error">{error}</p></section>;
  if (!me) return <section className="card"><p className="muted">불러오는 중…</p></section>;

  return (
    <div className="mypage">
      <h1 className="page-title">마이 페이지</h1>

      <section className="card profile-card">
        <div className="avatar" aria-hidden="true" />
        <div className="profile-text">
          <h2 className="tight">{me.nickname}</h2>
          <span className="muted">{me.email} · 가입일 {formatDate(me.createdAt)}</span>
        </div>
        <div className="stat"><span className="muted small">등록 품목</span><strong>{summary ? summary.itemCount : '—'}</strong></div>
        <div className="stat"><span className="muted small">판정 기록</span><strong>{summary ? summary.historyCount : '—'}</strong></div>
      </section>

      <div className="split mypage-body">
        <nav className="card side-menu" aria-label="마이페이지 메뉴">
          {MENU.map((m) => (
            <button key={m.key} type="button" className={section === m.key ? 'menu-item active' : 'menu-item'}
                    aria-current={section === m.key ? 'page' : undefined} onClick={() => setSection(m.key)}>
              {m.label} <span aria-hidden="true">›</span>
            </button>
          ))}
          {/* 관리자 계정만: 관리자 화면으로 가는 길은 헤더가 아니라 여기에 둔다 */}
          {member.role === 'ADMIN' && <Link to="/admin" className="menu-item admin-link"><span className="admin-link-text">관리자 화면</span> <span aria-hidden="true">›</span></Link>}
          <button type="button" className={section === 'withdraw' ? 'menu-item danger active' : 'menu-item danger'}
                  onClick={() => setSection('withdraw')}>회원 탈퇴</button>
        </nav>

        <section className="card">
          {section === 'profile' && (
            <ProfileForm me={me} toast={toast} onSaved={(next) => { setMe(next); updateMember({ ...member, nickname: next.nickname }); }} />
          )}
          {section === 'password' && <PasswordForm toast={toast} />}
          {section === 'consent' && <ConsentPanel summary={summary} toast={toast} onDeleted={loadAll} />}
          {section === 'withdraw' && (
            <WithdrawPanel toast={toast} onDone={() => { logout(); navigate('/'); toast.info('탈퇴했어요. 그동안 이용해 주셔서 고마워요.'); }} />
          )}
        </section>
      </div>
    </div>
  );
}

function ProfileForm({ me, toast, onSaved }) {
  const [nickname, setNickname] = useState(me.nickname);
  const [birthYear, setBirthYear] = useState(me.birthYear ? String(me.birthYear) : '');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!nickname.trim()) next.nickname = '닉네임을 입력해 주세요.';
    if (birthYear) {
      const y = Number(birthYear);
      if (y < 1900 || y > new Date().getFullYear()) next.birthYear = '출생연도를 확인해 주세요. 예: 1999';
    }
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    try {
      const res = await api.patch('/members/me', { nickname: nickname.trim(), birthYear: birthYear ? Number(birthYear) : null });
      onSaved(res.data);
      toast.success('회원 정보를 저장했어요.');
    } catch (err) {
      setErrors(fieldErrorsOf(err));
      if (!err.response?.data?.fieldErrors?.length) toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="form" noValidate>
      <h2>회원 정보 수정</h2>
      <Field id="mp-nickname" label="닉네임" maxLength={30} value={nickname} disabled={saving}
             onChange={(e) => setNickname(e.target.value)} error={errors.nickname} />
      <Field id="mp-birth" label="출생연도 (선택)" inputMode="numeric" maxLength={4} placeholder="연령 금기 확인에 사용"
             value={birthYear} disabled={saving} onChange={(e) => setBirthYear(e.target.value.replace(/\D/g, ''))}
             error={errors.birthYear} />
      <div><button type="submit" className="primary dark inline" disabled={saving}>{saving ? '저장 중…' : '저장'}</button></div>
    </form>
  );
}

function PasswordForm({ toast }) {
  const empty = { current: '', next: '', confirm: '' };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.current) next.current = '현재 비밀번호를 입력해 주세요.';
    if (!PASSWORD_PATTERN.test(form.next)) next.next = '8~64자이고 영문과 숫자를 포함해야 해요.';
    else if (form.next === form.current) next.next = '현재 비밀번호와 다른 비밀번호를 써 주세요.';
    if (form.confirm !== form.next) next.confirm = '새 비밀번호가 서로 달라요.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    try {
      await api.put('/members/me/password', { currentPassword: form.current, newPassword: form.next });
      toast.success('비밀번호를 바꿨어요.');
      setForm(empty);
    } catch (err) {
      const d = err.response?.data;
      if (d?.fieldErrors?.length) setErrors({ next: d.fieldErrors[0].reason });
      else setErrors({ current: d?.message || errorMessage(err) }); // 현재 비밀번호가 틀린 경우
    } finally {
      setSaving(false);
    }
  };

  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value });
  return (
    <form onSubmit={submit} className="form" noValidate>
      <h2>비밀번호 변경</h2>
      <Field id="pw-current" label="현재 비밀번호" type="password" autoComplete="current-password" value={form.current}
             disabled={saving} onChange={set('current')} error={errors.current} />
      <Field id="pw-new" label="새 비밀번호" type="password" autoComplete="new-password" hint="8자 이상 · 영문, 숫자 포함"
             value={form.next} disabled={saving} onChange={set('next')} error={errors.next} />
      <Field id="pw-confirm" label="새 비밀번호 확인" type="password" autoComplete="new-password" value={form.confirm}
             disabled={saving} onChange={set('confirm')} error={errors.confirm} />
      <div><button type="submit" className="primary dark inline" disabled={saving}>{saving ? '바꾸는 중…' : '비밀번호 변경'}</button></div>
    </form>
  );
}

/** 건강정보 동의 철회 = 저장된 복용 목록과 판정 기록을 지운다 (계정은 남는다) */
function ConsentPanel({ summary, toast, onDeleted }) {
  const [agreed, setAgreed] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [working, setWorking] = useState(false);

  const save = () => {
    if (agreed) {
      toast.info('동의를 유지하고 있어요. 바꾼 내용이 없어요.');
      return;
    }
    setConfirming(true); // 철회는 되돌릴 수 없으므로 한 번 더 묻는다
  };

  const withdraw = async () => {
    setWorking(true);
    try {
      await api.delete('/members/me/health-data');
      toast.success('저장된 복용 목록과 판정 기록을 삭제했어요.');
      setConfirming(false);
      setAgreed(true);
      onDeleted();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="form">
      <h2>건강정보 관리</h2>
      <fieldset className="consents">
        <legend>수집·이용 동의</legend>
        <label className="check-row">
          <input type="checkbox" checked={agreed} disabled={working} onChange={(e) => { setAgreed(e.target.checked); setConfirming(false); }} />
          건강정보(민감정보) 수집·이용
        </label>
        <p className="muted small">철회하면 저장된 복용 목록과 판정 기록이 삭제돼요. 계정은 남아요.</p>
      </fieldset>
      {confirming && (
        <div className="confirm-box" role="alertdialog" aria-label="동의 철회 확인">
          <p><strong>정말 철회할까요?</strong></p>
          <p className="small">내 복용 목록 {summary ? summary.itemCount : 0}개와 판정 기록 {summary ? summary.historyCount : 0}건이 삭제되고, 되돌릴 수 없어요.</p>
          <div className="actions-row">
            <button type="button" className="outline" disabled={working} onClick={() => { setConfirming(false); setAgreed(true); }}>취소</button>
            <button type="button" className="danger-btn" disabled={working} onClick={withdraw}>{working ? '삭제 중…' : '삭제하고 철회'}</button>
          </div>
        </div>
      )}
      {!confirming && <div><button type="button" className="primary dark inline" onClick={save}>저장</button></div>}
    </div>
  );
}

function WithdrawPanel({ toast, onDone }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [working, setWorking] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!password) {
      setError('비밀번호를 입력해 주세요.');
      return;
    }
    if (!window.confirm('정말 탈퇴할까요? 복용 목록과 판정 기록이 모두 삭제되고 되돌릴 수 없어요.')) return;
    setWorking(true);
    try {
      await api.post('/members/me/withdraw', { password });
      onDone();
    } catch (err) {
      setError(err.response?.data?.message || errorMessage(err));
      toast.error('탈퇴하지 못했어요.');
    } finally {
      setWorking(false);
    }
  };

  return (
    <form onSubmit={submit} className="form" noValidate>
      <h2>회원 탈퇴</h2>
      <p className="muted">탈퇴하면 계정과 복용 목록, 판정 기록이 모두 삭제되고 되돌릴 수 없어요. 본인 확인을 위해 비밀번호를 입력해 주세요.</p>
      <Field id="wd-password" label="비밀번호" type="password" autoComplete="current-password" value={password}
             disabled={working} onChange={(e) => { setPassword(e.target.value); setError(''); }} error={error} />
      <div><button type="submit" className="danger-btn" disabled={working}>{working ? '처리 중…' : '탈퇴하기'}</button></div>
    </form>
  );
}

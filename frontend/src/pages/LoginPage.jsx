import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useBasket } from '../basket.jsx';
import Field from '../components/Field.jsx';
import { useToast } from '../components/Toast.jsx';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 서버 검증(AuthDtos.LoginRequest)과 같은 기준: 이메일 형식, 비밀번호 필수
function validate(form) {
  const errors = {};
  if (!form.email.trim()) errors.email = '이메일을 입력해 주세요.';
  else if (!EMAIL_PATTERN.test(form.email.trim())) errors.email = '이메일 형식이 아니에요. 예: name@example.com';
  if (!form.password) errors.password = '비밀번호를 입력해 주세요.';
  return errors;
}

/** 화면 04 로그인 */
export default function LoginPage() {
  const { login } = useAuth();
  const basket = useBasket();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [remember, setRemember] = useState(false); // 로그인 유지: 켜면 브라우저를 닫아도 로그인이 남는다
  const [touched, setTouched] = useState({});
  // 로그인 실패(401): 서버가 이메일·비밀번호 중 무엇이 틀렸는지 알려 주지 않으므로(계정 존재 여부 노출 방지)
  // 두 칸을 모두 빨갛게 하고 문구는 비밀번호 칸 아래에 하나만 보여 준다
  const [loginFailed, setLoginFailed] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const refs = { email: useRef(null), password: useRef(null) };

  const clientErrors = validate(form);
  const errorOf = (name) => (touched[name] ? clientErrors[name] : undefined);

  const change = (name, value) => {
    setForm({ ...form, [name]: value });
    setLoginFailed(''); // 다시 입력하면 실패 표시를 지운다
  };
  const touch = (name) => setTouched((t) => ({ ...t, [name]: true }));

  // 비회원일 때 담아 둔 임시 목록이 있으면 '내 목록으로 옮길까요?' 하고 묻는다
  const offerMoveBasket = () => {
    if (basket.items.length === 0) return;
    toast.info(`비회원일 때 담은 ${basket.items.length}개 품목을 내 목록으로 옮길까요?`, {
      action: {
        label: '옮기기',
        onClick: async () => {
          let added = 0;
          for (const p of basket.items) {
            try {
              await api.post('/me/items', { type: p.type, externalId: p.externalId });
              added++;
            } catch { /* 이미 있거나 실패한 품목은 건너뛴다 */ }
          }
          toast.success(`내 목록에 ${added}개를 옮겼어요.`);
        },
      },
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setTouched({ email: true, password: true });
    const first = ['email', 'password'].find((f) => clientErrors[f]);
    if (first) {
      refs[first].current?.focus();
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/auth/login', { ...form, email: form.email.trim() });
      login(res.data, remember);
      navigate('/');
      // 토큰이 저장된 뒤에 보내야 하므로 이동한 다음에 안내한다
      setTimeout(offerMoveBasket, 0);
    } catch (err) {
      if (err.response?.status === 401) {
        setLoginFailed(err.response.data?.message || '이메일 또는 비밀번호가 맞지 않아요.');
        setForm((f) => ({ ...f, password: '' })); // 틀린 비밀번호는 지우고 다시 입력하게
        setTimeout(() => refs.password.current?.focus(), 0); // 칸이 다시 활성화된 뒤 이동
      } else {
        setError(errorMessage(err)); // 정지된 계정(403) 등
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <h1 className="page-title">로그인</h1>
      <p className="muted">로그인하면 내 복용 목록을 저장하고 판정 기록을 다시 볼 수 있어요.</p>
      <section className="card">
        <form onSubmit={submit} className="form" noValidate>
          <Field id="login-email" label="이메일" type="email" autoComplete="email" placeholder="name@example.com"
                 value={form.email} disabled={submitting} inputRef={refs.email}
                 onChange={(e) => change('email', e.target.value)} onBlur={() => touch('email')}
                 error={errorOf('email')} invalid={!!loginFailed} />
          <Field id="login-password" label="비밀번호" type="password" autoComplete="current-password"
                 value={form.password} disabled={submitting} inputRef={refs.password}
                 onChange={(e) => change('password', e.target.value)} onBlur={() => touch('password')}
                 error={loginFailed || errorOf('password')} />
          <label className="check-row">
            <input type="checkbox" checked={remember} disabled={submitting} onChange={(e) => setRemember(e.target.checked)} />
            로그인 유지
          </label>
          <button className="primary dark" type="submit" disabled={submitting}>{submitting ? '로그인 중…' : '로그인'}</button>
        </form>
        {error && <p className="error">{error}</p>}
        <div className="auth-links">
          <span className="muted" title="이메일 발송이 아직 준비되지 않았어요">비밀번호 찾기 (준비 중)</span>
          <Link to="/signup"><strong>회원 가입</strong></Link>
        </div>
      </section>
      <p className="muted small">테스트 관리자: admin@mixsmith.local / admin1234! (application.yml에서 변경)</p>
    </div>
  );
}

import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../api.js';
import { useAuth } from '../auth.jsx';
import Field from '../components/Field.jsx';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 서버 검증(AuthDtos.LoginRequest)과 같은 기준: 이메일 형식, 비밀번호 필수
function validate(form) {
  const errors = {};
  if (!form.email.trim()) errors.email = '이메일을 입력해 주세요.';
  else if (!EMAIL_PATTERN.test(form.email.trim())) errors.email = '이메일 형식이 아니에요. 예: name@example.com';
  if (!form.password) errors.password = '비밀번호를 입력해 주세요.';
  return errors;
}

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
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
      login(res.data);
      navigate('/');
    } catch (err) {
      if (err.response?.status === 401) {
        setLoginFailed(err.response.data?.message || '이메일 또는 비밀번호가 맞지 않아요.');
        setForm((f) => ({ ...f, password: '' })); // 틀린 비밀번호는 지우고 다시 입력하게
        setTimeout(() => refs.password.current?.focus(), 0); // 칸이 다시 활성화된 뒤 이동
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="card narrow">
      <h2>로그인</h2>
      <form onSubmit={submit} className="form" noValidate>
        <Field id="login-email" label="이메일" type="email" autoComplete="email" placeholder="name@example.com"
               value={form.email} disabled={submitting} inputRef={refs.email}
               onChange={(e) => change('email', e.target.value)} onBlur={() => touch('email')}
               error={errorOf('email')} invalid={!!loginFailed} />
        <Field id="login-password" label="비밀번호" type="password" autoComplete="current-password"
               value={form.password} disabled={submitting} inputRef={refs.password}
               onChange={(e) => change('password', e.target.value)} onBlur={() => touch('password')}
               error={loginFailed || errorOf('password')} />
        <button className="primary" type="submit" disabled={submitting}>{submitting ? '로그인 중…' : '로그인'}</button>
      </form>
      {error && <p className="error">{error}</p>}
      <p className="muted small">테스트 관리자: admin@mixsmith.local / admin1234! (application.yml에서 변경)</p>
      <p className="small">계정이 없나요? <Link to="/signup">회원가입</Link></p>
    </section>
  );
}

import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../api.js';

// 서버 검증(AuthDtos.SignupRequest)과 같은 기준. 화면에서 먼저 알려 주고, 최종 판단은 서버가 한다
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(form) {
  const errors = {};
  if (!form.email.trim()) errors.email = '이메일을 입력해 주세요.';
  else if (!EMAIL_PATTERN.test(form.email.trim())) errors.email = '이메일 형식이 아니에요. 예: name@example.com';

  if (!form.password) errors.password = '비밀번호를 입력해 주세요.';
  else if (form.password.length < 8 || form.password.length > 64) errors.password = '비밀번호는 8~64자로 입력해 주세요.';

  if (!form.nickname.trim()) errors.nickname = '닉네임을 입력해 주세요.';
  else if (form.nickname.length > 30) errors.nickname = '닉네임은 30자까지 쓸 수 있어요.';

  if (!form.healthConsent) errors.healthConsent = '건강정보 수집에 동의해야 가입할 수 있어요.';
  return errors;
}

/**
 * 텍스트 필드 상태: 기본 → 포커스(파랑) → 오류(빨강) / 통과(초록), 제출 중에는 비활성.
 * 오류 문구는 칸을 한 번 벗어난 뒤(touched)나 가입하기를 누른 뒤부터 보여 준다.
 */
function Field({ id, label, hint, error, valid, inputRef, ...inputProps }) {
  const state = error ? 'invalid' : valid ? 'valid' : '';
  const msgId = `${id}-msg`;
  return (
    <div className={`field ${state}`}>
      <label htmlFor={id}>{label}</label>
      <input id={id} ref={inputRef} aria-invalid={!!error} aria-describedby={msgId} {...inputProps} />
      <p id={msgId} className={error ? 'field-msg error' : 'field-msg'} role={error ? 'alert' : undefined}>
        {error || hint || ' '}
      </p>
    </div>
  );
}

const FIELDS = ['email', 'password', 'nickname', 'healthConsent'];

export default function SignupPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '', nickname: '', healthConsent: false });
  const [touched, setTouched] = useState({});
  const [serverErrors, setServerErrors] = useState({}); // 서버가 알려 준 칸별 오류 (예: 이미 가입된 이메일)
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const refs = { email: useRef(null), password: useRef(null), nickname: useRef(null), healthConsent: useRef(null) };

  const clientErrors = validate(form);
  const errorOf = (name) => (touched[name] ? serverErrors[name] || clientErrors[name] : undefined);
  const validOf = (name) => touched[name] && !clientErrors[name] && !serverErrors[name];

  const change = (name, value) => {
    setForm({ ...form, [name]: value });
    if (serverErrors[name]) setServerErrors({ ...serverErrors, [name]: undefined }); // 고치면 서버 오류는 지운다
  };
  const touch = (name) => setTouched((t) => ({ ...t, [name]: true }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setTouched({ email: true, password: true, nickname: true, healthConsent: true });
    const first = FIELDS.find((f) => clientErrors[f]);
    if (first) {
      refs[first].current?.focus(); // 첫 번째 오류 칸으로 이동
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/auth/signup', { ...form, email: form.email.trim(), nickname: form.nickname.trim() });
      navigate('/login');
    } catch (err) {
      const d = err.response?.data;
      if (err.response?.status === 409) {
        setServerErrors({ email: d?.message || '이미 가입된 이메일이에요.' });
        // 제출 중에는 칸이 비활성이라, 다시 활성화된 뒤(다음 렌더 이후)에 커서를 옮긴다
        setTimeout(() => refs.email.current?.focus(), 0);
      } else if (d?.fieldErrors?.length) {
        setServerErrors(Object.fromEntries(d.fieldErrors.map((f) => [f.field, f.reason])));
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="card narrow">
      <h2>회원가입</h2>
      <form onSubmit={submit} className="form" noValidate>
        <Field id="signup-email" label="이메일" type="email" autoComplete="email" placeholder="name@example.com"
               value={form.email} disabled={submitting} inputRef={refs.email}
               onChange={(e) => change('email', e.target.value)} onBlur={() => touch('email')}
               error={errorOf('email')} valid={validOf('email')} />
        <Field id="signup-password" label="비밀번호" type="password" autoComplete="new-password"
               hint="8~64자" value={form.password} disabled={submitting} inputRef={refs.password}
               onChange={(e) => change('password', e.target.value)} onBlur={() => touch('password')}
               error={errorOf('password')} valid={validOf('password')} />
        <Field id="signup-nickname" label="닉네임" autoComplete="nickname" hint="30자까지" maxLength={30}
               value={form.nickname} disabled={submitting} inputRef={refs.nickname}
               onChange={(e) => change('nickname', e.target.value)} onBlur={() => touch('nickname')}
               error={errorOf('nickname')} valid={validOf('nickname')} />

        <div className={`field check ${errorOf('healthConsent') ? 'invalid' : ''}`}>
          <label className="check">
            <input type="checkbox" ref={refs.healthConsent} checked={form.healthConsent} disabled={submitting}
                   aria-invalid={!!errorOf('healthConsent')} aria-describedby="signup-consent-msg"
                   onChange={(e) => { change('healthConsent', e.target.checked); touch('healthConsent'); }} />
            복용 목록 등 건강정보(민감정보) 수집에 동의합니다. (필수)
          </label>
          <p id="signup-consent-msg" className={errorOf('healthConsent') ? 'field-msg error' : 'field-msg'}
             role={errorOf('healthConsent') ? 'alert' : undefined}>
            {errorOf('healthConsent') || ' '}
          </p>
        </div>

        <button className="primary" type="submit" disabled={submitting}>{submitting ? '가입 중…' : '가입하기'}</button>
      </form>
      {error && <p className="error">{error}</p>}
    </section>
  );
}

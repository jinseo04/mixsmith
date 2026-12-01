import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../api.js';
import Field from '../components/Field.jsx';
import { useToast } from '../components/Toast.jsx';

// 서버 검증(AuthDtos.SignupRequest)과 같은 기준. 화면에서 먼저 알려 주고, 최종 판단은 서버가 한다
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/;

// 약관 요약 (예시 문구: 실제 서비스에서는 법무 검토를 거친 전문으로 바꿔야 해요)
const CONSENTS = [
  { key: 'termsAgreed', label: '서비스 이용약관', text: '믹스미스는 공공데이터를 바탕으로 한 참고 정보를 제공하며, 의사·약사의 상담을 대신하지 않습니다.' },
  { key: 'privacyAgreed', label: '개인정보 수집·이용', text: '이메일, 닉네임, 출생연도(선택)를 회원 관리와 연령 금기 확인에만 사용하고, 탈퇴하면 삭제합니다.' },
  { key: 'healthConsent', label: '건강정보(민감정보) 수집·이용 — 복용 목록 저장용', text: '내 복용 목록과 판정 기록은 개인정보보호법상 민감정보에 해당해, 동의한 경우에만 서버에 저장합니다. 마이페이지에서 언제든 철회할 수 있어요.' },
];

function validate(form) {
  const errors = {};
  if (!form.email.trim()) errors.email = '이메일을 입력해 주세요.';
  else if (!EMAIL_PATTERN.test(form.email.trim())) errors.email = '이메일 형식이 아니에요. 예: name@example.com';

  if (!form.password) errors.password = '비밀번호를 입력해 주세요.';
  else if (!PASSWORD_PATTERN.test(form.password)) errors.password = '8~64자이고 영문과 숫자를 포함해야 해요.';

  if (!form.password2) errors.password2 = '비밀번호를 한 번 더 입력해 주세요.';
  else if (form.password2 !== form.password) errors.password2 = '비밀번호가 서로 달라요.';

  if (!form.nickname.trim()) errors.nickname = '닉네임을 입력해 주세요.';
  else if (form.nickname.length > 30) errors.nickname = '닉네임은 30자까지 쓸 수 있어요.';

  if (form.birthYear) {
    const y = Number(form.birthYear);
    if (!Number.isInteger(y) || y < 1900 || y > new Date().getFullYear()) errors.birthYear = '출생연도를 확인해 주세요. 예: 1999';
  }
  CONSENTS.forEach((c) => { if (!form[c.key]) errors[c.key] = '필수 동의 항목이에요.'; });
  return errors;
}

const FIELDS = ['email', 'password', 'password2', 'nickname', 'birthYear', 'termsAgreed', 'privacyAgreed', 'healthConsent'];

/** 화면 05 회원 가입 */
export default function SignupPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({
    email: '', password: '', password2: '', nickname: '', birthYear: '',
    termsAgreed: false, privacyAgreed: false, healthConsent: false,
  });
  const [touched, setTouched] = useState({});
  const [serverErrors, setServerErrors] = useState({}); // 서버가 알려 준 칸별 오류 (예: 이미 가입된 이메일)
  const [emailCheck, setEmailCheck] = useState(null);    // null | 'ok' | 'taken' | 'busy'
  const [open, setOpen] = useState(null);                // 약관 '보기'를 펼친 항목
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const refs = Object.fromEntries(FIELDS.map((f) => [f, useRef(null)])); // eslint-disable-line react-hooks/rules-of-hooks

  const clientErrors = validate(form);
  const errorOf = (name) => (touched[name] ? serverErrors[name] || clientErrors[name] : undefined);
  const validOf = (name) => touched[name] && !clientErrors[name] && !serverErrors[name];

  const change = (name, value) => {
    setForm({ ...form, [name]: value });
    if (serverErrors[name]) setServerErrors({ ...serverErrors, [name]: undefined }); // 고치면 서버 오류는 지운다
    if (name === 'email') setEmailCheck(null);
  };
  const touch = (name) => setTouched((t) => ({ ...t, [name]: true }));

  const allAgreed = CONSENTS.every((c) => form[c.key]);
  const toggleAll = (checked) => {
    setForm({ ...form, termsAgreed: checked, privacyAgreed: checked, healthConsent: checked });
    setTouched((t) => ({ ...t, termsAgreed: true, privacyAgreed: true, healthConsent: true }));
  };

  const checkEmail = async () => {
    touch('email');
    if (clientErrors.email) {
      refs.email.current?.focus();
      return;
    }
    setEmailCheck('busy');
    try {
      const res = await api.get('/auth/check-email', { params: { email: form.email.trim() } });
      setEmailCheck(res.data.available ? 'ok' : 'taken');
    } catch (err) {
      setEmailCheck(null);
      toast.error(errorMessage(err));
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setTouched(Object.fromEntries(FIELDS.map((f) => [f, true])));
    const first = FIELDS.find((f) => clientErrors[f]);
    if (first) {
      refs[first].current?.focus(); // 첫 번째 오류 칸으로 이동
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/auth/signup', {
        email: form.email.trim(),
        password: form.password,
        nickname: form.nickname.trim(),
        birthYear: form.birthYear ? Number(form.birthYear) : null,
        termsAgreed: form.termsAgreed,
        privacyAgreed: form.privacyAgreed,
        healthConsent: form.healthConsent,
      });
      toast.success('가입이 끝났어요. 로그인해 주세요.');
      navigate('/login');
    } catch (err) {
      const d = err.response?.data;
      if (err.response?.status === 409) {
        setServerErrors({ email: d?.message || '이미 가입된 이메일이에요.' });
        setEmailCheck('taken');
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

  const emailHint = emailCheck === 'ok' ? '사용할 수 있는 이메일이에요.'
    : emailCheck === 'busy' ? '확인 중…' : '';

  return (
    <div className="signup-page">
      <h1 className="page-title">회원 가입</h1>
      <div className="split signup">
        <section className="card">
          <form onSubmit={submit} className="form" noValidate>
            <div className="with-button">
              <Field id="signup-email" label="이메일" type="email" autoComplete="email" placeholder="name@example.com"
                     hint={emailHint} value={form.email} disabled={submitting} inputRef={refs.email}
                     onChange={(e) => change('email', e.target.value)} onBlur={() => touch('email')}
                     error={errorOf('email') || (emailCheck === 'taken' ? '이미 가입된 이메일이에요.' : undefined)}
                     valid={validOf('email') && emailCheck === 'ok'} />
              <button type="button" className="outline" disabled={submitting || emailCheck === 'busy'} onClick={checkEmail}>중복 확인</button>
            </div>

            <div className="two-col">
              <Field id="signup-password" label="비밀번호" type="password" autoComplete="new-password"
                     hint="8자 이상 · 영문, 숫자 포함" value={form.password} disabled={submitting} inputRef={refs.password}
                     onChange={(e) => change('password', e.target.value)} onBlur={() => touch('password')}
                     error={errorOf('password')} valid={validOf('password')} />
              <Field id="signup-password2" label="비밀번호 확인" type="password" autoComplete="new-password"
                     value={form.password2} disabled={submitting} inputRef={refs.password2}
                     onChange={(e) => change('password2', e.target.value)} onBlur={() => touch('password2')}
                     error={errorOf('password2')} valid={validOf('password2')} />
            </div>

            <div className="two-col">
              <Field id="signup-nickname" label="닉네임" autoComplete="nickname" hint="30자까지" maxLength={30}
                     value={form.nickname} disabled={submitting} inputRef={refs.nickname}
                     onChange={(e) => change('nickname', e.target.value)} onBlur={() => touch('nickname')}
                     error={errorOf('nickname')} valid={validOf('nickname')} />
              <Field id="signup-birth" label="출생연도 (선택)" inputMode="numeric" maxLength={4} placeholder="연령 금기 확인에 사용"
                     value={form.birthYear} disabled={submitting} inputRef={refs.birthYear}
                     onChange={(e) => change('birthYear', e.target.value.replace(/\D/g, ''))} onBlur={() => touch('birthYear')}
                     error={errorOf('birthYear')} />
            </div>

            <fieldset className="consents">
              <legend>약관 동의</legend>
              <label className="check-row strong">
                <input type="checkbox" checked={allAgreed} disabled={submitting} onChange={(e) => toggleAll(e.target.checked)} />
                전체 동의
              </label>
              {CONSENTS.map((c) => (
                <div key={c.key} className={`consent ${errorOf(c.key) ? 'invalid' : ''}`}>
                  <div className="consent-row">
                    <label className="check-row">
                      <input type="checkbox" ref={refs[c.key]} checked={form[c.key]} disabled={submitting}
                             aria-invalid={!!errorOf(c.key)}
                             onChange={(e) => { change(c.key, e.target.checked); touch(c.key); }} />
                      <span>{c.label} <strong>(필수)</strong></span>
                    </label>
                    <button type="button" className="link" onClick={() => setOpen(open === c.key ? null : c.key)}>
                      {open === c.key ? '접기' : '보기'}
                    </button>
                  </div>
                  {open === c.key && <p className="consent-text">{c.text}</p>}
                  {errorOf(c.key) && <p className="field-msg error" role="alert">{errorOf(c.key)}</p>}
                </div>
              ))}
            </fieldset>

            <button className="primary dark" type="submit" disabled={submitting}>{submitting ? '가입 중…' : '가입하기'}</button>
          </form>
          {error && <p className="error">{error}</p>}
        </section>

        <aside>
          <div className="card gray">
            <h3 className="tight">회원이 되면</h3>
            <ul className="bullets">
              <li>내 복용 목록 저장 · 수정</li>
              <li>새 품목을 추가할 때마다 자동 점검</li>
              <li>지난 판정 기록 다시 보기</li>
            </ul>
          </div>
          <div className="card note-card">
            <strong>왜 건강정보 동의가 필수인가요</strong>
            <p className="muted small">복용 목록은 개인정보보호법상 민감정보에 해당해요. 동의 없이 서버에 저장할 수 없어서 가입할 때 따로 받아요. 마이페이지에서 철회할 수 있어요.</p>
          </div>
          <p className="small">이미 회원이에요 · <Link to="/login">로그인</Link></p>
        </aside>
      </div>
    </div>
  );
}

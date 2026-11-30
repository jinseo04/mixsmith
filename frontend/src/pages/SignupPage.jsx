import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../api.js';

export default function SignupPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '', nickname: '', healthConsent: false });
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/auth/signup', form);
      navigate('/login');
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <section className="card narrow">
      <h2>회원가입</h2>
      <form onSubmit={submit} className="form">
        <label>이메일<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
        <label>비밀번호 (8자 이상)<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
        <label>닉네임<input value={form.nickname} onChange={(e) => setForm({ ...form, nickname: e.target.value })} /></label>
        <label className="check">
          <input type="checkbox" checked={form.healthConsent}
                 onChange={(e) => setForm({ ...form, healthConsent: e.target.checked })} />
          복용 목록 등 건강정보(민감정보) 수집에 동의합니다. (필수)
        </label>
        <button className="primary" type="submit">가입하기</button>
      </form>
      {error && <p className="error">{error}</p>}
    </section>
  );
}

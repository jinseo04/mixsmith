import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../api.js';
import { useAuth } from '../auth.jsx';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await api.post('/auth/login', form);
      login(res.data);
      navigate('/');
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <section className="card narrow">
      <h2>로그인</h2>
      <form onSubmit={submit} className="form">
        <label>이메일<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
        <label>비밀번호<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
        <button className="primary" type="submit">로그인</button>
      </form>
      {error && <p className="error">{error}</p>}
      <p className="muted small">테스트 관리자: admin@mixsmith.local / admin1234! (application.yml에서 변경)</p>
      <p className="small">계정이 없나요? <Link to="/signup">회원가입</Link></p>
    </section>
  );
}

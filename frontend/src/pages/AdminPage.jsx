import { useEffect, useState } from 'react';
import { api, errorMessage } from '../api.js';

const EMPTY = { keyword: '', aliases: '', level: 'CAUTION', description: '', sourceUrl: '' };

/** 09 화면: 음식 키워드 사전 관리 (ADMIN). USER로 열면 서버가 403을 돌려준다. */
export default function AdminPage() {
  const [list, setList] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  const load = () => api.get('/admin/food-keywords').then((res) => setList(res.data)).catch((err) => setError(errorMessage(err)));
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editingId) await api.put(`/admin/food-keywords/${editingId}`, form);
      else await api.post('/admin/food-keywords', form);
      setForm(EMPTY);
      setEditingId(null);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const edit = (k) => {
    setEditingId(k.id);
    setForm({ keyword: k.keyword, aliases: k.aliases || '', level: k.level, description: k.description, sourceUrl: k.sourceUrl });
  };

  const remove = async (id) => {
    try {
      await api.delete(`/admin/food-keywords/${id}`);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <section className="card">
      <h2>음식 키워드 사전</h2>
      {error && <p className="error">{error}</p>}
      <table className="table">
        <thead>
          <tr><th>키워드</th><th>별칭</th><th>등급</th><th>설명</th><th>출처</th><th /></tr>
        </thead>
        <tbody>
          {list.map((k) => (
            <tr key={k.id}>
              <td>{k.keyword}</td>
              <td>{k.aliases}</td>
              <td><span className={`badge ${k.level.toLowerCase()}`}>{k.level}</span></td>
              <td>{k.description}</td>
              <td><a href={k.sourceUrl} target="_blank" rel="noreferrer">링크</a></td>
              <td className="nowrap">
                <button className="link" onClick={() => edit(k)}>수정</button>
                <button className="link" onClick={() => remove(k.id)}>삭제</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>{editingId ? `키워드 수정 (#${editingId})` : '키워드 추가'}</h3>
      <form onSubmit={submit} className="form">
        <label>키워드<input value={form.keyword} onChange={(e) => setForm({ ...form, keyword: e.target.value })} /></label>
        <label>별칭 (쉼표로 구분)<input value={form.aliases} onChange={(e) => setForm({ ...form, aliases: e.target.value })} /></label>
        <label>등급
          <select value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
            <option value="DANGER">DANGER (위험)</option>
            <option value="CAUTION">CAUTION (주의)</option>
          </select>
        </label>
        <label>설명<input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
        <label>출처 URL<input value={form.sourceUrl} onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })} /></label>
        <div className="row">
          <button className="primary" type="submit">{editingId ? '수정 저장' : '추가'}</button>
          {editingId && <button type="button" onClick={() => { setEditingId(null); setForm(EMPTY); }}>취소</button>}
        </div>
      </form>
    </section>
  );
}

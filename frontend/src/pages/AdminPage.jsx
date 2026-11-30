import { useEffect, useRef, useState } from 'react';
import { api, errorMessage } from '../api.js';
import Field from '../components/Field.jsx';
import { useToast } from '../components/Toast.jsx';
import { LEVEL } from '../labels.js';

const EMPTY = { keyword: '', aliases: '', level: 'CAUTION', description: '', sourceUrl: '' };
const FIELDS = ['keyword', 'aliases', 'description', 'sourceUrl'];

// 서버 검증(FoodKeywordDtos.FoodKeywordRequest)과 같은 기준
function validate(form) {
  const errors = {};
  if (!form.keyword.trim()) errors.keyword = '키워드를 입력해 주세요.';
  else if (form.keyword.length > 30) errors.keyword = '키워드는 30자까지 쓸 수 있어요.';
  if (form.aliases.length > 300) errors.aliases = '별칭은 300자까지 쓸 수 있어요.';
  if (!form.description.trim()) errors.description = '설명을 입력해 주세요.';
  else if (form.description.length > 300) errors.description = '설명은 300자까지 쓸 수 있어요.';
  if (!form.sourceUrl.trim()) errors.sourceUrl = '출처 주소를 입력해 주세요.';
  else if (!/^https?:\/\/.+/.test(form.sourceUrl.trim())) errors.sourceUrl = 'http:// 또는 https:// 로 시작하는 주소를 넣어 주세요.';
  return errors;
}

/** 09 화면: 음식 키워드 사전 관리 (ADMIN). USER로 열면 서버가 403을 돌려주고, 화면은 안내만 보여 준다. */
export default function AdminPage() {
  const toast = useToast();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(''); // 403이면 표와 폼을 숨기고 이 문구만
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [touched, setTouched] = useState({});
  const [serverErrors, setServerErrors] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const refs = { keyword: useRef(null), aliases: useRef(null), description: useRef(null), sourceUrl: useRef(null) };

  const load = () => api.get('/admin/food-keywords')
    .then((res) => setList(res.data))
    .catch((err) => {
      if (err.response?.status === 403) setForbidden('관리자만 들어올 수 있는 화면이에요.');
      else setError(errorMessage(err));
    })
    .finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const clientErrors = validate(form);
  const errorOf = (name) => (touched[name] ? serverErrors[name] || clientErrors[name] : undefined);
  const validOf = (name) => touched[name] && !clientErrors[name] && !serverErrors[name];
  const change = (name, value) => {
    setForm({ ...form, [name]: value });
    if (serverErrors[name]) setServerErrors({ ...serverErrors, [name]: undefined });
  };
  const touch = (name) => setTouched((t) => ({ ...t, [name]: true }));
  const reset = () => { setForm(EMPTY); setEditingId(null); setTouched({}); setServerErrors({}); };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setTouched({ keyword: true, aliases: true, description: true, sourceUrl: true });
    const first = FIELDS.find((f) => clientErrors[f]);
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
    setForm({ keyword: k.keyword, aliases: k.aliases || '', level: k.level, description: k.description, sourceUrl: k.sourceUrl });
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

  if (forbidden) {
    return (
      <section className="card narrow">
        <h2>음식 키워드 사전</h2>
        <p className="error">{forbidden}</p>
      </section>
    );
  }

  return (
    <section className="card">
      <h2>음식 키워드 사전</h2>
      {loading && <p className="muted">불러오는 중…</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && list.length === 0 && <p className="muted">등록된 키워드가 없어요. 아래에서 추가해 주세요.</p>}
      {list.length > 0 && (
        <table className="table">
          <thead>
            <tr><th>키워드</th><th>별칭</th><th>등급</th><th>설명</th><th>출처</th><th /></tr>
          </thead>
          <tbody>
            {list.map((k) => (
              <tr key={k.id} className={editingId === k.id ? 'editing' : undefined}>
                <td>{k.keyword}</td>
                <td>{(k.aliases || '').split(',').filter(Boolean).join(', ')}</td>
                <td><span className={`badge ${LEVEL[k.level]?.cls}`}>{LEVEL[k.level]?.label || k.level}</span></td>
                <td>{k.description}</td>
                <td><a href={k.sourceUrl} target="_blank" rel="noreferrer">링크</a></td>
                <td className="nowrap">
                  <button className="link" onClick={() => edit(k)}>수정</button>
                  <button className="link danger" onClick={() => remove(k)}>삭제</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h3>{editingId ? `키워드 수정 (#${editingId})` : '키워드 추가'}</h3>
      <form onSubmit={submit} className="form" noValidate>
        <Field id="kw-keyword" label="키워드" hint="음식 이름에 이 단어가 들어 있으면 이 키워드로 봐요. 예: 술" maxLength={30}
               value={form.keyword} disabled={saving} inputRef={refs.keyword}
               onChange={(e) => change('keyword', e.target.value)} onBlur={() => touch('keyword')}
               error={errorOf('keyword')} valid={validOf('keyword')} />
        <Field id="kw-aliases" label="별칭 (쉼표로 구분, 선택)" hint="예: 맥주,소주,와인"
               value={form.aliases} disabled={saving} inputRef={refs.aliases}
               onChange={(e) => change('aliases', e.target.value)} onBlur={() => touch('aliases')}
               error={errorOf('aliases')} />
        <div className="field">
          <label htmlFor="kw-level">등급</label>
          <select id="kw-level" value={form.level} disabled={saving} onChange={(e) => change('level', e.target.value)}>
            <option value="DANGER">위험</option>
            <option value="CAUTION">주의</option>
          </select>
          <p className="field-msg">{' '}</p>
        </div>
        <Field id="kw-description" label="설명" hint="판정 결과에 그대로 보여요."
               value={form.description} disabled={saving} inputRef={refs.description}
               onChange={(e) => change('description', e.target.value)} onBlur={() => touch('description')}
               error={errorOf('description')} valid={validOf('description')} />
        <Field id="kw-source" label="출처 URL" placeholder="https://" type="url"
               value={form.sourceUrl} disabled={saving} inputRef={refs.sourceUrl}
               onChange={(e) => change('sourceUrl', e.target.value)} onBlur={() => touch('sourceUrl')}
               error={errorOf('sourceUrl')} valid={validOf('sourceUrl')} />
        <div className="row">
          <button className="primary" type="submit" disabled={saving}>
            {saving ? '저장 중…' : editingId ? '수정 저장' : '추가'}
          </button>
          {editingId && <button type="button" onClick={reset} disabled={saving}>취소</button>}
        </div>
      </form>
    </section>
  );
}

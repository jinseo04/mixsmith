import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../api.js';
import { useAuth } from '../auth.jsx';
import { BASKET_MAX, useBasket } from '../basket.jsx';
import SearchAutocomplete from '../components/SearchAutocomplete.jsx';
import SignalLight from '../components/SignalLight.jsx';
import { ISSUE_LABEL, TYPE_LABEL, itemsToQuery, levelOf, summarize } from '../labels.js';
import { TYPE_FILTERS } from '../searchApi.js';

const PLACEHOLDER = { ALL: '예: 감기약, 비타민D, 에너지드링크', DRUG: '예: 타이레놀', SUPPLEMENT: '예: 종합비타민', FOOD: '예: 맥주' };

const STEPS = [
  { title: '품목 입력', text: '이름을 검색해 품목을 담아요' },
  { title: '성분으로 분해', text: '공공 API에서 성분을 불러와 비교해요' },
  { title: '신호등 결과', text: '왜 문제인지와 근거 출처를 함께 보여줘요' },
];

/** 화면 01 메인: 품목을 담고 바로 판정한다. 비회원도 가능 (회원이면 기록이 저장된다) */
export default function HomePage() {
  const { member } = useAuth();
  const basket = useBasket();
  const navigate = useNavigate();
  const [type, setType] = useState('ALL');
  const [result, setResult] = useState(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [keywords, setKeywords] = useState([]); // 음식 빠른 선택용 키워드

  useEffect(() => {
    api.get('/food-keywords').then((res) => setKeywords(res.data)).catch(() => setKeywords([]));
  }, []);

  // 담은 품목이 바뀌면 지난 결과는 더 이상 맞지 않으므로 미리보기를 비운다
  const basketKey = itemsToQuery(basket.items);
  useEffect(() => { setResult(null); setError(''); }, [basketKey]);

  const check = async () => {
    if (checking) return;
    setChecking(true);
    setError('');
    setResult(null);
    try {
      const res = await api.post('/check', {
        items: basket.items.map(({ type: t, externalId }) => ({ type: t, externalId })),
      });
      setResult(res.data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setChecking(false);
    }
  };

  const head = result ? levelOf(result.overallLevel, result.complete, result.issues.length) : null;
  const sum = result ? summarize(result) : null;

  return (
    <div className="home">
      <section className="hero">
        <h1>같이 먹기 전에, 섞어도 되는지 확인하세요</h1>
        <p className="muted">약 · 영양제 · 음식을 2~3개 입력하면 상극 조합을 신호등으로 바로 알려드려요.</p>
      </section>

      <div className="grid">
        <section className="card">
          <h2>조합 바로 확인</h2>
          <div className="pills" role="group" aria-label="품목 종류">
            {TYPE_FILTERS.map((t) => (
              <button key={t.value} type="button" className={t.value === type ? 'pill active' : 'pill'}
                      aria-pressed={t.value === type} onClick={() => setType(t.value)}>
                {t.label}
              </button>
            ))}
          </div>

          <label className="label" htmlFor="home-search">품목 이름</label>
          <SearchAutocomplete type={type} placeholder={PLACEHOLDER[type]} onPick={basket.add} />
          <p className="muted small">입력하면 공공 API 검색 결과가 자동완성 목록으로 떠요.</p>
          {type === 'FOOD' && keywords.length > 0 && (
            <div className="chips">
              <span className="muted small">빠른 선택 (누르면 담겨요):</span>
              {keywords.map((k) => (
                <button type="button" key={k.id} className="chip"
                        onClick={() => basket.add({ type: 'FOOD', externalId: `kw:${k.id}`, name: k.keyword, ingredients: [] })}>
                  {k.keyword}
                </button>
              ))}
            </div>
          )}

          <div className="label">담은 품목 {basket.items.length} / {BASKET_MAX}</div>
          <div className="basket-box">
            {basket.items.length === 0 && <span className="muted small">약·영양제·음식을 검색해서 담아 주세요. 2개 이상이면 확인할 수 있어요.</span>}
            {basket.items.map((p) => (
              <span key={p.type + p.externalId} className="chip static">
                <span className="muted">{TYPE_LABEL[p.type]}</span> {p.name}
                <button type="button" className="chip-x" aria-label={`${p.name} 빼기`} onClick={() => basket.remove(p)}>✕</button>
              </span>
            ))}
          </div>

          <button type="button" className="primary dark" disabled={basket.items.length < 2 || checking} onClick={check}>
            {checking ? '확인 중… (공공 API 조회, 처음에는 조금 걸려요)' : '조합 확인하기'}
          </button>
          {!member && <p className="muted small">로그인 없이 쓸 수 있어요. 입력한 품목은 서버에 저장되지 않아요.</p>}
          {error && <p className="error">{error}</p>}
        </section>

        <section className="card">
          <h2>즉시 결과 미리보기</h2>
          {!result && (
            <div className="preview-empty">
              <SignalLight cls="unknown" />
              <p className="muted">품목을 2개 이상 담고 '조합 확인하기'를 누르면 여기에 결과가 먼저 보여요.</p>
            </div>
          )}
          {result && (
            <>
              <div className={`preview ${head.cls}`}>
                <SignalLight cls={head.cls} />
                <div>
                  <strong className="preview-level">{head.label}</strong>
                  <div className="muted">위험 {sum.danger}건 · 주의 {sum.caution}건</div>
                </div>
              </div>
              {result.issues.length > 0 && (
                <ul className="bullets">
                  {result.issues.slice(0, 3).map((i, idx) => (
                    <li key={idx}>{i.products.join(' + ')} — {ISSUE_LABEL[i.issueType]}</li>
                  ))}
                </ul>
              )}
              <Link className="more" to="/result" state={{ result }}>판정 결과 자세히 보기 →</Link>
            </>
          )}
          <p className="note">신호등 = 3단계 (위험 / 주의 / 안전). 색 외에 글자로도 등급을 표시해요.</p>
        </section>
      </div>

      <div className="steps">
        {STEPS.map((s, i) => (
          <div key={s.title} className="step">
            <span className="step-no" aria-hidden="true">{i + 1}</span>
            <strong>{s.title}</strong>
            <span className="muted">{s.text}</span>
          </div>
        ))}
      </div>

      {!member && (
        <section className="banner">
          <div>
            <strong>자주 먹는 약이 있다면 회원으로 저장하세요</strong>
            <div className="muted">내 복용 목록 저장 · 새 품목 추가 시 자동 점검</div>
          </div>
          <button type="button" className="primary dark inline" onClick={() => navigate('/signup')}>무료로 가입하기</button>
        </section>
      )}
    </div>
  );
}

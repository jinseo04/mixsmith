import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../api.js';
import { useAuth } from '../auth.jsx';
import { BASKET_MAX, useBasket } from '../basket.jsx';
import SearchAutocomplete from '../components/SearchAutocomplete.jsx';
import SignalLight from '../components/SignalLight.jsx';
import { TYPE_LABEL, answerOf, byTypeOrder, itemsToQuery, sentenceName, withRang } from '../labels.js';
import { TYPE_FILTERS } from '../searchApi.js';

const PLACEHOLDER = { ALL: '약·영양제·음식 이름을 입력하세요 (예: 타이레놀)', DRUG: '예: 타이레놀', SUPPLEMENT: '예: 종합비타민', FOOD: '예: 맥주' };
const SHOW_IN_SENTENCE = 4; // 문장에 이름을 다 넣으면 길어져서, 넘으면 '외 N개'로 접는다

/**
 * 화면 01 메인: "A랑 B 같이 먹어도 될까요?" 한 문장을 채우면 답이 문장으로 온다.
 * 문장의 빈칸을 누르면 아래 찾기 칸으로 커서가 가고, 고른 품목이 문장에 들어간다.
 * 비회원도 가능 (회원이면 판정 기록이 저장된다)
 */
export default function HomePage() {
  const { member } = useAuth();
  const basket = useBasket();
  const navigate = useNavigate();
  const [type, setType] = useState('ALL');
  const [result, setResult] = useState(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [keywords, setKeywords] = useState([]); // 자주 담는 음식(관리자가 등록한 키워드)
  const [expanded, setExpanded] = useState(false);
  const findRef = useRef(null);

  useEffect(() => {
    api.get('/food-keywords').then((res) => setKeywords(res.data)).catch(() => setKeywords([]));
  }, []);

  // 담은 품목이 바뀌면 지난 답은 더 이상 맞지 않으므로 비운다
  const basketKey = itemsToQuery(basket.items);
  useEffect(() => { setResult(null); setError(''); }, [basketKey]);

  const focusFind = () => findRef.current?.querySelector('input')?.focus();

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

  const items = byTypeOrder(basket.items); // 문장은 약 → 영양제 → 음식 순서로 읽히게
  const shown = expanded || items.length <= SHOW_IN_SENTENCE ? items : items.slice(0, SHOW_IN_SENTENCE - 1);
  const hidden = items.length - shown.length;
  const answer = result ? answerOf(result) : null;

  return (
    <div className="home ask-home">
      <h1 className="sr-only">조합 확인</h1>

      <section className="ask" aria-label="같이 먹어도 되는지 묻기">
        <p className="sentence">
          {items.length === 0 && (
            <>
              <SlotButton onClick={focusFind}>첫 번째 품목</SlotButton>이랑{' '}
              <SlotButton onClick={focusFind}>두 번째 품목</SlotButton>{' '}
            </>
          )}
          {shown.map((p, i) => {
            const name = sentenceName(p.name);
            const isFirst = i === 0;
            const isLastShown = i === shown.length - 1;
            return (
              <span key={p.type + p.externalId} className="word">
                <span className={`slot filled ${p.type.toLowerCase()}`} title={p.name}>
                  <span className="slot-type">{TYPE_LABEL[p.type]}</span>
                  {name}
                  <button type="button" className="slot-x" aria-label={`${p.name} 빼기`} onClick={() => basket.remove(p)}>✕</button>
                </span>
                {/* 첫 품목 뒤에만 '이랑/랑', 그 뒤로는 쉼표 */}
                {isFirst && items.length > 1 && <span className="josa">{withRang(name).slice(name.length)}</span>}
                {!isFirst && !isLastShown && ','}
                {' '}
              </span>
            );
          })}
          {hidden > 0 && (
            <button type="button" className="slot more" onClick={() => setExpanded(true)}>외 {hidden}개</button>
          )}
          {items.length === 1 && <><SlotButton onClick={focusFind}>두 번째 품목</SlotButton>{' '}</>}
          {items.length >= 2 && items.length < BASKET_MAX && <><SlotButton small onClick={focusFind}>+ 하나 더</SlotButton>{' '}</>}
          <span className="tail">같이 먹어도 될까요?</span>
        </p>

        <div className="find" ref={findRef}>
          <div className="find-head">
            <span className="find-label" id="find-label">품목 찾기</span>
            <div className="pills" role="group" aria-label="품목 종류">
              {TYPE_FILTERS.map((t) => (
                <button key={t.value} type="button" className={t.value === type ? 'pill active' : 'pill'}
                        aria-pressed={t.value === type} onClick={() => setType(t.value)}>
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <SearchAutocomplete type={type} placeholder={PLACEHOLDER[type]} onPick={basket.add} />
          {type === 'FOOD' && keywords.length > 0 && ( /* 자주 담는 음식은 '음식'을 골랐을 때만 */
            <div className="quick">
              <span className="muted small">자주 담는 음식</span>
              {keywords.map((k) => (
                <button type="button" key={k.id} className="chip"
                        onClick={() => basket.add({ type: 'FOOD', externalId: `kw:${k.id}`, name: k.keyword, ingredients: [] })}>
                  {k.keyword}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="ask-foot">
          <span className="muted small">
            {items.length < 2 ? '품목을 2개 이상 넣으면 확인할 수 있어요.' : `${items.length}개 넣었어요 (최대 ${BASKET_MAX}개).`}
            {!member && ' 로그인 없이 쓸 수 있고, 넣은 품목은 서버에 저장되지 않아요.'}
          </span>
          <button type="button" className="primary dark inline" disabled={items.length < 2 || checking} onClick={check}>
            {checking ? '확인 중…' : '확인하기'}
          </button>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
      </section>

      {/* 답: 문장으로 */}
      <section className={`answer ${answer ? answer.head.cls : 'idle'}`} aria-live="polite">
        <SignalLight cls={answer ? answer.head.cls : 'unknown'} />
        {!answer && (
          <div className="answer-text">
            <p className="answer-title muted">{checking ? '확인하고 있어요…' : '여기에 답이 나와요.'}</p>
            <p className="muted small">위 문장을 채우고 '확인하기'를 누르면, 함께 먹어도 되는지와 그 이유를 알려 드려요.</p>
          </div>
        )}
        {answer && (
          <div className="answer-text">
            <h2 className="answer-title">{answer.title}</h2>
            {answer.body && <p>{answer.body}</p>}
            {answer.notes.length > 0 && (
              <ul className="not-compared">
                {answer.notes.map((n) => <li key={n}>{n}</li>)}
              </ul>
            )}
            <p className="answer-foot">
              <Link to="/result" state={{ result }}>근거와 성분까지 자세히 보기</Link>
              <span className="muted small">의사·약사 상담을 대신하지 않아요.</span>
            </p>
          </div>
        )}
      </section>

      {!member && (
        <section className="banner">
          <div>
            <strong>자주 먹는 약이 있다면 회원으로 저장하세요</strong>
            <div className="muted">내 복용 목록을 저장하고, 새 품목을 넣을 때마다 자동으로 점검해요.</div>
          </div>
          <button type="button" className="primary dark inline" onClick={() => navigate('/signup')}>무료로 가입하기</button>
        </section>
      )}
    </div>
  );
}

/** 문장의 빈칸: 누르면 아래 '품목 찾기' 칸으로 커서가 간다 */
function SlotButton({ children, onClick, small = false }) {
  return (
    <button type="button" className={`slot empty${small ? ' small' : ''}`} onClick={onClick}>{children}</button>
  );
}

import { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { BASKET_MAX } from '../basket.jsx';
import AskPanel from '../components/AskPanel.jsx';
import SignalLight from '../components/SignalLight.jsx';

/**
 * 화면 01 메인: 시작 → 사용법 → 비교 범위 → 확인(AskPanel) 네 구역이 한 구역씩 넘어간다.
 * 비회원도 가능 (회원이면 판정 기록이 저장된다)
 */
export default function HomePage() {
  const { member } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // 이 화면에서만 '한 구역씩 딱딱 넘어가는' 스크롤을 켠다 (다른 화면으로 가면 끈다)
  useEffect(() => {
    document.documentElement.classList.add('paged');
    return () => document.documentElement.classList.remove('paged');
  }, []);

  const focusFind = () => document.querySelector('#ask .find input')?.focus();
  const startAsk = () => {
    document.getElementById('ask')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(focusFind, 450);
  };
  // 다른 화면에서 '조합 확인하기'로 왔으면(state.scrollTo) 소개 구역을 건너뛰고 바로 확인 구역으로 간다
  useEffect(() => {
    const id = location.state?.scrollTo;
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'instant', block: 'start' });
  }, [location.state]);

  return (
    <div className="home ask-home long-home">
      {/* 1. 시작 */}
      <section className="hero snap" id="start" aria-labelledby="hero-title">
        <HeroRx />
        <h1 id="hero-title">함께 먹어도 되는지,<br />여기서 확인해요.</h1>
        <p className="hero-sub">약·영양제·음식을 담으면 이유와 함께 알려 드려요.</p>
        <div className="hero-actions">
          <button type="button" className="primary dark inline" onClick={startAsk}>조합 확인하기</button>
          <Link to="/search" className="btn-ghost">품목 검색</Link>
        </div>
      </section>

      {/* 2. 사용법: 세 단계 + 답이 어떻게 나오는지 미리 보기 */}
      <section className="how snap" id="how" aria-labelledby="how-title">
        <p className="eyebrow">사용법</p>
        <h2 id="how-title">담고, 비교하고, 이유까지 봐요.</h2>
        <div className="how-body">
          <ol className="steps">
            <li><b>1</b><span><strong>품목 담기</strong>이름을 검색해 최대 {BASKET_MAX}개까지 담아요.</span></li>
            <li><b>2</b><span><strong>한 번에 비교</strong>공공 데이터(DUR·e약은요)로 조합을 살펴봐요.</span></li>
            <li><b>3</b><span><strong>이유 확인</strong>어떤 근거로 그렇게 나왔는지 함께 보여 드려요.</span></li>
          </ol>
          <div className="phone" aria-hidden="true">
            <div className="phone-bar" />
            <div className="bubble q">타이레놀이랑 맥주 같이 먹어도 될까요?</div>
            <div className="bubble a"><SignalLight cls="caution" horizontal /><span><b>주의</b> 간에 부담이 될 수 있어요.</span></div>
            <div className="phone-foot">근거 보기 →</div>
          </div>
        </div>
      </section>

      {/* 3. 비교 범위: 판정 규칙을 있는 그대로 */}
      <section className="scope snap" id="scope" aria-labelledby="scope-title">
        <p className="eyebrow">비교 범위</p>
        <h2 id="scope-title">이런 조합을 비교해요.</h2>
        <ul className="scope-cards">
          <li><strong>약 ↔ 약</strong><span>병용금기, 같은 성분 중복, 같은 효능군</span></li>
          <li><strong>약 ↔ 음식</strong><span>약 설명서(e약은요)의 주의 문구와 음식 키워드</span></li>
          <li><strong>영양제 ↔ 영양제</strong><span>같은 성분이 겹치는지</span></li>
        </ul>
        <p className="muted small">그 밖의 조합은 비교하지 않았다고 결과에 알려 드려요. 의사·약사 상담을 대신하지 않아요.</p>
      </section>

      {/* 4. 확인 */}
      <div className="screen snap" id="ask">
        <AskPanel />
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
    </div>
  );
}


/** 히어로 그림: 처방전 위에 약들이 놓인 모습. 종이와 약 모두 HTML·CSS·SVG로만 그렸다 (이미지 파일 없음) */
function HeroRx() {
  return (
    <div className="rx" aria-hidden="true">
      <div className="rx-paper">
        <div className="rx-lines">
          <i style={{ width: '82%' }} /><i style={{ width: '64%' }} /><i style={{ width: '74%' }} />
          <i style={{ width: '48%' }} /><i style={{ width: '70%' }} />
        </div>
        <div className="rx-stamp">확인</div>
      </div>
      <svg className="rx-pill p1" viewBox="0 0 96 40"><defs><linearGradient id="rxg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6f9fc2" /><stop offset="1" stopColor="#2c5877" /></linearGradient></defs>
        <rect width="96" height="40" rx="20" fill="#fff" /><path d="M48 0H76A20 20 0 0 1 76 40H48Z" fill="url(#rxg1)" /><rect x="6" y="5" width="40" height="6" rx="3" fill="#fff" opacity=".7" /></svg>
      <svg className="rx-pill p2" viewBox="0 0 96 40"><rect width="96" height="40" rx="20" fill="#f5c04a" /><path d="M48 0H76A20 20 0 0 1 76 40H48Z" fill="#e0952a" /><rect x="8" y="6" width="34" height="6" rx="3" fill="#fff" opacity=".6" /></svg>
      <svg className="rx-pill p3" viewBox="0 0 56 56"><circle cx="28" cy="28" r="26" fill="#fff" stroke="#d9dde2" strokeWidth="2" /><path d="M6 28H50" stroke="#c9ced5" strokeWidth="3" /><circle cx="20" cy="18" r="6" fill="#fff" opacity=".9" /></svg>
      <svg className="rx-pill p4" viewBox="0 0 64 40"><ellipse cx="32" cy="20" rx="30" ry="18" fill="#e8883a" /><ellipse cx="24" cy="13" rx="14" ry="5" fill="#fff" opacity=".45" /></svg>
      <svg className="rx-pill p5" viewBox="0 0 96 40"><rect width="96" height="40" rx="20" fill="#6aa774" /><path d="M48 0H76A20 20 0 0 1 76 40H48Z" fill="#fff" /><rect x="8" y="6" width="34" height="6" rx="3" fill="#fff" opacity=".5" /></svg>
    </div>
  );
}

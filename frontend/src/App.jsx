import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { useBasket } from './basket.jsx';
import AdminPage from './pages/AdminPage.jsx';
import HistoryDetailPage from './pages/HistoryDetailPage.jsx';
import HistoryPage from './pages/HistoryPage.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import MyItemsPage from './pages/MyItemsPage.jsx';
import MyPage from './pages/MyPage.jsx';
import ResultPage from './pages/ResultPage.jsx';
import SearchPage from './pages/SearchPage.jsx';
import SignupPage from './pages/SignupPage.jsx';

// 화면 쪽 막기는 사용성용일 뿐이다. 실제 인가는 서버(SecurityConfig + 본인 확인)가 한다.
function RequireLogin({ children }) {
  const { member } = useAuth();
  return member ? children : <Navigate to="/login" replace />;
}

function RequireAdmin({ children }) {
  const { member } = useAuth();
  if (!member) return <Navigate to="/login" replace />;
  if (member.role !== 'ADMIN') {
    return (
      <section className="card narrow">
        <h2>관리자 화면</h2>
        <p className="error">관리자만 들어올 수 있는 화면이에요.</p>
        <Link to="/">← 조합 확인으로 돌아가기</Link>
      </section>
    );
  }
  return children;
}

/** 로고: 두 색이 반씩 섞인 캡슐 = '섞어 먹어도 되는지' */
function Logo() {
  return (
    <Link to="/" className="logo">
      <span className="capsule" aria-hidden="true"><i /><i /></span>
      믹스미스
    </Link>
  );
}

/** 헤더의 '담은 품목 N': 어느 화면에서든 담은 개수를 보고 조합 확인으로 돌아갈 수 있게 */
function BasketBadge() {
  const { items } = useBasket();
  return (
    <Link to="/" className="basket-badge" aria-label={`담은 품목 ${items.length}개, 조합 확인으로 가기`}>
      <span className="basket-label">담은 품목</span>
      <span className={items.length ? 'basket-n' : 'basket-n zero'}>{items.length}</span>
    </Link>
  );
}

/** 로그인·회원가입처럼 다른 메뉴가 필요 없는 화면의 머리글 */
function SimpleHeader({ right }) {
  return (
    <header className="header simple">
      <Logo />
      <span className="header-right">{right}</span>
    </header>
  );
}

export default function App() {
  const { member, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const path = location.pathname;

  // 관리자 화면은 자기 머리글·메뉴를 가진다
  if (path.startsWith('/admin')) {
    return (
      <Routes>
        <Route path="/admin" element={<RequireAdmin><AdminPage /></RequireAdmin>} />
      </Routes>
    );
  }

  const isAuthPage = path === '/login' || path === '/signup';
  // 판정 결과 화면에서도 '조합 확인' 메뉴를 켜 둔다
  const checkActive = path === '/' || path.startsWith('/result');

  return (
    <div className="app">
      {path === '/login' && <SimpleHeader right={<Link to="/">로그인 없이 조합 확인하기 →</Link>} />}
      {path === '/signup' && <SimpleHeader right={<>이미 회원이에요 · <Link to="/login">로그인</Link></>} />}
      {!isAuthPage && (
        <header className="header">
          <Logo />
          <nav aria-label="주 메뉴">
            <NavLink to="/" className={checkActive ? 'active' : undefined}>조합 확인</NavLink>
            <NavLink to="/search">품목 검색</NavLink>
            {member && <NavLink to="/my">내 복용 목록</NavLink>}
            {/* 판정 기록은 자주 보는 곳이라 마이페이지 메뉴 대신 헤더에 둔다 (상세 /history/:id 에서도 켜짐) */}
            {member && <NavLink to="/history">판정 기록</NavLink>}
          </nav>
          <div className="user">
            <BasketBadge />
            {member ? (
              <>
                {member.role === 'ADMIN' && <Link to="/admin">관리자</Link>}
                <NavLink to="/mypage" className="me">
                  <span className="avatar small" aria-hidden="true" />
                  {/* 일반 회원은 닉네임만, 관리자만 (ADMIN) 표시 */}
                  {member.nickname}{member.role === 'ADMIN' && ' (ADMIN)'} 님
                </NavLink>
                <button type="button" className="link" onClick={() => { logout(); navigate('/'); }}>로그아웃</button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn outline">로그인</Link>
                <Link to="/signup" className="btn dark">회원 가입</Link>
              </>
            )}
          </div>
        </header>
      )}

      <main className="main">
        {/* 주소가 바뀌면 key가 바뀌어 새로 그려지고, 그때 .page 등장 효과(styles.css)가 한 번 실행된다 */}
        <div key={path} className="page">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/result" element={<ResultPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/my" element={<RequireLogin><MyItemsPage /></RequireLogin>} />
            <Route path="/mypage" element={<RequireLogin><MyPage /></RequireLogin>} />
            <Route path="/history" element={<RequireLogin><HistoryPage /></RequireLogin>} />
            <Route path="/history/:id" element={<RequireLogin><HistoryDetailPage /></RequireLogin>} />
            <Route path="*" element={<p>없는 화면입니다.</p>} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

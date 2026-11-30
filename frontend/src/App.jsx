import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import CheckPage from './pages/CheckPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import MyItemsPage from './pages/MyItemsPage.jsx';
import HistoryPage from './pages/HistoryPage.jsx';
import HistoryDetailPage from './pages/HistoryDetailPage.jsx';
import AdminPage from './pages/AdminPage.jsx';

// 화면 쪽 막기는 사용성용일 뿐이다. 실제 인가는 서버(SecurityConfig + 본인 확인)가 한다.
function RequireLogin({ children }) {
  const { member } = useAuth();
  return member ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const { member, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div className="app">
      <header className="header">
        <NavLink to="/" className="logo">믹스미스</NavLink>
        <nav>
          <NavLink to="/" end>조합 확인</NavLink>
          {member && <NavLink to="/my">내 목록</NavLink>}
          {member && <NavLink to="/history">판정 기록</NavLink>}
          {member?.role === 'ADMIN' && <NavLink to="/admin">관리자</NavLink>}
        </nav>
        <div className="user">
          {member ? (
            <>
              {/* 일반 회원은 닉네임만, 관리자만 (ADMIN) 표시 */}
              <span>{member.nickname}{member.role === 'ADMIN' && ' (ADMIN)'}</span>
              <button className="link" onClick={() => { logout(); navigate('/'); }}>로그아웃</button>
            </>
          ) : (
            <>
              <NavLink to="/login">로그인</NavLink>
              <NavLink to="/signup">회원가입</NavLink>
            </>
          )}
        </div>
      </header>

      <main className="main">
        {/* 주소가 바뀌면 key가 바뀌어 새로 그려지고, 그때 .page 등장 효과(styles.css)가 한 번 실행된다 */}
        <div key={location.pathname} className="page">
        <Routes>
          <Route path="/" element={<CheckPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/my" element={<RequireLogin><MyItemsPage /></RequireLogin>} />
          <Route path="/history" element={<RequireLogin><HistoryPage /></RequireLogin>} />
          <Route path="/history/:id" element={<RequireLogin><HistoryDetailPage /></RequireLogin>} />
          <Route path="/admin" element={<RequireLogin><AdminPage /></RequireLogin>} />
          <Route path="*" element={<p>없는 화면입니다.</p>} />
        </Routes>
        </div>
      </main>
    </div>
  );
}

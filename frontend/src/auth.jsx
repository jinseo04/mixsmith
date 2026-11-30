import { createContext, useContext, useEffect, useState } from 'react';

const AuthContext = createContext(null);

function readMember() {
  try {
    return JSON.parse(localStorage.getItem('member'));
  } catch {
    return null;
  }
}

/**
 * 로그인 상태. 토큰은 localStorage에 저장한다 (리프레시 토큰 없음).
 * 한계: localStorage는 XSS 공격 시 스크립트가 읽을 수 있다. 과제 범위에서 단순함을 택했다.
 */
export function AuthProvider({ children }) {
  const [member, setMember] = useState(readMember);

  useEffect(() => {
    const sync = () => setMember(readMember());
    window.addEventListener('auth-change', sync);
    return () => window.removeEventListener('auth-change', sync);
  }, []);

  const login = (tokenResponse) => {
    localStorage.setItem('token', tokenResponse.accessToken);
    localStorage.setItem('member', JSON.stringify(tokenResponse.member));
    setMember(tokenResponse.member);
  };

  // JWT는 서버에 상태가 없어서 로그아웃 = 브라우저에서 토큰 삭제
  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('member');
    setMember(null);
  };

  return <AuthContext.Provider value={{ member, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

import { createContext, useContext, useEffect, useState } from 'react';

const AuthContext = createContext(null);

function readMember() {
  try {
    return JSON.parse(localStorage.getItem('member') || sessionStorage.getItem('member'));
  } catch {
    return null;
  }
}

/**
 * 로그인 상태. 토큰은 localStorage(로그인 유지) 또는 sessionStorage(이 탭에서만)에 저장한다 (리프레시 토큰 없음).
 * 한계: 브라우저 저장소는 XSS 공격 시 스크립트가 읽을 수 있다. 과제 범위에서 단순함을 택했다.
 */
export function AuthProvider({ children }) {
  const [member, setMember] = useState(readMember);

  useEffect(() => {
    const sync = () => setMember(readMember());
    window.addEventListener('auth-change', sync);
    return () => window.removeEventListener('auth-change', sync);
  }, []);

  const clearStorage = () => ['token', 'member'].forEach((k) => { localStorage.removeItem(k); sessionStorage.removeItem(k); });

  /** remember=true: 로그인 유지(브라우저를 닫아도 유지), false: 이 탭을 닫으면 로그아웃 */
  const login = (tokenResponse, remember = true) => {
    clearStorage();
    const store = remember ? localStorage : sessionStorage;
    store.setItem('token', tokenResponse.accessToken);
    store.setItem('member', JSON.stringify(tokenResponse.member));
    setMember(tokenResponse.member);
  };

  // JWT는 서버에 상태가 없어서 로그아웃 = 브라우저에서 토큰 삭제
  const logout = () => {
    clearStorage();
    setMember(null);
  };

  /** 마이페이지에서 닉네임 등을 고친 뒤 상단 표시를 갱신한다 (저장된 위치는 그대로) */
  const updateMember = (next) => {
    const store = localStorage.getItem('token') ? localStorage : sessionStorage;
    store.setItem('member', JSON.stringify(next));
    setMember(next);
  };

  return <AuthContext.Provider value={{ member, login, logout, updateMember }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

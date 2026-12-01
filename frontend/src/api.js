import axios from 'axios';

// 백엔드(8080)를 직접 호출한다. 출처(5173)가 달라서 CORS가 적용된다.
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || 'http://localhost:8080/api',
  timeout: 30000,
});

// 토큰은 '로그인 유지'를 켰으면 localStorage(브라우저를 닫아도 유지), 아니면 sessionStorage(탭을 닫으면 사라짐)에 있다
export const readToken = () => localStorage.getItem('token') || sessionStorage.getItem('token');

// 요청마다 토큰을 Authorization 헤더에 붙인다
api.interceptors.request.use((config) => {
  const token = readToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// 토큰이 만료되면(401) 저장된 토큰을 지운다 → 다시 로그인
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && readToken()) {
      ['token', 'member'].forEach((k) => { localStorage.removeItem(k); sessionStorage.removeItem(k); });
      window.dispatchEvent(new Event('auth-change'));
    }
    return Promise.reject(err);
  },
);

/** 공통 오류 형식 { code, message, fieldErrors } 를 화면용 문장으로 */
export function errorMessage(err) {
  if (!err.response) {
    // CORS로 막히면 브라우저가 응답을 숨겨서 여기로 온다
    return '서버 응답을 받지 못했어요. 서버가 켜져 있는지, CORS 설정을 확인하세요. (F12 콘솔 확인)';
  }
  const d = err.response.data;
  if (d?.fieldErrors?.length) return d.fieldErrors.map((f) => `${f.field}: ${f.reason}`).join('\n');
  return d?.message || `오류가 발생했어요 (${err.response.status})`;
}

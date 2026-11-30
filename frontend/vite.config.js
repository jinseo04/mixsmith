import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 프록시(server.proxy)를 일부러 쓰지 않는다.
// 프록시를 쓰면 브라우저 입장에서 출처가 같아져 CORS가 숨겨지기 때문이다.
// 프론트(5173) → 백엔드(8080)를 직접 호출하고, CORS는 Spring에서 허용한다.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
});

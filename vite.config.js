import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages 프로젝트 사이트 배포: 빌드 시에만 base를 '/MindTT/'로,
// 개발 서버는 루트('/')에서 동작.
export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: command === 'build' ? '/MindTT/' : '/',
  server: { port: 3000, strictPort: true },
}))

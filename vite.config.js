import { defineConfig } from 'vite'

// GitHub Pages 는 /MindTT/ 아래에서 열린다
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/MindTT/' : '/',
  build: { target: 'es2022' },
}))

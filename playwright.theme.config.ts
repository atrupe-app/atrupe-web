import { defineConfig } from '@playwright/test'

// Testes do motor de tema (e2e/theme): funções puras, sem navegador, sem
// servidor e sem login. Rodar: npm run test:tema
export default defineConfig({
  testDir: './e2e/theme',
  testMatch: /motor\.spec\.ts$/,
  timeout: 30_000,
  workers: 1,
  reporter: 'list',
})

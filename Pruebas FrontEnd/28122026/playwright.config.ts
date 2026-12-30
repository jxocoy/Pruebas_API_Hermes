// Pruebas de extremo a extremo (E2E) con Playwright — QA del Módulo de Comisiones.
//
// Abren la aplicación en un navegador real y la usan como una persona: inicio de sesión, menú,
// filtros, detalle, descargas. Hablan con la API json-demo real a través del frontend.
//
//   - Son independientes de Vitest: solo se recogen archivos e2e/**/*.e2e.ts, que ni
//     `npm run test` ni `npm run test:integracion` incluyen.
//   - Playwright levanta el frontend con `npm run dev` en http://localhost:5173 (el único origen
//     que permite el CORS de la API) o reutiliza el que ya esté corriendo.
//   - Un solo navegador en paralelo: la API admite 600 solicitudes por minuto y bloquea una cuenta
//     tras 5 inicios de sesión fallidos en 10 minutos.
//
// Uso (con la API encendida: dotnet run -c Release -- --json-demo):
//   npm run test:e2e
// Variables y pasos: ver e2e/LEEME.md
import { defineConfig, devices } from '@playwright/test'

const URL_FRONTEND = 'http://localhost:5173'
const EVIDENCIA_COMPLETA = (process.env.E2E_EVIDENCIA ?? '').trim().toLowerCase() === 'completa'
const URL_API = (process.env.INTEGRACION_API_URL ?? '').trim() || 'http://localhost:5080'

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  globalSetup: './e2e/preparacionGlobal.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  outputDir: 'e2e-resultados/artefactos',
  reporter: [['list'], ['html', { outputFolder: 'e2e-resultados/reporte', open: 'never' }]],
  use: {
    baseURL: URL_FRONTEND,
    locale: 'es-GT',
    timezoneId: 'America/Guatemala',
    acceptDownloads: true,
    // Modo lento opcional para ver cada paso: $env:E2E_LENTO_MS = "800" (milisegundos por acción).
    launchOptions: { slowMo: Number(process.env.E2E_LENTO_MS ?? 0) || 0 },
    // Evidencia para QA. Por defecto: captura, video y traza solo de las pruebas que fallan.
    // Con $env:E2E_EVIDENCIA = "completa": captura, video y traza de TODAS las pruebas.
    screenshot: EVIDENCIA_COMPLETA ? 'on' : 'only-on-failure',
    video: EVIDENCIA_COMPLETA ? 'on' : 'retain-on-failure',
    trace: EVIDENCIA_COMPLETA ? 'on' : 'retain-on-failure',
  },
  projects: [
    {
      name: 'escritorio',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
      testIgnore: '**/*.movil.e2e.ts',
    },
    { name: 'movil', use: { ...devices['Pixel 7'] }, testMatch: '**/*.movil.e2e.ts' },
  ],
  webServer: {
    command: 'npm run dev -- --port 5173 --strictPort',
    url: URL_FRONTEND,
    // Si el frontend ya está corriendo en 5173 se reutiliza tal cual (con su .env.local).
    reuseExistingServer: true,
    timeout: 120_000,
    // Variables de Vite para el servidor que levanta Playwright: tienen prioridad sobre .env.local.
    env: { VITE_APP_ENVIRONMENT: 'demo', VITE_API_BASE_URL: URL_API },
  },
})

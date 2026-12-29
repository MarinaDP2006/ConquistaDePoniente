// Resolución común de Playwright para pruebas locales y CI.
// Prioriza la instalación del proyecto y admite instalaciones globales antiguas.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
const localRequire = createRequire(new URL('../package.json', import.meta.url));
let playwright;
try {
  playwright = localRequire('playwright');
} catch (localError) {
  try {
    const root = execFileSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['root', '-g'], { encoding: 'utf8' }).trim();
    playwright = createRequire(new URL('x.js', 'file:///' + root.replaceAll('\\\\', '/') + '/'))('playwright');
  } catch {
    throw new Error('Falta Playwright. Instálalo en la carpeta del juego con: npm install --no-save --package-lock=false playwright && npx playwright install chromium', { cause: localError });
  }
}
export const { chromium } = playwright;

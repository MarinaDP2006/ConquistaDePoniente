// Convierte la carpeta del programa en un instalador: .exe en Windows, .dmg en Mac. npm run empaqueta && npm run instalador
import { readdirSync, renameSync, rmSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { join } from 'node:path'; import { build, Platform } from 'electron-builder';
const aqui = fileURLToPath(new URL('.', import.meta.url)), salida = join(aqui, 'salida'), mac = process.platform === 'darwin', carpeta = join(salida, readdirSync(salida).find(d => d.includes(process.platform))), obra = join(aqui, 'instala'), nombre = `Conquista-de-Poniente-${mac ? 'Mac.dmg' : 'Windows.exe'}`;
const hechos = await build({
  targets: (mac ? Platform.MAC : Platform.WINDOWS).createTarget(mac ? 'dmg' : 'nsis'), prepackaged: mac ? join(carpeta, 'Conquista de Poniente.app') : carpeta, publish: 'never',
  config: {
    appId: 'juego.poniente', productName: 'Conquista de Poniente', directories: { output: obra }, artifactName: nombre, electronVersion: (await import('electron/package.json', { with: { type: 'json' } })).default.version,
    win: { executableName: 'Poniente', signAndEditExecutable: false }, mac: { identity: null }, dmg: { sign: false, title: 'Conquista de Poniente', contents: [{ x: 150, y: 180 }, { x: 390, y: 180, type: 'link', path: '/Applications' }] },
    // se instala para quien lo abre, sin pedir permisos de administrador. Al quitarlo, las partidas se quedan
    nsis: { oneClick: true, perMachine: false, deleteAppDataOnUninstall: false, createDesktopShortcut: 'always', runAfterFinish: true, installerLanguages: ['es_ES', 'en_US'], differentialPackage: false },
  },
});
const f = hechos.find(x => x.endsWith(nombre)); renameSync(f, join(salida, nombre)); rmSync(obra, { recursive: true, force: true }); console.log(join(salida, nombre));

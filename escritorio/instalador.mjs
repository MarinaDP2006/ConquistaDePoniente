// Convierte la carpeta del programa en un instalador: .exe en Windows, .dmg en Mac, .AppImage en Linux. npm run empaqueta && npm run instalador
import { readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'; import { ico } from './icono.mjs'; import { fileURLToPath } from 'node:url'; import { join } from 'node:path'; import { build, Platform } from 'electron-builder'; import { VERSION } from './version.mjs';
const aqui = fileURLToPath(new URL('.', import.meta.url)), salida = join(aqui, 'salida'), mac = process.platform === 'darwin', linux = process.platform === 'linux', carpeta = join(salida, readdirSync(salida).find(d => d.includes(process.platform))), obra = join(aqui, 'instala'), nombre = `Conquista-de-Poniente-${mac ? 'Mac.dmg' : linux ? 'Linux.AppImage' : 'Windows.exe'}`;
writeFileSync(join(aqui, 'asistente.ico'), ico([join(aqui, '../dist/iconos/192.png'), join(aqui, 'icono-256.png')]));
const hechos = await build({
  targets: (mac ? Platform.MAC : linux ? Platform.LINUX : Platform.WINDOWS).createTarget(mac ? 'dmg' : linux ? 'AppImage' : 'nsis'), prepackaged: mac ? join(carpeta, 'Conquista de Poniente.app') : carpeta, publish: 'never',
  config: {
    publish: null, appId: 'juego.poniente', extraMetadata: { version: VERSION }, productName: 'Conquista de Poniente', directories: { output: obra }, artifactName: nombre, electronVersion: (await import('electron/package.json', { with: { type: 'json' } })).default.version,
    win: { executableName: 'Poniente', signAndEditExecutable: false }, mac: { identity: null }, dmg: { sign: false, title: 'Conquista de Poniente', background: join(aqui, 'arte/disco.png'), iconSize: 96, contents: [{ x: 150, y: 180 }, { x: 390, y: 180, type: 'link', path: '/Applications' }] },
    linux: { executableName: 'Poniente', category: 'Game', icon: join(aqui, 'icono-256.png'), synopsis: 'Nueve casas, un trono y ninguna intención de compartirlo.' },
    // se instala para quien lo abre, sin pedir permisos de administrador ni preguntarle nada: bienvenida, instalar y a jugar. Al quitarlo, las partidas se quedan
    nsis: { oneClick: false, perMachine: false, allowToChangeInstallationDirectory: false, include: join(aqui, 'asistente.nsh'), installerSidebar: join(aqui, 'arte/lado.bmp'), uninstallerSidebar: join(aqui, 'arte/lado.bmp'), installerHeader: join(aqui, 'arte/cabecera.bmp'), installerIcon: join(aqui, 'asistente.ico'), uninstallerIcon: join(aqui, 'asistente.ico'), shortcutName: 'Conquista de Poniente', deleteAppDataOnUninstall: false, createDesktopShortcut: 'always', runAfterFinish: true, installerLanguages: ['es_ES', 'en_US'], differentialPackage: false },
  },
});
const f = hechos.find(x => x.endsWith(nombre)); renameSync(f, join(salida, nombre)); rmSync(obra, { recursive: true, force: true }); rmSync(join(aqui, 'asistente.ico'), { force: true }); console.log(join(salida, nombre));

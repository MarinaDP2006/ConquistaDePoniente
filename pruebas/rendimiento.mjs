import { chromium } from 'playwright';
import { preview } from 'vite';

const srv=await preview({configFile:new URL('../vite.config.js',import.meta.url).pathname,preview:{port:4201,host:'127.0.0.1'},logLevel:'error'});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>{
  const low={calidad:'baja',escala:70,sombras:'no',aa:'no',pos:false,vegetacion:'baja',fps:'0'};
  localStorage.setItem('poniente.ajustes',JSON.stringify(low));
});
try{
  await page.goto('http://127.0.0.1:4201/?prueba');
  await page.waitForFunction(()=>window.poniente&&!poniente.ocupado,{},{timeout:60000});
  await page.evaluate(()=>{const e=poniente.nueva('stark','jon');poniente.entra(e);});
  await page.waitForFunction(()=>poniente.campo?.z?.id==='invernalia'&&!poniente.ocupado,{},{timeout:90000});
  const fps=[];
  for(let i=0;i<12;i++){
    await page.waitForTimeout(1000);
    fps.push(await page.evaluate(()=>poniente.motor?.fps??0));
  }
  const metrics=await page.evaluate(()=>({
    fps:poniente.motor?.fps??0,
    calls:poniente.motor?.r?.info?.render?.calls??0,
    geometries:poniente.motor?.r?.info?.memory?.geometries??0,
    textures:poniente.motor?.r?.info?.memory?.textures??0,
    pixelRatio:poniente.motor?.r?.getPixelRatio?.()??0,
    canvas:[poniente.motor?.r?.domElement?.width??0,poniente.motor?.r?.domElement?.height??0],
    navigation:performance.getEntriesByType('navigation')[0]?.duration??0,
  }));
  const sorted=fps.filter(x=>x>0).sort((a,b)=>a-b);
  const median=sorted.length?sorted[Math.floor(sorted.length/2)]:0;
  if(!median) throw new Error('No se pudo medir FPS en la escena 3D');
  if(errors.length) throw new Error('Errores de navegador: '+errors.join(' | '));
  console.log('Three.js / Chromium SwiftShader (no representa hardware real): '+JSON.stringify({...metrics,fpsMediano12s:median}));
} finally {
  await browser.close();
  await new Promise(resolve=>srv.httpServer.close(resolve));
}

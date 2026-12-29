// Quién sube detrás de quién. No basta con pedirlo: cada Targaryen pone su condición y la cambia según lo que hayas hecho.
const conquistas = e => Object.values(e.reino ?? {}).filter(r => ['conquistada', 'aliada', 'vasalla'].includes(r.est)).length;
const DE = {
  daenerys: { va: e => e.fama.confianza >= e.fama.miedo - 10, si: ['sonrisa', 'Hoy quiero ver el reino sin tener que gobernarlo. Subo.'], no: ['serio', 'La gente se esconde cuando pasas. Mientras te teman más de lo que confían en ti, me quedo en tierra.'], baja: ['serio', 'De acuerdo. Mis pies también saben llegar a los sitios.'] },
  rhaenyra: { va: e => e.fama.confianza >= 5 || conquistas(e) > 0, si: ['sonrisa', 'Hace demasiado que no vuelo sin una corona encima. Agárrate tú, que yo sé caer.'], no: ['serio', 'Todavía no sé qué clase de persona eres. Ayuda a alguien que no pueda pagártelo y vuelve a preguntarme.'], baja: ['serio', 'Como quieras. Vigilaré la isla, que alguien tiene que hacerlo.'] },
  daemon: { va: e => e.fama.miedo >= 5 || conquistas(e) > 0, si: ['burla', '¿Yo detrás? Solo porque promete acabar en incendio.'], no: ['burla', 'No me siento detrás de nadie que no haya hecho temblar a alguien. Vuelve cuando te teman un poco.'], baja: ['burla', 'Mejor. Tu forma de aterrizar me envejece.'] },
};
export const pasaje = (e, id) => { const q = DE[id] ?? DE.rhaenyra; return { ...q, va: q.va(e) }; };

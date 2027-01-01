// Cuánto puede pedir cada efecto. Lo fija el motor según el equipo o los ajustes; aquí no se toca el DOM, para que el terreno siga valiendo en las pruebas de Node.
export const fx = { nivel: 'media', corto: 0 };
export const segun = o => o[fx.nivel] ?? o.media;

// Daño puramente de juego: integridad, incendio y hundimiento de una nave.
export function aplicaImpactoNaval(nave, dano, duracionFuego = 5) {
  if (!nave || nave.hundida) return false;
  nave.integridad = Math.max(0, (nave.integridad ?? 100) - Math.max(0, dano));
  nave.hundimiento = 1 - nave.integridad / 100;
  if (nave.integridad <= 0) {
    nave.integridad = 0;
    nave.hundida = true;
    nave.arde = 0;
  } else {
    nave.arde = Math.max(nave.arde ?? 0, nave.integridad < 38 ? 12 : duracionFuego);
  }
  return true;
}

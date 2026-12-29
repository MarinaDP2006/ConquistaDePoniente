// Aterrizar conserva al jinete en la silla. Bajar requiere una orden independiente.
export function estadoMontura({ lleva, desmontando }) {
  if (!lleva) return 'libre';
  return desmontando ? 'desmontando' : 'montado';
}

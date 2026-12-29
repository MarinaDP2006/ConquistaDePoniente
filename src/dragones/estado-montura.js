// El aterrizaje nunca equivale a desmontar. Solo una orden explícita inicia el descenso.
export function estadoMontura({ lleva, desmontando }) {
  if (!lleva) return 'libre';
  return desmontando ? 'desmontando' : 'montado';
}

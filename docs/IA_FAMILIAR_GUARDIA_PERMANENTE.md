# IA familiar y guardia permanente

La lógica está aislada del renderizado, HUD, controles y escenas. Produce objetivos para que el servidor autoritativo ejecute el movimiento con colisiones.

## Estados

`HOME`, `FOLLOW`, `TRAVEL`, `GUARD`, `EVACUATE`, `COMBAT`, `RETURN_HOME`.

## Anclajes requeridos

El mundo debe registrar `homeId`, posición `home`, `permanentGuardId`, `guardPost`, ruta `evacuation[]` y ruta `escort[]`. No se inventan coordenadas para Rocadragón. La escena debe proporcionar anclajes estables y seguros, no posiciones visuales aproximadas.

## Guardia permanente

El miembro identificado por `permanentGuardId` conserva el estado `GUARD` y vuelve a `guardPost` al terminar un combate. No acepta órdenes de seguimiento o viaje. La validación `validatePermanentGuard` comprueba que existe exactamente una asignación.

## Movimiento y sincronización

El módulo solo cambia objetivos y estados. No teletransporta ni actualiza posiciones. El servidor debe ejecutar navegación y colisiones, y emitir snapshots con la revisión de estado. La evacuación solo vuelve a casa cuando el entorno confirma `safe`.

## Integración pendiente

Claude debe exponer el puesto real y las posiciones seguras desde las escenas/metadata. La integración con su `servidor/index.mjs`, `companero.js` y capas visuales queda pendiente de coordinación para no sobrescribir su trabajo.

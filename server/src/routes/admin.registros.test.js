import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registrosPorDia } from './admin.js';

test('registros por día: 30 días con ceros, en hora de Colombia', () => {
  const ahora = new Date('2026-12-09T15:00:00Z'); // 10 a. m. en Bogotá
  const filas = registrosPorDia(
    [
      { tipo: 'TRANSPORTADOR', createdAt: new Date('2026-12-09T14:00:00Z') },
      { tipo: 'PUBLICADOR', createdAt: new Date('2026-12-09T03:00:00Z') }, // 8 p. m. del 8 en Bogotá
      { tipo: 'TRANSPORTADOR', createdAt: new Date('2026-10-01T12:00:00Z') }, // fuera de los 30 días
    ],
    ahora
  );
  assert.equal(filas.length, 30);
  assert.equal(filas[0].fecha, '2026-11-10');
  assert.deepEqual(filas.at(-1), { fecha: '2026-12-09', transportadores: 1, publicadores: 0 });
  assert.deepEqual(filas.at(-2), { fecha: '2026-12-08', transportadores: 0, publicadores: 1 });
});

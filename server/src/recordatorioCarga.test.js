import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tocaRecordatorio } from './recordatorioCarga.js';

const dia = 24 * 3600_000;
const ahora = new Date('2026-12-14T12:00:00Z');
const hace = (d) => new Date(ahora - d * dia);

test('a los 3 días de publicada toca recordar', () => {
  assert.equal(tocaRecordatorio({ createdAt: hace(3), recordatorioEn: null, fechaCarga: hace(-5) }, ahora), true);
  assert.equal(tocaRecordatorio({ createdAt: hace(2), recordatorioEn: null, fechaCarga: hace(-5) }, ahora), false);
});

test('cuenta desde el último recordatorio', () => {
  assert.equal(tocaRecordatorio({ createdAt: hace(10), recordatorioEn: hace(1), fechaCarga: hace(-5) }, ahora), false);
  assert.equal(tocaRecordatorio({ createdAt: hace(10), recordatorioEn: hace(3), fechaCarga: hace(-5) }, ahora), true);
});

test('al pasar la fecha de cargue recuerda una vez', () => {
  assert.equal(tocaRecordatorio({ createdAt: hace(2), recordatorioEn: null, fechaCarga: hace(0.5) }, ahora), true);
  assert.equal(tocaRecordatorio({ createdAt: hace(2), recordatorioEn: hace(0.2), fechaCarga: hace(0.5) }, ahora), false);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tocaRecordatorio } from './recordatorioCarga.js';

const dia = 24 * 3600_000;
const ahora = new Date('2026-12-14T12:00:00Z');
const hace = (d) => new Date(ahora - d * dia);

test('a los 3 días de publicada toca recordar', () => {
  assert.equal(tocaRecordatorio({ createdAt: hace(3), recordatorioEn: null }, ahora), true);
  assert.equal(tocaRecordatorio({ createdAt: hace(2), recordatorioEn: null }, ahora), false);
});

test('cuenta desde el último recordatorio', () => {
  assert.equal(tocaRecordatorio({ createdAt: hace(10), recordatorioEn: hace(1) }, ahora), false);
  assert.equal(tocaRecordatorio({ createdAt: hace(10), recordatorioEn: hace(3) }, ahora), true);
});

test('la fecha de cargue no cuenta', () => {
  assert.equal(tocaRecordatorio({ createdAt: hace(1), recordatorioEn: null, fechaCarga: hace(5) }, ahora), false);
});

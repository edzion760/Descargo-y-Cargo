import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leSirve } from './avisoCargaNueva.js';

const CALI = { lat: 3.45, lon: -76.53 };
const SAN_GIL = { lat: 6.55, lon: -73.13 };
const SOCORRO = { lat: 6.47, lon: -73.26 };
const BARRANQUILLA = { lat: 10.96, lon: -74.8 };
const ruta = { origen: CALI, destino: SAN_GIL };

test('aviso de carga nueva: a quién le sirve', () => {
  assert.equal(leSirve({ casa: CALI, ahora: null }, ruta), true); // sale de su ciudad
  assert.equal(leSirve({ casa: SOCORRO, ahora: null }, ruta), true); // regreso a casa (~17 km de San Gil)
  assert.equal(leSirve({ casa: BARRANQUILLA, ahora: CALI }, ruta), true); // anda cerca del origen
  assert.equal(leSirve({ casa: BARRANQUILLA, ahora: SAN_GIL }, ruta), false); // en el destino no sirve
  assert.equal(leSirve({ casa: BARRANQUILLA, ahora: null }, ruta), false);
  assert.equal(leSirve({ casa: null, ahora: null }, ruta), false); // ciudad sin ubicar
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plantillaBienvenida, plantillaPagoConfirmado, plantillaAvisoPublicador, plantillaInvitacionProspecto, plantillaCartaExpositor, plantillaCargaSinInteres } from './email.js';

test('plantilla de bienvenida menciona el nombre y el rol correcto', () => {
  const html = plantillaBienvenida({ nombre: 'Ana', tipo: 'PUBLICADOR' });
  assert.match(html, /Ana/);
  assert.match(html, /publicador de carga/);
});

test('plantilla de bienvenida distingue transportador', () => {
  const html = plantillaBienvenida({ nombre: 'Luis', tipo: 'TRANSPORTADOR' });
  assert.match(html, /transportador/);
  assert.doesNotMatch(html, /publicador de carga/);
});

test('plantilla de pago confirmado formatea el monto en COP', () => {
  const html = plantillaPagoConfirmado({ monto: 224000, carga: 'Café pergamino en sacos' });
  assert.match(html, /224\.000/);
  assert.match(html, /Café pergamino en sacos/);
  assert.match(html, /\?mis_contactos/);
  assert.match(html, /Ir a Mis contactos/);
});

test('los tips de pago con Nequi van solo en la bienvenida del transportador', () => {
  assert.match(plantillaBienvenida({ nombre: 'Ana', tipo: 'TRANSPORTADOR' }), /Nequi/);
  assert.doesNotMatch(plantillaBienvenida({ nombre: 'Ana', tipo: 'PUBLICADOR' }), /Nequi/);
});

test('aviso al publicador muestra nombre, ciudad y teléfono del transportador, no el documento', () => {
  const html = plantillaAvisoPublicador({
    carga: 'Arena de peña',
    pagoId: 7,
    transportador: { nombre: 'Alberto Pérez', ciudad: 'San Gil', telefono: '3165533911', documento: '123456', placa: 'SXT482' },
  });
  assert.match(html, /Alberto Pérez desbloqueó tu carga/);
  assert.match(html, /San Gil/);
  assert.match(html, /tel:3165533911/);
  assert.match(html, /SXT482/);
  assert.match(html, /constancia\?pago=7/);
  assert.match(html, /rndc\.mintransporte\.gov\.co/);
  assert.doesNotMatch(html, /123456/);
});

test('la campaña no promete cifras ni verificaciones que aún no existen', () => {
  const html = plantillaInvitacionProspecto({ nombre: 'Lácteos del Valle', id: 1 });
  assert.doesNotMatch(html, /400\+|está verificado|transportador verificado/);
  assert.match(html, /recién lanzada/);
});

test('carta a expositor: personalizada, con baja y sin promesas falsas', () => {
  const html = plantillaCartaExpositor({ empresa: 'Café Santander', contacto: 'Luisa', evento: 'Effix 2026', id: 42 });
  assert.match(html, /Hola Luisa/);
  assert.match(html, /prospectos\/baja\?id=42/);
  assert.match(html, /recién lanzada/);
  assert.doesNotMatch(html, /400\+|está verificado|transportador verificado/);
  assert.match(plantillaCartaExpositor({ empresa: 'Café Santander', contacto: '', evento: 'Effix 2026', id: 1 }), /Hola, equipo de Café Santander/);
});

test('los datos de usuarios se escapan en el HTML del correo', () => {
  const malicioso = '<a href="x">hola</a>';
  const aviso = plantillaAvisoPublicador({
    carga: malicioso,
    transportador: { nombre: malicioso, ciudad: 'Cali', telefono: '3001234567"><b', placa: 'ABC123' },
    pagoId: 7,
  });
  assert.match(aviso, /&lt;a href=&quot;x&quot;&gt;hola&lt;\/a&gt;/);
  assert.doesNotMatch(aviso, /<a href="x">/);
  assert.doesNotMatch(aviso, /"><b/);
  assert.doesNotMatch(plantillaBienvenida({ nombre: malicioso, tipo: 'PUBLICADOR' }), /<a href="x">/);
  assert.doesNotMatch(
    plantillaCartaExpositor({ empresa: malicioso, contacto: malicioso, evento: malicioso, id: 1 }),
    /<a href="x">/
  );
  assert.doesNotMatch(plantillaInvitacionProspecto({ nombre: malicioso, id: 1 }), /<a href="x">/);
  assert.doesNotMatch(plantillaPagoConfirmado({ monto: 5000, carga: malicioso }), /<a href="x">/);
});

test('aviso de 48 h: oferta baja muestra el % y el botón para subirla', () => {
  const html = plantillaCargaSinInteres({
    nombre: 'Ana', id: 11, titulo: 'PVC', origen: 'Cali', destino: 'San Gil', precio: 2000000, referencia: 3804700,
  });
  assert.match(html, /47% por debajo/);
  assert.match(html, /\?carga=11/);
  assert.match(html, /Subir mi oferta/);
});

test('aviso de 48 h sin referencia (acarreo) no habla de SICE-TAC', () => {
  const html = plantillaCargaSinInteres({
    nombre: '<b>x</b>', id: 3, titulo: 'Arena', origen: 'San Gil', destino: 'Socorro', precio: 50000, referencia: 0,
  });
  assert.doesNotMatch(html, /SICE-TAC de esta ruta/);
  assert.match(html, /WhatsApp/);
  assert.doesNotMatch(html, /<b>x<\/b>/);
});

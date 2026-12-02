'use strict';
// Pruebas de la lógica sin VS Code: node --test pruebas/
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const Module = require('module');

// Los módulos piden 'vscode' aunque estas funciones no lo usan.
const cargar = Module._load;
Module._load = function (req, ...r) { return req === 'vscode' ? {} : cargar.call(this, req, ...r); };
const raiz = path.join(__dirname, '..');
const alarmas = require(path.join(raiz, 'alarmas.js'));

const enFecha = (anio, mes, dia, h, m) => new Date(anio, mes - 1, dia, h, m, 0, 0);
const memoria = () => { const m = new Map(); return { get: (k) => m.get(k), update: (k, v) => { m.set(k, v); return Promise.resolve(); } }; };

test('alarmas: hora válida e inválida', () => {
  assert.equal(alarmas.minutosDelDia('09:15'), 555);
  assert.equal(alarmas.minutosDelDia('24:00'), null);
  assert.equal(alarmas.minutosDelDia('9.15'), null);
});

test('alarmas: repetición por día de la semana', () => {
  const lunes = enFecha(2026, 10, 12, 9, 0), sabado = enFecha(2026, 10, 17, 9, 0);
  assert.equal(alarmas.tocaHoy({ repeticion: 'laborables' }, lunes), true);
  assert.equal(alarmas.tocaHoy({ repeticion: 'laborables' }, sabado), false);
  assert.equal(alarmas.tocaHoy({ repeticion: [6] }, sabado), true);
  assert.equal(alarmas.tocaHoy({ repeticion: 'una', fecha: '2026-10-12' }, lunes), true);
  assert.equal(alarmas.tocaHoy({ repeticion: 'una', fecha: '2026-10-13' }, lunes), false);
});

test('alarmas: suena a tiempo, atrasada hasta 60 min y una sola vez al día', () => {
  const a = { activa: true, repeticion: 'diaria', hora: '14:30', ultimaVez: null };
  assert.equal(alarmas.debeSonar(a, enFecha(2026, 10, 15, 14, 29)), null);
  assert.equal(alarmas.debeSonar(a, enFecha(2026, 10, 15, 14, 30)), 0);
  assert.equal(alarmas.debeSonar(a, enFecha(2026, 10, 15, 15, 10)), 40);
  assert.equal(alarmas.debeSonar(a, enFecha(2026, 10, 15, 15, 31)), null);
  assert.equal(alarmas.debeSonar({ ...a, ultimaVez: '2026-10-15' }, enFecha(2026, 10, 15, 14, 35)), null);
  assert.equal(alarmas.debeSonar({ ...a, activa: false }, enFecha(2026, 10, 15, 14, 30)), null);
});

test('alarmas: "una vez" es hoy o mañana según la hora', () => {
  const ahora = enFecha(2026, 10, 15, 12, 0);
  assert.equal(alarmas.fechaParaUnaVez('13:00', ahora), '2026-10-15');
  assert.equal(alarmas.fechaParaUnaVez('11:00', ahora), '2026-10-16');
});

test('alarmas: crear, sonar, apagar la de una vez y posponer', () => {
  const sonadas = [];
  const g = memoria();
  const al = alarmas.crearAlarmas({ contexto: { globalState: g }, alSonar: (a, atraso, pospuesta) => sonadas.push([a.mensaje, atraso, !!pospuesta]) });
  const ahora = new Date();
  const enUnMin = new Date(ahora.getTime() + 60000);
  const hora = `${String(enUnMin.getHours()).padStart(2, '0')}:${String(enUnMin.getMinutes()).padStart(2, '0')}`;
  if (enUnMin.getDate() !== ahora.getDate()) return; // justo a medianoche: se omite
  const a = al.crear({ hora, mensaje: 'Prueba', repeticion: 'una' });
  al.revisar(ahora);
  assert.equal(sonadas.length, 0, 'aún no es hora');
  al.revisar(enUnMin);
  assert.deepEqual(sonadas[0], ['Prueba', 0, false]);
  assert.equal(g.get('koala.alarmas')[0].activa, false, 'la de una vez se apaga sola');
  al.revisar(enUnMin);
  assert.equal(sonadas.length, 1, 'no suena dos veces');
  al.posponer(a, 0);
  al.revisar(enUnMin);
  assert.deepEqual(sonadas[1], ['Prueba', 0, true]);
  assert.throws(() => al.crear({ hora: '25:00', mensaje: 'x', repeticion: 'diaria' }));
});

test('alarmas: una diaria creada con la hora ya pasada no suena de inmediato', () => {
  const sonadas = [];
  const al = alarmas.crearAlarmas({ contexto: { globalState: memoria() }, alSonar: (a) => sonadas.push(a) });
  const ahora = new Date();
  if (ahora.getHours() === 0 && ahora.getMinutes() < 2) return;
  const antes = new Date(ahora.getTime() - 60000);
  al.crear({ hora: `${String(antes.getHours()).padStart(2, '0')}:${String(antes.getMinutes()).padStart(2, '0')}`, mensaje: 'x', repeticion: 'diaria' });
  al.revisar(ahora);
  assert.equal(sonadas.length, 0);
});

// ---------- costos ----------
const costos = require(path.join(raiz, 'costos.js'));

test('costos: precio por modelo y costo de un mensaje', () => {
  assert.equal(costos.precioDe('claude-opus-5-5')[4], 'Opus 5.5');
  assert.equal(costos.precioDe('claude-sonnet-5-5')[4], 'Sonnet 5.5');
  assert.equal(costos.precioDe('claude-opus-5')[4], 'Opus 5');
  assert.equal(costos.precioDe('modelo-nuevo')[4], 'Opus 5.5', 'un modelo desconocido se estima como Opus 5.5');
  // Opus 5.5: 1 M de entrada = $4, 1 M de salida = $20, 1 M de lectura de caché = $0.20, escritura 5 min = 1.25×
  const u = { input_tokens: 1e6, output_tokens: 1e6, cache_read_input_tokens: 1e6, cache_creation_input_tokens: 1e6 };
  assert.equal(Math.round(costos.medirMensaje(u, 'claude-opus-5-5').usd * 100) / 100, 4 + 20 + 0.2 + 5);
  assert.equal(Math.round(costos.medirMensaje({ ...u, speed: 'fast' }, 'claude-opus-5-5').usd * 100) / 100, 2 * 29.2, 'el modo rápido cuesta el doble');
  const unaHora = { cache_creation_input_tokens: 1e6, cache_creation: { ephemeral_1h_input_tokens: 1e6, ephemeral_5m_input_tokens: 0 } };
  assert.equal(costos.medirMensaje(unaHora, 'claude-opus-5-5').usd, 8, 'escritura de 1 h = 2×');
});

// ---------- consumo ----------
const consumo = require(path.join(raiz, 'consumo.js'));

test('consumo: nombres de modelo y formatos', () => {
  assert.equal(consumo.nombreModelo('claude-opus-5-5'), 'Opus 5.5');
  assert.equal(consumo.nombreModelo('claude-haiku-4-5-20251001'), 'Haiku 4.5');
  assert.equal(consumo.formatoTokens(1234567), '1.2 M');
  assert.equal(consumo.formatoTokens(4200), '4 mil');
  assert.equal(consumo.duracionTexto(200000), '3 min 20 s');
});

test('consumo: ventanas vigentes y reiniciadas', () => {
  const ahora = Date.now();
  assert.deepEqual(consumo.ventanaVigente({ pct: 40, resets_at: Math.round(ahora / 1000) - 10 }), { pct: 0, reinicio: null, reiniciada: true });
  assert.equal(consumo.ventanaVigente({ pct: 40, resets_at: Math.round(ahora / 1000) + 3600 }).pct, 40);
  assert.equal(consumo.ventanaVigente(null), null);
  const finVentana = Math.round(ahora / 1000) + 3600;
  assert.equal(consumo.inicioVentana({ resets_at: finVentana }, consumo.CINCO_HORAS), finVentana * 1000 - consumo.CINCO_HORAS);
});

function lineaDe({ id, t, modelo = 'claude-opus-5-5', entrada = 10, salida = 100, leidos = 0, cwd = '/x/proyecto', herramienta }) {
  return JSON.stringify({
    timestamp: new Date(t).toISOString(), cwd,
    message: { id, model: modelo, usage: { input_tokens: entrada, output_tokens: salida, cache_read_input_tokens: leidos },
      content: herramienta ? [{ type: 'tool_use', id: 'tu_' + id, name: herramienta }] : [] },
  });
}

test('consumo: cuenta cada mensaje una vez y separa sesión, semana y hoy', () => {
  const ahora = Date.now();
  const c = consumo.crearConsumo({ dirProyectos: '/no/existe' });
  const limite = ahora - consumo.TREINTA_DIAS;
  c.procesarLinea(lineaDe({ id: 'a', t: ahora - 60000, herramienta: 'Bash' }), limite);
  c.procesarLinea(lineaDe({ id: 'a', t: ahora - 60000 }), limite); // misma respuesta en otra línea
  c.procesarLinea(lineaDe({ id: 'b', t: ahora - 2 * 86400000, modelo: 'claude-sonnet-5-5' }), limite);
  c.procesarLinea(lineaDe({ id: 'c', t: ahora - 40 * 86400000 }), limite); // más vieja que 30 días
  c.procesarLinea('no es json', limite);
  assert.equal(c.mensajes.size, 2);
  c.calcularUsoLocal();
  assert.equal(c.usoLocal().mensajes5h, 1);
  assert.equal(c.usoLocal().mensajes7d, 2);
  assert.equal(c.usoLocal().tokens5h, 110);
  const hoy = c.resumenHoy();
  if (new Date(ahora - 60000).getDate() === new Date(ahora).getDate()) {
    assert.equal(hoy.mensajes, 1);
    assert.deepEqual(hoy.herramientas, { Bash: 1 });
    assert.deepEqual(Object.keys(hoy.proyectos), ['proyecto']);
  }
  const k = c.resumenCostos({ aguaMlPorWh: 2, planUsd: 100 });
  assert.ok(k.semana.usd > k.cinco.usd && k.cinco.usd > 0);
  assert.equal(k.planUsd, 100);
});

test('consumo: ritmo holgado o que alcanza el límite antes del corte', () => {
  const ahora = Date.now();
  const c = consumo.crearConsumo({ dirProyectos: '/no/existe' });
  for (let i = 0; i < 10; i++) c.procesarLinea(lineaDe({ id: 'r' + i, t: ahora - i * 60000, salida: 1000 }), ahora - consumo.TREINTA_DIAS);
  c.calcularUsoLocal();
  assert.equal(c.calcularRitmo(null).estado, 'sin-dato');
  // 10 mensajes (≈10 mil tokens) = 50 % en 10 min → llega al 100 % en otros 10 min: antes del corte en 2 h
  assert.equal(c.calcularRitmo({ pct: 50, reinicio: ahora + 2 * 3600e3, reiniciada: false }).estado, 'alcanza');
  // con el corte en 5 min, no alcanza a llenarse
  assert.equal(c.calcularRitmo({ pct: 50, reinicio: ahora + 5 * 60000, reiniciada: false }).estado, 'holgado');
});

// ---------- monitor: racha de commits ----------
const monitor = require(path.join(raiz, 'monitor.js'));
const dia = (atras) => { const d = new Date(); d.setDate(d.getDate() - atras); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

test('racha: días seguidos con commits, con o sin commit hoy', () => {
  assert.deepEqual(monitor.racha([{ dias: [dia(0), dia(1), dia(2)] }]), { dias: 3, hoy: true });
  assert.deepEqual(monitor.racha([{ dias: [dia(1), dia(2)] }]), { dias: 2, hoy: false }, 'si hoy aún no hay, cuenta desde ayer');
  assert.deepEqual(monitor.racha([{ dias: [dia(0)] }, { dias: [dia(1)] }]), { dias: 2, hoy: true }, 'se suman los repos');
  assert.deepEqual(monitor.racha([{ dias: [dia(0), dia(2)] }]), { dias: 1, hoy: true }, 'un hueco corta la racha');
  assert.deepEqual(monitor.racha(null), { dias: 0, hoy: false });
});

// ---------- anthropic ----------
const anthropic = require(path.join(raiz, 'anthropic.js'));

test('anthropic: interpreta la respuesta de uso', () => {
  const r = anthropic.interpretarUso(JSON.stringify({
    five_hour: { utilization: 64, resets_at: '2030-01-01T10:00:00Z' },
    seven_day: { utilization: 31, resets_at: '2030-01-05T10:00:00Z' },
    seven_day_opus: { utilization: 44, resets_at: '2030-01-05T10:00:00Z' },
    seven_day_sonnet: null,
  }));
  assert.equal(r.five_hour.pct, 64);
  assert.equal(r.five_hour.resets_at, Date.parse('2030-01-01T10:00:00Z') / 1000);
  assert.deepEqual(r.extras.map((x) => [x.nombre, x.pct]), [['Semana · Opus', 44]]);
  assert.equal(anthropic.ventanaApi({ utilization: 'x' }), null);
  assert.ok(anthropic.tokenClaude('/no/existe').error, 'sin credenciales devuelve un error claro');
});

// ---------- rutina: logros y agua ----------
const { crearRutina, LOGROS } = require(path.join(raiz, 'rutina.js'));

test('rutina: logros por eventos y agua con meta', () => {
  const avisos = [], animaciones = [];
  const r = crearRutina({
    contexto: { globalState: memoria() },
    animar: (a, d) => animaciones.push([a, d]),
    notificar: (t) => avisos.push(t),
    config: () => ({ get: (k, d) => (k === 'metaAgua' ? 2 : d) }),
  });
  const hecho = (id) => r.estado().logros.find((l) => l.id === id).fecha !== null;
  assert.equal(r.estado().logros.length, LOGROS.length);
  r.alPomodoro(1);
  assert.ok(hecho('primer_pomodoro'));
  r.alPomodoro(10);
  assert.ok(hecho('diez_pomodoros'));
  for (let i = 0; i < 9; i++) r.alPush();
  assert.ok(!hecho('cohetero'));
  r.alPush();
  assert.ok(hecho('cohetero'));
  r.agua(); r.agua();
  assert.equal(r.estado().agua, 2);
  assert.ok(hecho('hidratado'));
  r.alCerrarVentana(80);
  assert.ok(!hecho('sesion_tranquila'), 'pasar del 50 % no cuenta');
  r.alCerrarVentana(30);
  assert.ok(hecho('sesion_tranquila'));
  const n = avisos.length;
  r.alPomodoro(1);
  assert.equal(avisos.length, n, 'un logro no se repite');
  assert.ok(animaciones.some(([a]) => a === 'tomarAgua'));
});

// ---------- pomodoro ----------
const { crearPomodoro, relojTexto } = require(path.join(raiz, 'pomodoro.js'));

test('pomodoro: enfoque, pausa, descanso y descanso largo', () => {
  const eventos = [];
  const p = crearPomodoro({
    contexto: { globalState: memoria() }, minutos: (f) => (f === 'enfoque' ? 25 : f === 'descansoLargo' ? 15 : 5),
    antesDeLargo: () => 2, alTerminarEnfoque: (hoy, min) => eventos.push(['fin', hoy, min]), alTerminarDescanso: () => eventos.push(['descansado']),
  });
  assert.equal(p.fase(), null);
  p.alternar();
  assert.equal(p.fase(), 'enfoque');
  p.alternar();
  assert.equal(p.estado().pausado, true);
  p.revisar(Date.now() + 3600e3);
  assert.equal(p.fase(), 'enfoque', 'en pausa no avanza');
  p.alternar();
  p.revisar(Date.now() + 26 * 60000);
  assert.deepEqual(eventos[0], ['fin', 1, 5]);
  assert.equal(p.fase(), 'descanso');
  p.revisar(Date.now() + 6 * 60000);
  assert.equal(p.fase(), null);
  assert.deepEqual(eventos[1], ['descansado']);
  p.iniciarFase('enfoque');
  p.revisar(Date.now() + 26 * 60000);
  assert.equal(p.fase(), 'descansoLargo', 'cada 2 pomodoros, descanso largo');
  assert.equal(p.hoy(), 2);
  assert.equal(relojTexto(65000), '1:05');
});

// ---------- configurar ----------
const { rutaComando } = require(path.join(raiz, 'configurar.js'));

test('configurar: rutas con / para cualquier consola', () => {
  assert.equal(rutaComando(['home', 'josue', '.claude', 'koala', 'x.py'].join(path.sep)), 'home/josue/.claude/koala/x.py');
});

// ---------- idioma ----------
const idioma = require(path.join(raiz, 'idioma.js'));
const fs = require('fs');

test('idioma: elige por el de VS Code o por el ajuste', () => {
  idioma.configurarIdioma('auto', 'es-MX'); assert.equal(idioma.esIngles(), false);
  idioma.configurarIdioma('auto', 'en-US'); assert.equal(idioma.esIngles(), true);
  idioma.configurarIdioma('auto', 'pt-br'); assert.equal(idioma.esIngles(), true, 'otros idiomas caen en inglés');
  idioma.configurarIdioma('es', 'en-US'); assert.equal(idioma.esIngles(), false, 'el ajuste manda');
  idioma.configurarIdioma('en');
  assert.equal(idioma.t('Hay {0} errores en el proyecto', 3), 'There are 3 errors in the project');
  assert.equal(idioma.t('texto sin traducción {0}', 1), 'texto sin traducción 1', 'sin traducción, queda el español');
  idioma.configurarIdioma('es');
  assert.equal(idioma.t('Hay {0} errores en el proyecto', 3), 'Hay 3 errores en el proyecto');
});

test('idioma: toda frase del código tiene traducción al inglés', () => {
  const en = JSON.parse(fs.readFileSync(path.join(raiz, 'l10n', 'en.json'), 'utf8'));
  const faltan = [];
  const archivos = ['extension.js', 'vista.js', 'anthropic.js', 'configurar.js', 'monitor.js', 'alarmas.js', 'pomodoro.js', 'consumo.js', 'rutina.js',
    'media/koala.js', 'media/panel.js'];
  for (const a of archivos) {
    const s = fs.readFileSync(path.join(raiz, a), 'utf8');
    for (const m of s.matchAll(/\b[tT]\('((?:[^'\\]|\\.)*)'/g)) {
      const clave = m[1].replace(/\\'/g, "'");
      if (!(clave in en) && clave !== 'texto en español') faltan.push(`${a}: ${clave}`);
    }
  }
  assert.deepEqual(faltan, []);
  // Los logros (se traducen con t(l.nombre) / t(l.desc))
  for (const l of LOGROS) { assert.ok(l.nombre in en, l.nombre); assert.ok(l.desc in en, l.desc); }
  // package.json: las mismas claves en los dos idiomas
  const nlsEn = Object.keys(JSON.parse(fs.readFileSync(path.join(raiz, 'package.nls.json'), 'utf8'))).sort();
  const nlsEs = Object.keys(JSON.parse(fs.readFileSync(path.join(raiz, 'package.nls.es.json'), 'utf8'))).sort();
  assert.deepEqual(nlsEn, nlsEs);
  const pkg = fs.readFileSync(path.join(raiz, 'package.json'), 'utf8');
  for (const m of pkg.matchAll(/"%([^%]+)%"/g)) assert.ok(nlsEn.includes(m[1]), 'falta ' + m[1] + ' en package.nls.json');
});

// ---------- Estado compartido entre ventanas ----------
const os = require('os');
const { crearCompartido, crearLider } = require(path.join(raiz, 'compartido.js'));
const carpetaTemporal = () => fs.mkdtempSync(path.join(os.tmpdir(), 'koala-'));

test('compartido: lo que guarda una ventana le llega a la otra', () => {
  const ruta = path.join(carpetaTemporal(), 'compartido.json');
  const cambios = [];
  const a = crearCompartido({ ruta, globalState: memoria(), claves: ['koala.pomodoro', 'koala.alarmas'] });
  const b = crearCompartido({ ruta, globalState: memoria(), claves: ['koala.pomodoro', 'koala.alarmas'], alCambiar: (c) => cambios.push(...c) });
  a.update('koala.pomodoro', { fase: 'enfoque', fin: 123 });
  b.revisar();
  assert.deepEqual(b.get('koala.pomodoro'), { fase: 'enfoque', fin: 123 });
  assert.deepEqual(cambios, ['koala.pomodoro']);
  a.update('koala.avisos', { x: 1 }); // no compartida: se queda en esa ventana
  b.revisar();
  assert.equal(b.get('koala.avisos'), undefined);
  a.cerrar(); b.cerrar();
});

test('compartido: lo sembrado al arrancar pierde contra un dato real', () => {
  const ruta = path.join(carpetaTemporal(), 'compartido.json');
  const viejo = memoria(); viejo.update('koala.alarmas', [{ id: 'vieja' }]);
  const a = crearCompartido({ ruta, globalState: viejo, claves: ['koala.alarmas'] });
  assert.equal(a.todo().ts['koala.alarmas'], 1);
  const otro = a.aplicar({ datos: { 'koala.alarmas': [{ id: 'nueva' }] }, ts: { 'koala.alarmas': Date.now() } });
  assert.deepEqual(otro, ['koala.alarmas']);
  assert.deepEqual(a.get('koala.alarmas'), [{ id: 'nueva' }]);
  assert.deepEqual(viejo.get('koala.alarmas'), [{ id: 'nueva' }]); // también queda en el globalState
  // y algo más viejo que lo que ya tiene no entra
  a.aplicar({ datos: { 'koala.alarmas': [] }, ts: { 'koala.alarmas': 5 } });
  assert.deepEqual(a.get('koala.alarmas'), [{ id: 'nueva' }]);
  a.cerrar();
});

test('compartido: guardar lo mismo no cambia la fecha (no sube nada a la nube)', () => {
  const ruta = path.join(carpetaTemporal(), 'compartido.json');
  const guardadas = [];
  const a = crearCompartido({ ruta, globalState: memoria(), claves: ['koala.dia'], alGuardar: (k) => guardadas.push(k) });
  a.update('koala.dia', { agua: 2 });
  a.update('koala.dia', { agua: 2 });
  assert.deepEqual(guardadas, ['koala.dia']);
  a.cerrar();
});

test('líder: solo una ventana a la vez; la enfocada toma el lugar', () => {
  const ruta = path.join(carpetaTemporal(), 'lider.json');
  let enfocadaB = false;
  const a = crearLider({ ruta, id: 'A', enfocado: () => false });
  const b = crearLider({ ruta, id: 'B', enfocado: () => enfocadaB });
  assert.equal(a.esLider(), true);
  assert.equal(b.esLider(), false);
  enfocadaB = true; b.latido(); a.latido();
  assert.equal(b.esLider(), true);
  assert.equal(a.esLider(), false);
  b.cerrar(); a.latido(); // al cerrarse la líder, otra toma su lugar
  assert.equal(a.esLider(), true);
  a.cerrar();
});

// ---------- Antigravity: cuotas con `agy -p /usage --output-format json` ----------
const antigravity = require(path.join(raiz, 'antigravity.js'));
// Respuesta real de agy (nov. 2026), recortada.
const USO_AGY = JSON.stringify({
  conversation_id: '', status: 'SUCCESS', num_turns: 0,
  response: 'Gemini Models\tWeekly Limit Remaining\t74%\t2026-11-26T19:03:53Z\nGemini Models\tFive Hour Limit Remaining\t95%\t2026-11-20T22:15:30Z\n',
  command: { name: 'usage', data: { groups: [
    { name: 'Gemini Models', description: 'Models within this group: Gemini 4 Neon, Gemini 3.8 Flash', buckets: [
      { id: 'gemini-weekly', name: 'Weekly Limit Remaining', window: 'weekly', remaining_fraction: 0.7413000464439392, reset_time: '2026-11-26T19:03:53Z' },
      { id: 'gemini-5h', name: 'Five Hour Limit Remaining', window: '5h', remaining_fraction: 0.9545455574989319, reset_time: '2026-11-20T22:15:30Z' }] },
    { name: 'Gemini 4 Argon', description: 'For paid Pro plans, Argon quota is separate.', buckets: [
      { id: 'gemini-argon-wtu-weekly', name: 'Gemini 4 Argon Weekly Limit', window: 'weekly', remaining_fraction: 1, reset_time: '2026-11-26T19:15:33Z' }] },
  ] } },
});

test('antigravity: lee los grupos y límites de la respuesta de agy', () => {
  const { grupos } = antigravity.leerUso(USO_AGY);
  assert.equal(grupos.length, 2);
  assert.equal(grupos[0].nombre, 'Gemini Models');
  assert.equal(grupos[0].modelos, 'Gemini 4 Neon, Gemini 3.8 Flash');
  assert.deepEqual(grupos[0].limites.map((l) => [l.ventana, l.restantePct]), [['semana', 74], ['5h', 95]]);
  assert.equal(grupos[0].limites[1].reinicio, Date.parse('2026-11-20T22:15:30Z'));
  assert.equal(grupos[1].modelos, ''); // la descripción no es una lista de modelos
  assert.equal(grupos[1].limites[0].restantePct, 100);
});

test('antigravity: sin datos estructurados usa el texto con tabuladores', () => {
  const soloTexto = JSON.stringify({ status: 'SUCCESS', response: JSON.parse(USO_AGY).response });
  const { grupos } = antigravity.leerUso(soloTexto);
  assert.deepEqual(grupos.map((g) => g.limites.map((l) => [l.ventana, l.restantePct])), [[['semana', 74], ['5h', 95]]]);
  assert.deepEqual(antigravity.leerUso('').grupos, []);
  assert.deepEqual(antigravity.leerUso('Error: algo falló').grupos, []);
});

// ---------- Música (Windows) ----------
const musica = require(path.join(raiz, 'musica.js'));
test('música: lee lo que suena y lo que está en pausa', () => {
  assert.deepEqual(musica.leerSalida('{"title":"Cielito lindo","artist":"Mariachi Vargas","album":"","status":"Playing","app":"Spotify.exe"}'),
    { titulo: 'Cielito lindo', artista: 'Mariachi Vargas', app: 'Spotify', sonando: true });
  assert.equal(musica.leerSalida('{"title":"Video","artist":"","status":"Paused","app":"MSEdge"}').sonando, false);
  assert.equal(musica.leerSalida('null'), null);
  assert.equal(musica.leerSalida(''), null);
  assert.equal(musica.leerSalida('{"title":""}'), null);
});

test('antigravity: tokens por hora y por familia desde las conversaciones', () => {
  const gemini = carpetaTemporal();
  const dir = path.join(gemini, 'antigravity', 'brain', 'conv1', '.system_generated', 'logs', 'chunks', 'transcript');
  fs.mkdirSync(dir, { recursive: true });
  const hoy = new Date(); hoy.setHours(10, 30, 0, 0);
  const linea = (paso, modelo, entrada, salida) => JSON.stringify({ step_index: paso, type: 'PLANNER_RESPONSE', created_at: hoy.toISOString(), model: modelo, input_tokens: String(entrada), output_tokens: String(salida), content: 'no se lee' });
  fs.writeFileSync(path.join(dir, '00000000.jsonl'), [
    JSON.stringify({ step_index: 0, type: 'USER_INPUT', created_at: hoy.toISOString(), content: 'hola' }),
    linea(1, 'gemini-4-neon-high', 1000, 200),
    linea(2, 'claude-opus-5-5-medium', 500, 50),
  ].join('\n'));
  fs.writeFileSync(path.join(dir, '00000001.jsonl'), linea(1, 'gemini-4-neon-high', 1000, 200)); // repetida en otro trozo
  const uso = antigravity.crearUsoAntigravity({ dirGemini: gemini });
  uso.escanear();
  const m = uso.mapa(new Date().setHours(0, 0, 0, 0));
  assert.equal(m.gemini[6][10], 1200);
  assert.equal(m.claude[6][10], 550);
  assert.equal(m.gemini.flat().reduce((a, b) => a + b, 0), 1200); // la repetida no cuenta dos veces
  assert.equal(antigravity.familia('gpt-oss-120b-medium'), 'otro');
});

test('buscarAgy encuentra el agy que Antigravity deja en ~/.gemini/bin', () => {
  const path = require('path');
  const inicio = path.join('C:', 'Users', 'ana');
  const enGemini = path.join(inicio, '.gemini', 'bin', 'agy.exe');
  assert.equal(antigravity.buscarAgy({}, 'win32', inicio, (r) => r === enGemini), enGemini);
  const enLinux = path.join(inicio, '.gemini', 'bin', 'agy');
  assert.equal(antigravity.buscarAgy({}, 'linux', inicio, (r) => r === enLinux), enLinux);
  assert.equal(antigravity.buscarAgy({}, 'win32', inicio, () => false), 'agy');
  assert.equal(antigravity.buscarAgy({ AGY_BIN: 'x' }, 'win32', inicio, () => true), 'x');
});

test('compartido: las claves locales se comparten entre procesos pero no viajan a la nube', () => {
  const ruta = path.join(carpetaTemporal(), 'compartido.json');
  const guardadas = [];
  const a = crearCompartido({ ruta, globalState: memoria(), claves: ['koala.alarmas'], locales: ['koala.musica'], alGuardar: (k) => guardadas.push(k) });
  const b = crearCompartido({ ruta, globalState: memoria(), claves: ['koala.alarmas'], locales: ['koala.musica'] });
  a.update('koala.musica', { titulo: 'X', ts: 1 });
  a.update('koala.alarmas', [{ id: 1 }]);
  b.revisar();
  assert.deepEqual(b.get('koala.musica'), { titulo: 'X', ts: 1 }); // llega a la otra ventana
  assert.deepEqual(guardadas, ['koala.alarmas']); // la música no dispara la subida a la nube
  assert.equal('koala.musica' in a.todo().datos, false); // ni va en lo que se sube
  a.aplicar({ datos: { 'koala.musica': { titulo: 'de otra PC' } }, ts: { 'koala.musica': Date.now() } });
  assert.equal(a.get('koala.musica').titulo, 'X'); // ni se acepta de la nube
  a.cerrar(); b.cerrar();
});

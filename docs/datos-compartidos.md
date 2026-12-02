# Datos compartidos del koala

Contrato para cualquier programa que muestre o use el koala en esta computadora: la extensión de VS Code (también
instalada en Antigravity), el monitor de celular ([monitor_cel](https://github.com/JJAS-029/monitor_cel)), Pulso
([pulso](https://github.com/JJAS-029/pulso)) o uno nuevo. Si un programa respeta esto, todos ven el mismo koala, con
los mismos datos, y **ningún dato se consulta dos veces**.

Estado: koala_monitor 1.13.3 (diciembre 2026). Si cambias un formato aquí, cámbialo en todos los programas.

## Regla principal

> Antes de consultar algo de fuera (Anthropic, `agy`, Open-Meteo, tus servicios, la música de Windows), revisa
> `compartido.json`. Si alguien guardó ese dato hace poco, úsalo. Si no, consulta y guarda el resultado, con su hora,
> en el mismo formato, para los demás.

## Archivos

Todos viven en la carpeta de Claude del usuario (`~/.claude`, en Windows `C:\Users\<usuario>\.claude`).

| Archivo | Quién escribe | Para qué |
|---|---|---|
| `koala/compartido.json` | todos, con `compartido.js` | estado del koala y datos compartidos (abajo) |
| `koala/lider.json` | todos, con `crearLider()` | quién es el «líder»: el único que hace lo que no debe repetirse |
| `koala-estado.json` | hook de Claude Code (`koala-hook.py`) | si Claude trabaja, terminó o te necesita |
| `koala-estado-antigravity.json` | hook de Antigravity (`koala-hook.py --antigravity` o el de monitor_cel) | lo mismo para el agente de Antigravity |
| `koala-uso.json` | status line de Claude Code (`koala-statusline.py`) | % de sesión y semana; **solo vale si tiene menos de 5 h** |

### `compartido.json`
```json
{ "version": 1, "datos": { "<clave>": <valor> }, "ts": { "<clave>": <ms epoch del último cambio> } }
```
- Por clave gana la fecha más reciente. Antes de escribir se vuelve a leer y se mezcla (otro proceso pudo escribir).
- Se escribe en un archivo temporal y se renombra (nadie lee un archivo a medias).
- **No reimplementes esto:** copia `compartido.js` de koala_monitor tal cual (Node, sin dependencias). Da
  `get(clave)`, `update(clave, valor)`, `todo()`, `aplicar()` y avisa con `alCambiar(claves)` cuando otro proceso
  cambia algo (vigila el archivo cada segundo).
- Nunca guardes tokens ni contraseñas aquí.

### `lider.json`
`{ "id": "<proceso>", "t": <ms del último latido> }`. Latido cada 3 s; si pasan 12 s sin latido, otro toma el lugar.
La ventana de VS Code **enfocada** se vuelve líder. Los servidores (monitor de celular, Pulso) usan
`crearLider({ enfocado: () => false })`: solo son líderes cuando no hay ninguna ventana de VS Code viva.

Solo el líder: avanza el pomodoro, suena alarmas, saluda y da logros, gasta energía con el tiempo (tick), festeja los
commits que detecta por su cuenta, consulta a Anthropic y a `agy`, y sincroniza con GitHub.

### `koala-estado.json` / `koala-estado-antigravity.json`
```json
{ "estado": "trabajando" | "descanso" | "necesita", "ts": <ms>, "inicio": <ms inicio del turno>,
  "duracion": <ms, solo en descanso>, "mensaje": "<qué pide, solo en necesita>", "fuente": "antigravity" }
```
Un turno vale 15 min como máximo sin noticias (después se considera terminado). El de Claude **no** lleva `fuente`; si
lo lleva (`"antigravity"`), es una copia vieja y se ignora.

## Claves de `compartido.json`

Se suben al Gist de GitHub del usuario (si activó la sincronización) todas menos las **locales**.

| Clave | Valor | Escribe | Lo toman los demás si… |
|---|---|---|---|
| `koala.estado` | `{ necesidades: { saciedad, animo, energia } (0–100), durmiendo, ts }` | el líder en cada tick; cualquiera en una acción (comer, jugar, dormir…) | siempre |
| `koala.usoApi` | `{ uso: { five_hour: { pct, resets_at (s) }, seven_day: {…}, extras: [{ nombre, pct, reinicio (ms) }], actualizado (s) }, error, ultima (ms) }` | el líder (API de Anthropic) | `ultima` tiene menos de 11 min |
| `koala.antigravity` | `{ estado: "ok" \| "sin_agy" \| "sin_sesion" \| "error", grupos: [{ nombre, modelos, limites: [{ id, nombre, ventana: "5h" \| "semana", restantePct, reinicio (ms) }] }], actualizado (ms), error }` | el líder (`agy -p /usage --output-format json`) | `actualizado` tiene menos de 6 min |
| `koala.clima` *(local)* | `{ ciudad, clima: { nombre, temp, tipo, codigo, ts }, ts }` | quien consulte Open-Meteo | misma `ciudad` y `ts` de menos de 14 min |
| `koala.servicios` *(local)* | `{ firma: JSON de las URLs, lista: [{ nombre, url, ok, ms, detalle }], ts }` | quien los revise | misma `firma` y `ts` de menos de 55 s (los avisos de caída los da solo quien revisó) |
| `koala.musica` *(local)* | `{ musica: { titulo, artista, album, app, sonando } \| null, ts }` | quien lea el control multimedia de Windows | `ts` de menos de 9 s (quien la lee seguido: 3.5 s) |
| `koala.pomodoro` | `{ fase: null \| "enfoque" \| "descanso" \| "descansoLargo", fin (ms), total, pausa (ms restantes o null), ciclo, hoy, fecha }` | quien inicia, pausa o detiene; el líder avanza la fase | siempre |
| `koala.alarmas` | `[{ id, hora "HH:MM", mensaje, repeticion: "una" \| "diaria" \| "laborables" \| [días], activa, ultimaVez, fecha? }]` | quien las edita; el líder marca `ultimaVez` al sonar | siempre |
| `koala.dia`, `koala.logros`, `koala.contadores`, `koala.ultimoError` | rutina del día, logros desbloqueados, contadores (commits, pushes…) | el líder | siempre |
| `koala.ajustes` | ajustes del usuario (`clima.ciudad`, `servicios`, `usoDesdeAnthropic`, …) | quien los cambie | siempre |
| `koala.carruseles`, `koala.lugarClima`, `koala.monitorAceptado` | panel de VS Code, ciudad elegida, ya aceptó el monitor | VS Code | siempre |

## Reglas de cálculo (iguales en todos)

- **Energía** = promedio de lo que queda de la sesión de 5 h de Claude (`100 − usoApi.five_hour.pct`, o 100 si
  `resets_at` ya pasó) y del límite de 5 h del grupo de Gemini en `koala.antigravity` (si no hay grupo de Gemini, el
  promedio de todos sus límites). Si no hay ninguno de los dos, la energía es la del tamagotchi.
- **Ánimo** en cada tick del líder: si la energía es ≥ 65, sube un 35 % de la distancia hacia ella; si es ≤ 35, baja
  un 35 % hacia `max(15, energía)`.
- **Commit**: +30 de saciedad, +10 de ánimo y se despierta. Lo festeja solo el líder (o el proceso donde se hizo).
- Solo el líder guarda `koala.estado` en el tick: si dos lo guardan con cálculos distintos, la energía brinca.

## Cómo se muestra (para que todos se vean igual)

- **Cuotas como lo que queda**: «62 % libre», barra que crece con lo que queda, color por lo usado (ámbar ≥ 75 %
  usado, rojo ≥ 90 %), «⚠» con 25 % o menos, y «Se renueva 16:40» / «Se renueva jue 26 19:39».
- **Color por modelo** (validado para daltonismo): Claude (y GPT) azul `#2a78d6` / `#3987e5` en tema oscuro; Gemini
  naranja `#eb6834` / `#d95926`.
- **Estados del koala**: trabajando (Claude, Antigravity o los dos), te necesita (mano levantada con «?»), terminó un
  turno largo («¡Claude terminó! (3 min)», «¡Antigravity terminó!…»), descansando, dormido, siesta, en el eucalipto
  (tras 2 h seguidas), con audífonos si suena música. Los textos y su traducción al inglés están en
  `l10n/en.json` de koala_monitor; reúsalos.
- Las animaciones viven en `media/koala.js` de koala_monitor (monitor_cel usa una copia idéntica): si un programa
  nuevo dibuja al koala, que copie ese archivo en vez de redibujarlo.

## Lo que no hay que hacer

- Consultar Anthropic, `agy`, el clima, los servicios o la música sin revisar antes `compartido.json`.
- Escribir `koala-estado.json` desde algo que no sea un turno de Claude (es de Claude; Antigravity tiene el suyo).
- Guardar `koala.estado` en cada tick sin ser el líder.
- Inventar claves o cambiar formatos sin actualizar este documento y todos los programas.
- Poner tokens, credenciales o contenido de conversaciones en `compartido.json`.

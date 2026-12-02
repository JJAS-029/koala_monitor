# Registro de cambios

## 1.13.3
- **Nadie repite consultas**: el clima, los servicios vigilados, la música y las cuotas de Antigravity se guardan en
  `compartido.json` con su hora; antes de consultar, cada ventana (de VS Code o Antigravity) y el monitor de celular
  revisan si alguien ya lo hizo hace poco y toman ese dato. Los avisos de «servicio caído» ya no salen repetidos. La
  música, los servicios y el clima son de este equipo: se comparten entre procesos pero no se suben al Gist.
- Si el uso de Anthropic compartido tiene más de 11 min (la ventana líder corre una versión anterior o dejó de
  consultar), la ventana pregunta por su cuenta, para que nadie se quede sin lecturas.
- El monitor de celular ya no consulta a Anthropic si VS Code lo está haciendo: toma el mismo dato de
  `compartido.json` (una sola consulta en vez de varias con el mismo token).
- `pintarProbeta()` acepta `data-libre` en el número para mostrar lo que queda en vez de lo usado (lo usará el
  monitor de celular en su tarjeta de cuotas; en VS Code no cambia nada).

## 1.13.2
- Arreglo: con varias ventanas abiertas, el koala dejaba de recibir el uso de Claude mientras trabajabas. Cada ventana
  (y el monitor de celular) le preguntaba a Anthropic con el mismo token; Anthropic contestaba «demasiadas consultas»
  y esa ventana se quedaba sin dato y caía a la status line vieja, que tomaba como «reiniciada» (Claude al 100 %
  libre, energía en 100). Ahora solo la ventana líder consulta y comparte el dato con las demás.
- La status line con más de 5 h ya no se usa para la sesión de 5 h.
- Nuevo registro en *Ver → Salida → Koala científico* con las consultas a Anthropic y los errores de agy.

## 1.13.1
- Arreglo: las cuotas de Antigravity no aparecían cuando `agy` está donde lo deja Antigravity (`~/.gemini/bin`,
  fuera del PATH). Ahora el koala también lo busca ahí.

## 1.13.0
Para que el koala se comporte igual en VS Code y en el monitor de celular (comparten su estado):
- **Energía ligada a tus cuotas de IA**: el promedio de lo que queda de la sesión de 5 h de Claude y del límite de 5 h
  de Gemini en Antigravity, con la misma fórmula del celular; el ánimo la acompaña (sube con margen, baja cuando
  escasea). Antes cada uno calculaba distinto y la energía brincaba si los dos estaban abiertos.
- **Come con cada commit**: +30 de saciedad y +10 de ánimo, y se despierta si dormía (antes solo +8 de ánimo).
- El texto de la energía cabe en un renglón («⚡ se recarga 16:20»); el detalle va al pasar el mouse.
- El texto del koala cambia al instante cuando empieza o termina Claude o Antigravity.

## Documentación (nov. 2026)
- Capturas del README actualizadas: animaciones (ahora 9, con el eucalipto, la ofrenda, la piñata y los audífonos) y
  tarjetas del panel (Mascota, Cuotas de IA, Uso por hora y Sistema), con datos de demostración.
  Nuevo `pruebas/capturas-panel.js` para rehacerlas.
- Invitación a nuestros podcasts: CiencIA y CiencIAficción.

## 1.12.0
- **Cuotas de todos los modelos en una tarjeta**, al estilo del monitor de celular: un bloque por servicio (Claude Code
  y Antigravity) y un renglón por límite con barra ondulada a lo ancho, cuánto queda y cuándo se renueva. El color
  sigue al modelo como en el mapa de calor (Claude y GPT azul, Gemini naranja); con 25 % o menos el número lleva ⚠.
  La tarjeta *Antigravity · Cuotas* usa el mismo diseño y además lista los modelos de cada grupo.

## 1.11.0
- **Toques de Material 3 Expressive** (idea del monitor de celular), con los colores del tema de VS Code: barras
  onduladas con indicador de fin (las de ánimo, energía, agua y pomodoro se mueven; con «reducir movimiento» se quedan
  quietas), cifras en recuadros de color suave, botones y etiquetas en píldora, tarjetas más redondeadas y un pequeño
  rebote al presionar.

## 1.10.0
- **Mapa de calor de Claude y Gemini**: la tarjeta *Uso de IA por hora (7 días)* suma también los tokens de las
  conversaciones de Antigravity. Claude (Claude Code y los modelos Claude dentro de Antigravity) va en azul y Gemini en
  naranja; en las horas en que usaste los dos, la celda se parte en dos franjas según cuánto fue de cada uno. Al
  pasar el mouse dice cuántos tokens de cada uno. Colores validados para daltonismo, con tonos para tema claro y oscuro.

## 1.9.0
Ideas traídas del monitor de celular (monitor_cel):
- **Claude y Antigravity por separado**: el koala lee `~/.claude/koala-estado-antigravity.json` (hook de agy) aparte
  del de Claude: «Antigravity está trabajando», «Claude y Antigravity están trabajando» y «¡Antigravity terminó!».
  Ignora la copia que versiones viejas del hook de monitor_cel dejaban en el archivo de Claude.
- **Conectar con el agente de Antigravity**: comando (y botón en la tarjeta) que agrega los hooks de agy a
  `~/.gemini/config/hooks.json`, con respaldo y respetando los demás. Usa el mismo `koala-hook.py` (modo
  `--antigravity`), así que no necesita node ni la carpeta de monitor_cel.
- **Tarjeta «Cuotas de IA»**: Claude Code y Antigravity juntos, cuánto queda de cada límite y cuándo se renueva.
- **Música** (Windows): si suena algo (Spotify, YouTube…), el koala se pone audífonos, mueve la cabeza y dice la
  canción. Se lee con el control multimedia del sistema solo con el panel a la vista (`koalaCientifico.musica`).

## 1.8.0
- **Cuotas de Antigravity**: tarjeta *Antigravity · Cuotas* (en Consumo) con el límite de 5 h y el semanal de cada
  grupo de modelos (Gemini, Claude y GPT, Argon), cuánto queda y cuándo se renueva. Sale del CLI oficial `agy`
  (`agy -p /usage --output-format json`, comando local que no gasta tokens), que se busca también en
  `%LOCALAPPDATA%gyin` aunque no esté en el PATH. Botón ↻, comando *consultar cuotas de Antigravity* y alerta
  cuando a un límite le queda poco. Solo la ventana líder consulta (cada `koalaCientifico.antigravity.minutos`) y las
  demás ventanas, editores y el monitor de celular reciben el dato por el estado compartido.
- `pruebas/ensayo-activacion.js`: activa la extensión con un contexto como el de VS Code real y dos editores
  simulados (estado compartido, ajustes, líder, Antigravity y el monitor que se configura solo).

## 1.7.1
- Arreglo: la 1.7.0 no arrancaba en VS Code («'get' on proxy: property 'globalState' is a read-only…»); el
  contexto compartido ya no usa un Proxy. La vista previa simula el contexto real para que no se repita.

## 1.7.0
- **Un solo koala en todas tus ventanas y editores**: las ventanas de VS Code, Antigravity, Cursor… de la misma
  computadora comparten al instante ánimo, sueño, pomodoro, alarmas, logros, rutina del día, carruseles, ciudad del
  clima y ajustes (archivo `~/.claude/koala/compartido.json`). Una sola ventana, la que tiene el foco, avanza el
  pomodoro, suena las alarmas y saluda, para que nada se repita.
- **Sincronizar con tu cuenta de GitHub** (opcional, comando o tarjeta *Sincronización*): el mismo estado viaja en un
  Gist privado de tu cuenta, para tener el mismo koala en otras computadoras, servidores por SSH y editores. Usa el
  inicio de sesión de GitHub del editor; no sube conversaciones ni consumo.
- **El monitor se configura solo**: una vez que lo aceptas, en cada servidor SSH o computadora nueva se configura sin
  preguntar (`koalaCientifico.configurarMonitorSolo`, que viaja en tus ajustes de usuario).
- Arreglo: con VS Code en inglés, aceptar *Configure* en el ofrecimiento inicial no configuraba nada.

## 1.6.0
- **Siesta en el eucalipto**: tras `koalaCientifico.minutosParaTreparse` (120) minutos de actividad seguida, el koala
  riega una semilla, crece un eucalipto, se trepa y se duerme en la rama. Baja cuando tomas un descanso de 10 min.
- **Ofrenda de Día de Muertos** (28 oct.–2 nov.): tres niveles con arco de cempasúchil, velas, pan de muerto,
  calaverita de azúcar, copal y una foto del disquete. El koala la visita y recita calaveritas; caen pétalos.
- **Árbol de Navidad desde el 1 de diciembre** (antes la temporada empezaba el 12): foquitos que cambian de color,
  estrella, regalos y esferas que el koala va colgando. En las **posadas** (16–24 dic.) rompe una piñata de siete
  picos con los ojos vendados.

## 1.5.0
- **Carruseles en lugar de pestañas**: el panel muestra varios carruseles y cada uno enseña la tarjeta que elijas
  (mascota, alarmas, pomodoro, límites, costo, huella, git, clima, servicios… 21 en total). Flechas, deslizar o
  lista para saltar; elegir una tarjeta visible la intercambia; agregar, quitar y restablecer. Se guarda y viaja
  con Settings Sync.
- Tocar una alerta lleva su tarjeta a la vista; las tarjetas con alerta tienen un punto rojo.

## 1.4.1
- Visitantes redibujados y más grandes: el **ajolote** ahora tiene cabeza ancha, sonrisa, tres branquias
  plumosas, cola con aleta y patitas (antes parecía un puerquito con cuernos); el **panda** tiene cuerpo
  completo y el **tlacuache** más detalle. Caminan moviendo las patas y el negro ya se ve en el tema oscuro.
- Nuevo comando **Invitar a un visitante**: eliges panda, ajolote, tlacuache o al azar y llega en ese momento.

## 1.4.0
- **English**: the whole extension (panel, koala bubbles, notifications, commands and settings) is available
  in English. It follows VS Code's display language, or force it with `koalaCientifico.idioma` (auto/es/en).
- Todo el texto visible sale de `t()`/`T()` con el diccionario `l10n/en.json`; los títulos de comandos y
  ajustes, de `package.nls.json`.
- Código interno partido en módulos (vista, consumo, anthropic, pomodoro, configurar, alarmas, rutina) con
  pruebas de su lógica (`npm test`).

## 1.3.0
- **Alarmas**: a la hora que quieras, con mensaje y repetición (una vez, diaria, lunes a viernes o días
  elegidos). El koala saca un despertador que suena y llega una notificación con *Posponer 5 min*. Si VS Code
  estaba cerrado, avisa al abrir (hasta 60 min tarde). Se crean en la pestaña Mascota o con los comandos
  *nueva alarma* / *ver alarmas*; viajan con Settings Sync.
- Pruebas automáticas de la lógica con `node --test pruebas/*.test.js`.

## 1.2.1
- Corrige el clima con la ciudad escrita completa ("Toluca de Lerdo, Estado de México, México"): se busca por
  el nombre y la región elige entre homónimos.
- Si falla la red, reintenta al minuto y conserva el último dato bueno (antes se quedaba 15 min sin clima).

## 1.2.0
- El termómetro junto a la ventana muestra la **temperatura de afuera** (la del CPU queda en la pestaña Sistema).
- Nuevo comando y botón **Elegir ciudad del clima**: escribes el nombre y escoges de una lista (distingue
  ciudades con el mismo nombre). El koala no detecta tu ubicación por su cuenta.

## 1.1.0
- **Ventana del laboratorio** con el cielo según la hora (amanecer, día, atardecer, noche con luna y
  estrellas) y el **clima real** de tu ciudad (Open-Meteo, opcional): nubes, lluvia, tormenta, nieve, niebla.
- **Termómetro** con la temperatura del CPU del servidor (alerta a 85 °C).
- **Rutina del día**: buenos días con café y resumen, hora de la comida (torta), pausas activas tras
  90 min seguidos y despedida con el resumen del día.
- **Agua**: botón 💧 y meta diaria.
- **Estante** con un matraz por cada pomodoro del día.
- **Logros** (14) en una vitrina de la pestaña Hoy; viajan con Settings Sync.
- **Ánimo del código**: contento con días sin errores, nervioso con muchos cambios sin commit.
- **Clima en el koala**: paraguas con lluvia, abanico con calor, bufanda con frío.
- **Visitantes**: un panda, un ajolote o un tlacuache pasan por el piso o por la ventana a saludar.
- **Sonidos** opcionales (desactivados por omisión).

## 1.0.0 — primera versión pública
- Lista para la tienda: icono, licencia MIT, capturas y aviso de privacidad.

## 0.9.0
- Fechas festivas: marmota y Candelaria (tamales), Nación Pluricultural, Reyes (rosca), San Valentín,
  Pi, primavera, Día del Niño, Día de las Madres, Día del Programador, año nuevo y tu cumpleaños.

## 0.8.0
- Portable: detecta Python (`python3`, `python`, `py`), rutas válidas en Windows, llavero de macOS,
  ofrece configurarse en una computadora nueva y sincroniza el estado del koala con Settings Sync.

## 0.7.0
- Escoba (errores en cero), extintor (servicio caído), medallas por racha de commits, reloj de arena
  antes del corte, ropa según la hora, siesta por inactividad, arrastrar al koala y la comida.

## 0.6.0
- Avisos de Claude: te necesita (mano levantada) y turno largo terminado; reacciones a pruebas y
  builds de la terminal; Día de Muertos.

## 0.5.0
- Festejos de git: confeti con cada commit y cohete con cada push.

## 0.4.0
- Dato directo de Anthropic (opcional), costo equivalente en la API y huella estimada (energía y agua).

## 0.3.0
- Mini monitor en pestañas: consumo, hoy (proyectos, modelos, herramientas, git, errores, mapa de calor)
  y sistema (CPU, memoria, disco y servicios), con alertas.

## 0.2.0
- Energía ligada a la sesión de 5 h y pomodoro con experimentos de laboratorio.

## 0.1.0
- Koala de laboratorio: tamagotchi, trabajo con laptop y monitor de sesión y semana de Claude Code.

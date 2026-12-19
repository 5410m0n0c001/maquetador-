# Virtual Planner (maquetador universal PEG) — criterios de negocio

App web (vanilla JS, Three.js, SVG) de Primavera Events Group. `main` se publica en
https://5410m0n0c001.github.io/maquetador-/ · datos en Supabase `fwqvkyeydykzleqowgqb`, tabla `maquetador_eventos`
(historial automático en `maquetador_eventos_versiones`). Al cambiar un .js, sube su `?v=` en `index.html`.

Estos criterios los definió la dirección de PEG. Valen para eventos pasados y futuros: si cambias lógica,
respétalos; si un evento no los cumple, avisa antes de corregirlo.

## Eventos y guardado
- EL CONTRATO MANDA: horarios (montaje, inicio, cierre, bandas, shows, cabinas) y lo que pone PEG salen del contrato firmado. Antes de capturar un documento del cliente o de preguntarle algo, se revisa el contrato. Si el cliente pide otro horario, se deja el del contrato y la petición queda como pendiente del planner (el cambio va por escrito). Lo que el contrato no incluye lo pone el cliente y no va en la requisición (p. ej. loza y cubiertos si no hay alimentos).
- Mesa principal armada con mesas de banquete juntas: campo `tablones` (cuántas mesas) e `inventario.mesa`; se cuentan dentro de las mesas contratadas.
- Ningún evento se crea sin fecha (`pedirFechaEvento` en brief.js).
- Un plano no se puede perder: quitar 5+ elementos (o 5+ invitados, salvo el anfitrión en "Asignar invitados", que solo confirma), cambiarlo por otra plantilla/terreno o vaciarlo
  con "Reiniciar" pide la CONTRASEÑA DE PLANNER (`pedirClavePlanner`); sin ella no se guarda y el plano regresa a como
  estaba guardado. La base de datos (trigger `maquetador_guardar_version`) también rechaza un borrado masivo sin la marca
  `_autorizaBorrado` (que la app manda solo tras la contraseña y que nunca se guarda). Los eventos no se pueden borrar
  desde la app (sin política DELETE) y todo cambio grande deja copia en `maquetador_eventos_versiones`:
  cada cambio de datos (brief, minuto, staff, proveedores, contraseñas, montaje) y de invitados/numeración/sillas deja copia
  al momento; mover elementos del plano, como máximo una cada 10 min.
- Respaldo diario fuera de Supabase: tarea de Windows "Virtual Planner - Respaldo diario" (23:30) corre
  `OneDrive/Virtual Planner/herramientas/respaldo_diario.mjs`: todos los eventos en JSON (`Respaldos/AAAA-MM-DD`, 60 días)
  y PDF de contingencia de los eventos de los próximos 7 días (`Contingencia/`; sin la contraseña de anfitriones).
- Al ir al inicio / crear otro evento / maquetar un salón, el evento abierto se suelta (`soltarEvento`):
  nunca guardar una plantilla encima de otro evento.
- Si un plano exportado (JSON) viene de una pestaña vieja, fusiona: posiciones del archivo + invitados,
  numeración y sillas de la base. Nunca sobrescribas invitados con listas vacías.

## Mesas, lugares e invitados
- Lugares del banquete (mesas + mesa principal) = invitados. La mesa principal cuenta dentro de los invitados.
- Se maqueta y se calcula TODO para los invitados contratados del brief (p. ej. 200 lugares), estén o no confirmados; que falte la lista no es pendiente.
- Con lista de invitados, cada mesa lleva tantas sillas como personas.
- Numeración: la mesa principal es "Mesa principal" (mesaNum 0); las de invitados van de 1 en adelante,
  como las numere el cliente en su croquis.
- Un invitado puede estar en dos mesas si es la misma familia repartida (confirmarlo, no borrarlo).
- Mesas de 8 a 12 personas. Cóctel (salas lounge, periqueras) no cuenta para el banquete.

## Requisición (calculo-requisicion.js)
- Cada mesa lleva arreglo floral BAJO o ALTO, nunca ambos. Por lo regular la mayoría bajo y unas cuantas alto;
  el alto lleva su estructura ("Base metálica alta (centro de mesa)").
- Barras: la fija del venue se nombra "Barra fija…" y no se cuenta como montable; cada montable lleva barra montable,
  mesa tablón y bambalina. Kits de barra (exprimidor, cuchillo, pica hielo, pinzas, tarja): 1 por barra (fija o montable).
- Back en el plano → su estructura es una portería metálica (elegir dorada o negra). En 3D: portería de 2.6 m,
  cortinas plisadas (`cortinaColor`) y guirnalda de globos con la PALETA DE LA DECORACIÓN del evento (brief
  `paleta`/`paletas`, o si no hay, colores de caminos, servilletas y manteles); `globosColores` solo para forzar otros.
- Sombrillas: NO una por periquera; solo las periqueras marcadas "con sombrilla" en el plano (las del vale), alternadas; cada sombrilla lleva su base ("Base para sombrilla", se ve en 2D y 3D). Periquera rectangular: `forma: "rectangular"` (w × h). Pendiente: cuántas de madera y cuántas de metal si no tienen modelo.
- Mesa campirana cuadrada (≥1.5 m por lado, p. ej. 1.6×1.6) = 2 mesas rectangulares de madera juntas (o su campo `tablones`);
  caminos: 1 por mesa rectangular/tablón (10 campiranas + principal = 21 caminos).
- Cubiertos: el servicio siempre lleva cuchara, tenedor y cuchillo por invitado; si hay postre (en el menú o pastel en el minuto) se agregan plato de postre y cucharita.
- Mesa principal sobre templete de madera: piezas en `templetePiezas` de la mesa principal; si no, "Falta definir" las pide (no se inventa). `sinTemplete: true` en la mesa principal = no lleva templete (no se pide ni queda pendiente).
- Barra: 1 tapete de bar cuadrado y 1 largo por barra (fija o montable), además del kit.
- Jarras de plástico con tapa: cuántas se envían es pendiente (`brief.jarras`); no se supone 1 por mesa (son multifuncionales, de barra).
- La requisición es solo un SUGERIDO; el VALE DE SALIDA es lo que se surte y el PLANO refleja lo que debe haber. En la app ya no se habla de "requisición vs plano": se muestran "Sobrante" o "Faltante" entre el vale de salida y el plano (ficha, ventana del vale y revisión del evento). Con el vale ya surtido la app no habla de "requisición": el botón y la ventana se llaman "Vale de salida" y "Sugerir desde el plano" solo aparece con el vale vacío. En la ficha, "Mesas y lugares" usa el nombre de cada mesa del plano (periquera rectangular/redonda/con sombrilla, recepción) y "Fotografía y video" dice el proveedor aunque no venga en el paquete.
- A estas alturas el plano debe concordar con el VALE más que con la requisición: "Requisición vs plano" solo avisa cuando en el vale FALTAN piezas (lo que sobra no es incongruencia); lo que no está en el vale se deja como renglón "REVISAR" y lo que está en otro lado se anota (p. ej. "Ya están en locación").
- Staff: con los meseros sugeridos cubiertos se muestra "N asignados"; el "Brief con el equipo" de Coordinación solo cuenta a partir de que inicia el evento. El aviso "Reporte c/2h" también: solo a partir de la hora de inicio del evento y 2 h después del inicio o del último reporte.
- El VALE DE SALIDA es lo contado físicamente: lo que ya trae (tazas, endulzante, vitroleros, jarras, bolsas de basura, refrescos y mezcladores, kit de fiesta, cafeteras, bases altas…) ya no sale en "Falta definir" (`enVale` en calculo-requisicion.js), y el plano se cuadra con el vale. Lo que sobra se marca en la nota del vale ("sobran N"); no importa mientras alcance para los invitados.
- Lo que está repartido entre bodega y locación (p. ej. sillas Tiffany, bancas lounge) va en el vale con renglones "— sale de bodega" y "— ya en locación" con cantidad en blanco para escribirla; el vale impreso trae 5 renglones en blanco "Agregado al final (no venía en el vale)".
- Responsables del vale: quien SURTE reúne lo del vale en bodega; quien CARGA (`carga`) lo sube a la camioneta con el chofer y ambos se aseguran de que todo lo surtido vaya; el chofer entrega de vuelta a bodega; el campo `entregaVuelta` solo dice si regresa solo o con quién (no se prellena con coordinador/capitán).
- `brief.garrafones`, `brief.hielo`, `brief.fruta`: lo que dijo el planner (p. ej. "llegan directo con proveedor externo", "no se manda"); con eso dejan de preguntarse (hielo sigue pidiendo cuántas bolsas si no trae número). Si el brief menciona barras de hielo varias veces, manda la cantidad más alta.
- Letras gigantes con `proveeOtro` (p. ej. Cataleya) no van en la requisición ni piden focos.
- Vitroleros: `brief.vitroleros` (cantidad fija, elegir cristal pequeño o plástico grande) o uno por sabor de agua.
- Por mesero: 1 descanso (madera o metálico), 1 charola de bar y 1 de grasa.
- Números de mesa: la "Base metálica para numeración" solo se pide con los números ACRÍLICOS ya elegidos; los de madera van solos y, sin modelo elegido, no se supone base.
- Letras gigantes del plano llevan su texto (campo `letras`, p. ej. "M&E"); en bodega solo hay E, L, O, V y XV.
  `letrasPorConfirmar` = aún no se sabe si van (queda en "Falta definir"); `letrasSinFocos` = van sin focos (no se piden focos ni extensiones). Si el vale ya trae focos o extensiones, "Falta definir" solo pregunta lo que falta.
- Alfombra roja y chisperos salen del plano. Si un proveedor tiene servicio "Chisperos", "Falta definir" solo pregunta momento y quién los detona.
- Lo que provee alguien más (campo `proveeOtro` del elemento, p. ej. 2 salas lounge del venue) sale en el plano pero NO en la requisición.
- Café (en el menú o tornafiesta): `brief.cafeteras` cafeteras; tazas, azúcar, crema y cucharitas quedan en "Falta definir".
- Periqueras con modelo elegido (`inventario.mesa`) ya no piden madera/metal; chisperos con su momento en el minuto solo piden quién los detona.
- "Cabina inflable" (servicio de fotos) solo se detecta con "cabina inflable" o "inflable de fotos": botargas o vaquitas inflables no la piden en el plano.
- Carretilla de elotes (`cart_elotes`): estación de snacks del plano; no hay en bodega, no va en la requisición.
- Toro mecánico (`mechanical_bull`): elemento de entretenimiento (5×5 m, colchón inflable en 2D y 3D); no hay en bodega, no va en la requisición.
- Mesa de fotógrafos (`table_photographers`): la llevan los fotógrafos; solo va en el croquis (no cuenta lugares ni va en la requisición).
- Back: `porteria` del elemento ("negra" | "dorada") define la portería en requisición y 3D; sin ella queda "elegir uno".
- "Falta definir" (en la requisición y en la ficha) se recalcula al momento: menú, back, copas (sobre todo si hay brindis),
  bebidas y mezcladores, garrafones, hielo, fruta, limpieza, meseros, periqueras, chisperos, letras, pétalos y conos,
  kit de fiesta, fotos del montaje y pastel (quién lo provee y a qué hora llega).
- Pendientes del planner (`brief.pendientes_planner`, en "Seguimiento del planner", uno por renglón): salen como "Planner: …" en "Falta definir" y en la revisión del evento; se borran al resolverse. Campo interno: nunca lo ven anfitriones, invitados, meseros ni DJ, y no cuenta para detectar piezas de la requisición.
- Si la invitación digital y el PDF (check list/croquis) del evento no coinciden, manda el PDF; lo que falte corregir en la invitación se anota como pendiente del planner.
- Servicios de la ficha: lo nuevo del plano o del minuto (chisperos, pastel…) se agrega solo sin borrar lo ya capturado.
- Menú: si no hay menú registrado, "Falta definir" pide entrada, sopa o crema, plato fuerte y postre (de ahí salen loza y cubiertos).
- Si hay mesa principal y el plano no tiene back, "Falta definir" pregunta si habrá back detrás de ella.
- Servilletas: UNA por lugar. Con dos dobleces (p. ej. corbata negra y corazón rojo) se alternan con el mismo reparto que las copas
  (el 1er doblez con la copa 1); nunca dos en el mismo lugar. Corbata = franja que cruza el plato de lado a lado (no moño).
- Servilletas de colores que no están en inventario van como "Servilleta de tela <color>", UN RENGLÓN POR COLOR (roja, negra…) con su doblez en la nota.
- Cojín de silla: opción de la mesa (`sillaCojin`): Tiffany lleva 2 galletas por silla (asiento y respaldo); cross back y Boss, 1. El sillón de princesa no lleva funda.
- Plato base: uno, o dos alternados (`platoBase` y `platoBase2`), mitad y mitad con el mismo reparto que las copas.
- Vitroleros: uno por sabor de agua. Si falta un dato, se deja como pendiente ("Falta definir"), no se inventa.
- Artículos con opciones (miel o nogal, madera o metal…): se elige una o se REPARTEN las piezas entre las opciones
  ("O reparte las piezas" en la requisición; la plantilla impresa deja la cantidad de cada opción para escribirla).
- Recalcular no pisa lo que el planner eligió a mano (origen manual/kit); quita los "elegir uno" ya resueltos.

## Ficha técnica (PDF)
- Montaje: UN solo montaje para todas las mesas de invitados; lo que cambia entre mesas (centro alto/bajo, menú, tipo de mesa) se anota como variación con sus números de mesa. La mesa principal va aparte.
- Montaje complementario (`montaje.complementario`): se muestra en la sección Montaje de la ficha; el planner marca cada mesa en el inspector ("Montaje: Principal / Complementario"; al marcarla copia mesa, silla y plato base de otra mesa de ese montaje); mientras ninguna mesa tenga `mesaConfig.montaje = "complementario"`, "Falta definir" pide qué mesas lo llevan y cuántas piezas (mesas, sillas de cada modelo, platos base).
- QR del membrete: fácil de escanear (nivel L, margen blanco, ~100 px impreso). Si el evento tiene contraseña de invitados (rol `"cliente"`), el QR lleva solo la dirección de la app y debajo se escribe "Contraseña de invitados: …" (la contraseña identifica el evento); el minuto a minuto de la ficha explica a los invitados que escaneen el QR y entren con esa contraseña. La de anfitriones NUNCA se imprime (permite editar las mesas).
- Orden: datos → mesas y lugares → minuto a minuto → proveedores → montaje → menú + staff (en la misma hoja) → croquis →
  INVITADOS POR MESA (mesa principal primero) → requisición.
- Impresión: cada sección completa en su hoja (si no cabe en lo que queda, pasa entera a la siguiente con su título); solo invitados por mesa y vale de salida ocupan varias hojas. Hoja 1 = encabezado + información del evento (4 columnas) + mesas y lugares. Minuto a minuto y proveedores empiezan en hoja nueva, con letra más grande para llenarla. Montaje en una hoja (con sus notas); menú y staff comparten hoja. Los sobrantes y faltantes (vale vs plano) van al inicio de la sección del vale de salida. En el vale, el título de cada categoría no se queda solo al pie de la hoja.
- Croquis de la ficha con vistas: la vista "Salón" o "Recepción" (las mesas) siempre sale, además de Cóctel y Ceremonia/Áreas verdes; si es apaisada va a todo el ancho. Observaciones de más de 900 caracteres van a todo el ancho, después de Mesas y lugares.
- Impresión a PDF: junto a "Imprimir / Guardar PDF" (ficha, vale, staff, invitados, coordinador, bodega, lista A–Z) va el aviso de elegir «Guardar como PDF» y quitar «Encabezados y pies de página»: «Microsoft Print to PDF» no propone nombre (la ventana es about:blank) y, si el nombre escrito lleva punto, Windows no agrega .pdf y el archivo no abre. La ficha no pide la lista de invitados.
- El croquis va al PDF como IMAGEN (JPEG, `_croquisComoImagen`), no como SVG: con SVG (filtros, transparencias, hoja girada) la hoja sale en blanco en visores sencillos como WhatsApp.
- Minuto a minuto de la ficha: junto a cada hora (inicia y termina) va un recuadro en blanco para anotar a mano la hora real si hay desfase.
- Proveedor externo con hora de inicio que ya está escrito a mano en el minuto (misma hora y la actividad menciona su servicio, p. ej. "Entrada de chinelos" 10:00 PM): no se agregan sus renglones automáticos "Inicia:/Termina:" (`syncMinuto`); un solo registro por momento.
- Hora de término del minuto: la escrita en la actividad "(H:MM PM – H:MM PM)"; si no hay, se deduce (en gris).
- Planos con zonas (Rancho Los Potrillos): en la ficha técnica (los 3 en la misma hoja con `.vistas-3`) y en el minuto a minuto de todos los perfiles (pantalla e impresión) salen siempre 3 croquis en orden y con título: "Salón" (solo el salón, sin puente ni cóctel), "Cóctel" y "Áreas verdes" (abarcando los elementos de cada zona, sin estacionamiento ni calle; las demás vistas como "Alberca" no se agregan). Regla única compartida (`vistasCroquis` en rancho.js).

## Centro de Convenciones Presidente (plantilla "presidente" en templates.js)
- Jardín derecho real: 24.8 × 53.5 m (centro 57.8, 27.6) con el lago artificial a su medida real: 16.6 × 12.7 m, girado 90° (centro 61.2, 28.8). Ningún elemento del cóctel (periqueras, salas lounge) va sobre el agua: se acomodan debajo del lago. Al corregir un evento solo se ajusta el lago y lo que quede encima; no se copian elementos de otros planos.

## Jardín La Flor (laflor.js)
- Plantilla con el acomodo de los croquis de eventos anteriores en La Flor (OneDrive JARDINES/Jardin La FLor): barra y cocina techadas al poniente, DJ al norte, pista al centro, mesas a los lados, mesa principal al sur con pastel y regalos, baños al suroeste, cóctel y estacionamiento al sur. Medidas APROXIMADAS de la vista satelital (jardín ≈ 30 × 32 m); el repo jardin-la-flor-plano (16 × 20 m) no se usa para medidas. Pendiente confirmar en visita medidas, cascada, baños y barra.

## Rancho Los Potrillos (rancho.js)
- Salón abierto con arcos; palapa de concreto ABIERTA con arcos en los 4 lados, con 2 mesas metálicas
  rectangulares de 10 sillas metálicas al centro, una tras otra a lo largo, y una barrita en la esquina del puente
  y del camino a la entrada (noreste) (mobiliario del venue,
  no cuenta en lugares ni requisición).
- Cascada = canal de agua horizontal entre salón y palapa, bajo el puente; puente recto con medio arco.
- Alberca azul.
- Jardín de habitaciones: juegos infantiles del rancho (`rancho_playground`: columpio, resbaladilla, sube y baja), no van en requisición.
- Cóctel: SIEMPRE en el área de la alberca (salas lounge, periqueras, mariachi o saxofón del cóctel), salvo que el croquis, check list o contrato del evento diga expresamente otro lugar.
- Ceremonia en el jardín: del lado del salón, no al centro: en la orilla hay una hilera de árboles y enseguida va la ceremonia, a la altura del salón.

## Hoja del DJ
- Protocolo: ningún invitado pide canciones ni anuncios directo al DJ ni entra a su área; toda solicitud pasa por el coordinador, que la anota en el formato "Solicitudes para el DJ" (nombre, parentesco, mesa, petición); el DJ anota la hora en que se realizó. El aviso (`avisoPeticiones` en brief.js: música, dinámicas, anuncios, voceo por estacionamiento, correcciones…) sale junto al minuto a minuto en todos los perfiles, en la ficha y en los Markdown.
- Alfred (AR Producciones de Lux) no es solo el DJ: cuando el contrato incluye show, él provee también show man, «La Máscara», cabezones, botargas e inflables, además de audio, iluminación, templete, pantallas, pista LED, cabina 360° y Magazine Photo Booth. En proveedores va un renglón por servicio a su nombre.
- Etiquetas del plano 2D: borde de grosor fijo en pantalla y, si se enciman al alejar, se ocultan las de menor prioridad (`_resolverEtiquetas` en editor2d.js); en los croquis impresos nunca se ocultan.
- La cabina del DJ siempre mira a la pista (normal, LED o mármol) y, sin pista en el plano, al centro de las mesas; su pantalla va detrás del DJ y nunca entre él y la pista. La regla es una sola (`cabinaDJVolteada` en elements-db.js) para 2D y 3D; en el croquis el frente es el lado ancho con la franja rosa.
- Croquis del salón con la cabina marcada ("AQUÍ VA EL DJ", solo en la vista que contiene la cabina) + croquis adicionales en hoja aparte (en Rancho Los Potrillos: Cóctel y Áreas verdes) + minuto a minuto con sus momentos en rosa.

## Perfiles
- Admin: Alex (`PrimaveraMC`, privilegios más altos, acceso total a todos los perfiles y autorizaciones). Planner: Jessy y Richard (`PrimaveraVIP`, todo). Capitán: al entrar ve primero únicamente la lista de sus eventos asignados (Staff como Capitán o Coordinador, incluyendo variantes sin acento y nombre completo o primer nombre, p. ej. "Cristian Góngora" ↔ "Cristian" e "Isis" ↔ "Isis Uribe"); una vez que elige un evento, se le pregunta qué desea editar (Staff y mesas, Invitados por mesa, Brief, Plano, Coordinación o Requisición; sin información sensible ni creación/borrado masivo). Cada sesión muestra su foto de perfil (`assets/perfil-*.jpg`).
- Perfiles por acceso de evento (`data.accesos = [{ rol: "dj" | "anfitrion" | "cliente" | "mesero", nombre, clave }]`): LA CONTRASEÑA IDENTIFICA EL EVENTO, no la URL. Con un solo evento entra directo; con varios ve la lista cronológica de SOLO esos (como los capitanes):
  - **Anfitriones** (rol `"anfitrion"`, clave `base + AN`, p. ej. `XVMAN`): p. ej. las mamás o novios. Cuatro opciones: "Plano en 3D" (pantalla completa, con Todo/Salón/Cóctel/Áreas verdes), "Minuto a minuto" (arriba pendientes del anfitrión, luego croquis, invitados por mesa y minuto a minuto), "Asignar invitados" (módulo por mesa de banquete para capturar/editar sus invitados en `mesaConfig.invitados`, sincronizando sillas = personas al guardar, con control `updated_at`, sin vaciar mesas por accidente ni crear/borrar/mover nada del plano) y "Servicios y alimentos que traemos" (`data.aportaAnfitrion`). Si al guardar invitados quitan 5+ personas, solo se les pide CONFIRMAR (no la contraseña de planner): son sus propios nombres, el plano no cambia y el historial guarda copia.
  - **Lo que trae el anfitrión** (`data.aportaAnfitrion = { servicios: [{ _id, servicio, proveedor, telefono, llegada, hora, fin, notas, estado, nota, revisado, quitar }], alimentos: { tipo, descripcion, hora, fin, notas, estado, nota, revisado, quitar }, bebidas: { descripcion, notas, estado, nota, revisado, quitar }, insumos: [{ _id, insumo, cantidad, notas, estado, nota, revisado, quitar }], archivos: [{ nombre, url, path, kb, subido, revisado }], actualizado }`): el anfitrión captura **sugerencias** desde "Servicios y alimentos que traemos" (nunca invitados/`"cliente"`, meseros ni DJ), incluyendo subida de programa o menú en PDF/imagen (máx. 10 MB, bucket `maquetador-fotos` en `<eventId>/aporta/<ts>_<nombre>`). El anfitrión **nunca** modifica directamente el minuto a minuto, el plano ni la ficha: al guardar (`guardarAportaAnfitrion`), lee el evento actualizado, fusiona únicamente `data.aportaAnfitrion` sin tocar `layout` ni otros campos; todo elemento nuevo o editado queda en `estado: 'pendiente'` (datos viejos sin `estado` cuentan como `'pendiente'`); quitar un elemento ya aprobado crea solicitud de baja (`quitar: true`, `estado: 'pendiente'`, `"Quitar · en revisión"`).
  - Los PDF/imágenes que sube el anfitrión van al bucket público `maquetador-archivos` (PDF e imágenes, máx. 10 MB, ruta `<eventoId>/aporta/…`); `maquetador-fotos` sigue solo para fotos del montaje (imágenes de 1 MB).
    - **Aprobación del planner / capitán asignado** (`abrirRevisionAporta` en `brief.js`, accesible desde el aviso destacado del "Condensado del evento" y desde el resumen en el Brief): solo `isPlanner` (incluyendo capitanes asignados al evento) puede aprobar (`estado: 'aprobado'`), rechazar con nota opcional (`estado: 'rechazado'`), aprobar bajas (elimina el elemento) o marcar archivos como `revisado`. Cada acción guarda (`scheduleSave`) y ejecuta `syncMinuto` y `sincronizarAportaPlano` al instante. Solo lo `aprobado` (y no dado de baja) entra al minuto a minuto (`horariosDelEvento`/`syncMinuto`), al plano (`sincronizarAportaPlano`), a la ficha técnica impresa (los pendientes solo se muestran en la vista previa del planner con `.no-print`, y los archivos como enlaces "Archivos del anfitrión") y a los Markdown de contingencia (`contingencia.js`).
    - **Plano y "Falta definir"** (`sincronizarAportaPlano` en `brief.js`, `calculo-requisicion.js`): `sincronizarAportaPlano` solo agrega elementos para servicios **aprobados** (con `aportaId`, `porRevisar: true`, `proveeOtro: 'Anfitriones'`, sin mover ni borrar lo ya maquetado). Si un servicio aprobado se da de baja (baja aprobada) o se rechaza, solo elimina su elemento del plano si aún tiene `porRevisar === true`; si el planner ya lo revisó (sin `porRevisar`), no lo borra y queda en "Falta definir" (`"El anfitrión quitó «…»: revisa si se elimina del plano"`). Nunca toca elementos sin `aportaId`. En "Falta definir" salen cada sugerencia/baja pendiente (`"Aprobar sugerencia del anfitrión: …"`), cada archivo sin revisar (`"El anfitrión subió …: revisa y pásalo al minuto"`), "falta la hora" solo para aprobados sin horario y `"Revisar en el plano: …"` para elementos `porRevisar`. En el inspector (`app.js`), los `porRevisar` muestran `"Agregado por el anfitrión · por revisar"` y `"Marcar como revisado"`.
  - **Invitados** (rol `"cliente"`, la clave base ya compartida, p. ej. `XVM`; no se renombra el rol): solo ver, dos opciones: "Plano en 3D" y "Minuto a minuto" (botón "Encuentra tu mesa y el programa": croquis + "Busca tu mesa" + minuto a minuto, SIN pendientes del anfitrión). "Busca tu mesa" (`indiceInvitadosHtml` en dj.js) es el índice A–Z nombre → mesa con buscador (sin acentos), seguido de "Invitados por mesa" (como el anfitrión, solo ver). Etiqueta visible: "Invitados".
  - **DJ** (rol `"dj"`): solo ver, "Plano en 3D" y "Minuto a minuto" (croquis con cabina marcada + minuto a minuto).
- Minuto a minuto del anfitrión: arriba "Falta definir" con lugares del croquis vs invitados (automático) y las notas del planner en `data.pendientesAnfitrion` (también salen en el "Falta definir" del planner como "Con el anfitrión: …"). Luego croquis, invitados por mesa y minuto a minuto.
- Proveedor que es el propio anfitrión (nombre con "anfitri…", "mamá", "papá", "novios", p. ej. los chisperos que lleva la mamá): no se le pide teléfono ni hora de llegada.
- Chisperos: si el minuto a minuto dice quién los detona ("los detona el DJ …"), ya no quedan en "Falta definir".
- Excel de invitados por mesa (`data.excelInvitados`, enlace para compartir de OneDrive que el planner pega en Staff): botón "Excel invitados" en la barra del evento, en el panel de Staff y en la ficha técnica (vista previa y PDF). Solo planner y capitán/coordinador; nunca meseros, anfitriones, invitados, DJ ni solo lectura. Rutas locales (C:…) no sirven: tiene que ser enlace https.
- Asignación especial del planner para el capitán (`data.asignacionEspecial`): el planner la escribe en Staff; el capitán la lee en Staff, en la hoja de staff impresa y en la sección Staff de la ficha.
- Staff — asignación de mesas a meseros: cada mesero puede atender varias mesas (máximo 6) y hasta 2 meseros pueden compartir las mismas mesas (modalidad partners); el resumen de mesas muestra ambos nombres.
- Perfil MESEROS (`accesos` rol "mesero"): solo ver, como invitados/DJ (Plano en 3D y Minuto a minuto), pero su minuto a minuto muestra croquis, MONTAJE (con la asignación especial del planner y fotos), MENÚ (tiempos, horas, notas y fotos), acomodo de las mesas y el minuto a minuto; sin los pendientes del anfitrión.
- Croquis del minuto a minuto (anfitrión, invitados, meseros, DJ): a todo el ancho, encuadrado a lo que hay en el plano (sin estacionamiento ni calle) y GIRADO 90° si queda más alto que ancho, con los textos derechos. En Rancho Los Potrillos salen siempre 3 croquis con su título ("Salón", "Cóctel" y "Áreas verdes", con la marca del DJ solo en el que contiene la cabina); en otros salones sale una vista (Salón/Recepción si existe, o encuadre a lo que hay en el plano).
- Contraseñas automáticas (`asegurarAccesos` en brief.js, al abrir el evento como planner; solo agrega las que faltan, nunca cambia las existentes):
  invitados (rol `"cliente"`) = XV + iniciales de la festejada (boda: iniciales de los novios), p. ej. `XVM`, `XVCV`;
  anfitriones (rol `"anfitrion"`) = base de invitados + `AN` (`XVMAN`, `XVCVAN`);
  meseros (rol `"mesero"`) = esa misma + `WT` (`XVMWT`); DJ = la de su DJ: Alfred (AR Producciones de Lux) = `DJ`, Diego Corona = `DJD`.
  Si la de invitados, anfitriones o meseros ya la usa otro evento, se le agrega el día del evento (p. ej. `XVM12`, `XVM12AN`, `XVM12WT`). El planner las ve en Staff.
  Las contraseñas de eventos que ya se compartieron NO se cambian aunque no sigan la regla (la regla es para eventos nuevos).
- Panel principal del planner/admin ("Resumen y gráficas"): además de los eventos vigentes muestra "Eventos concluidos" (los que ya pasaron, del más reciente al más antiguo), que se abren con un toque.
- La lista de eventos de capitán, DJ y anfitrión va en orden cronológico: próximos primero (el más cercano arriba), luego los pasados y al final los sin fecha (`ordenCronologico` en brief.js).
- Al tocar la cabina del DJ en el plano se muestra el DJ (proveedor con servicio "DJ" del evento).
- Al tocar una mesa se muestran sus invitados, también en pantalla completa.
- **Contingencia · Markdown para IA** (`contingencia.js`, `window.PEGContingencia`): descarga un `.md` UTF-8 por perfil (`invitados`, `anfitriones`, `dj`, `meseros`, `capitan`, `coordinador`, `planner`) para consultar sin internet (Ctrl+F) o pegar en cualquier IA, más impresión de lista alfabética de invitados (A–Z, dos columnas si es larga) para recepción. Cada perfil solo incluye lo que puede ver en la app: los perfiles de solo ver (`cliente`→invitados, `anfitrion`→anfitriones, `mesero`→meseros, `dj`→dj) únicamente descargan su propio archivo; capitán ve hasta capitán (y coordinador si su rol en Staff es Coordinador); planner/admin ve todos. **Privacidad obligatoria en TODOS los perfiles (incluido planner)**: nunca se incluyen contraseñas (`data.accesos`, `wifi_clave`), precios, presupuesto, pagos, anticipos, depósitos, datos bancarios, RFC/CURP, folios/contratos, domicilio o teléfono/correo del cliente/contratante, condiciones de proveedores, campos marcados `internal` en `brief.js`, ni líneas de `brief.observaciones` que mencionen folio, contrato, depósito, pago, anticipo, `$`, RFC, CURP, cuenta, banco, precio o presupuesto.
  - Invitados y anfitriones: el archivo abre con el prompt del **Virtual VIP Host de Primavera Events Group** (bienvenida, dice a cada invitado su mesa con el índice A–Z nombre → mesa —el de invitados solo trae ese índice, sin listas por mesa—, coordinador y festejados, detecta estrés y primero tranquiliza, menciona a PEG de forma sutil y al final invita a la reseña de Google `https://g.page/r/CRYo3lgLK8NEEBM/review`). El resto de perfiles: asistente de operación, breve y calmado. Todos cierran con la sección "Primavera Events Group" (servicios, teléfono 777 458 7923, sitio, redes, reseña y salones oficiales de la red, sin precios: la cotización la arma un asesor). El minuto a minuto de invitados/anfitriones omite llegadas y montaje de proveedores y las "Nota DJ".

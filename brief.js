// ============================================================
// brief.js — Eventos de Primavera Events Group
// Brief del evento, minuto a minuto, montaje elegido con fotos,
// guardado en Supabase y modo planner / solo lectura.
// Standalone, no ES modules. Se carga antes de app.js; app.js llama PEGEventos.init().
// ============================================================

(function () {
  'use strict';

  // ── Configuración ─────────────────────────────────────────
  var SUPABASE_URL = 'https://fwqvkyeydykzleqowgqb.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_z5o9iiif7jSmnG2rLi_seA_BYeKhph8'; // llave pública (publishable)
  var TABLE = 'maquetador_eventos';
  var BUCKET = 'maquetador-fotos';
  var BUCKET_ARCHIVOS = 'maquetador-archivos'; // PDF e imágenes del anfitrión (hasta 10 MB)
  // La contraseña solo evita cambios accidentales: la información del evento es pública por diseño.
  var ADMIN_PASSWORD = 'PrimaveraMC';   // Alex — acceso Admin (máximos privilegios en todos los perfiles)
  var PLANNER_PASSWORD = 'PrimaveraVIP'; // Jessy y Richard — Planners
  // Capitanes: editan solo los eventos donde el Staff los registra como Capitán o Coordinador,
  // y no ven presupuesto, pagos, contrato, seguimiento ni datos del cliente.
  var CAPITANES = [
    { nombre: 'Isis Uribe', clave: 'Primavera2.0', foto: 'assets/perfil-isis.jpg' },
    { nombre: 'Cristian', clave: 'Primavera3.1416', foto: 'assets/perfil-cristian.jpg' },
    { nombre: 'Eloisa', clave: 'PrimaveraH', foto: 'assets/perfil-eloisa.jpg' }
  ];
  // Fotos de perfil por nombre (aplican a Admin, Planners, Capitanes y DJs)
  var PERFIL_FOTOS = [
    { re: /\balex\b/i, foto: 'assets/perfil-alex.jpg' },
    { re: /\b(jessy|jesse|richard)\b/i, foto: 'assets/perfil-jessy-richard.jpg' },
    { re: /\b(cristian|christian)\b/i, foto: 'assets/perfil-cristian.jpg' },
    { re: /\bisis\b/i, foto: 'assets/perfil-isis.jpg' },
    { re: /\beloisa\b/i, foto: 'assets/perfil-eloisa.jpg' },
    { re: /\b(alfred|ar producciones)\b/i, foto: 'assets/perfil-alfred.jpg' }
  ];
  var PLANNER_FLAG = 'peg_modo_planner'; // ya no se usa: al recargar siempre se entra en solo lectura (se borra si quedó de antes)
  var LOCAL_PREFIX = 'peg_evento_';
  var MAX_FOTOS = 8;
  var FOTO_ETIQUETAS = ['Montaje', 'Montaje 1', 'Montaje 2', 'Centro de mesa', '1er tiempo', '2do tiempo', 'Plato fuerte', 'Postre', 'Loza', 'Plato', 'Cubertería', 'Cristalería', 'Mantelería', 'Otro'];
  // Límites del plan gratuito de Supabase (confirmar en el panel de Supabase → Usage)
  var LIMITE_DB = 500 * 1024 * 1024;
  var LIMITE_ARCHIVOS = 1024 * 1024 * 1024;

  // ── Paletas y colores más usados en bodas y XV años (para mostrarlas al cliente) ──
  var PALETTES = [
    { name: 'Blush & Oro', colors: ['#F4C2C2', '#E8B4B8', '#C9A96E', '#FFF8F0'] },
    { name: 'Champagne & Marfil', colors: ['#F7E7CE', '#E6D2B5', '#FFFFF0', '#C9A96E'] },
    { name: 'Verde salvia & Blanco', colors: ['#9CAF88', '#B2C2A4', '#FFFFFF', '#E8E4D9'] },
    { name: 'Terracota boho', colors: ['#C8553D', '#D9A441', '#F4E3C1', '#8B5E3C'] },
    { name: 'Azul marino & Dorado', colors: ['#1F2A44', '#2E4057', '#C9A96E', '#F8F6F4'] },
    { name: 'Vino & Oro', colors: ['#6D1A36', '#8E2C48', '#C9A96E', '#F5E6E8'] },
    { name: 'Lavanda & Plata', colors: ['#B9A7D1', '#D8CCE8', '#C0C0C0', '#FFFFFF'] },
    { name: 'Rosa mexicano & Fucsia', colors: ['#E4007C', '#FF4F9A', '#F9C6DA', '#C9A96E'] },
    { name: 'Azul cielo & Plata', colors: ['#A7C7E7', '#D6E6F5', '#C0C0C0', '#FFFFFF'] },
    { name: 'Negro & Dorado (gala)', colors: ['#1F1F1F', '#3A3A3A', '#C9A96E', '#F8F6F4'] },
    { name: 'Total white', colors: ['#FFFFFF', '#F8F6F4', '#EFE7E1', '#D9D4CC'] },
    { name: 'Esmeralda & Oro', colors: ['#0B6E4F', '#2E8B57', '#C9A96E', '#F8F6F4'] },
    { name: 'Lila & Rosa pastel', colors: ['#C8A2C8', '#F7C6D9', '#FBE3EC', '#FFFFFF'] },
    { name: 'Durazno & Coral', colors: ['#FFCBA4', '#FF9F80', '#F6E0D5', '#C9A96E'] },
    { name: 'Dusty blue & Blanco', colors: ['#8DA9C4', '#B7C9D9', '#FFFFFF', '#E5E5E5'] },
    { name: 'Rojo & Blanco', colors: ['#B22222', '#D7263D', '#FFFFFF', '#F5F5F5'] }
  ];
  var DRESS_COLORS = [
    { name: 'Blanco', hex: '#FFFFFF' }, { name: 'Marfil', hex: '#FFFFF0' }, { name: 'Champagne', hex: '#F7E7CE' },
    { name: 'Rosa palo', hex: '#F4C2C2' }, { name: 'Rosa mexicano', hex: '#E4007C' }, { name: 'Fucsia', hex: '#FF00A0' },
    { name: 'Lila', hex: '#C8A2C8' }, { name: 'Lavanda', hex: '#B57EDC' }, { name: 'Azul cielo', hex: '#A7C7E7' },
    { name: 'Azul rey', hex: '#4169E1' }, { name: 'Azul marino', hex: '#1F2A44' }, { name: 'Verde esmeralda', hex: '#0B6E4F' },
    { name: 'Verde menta', hex: '#98E6B8' }, { name: 'Rojo', hex: '#C1121F' }, { name: 'Vino', hex: '#6D1A36' },
    { name: 'Durazno', hex: '#FFCBA4' }, { name: 'Dorado', hex: '#D4AF37' }, { name: 'Plateado', hex: '#C0C0C0' },
    { name: 'Negro', hex: '#1F1F1F' }
  ];

  // Planos ya maquetados (templates.js) + desde cero
  var PLANOS_BASE = ['Jardín con alberca', 'Yolomecatl · Versión A', 'Yolomecatl · Versión B', 'Centro de Convenciones Presidente', 'Salón Manzanares', 'Empezar desde cero'];
  // Venue elegido → plano base sugerido
  var VENUE_A_PLANO = { 'C. Convenciones Presidente': 'Centro de Convenciones Presidente', 'Salón Jardín Yolomecatl': 'Yolomecatl · Versión A', 'Salón Manzanares': 'Salón Manzanares' };

  // Servicios que el cliente contrata por fuera → elemento del inventario para el plano (si existe)
  var SERVICIOS_EXTERNOS = {
    'Banda': 'vendor_banda', 'Grupo norteño': 'vendor_banda', 'Mariachi': 'vendor_mariachi', 'Saxofonista': 'vendor_saxo',
    'Grupo versátil / en vivo': 'vendor_banda', 'DJ': 'dj_booth', 'Fotografía y video': '', 'Cabina de fotos': 'photobooth_mirror',
    'Pastel / repostería': 'table_cake', 'Mesa de dulces / postres': 'table_candy', 'Banquete / taquiza': 'vendor_taquiza',
    'Bebidas / barra': '', 'Decoración / flores': '', 'Decoración (backs / globoflexia)': '', 'Flores': '', 'Banquete (chef)': '',
    'Limusina / transporte': '', 'Merchandising Store': '', 'Cabina inflable': '', 'Cabina 360': '', 'Magazine Cover Booth': '',
    'Chinelos': '', 'Show / animación': 'showmen_inflatables', 'Pirotecnia / efectos': '', 'Otro': ''
  };

  // Al llenar el campo (clave) se marca sola la opción relacionada [campo, valor]
  var AUTO_MARCA = {
    venue_red: ['tiene_venue', 'Venue de la red Primavera'],
    venue_externo: ['tiene_venue', 'Sí (propio / externo)'],
    tipo_evento_otro: ['tipo_evento', 'Otro'],
    wifi_red: ['wifi', 'Sí'],
    wifi_clave: ['wifi', 'Sí'],
    chambelanes_cuantos: ['chambelanes', 'Sí'],
    chambelanes_nombres: ['chambelanes', 'Sí'],
    menu_infantil_cant: ['menu_infantil', 'Sí'],
    pastel_detalle: ['pastel', 'Sí'],
    estilo_tematico: ['estilo_montaje', 'Temático'],
    foto_paquete: ['foto_incluye', 'Sí'],
    foto_extras: ['foto_incluye', 'Sí']
  };

  // Horas siempre en formato de 12 horas: "15:00" → "3:00 PM"
  function hora12(h) {
    var m = /^(\d{1,2}):(\d{2})/.exec(h || '');
    if (!m) return h || '';
    var H = parseInt(m[1], 10);
    return ((H % 12) || 12) + ':' + m[2] + ' ' + (H < 12 ? 'AM' : 'PM');
  }
  // En solo lectura las horas se muestran como texto AM/PM (el selector de hora del navegador usa 24 h según el equipo)
  function inputTipo(type, ro) { return ro && type === 'time' ? 'text' : (type || 'text'); }
  function inputValor(type, v, ro) { return ro && type === 'time' ? hora12(v) : v; }

  function vacio(v) {
    if (v == null || v === '') return true;
    if (Array.isArray(v)) return !v.length;
    if (typeof v === 'object') return !Object.keys(v).length;
    return false;
  }

  // ── Esquema del brief (formato "Brief de Evento" de PEG) ──
  var SI_NO = ['Sí', 'No'];
  var SECTIONS = [
    { id: 'cita', title: 'Datos de la cita', fields: [
      { k: 'folio', label: 'Folio' },
      { k: 'fecha_cita', label: 'Fecha de la cita', type: 'date' },
      { k: 'planner', label: 'Planner que atiende' },
      { k: 'como_nos_conocio', label: '¿Cómo nos conoció?', placeholder: 'Red social / referido', internal: true }
    ] },
    { id: 'cliente', title: 'Datos del cliente', fields: [
      { k: 'cliente_nombre', label: 'Nombre completo' },
      { k: 'cliente_tel', label: 'WhatsApp / Tel.', type: 'tel', internal: true },
      { k: 'cliente_correo', label: 'Correo electrónico', type: 'email', internal: true },
      { k: 'contacto_preferido', label: 'Contacto preferido', type: 'radio', options: ['WhatsApp', 'Llamada', 'Correo'], internal: true },
      { k: 'festejados', label: 'Festejado(s) / Nombre del evento' },
      { k: 'parentesco', label: 'Parentesco con el cliente' }
    ] },
    { id: 'evento', title: 'Datos del evento', fields: [
      { k: 'tipo_evento', label: 'Tipo de evento', type: 'radio', options: ['Boda', 'XV años', 'Graduación', 'Bautizo', 'Corporativo', 'Aniversario', 'Infantil', 'Otro'] },
      { k: 'tipo_evento_otro', label: 'Otro tipo de evento' },
      { k: 'fecha_evento', label: 'Fecha del evento', type: 'date' },
      { k: 'fecha_alterna', label: 'Fecha alterna', type: 'date' },
      { k: 'dia_semana', label: 'Día de la semana' },
      { k: 'hora_inicio', label: 'Hora de inicio', type: 'time' },
      { k: 'hora_cierre', label: 'Hora de cierre', type: 'time' },
      { k: 'duracion', label: 'Duración estimada' },
      { k: 'invitados', label: '# Invitados (aprox.)', type: 'number' },
      { k: 'adultos', label: 'Adultos', type: 'number' },
      { k: 'ninos', label: 'Niños', type: 'number' },
      { k: 'confirmados', label: 'Confirmados', type: 'radio', options: SI_NO },
      { k: 'formalidad', label: 'Formalidad', type: 'radio', options: ['Formal / Gala', 'Semiformal', 'Casual'] },
      { k: 'momento', label: 'Momento', type: 'radio', options: ['Día', 'Tarde', 'Noche'] },
      { k: 'tematica', label: 'Temática / estilo' },
      { k: 'paletas', label: 'Paleta de colores (puedes elegir varias para mostrarlas al cliente)', type: 'palette', options: PALETTES },
      { k: 'paleta', label: 'Paleta personalizada / notas de color' }
    ] },
    { id: 'especificos', title: 'Datos específicos por tipo de evento', fields: [
      { type: 'heading', label: 'Ceremonias (boda, XV años, bautizo…)' },
      { k: 'ceremonias', label: 'Marca cada ceremonia y anota hora, lugar y quién la oficia', type: 'detail', timed: true,
        options: ['Ceremonia civil', 'Ceremonia religiosa / misa', 'Ceremonia simbólica'],
        sub: [{ k: 'hora', label: 'Hora', type: 'time' }, { k: 'lugar', label: 'Lugar' }, { k: 'quien', label: 'Oficia (juez / sacerdote / ministro)' }] },

      { type: 'heading', label: 'Si es XV años' },
      { k: 'color_vestido', label: 'Color del vestido', type: 'swatches', options: DRESS_COLORS },
      { k: 'color_vestido_otro', label: 'Otro color / detalle del vestido' },
      { k: 'xv_mesa_principal', label: 'Mesa principal de la quinceañera', type: 'radio', options: ['Imperial con chambelanes', 'Imperial con familia', 'Redonda', 'Sin mesa principal'] },
      { k: 'chambelanes', label: 'Chambelanes', type: 'radio', options: SI_NO },
      { k: 'chambelanes_cuantos', label: '¿Cuántos?', type: 'number' },
      { k: 'chambelanes_nombres', label: 'Nombres de los chambelanes', type: 'textarea' },
      { k: 'coreografo', label: 'Coreógrafo (nombre)' },
      { k: 'coreografo_tel', label: 'Tel. coreógrafo', type: 'tel' },
      { k: 'coreografo_peg', label: 'Coreógrafo', type: 'checks', options: ['PEG lo proporciona'] },
      { k: 'xv_momentos', label: 'Momentos de la fiesta (hora y con quién)', type: 'detail', timed: true,
        options: ['Entrada de la quinceañera', 'Presentación / bendición', 'Vals con papá', 'Vals con chambelanes', 'Baile con el padrino / compadre', 'Baile con padrinos', 'Baile sorpresa', 'Show de chambelanes', 'Ceremonia de las 15 velas', 'Entrega de la última muñeca', 'Cambio de zapatilla', 'Coronación / entrega de tiara', 'Brindis', 'Partida de pastel', 'Semblanza / video', 'Entrega de copas a chambelanes (brindis)', 'Palabras / anuncio con micrófono', 'Show de cabezones (DJ)', 'Apertura de cabina (inflable / 360 / Magazine)', 'Reparto de tornafiesta'],
        sub: [{ k: 'hora', label: 'Hora', type: 'time' }, { k: 'quien', label: 'Con quién / responsable' }] },
      { k: 'xv_padrinos', label: 'Padrinos', type: 'detail',
        options: ['Padrinos de velación / misa', 'Padrinos de anillo', 'Padrinos de tiara / corona', 'Padrinos de zapatilla', 'Padrinos de última muñeca', 'Padrinos de cojín', 'Padrinos de biblia y rosario', 'Padrinos de ramo', 'Padrinos de pastel', 'Padrinos de brindis / copas'],
        sub: [{ k: 'nombre', label: 'Nombre(s)' }] },

      { type: 'heading', label: 'Si es Boda' },
      { k: 'boda_mesa_honor', label: 'Mesa principal de los novios', type: 'radio', options: ['Imperial con cortejo', 'Imperial solo novios', 'Mesa de novios (sweetheart)', 'Sin mesa principal'] },
      { k: 'damas_nombres', label: 'Damas de honor (nombres)', type: 'textarea' },
      { k: 'caballeros_nombres', label: 'Caballeros de honor (nombres)', type: 'textarea' },
      { k: 'pajes_nombres', label: 'Pajes y niñas de las flores (nombres)', type: 'textarea' },
      { k: 'boda_padrinos', label: 'Padrinos', type: 'detail',
        options: ['Padrinos de velación', 'Padrinos de anillos', 'Padrinos de arras', 'Padrinos de lazo', 'Padrinos de biblia y rosario', 'Padrinos de cojines', 'Padrinos de ramo', 'Padrinos de pastel', 'Padrinos de brindis / copas'],
        sub: [{ k: 'nombre', label: 'Nombre(s)' }] },
      { k: 'boda_momentos', label: 'Momentos de la fiesta (hora y con quién)', type: 'detail', timed: true,
        options: ['Entrada de los novios', 'Primer baile', 'Baile con papás', 'Baile con padrinos', 'Brindis', 'Partida de pastel', 'Lanzamiento de ramo', 'Lanzamiento de liga', 'Víbora de la mar', 'Show / sorpresa', 'Palabras / anuncio con micrófono', 'Show de cabezones (DJ)', 'Apertura de cabina (inflable / 360 / Magazine)', 'Reparto de tornafiesta'],
        sub: [{ k: 'hora', label: 'Hora', type: 'time' }, { k: 'quien', label: 'Con quién / responsable' }] },

      { type: 'heading', label: 'Si es Graduación' },
      { k: 'institucion', label: 'Institución / empresa' },
      { k: 'generacion', label: 'Generación' },
      { k: 'grad_protocolo', label: 'Protocolo (hora y quién lo conduce)', type: 'detail', timed: true,
        options: ['Honores a la bandera', 'Himno Nacional', 'Presentación del presídium', 'Palabras de bienvenida', 'Mensaje del director', 'Discurso de generación', 'Pase de lista', 'Entrega de documentos / reconocimientos', 'Toma de protesta / juramento', 'Entrega de anillos de generación', 'Brindis', 'Vals de graduación', 'Último pase de lista', 'Lanzamiento de birretes', 'Foto de generación'],
        sub: [{ k: 'hora', label: 'Hora', type: 'time' }, { k: 'quien', label: 'Quién lo conduce / entrega' }] },

      { type: 'heading', label: 'Si es Corporativo' },
      { k: 'corp_programa', label: 'Programa (hora y responsable)', type: 'detail', timed: true,
        options: ['Bienvenida', 'Conferencia / ponencia', 'Reconocimientos / premiación', 'Brindis', 'Coffee break', 'Comida / cena', 'Rifa', 'Show / entretenimiento', 'Cierre'],
        sub: [{ k: 'hora', label: 'Hora', type: 'time' }, { k: 'quien', label: 'Responsable / ponente' }] }
    ] },
    { id: 'venue', title: 'Locación / Venue', fields: [
      { k: 'tiene_venue', label: '¿Ya tiene venue?', type: 'radio', options: ['Sí (propio / externo)', 'Quiere recomendación', 'Venue de la red Primavera'] },
      { k: 'venue_red', label: 'Venue de la red Primavera', type: 'radio', options: ['C. Convenciones Presidente', 'Finca Las Isabeles', 'Jardín La Flor', 'Jardín Tsu Nuum', 'Quinta Zarabanda', 'Salón & Jardín Solaire', 'Salón Jardín Yolomecatl', 'Salón Los Caballos', 'Salón Los Potrillos', 'Salón Manzanares', 'Villa Leona'] },
      { k: 'plano_base', label: 'Plano base para el maquetador (se usa al generar el plano)', type: 'radio', options: PLANOS_BASE },
      { k: 'venue_externo', label: 'Venue aliado / externo' },
      { k: 'tipo_espacio', label: 'Tipo de espacio', type: 'radio', options: ['Jardín', 'Salón', 'Mixto'] },
      { k: 'zona', label: 'Zona / municipio' },
      { k: 'area_techada', label: 'Área techada', type: 'radio', options: SI_NO },
      { k: 'capacidad', label: 'Capacidad requerida (pax)', type: 'number' },
      { k: 'plan_lluvia', label: 'Plan en caso de lluvia', type: 'radio', options: ['Carpa', 'Salón', 'N/A'] },
      { k: 'wifi', label: 'Wi-Fi para invitados', type: 'radio', options: ['Sí', 'No', 'Por confirmar'] },
      { k: 'wifi_red', label: 'Nombre de la red Wi-Fi' },
      { k: 'wifi_clave', label: 'Contraseña del Wi-Fi para invitados' }
    ] },
    { id: 'menu', title: 'Banquete / Menú', fields: [
      { k: 'tipo_servicio', label: 'Tipo de servicio', type: 'radio', options: ['Emplatado (a la mesa)', 'Buffet', 'Estaciones de autor', 'Familiar', 'Taquiza', 'Parrillada de cortes'] },
      { k: 'num_tiempos', label: '# tiempos', type: 'radio', options: ['2', '3', '4', '5'] },
      { k: 'tiempos_menu', label: 'Tiempos del banquete (hora y platillo)', type: 'detail', timed: true,
        options: ['Cóctel de bienvenida', 'Entrada', 'Sopa / Crema', 'Ensalada', 'Plato fuerte', 'Postre', 'Tornafiesta'],
        sub: [{ k: 'hora', label: 'Hora', type: 'time' }, { k: 'platillo', label: 'Platillo / descripción', type: 'textarea' }] },
      { k: 'proteina', label: 'Carnes / proteína del plato fuerte', type: 'textarea' },
      { k: 'guarniciones', label: 'Guarniciones', type: 'textarea' },
      { k: 'menu_notas', label: 'Notas del menú', type: 'textarea' },
      { k: 'menu_infantil', label: 'Menú infantil', type: 'radio', options: SI_NO },
      { k: 'menu_infantil_cant', label: 'Cantidad menú infantil', type: 'number' },
      { k: 'menu_especial', label: 'Menú especial', type: 'checks', options: ['Vegetariano', 'Vegano', 'Sin gluten'] },
      { k: 'alergias', label: 'Alergias / restricciones', type: 'textarea' },
      { k: 'degustacion_fecha', label: 'Degustación — fecha', type: 'date' },
      { k: 'degustacion_personas', label: 'N° de personas', type: 'number' },
      { k: 'platillos_probar', label: 'Platillos a probar', type: 'textarea' },
      { k: 'pastel', label: 'Pastel', type: 'radio', options: SI_NO },
      { k: 'pastel_detalle', label: 'Sabores / pisos' },
      { k: 'dulces', label: 'Repostería y estaciones dulces', type: 'checks', options: ['Mesa de postres', 'Candy bar', 'Barra de snacks / botanas', 'Carrito de shots dulces', 'Barra de café'] },
      { k: 'dulces_otro', label: 'Otro' }
    ] },
    { id: 'bebidas', title: 'Bebidas / Barra', fields: [
      { k: 'esquema_bebidas', label: 'Esquema', type: 'radio', options: ['Barra libre', 'Descorche', 'Bebidas incluidas en paquete', 'Cliente lleva alcohol'] },
      { k: 'tipo_barra', label: 'Tipo de barra', type: 'checks', options: ['Nacional', 'Premium', 'Barra de mixología (12 toppings)', 'Cóctel de bienvenida', 'Tequila / licor personalizado'] },
      { k: 'bebidas_incluye', label: 'Incluye', type: 'checks', options: ['Vinos', 'Cerveza', 'Refrescos', 'Hidratación / agua', 'Café', 'Carrito de shots'] },
      { k: 'bebidas_otro', label: 'Otro' }
    ] },
    { id: 'mobiliario', title: 'Montaje y Mobiliario', fields: [
      { k: 'estilo_montaje', label: 'Estilo de montaje', type: 'radio', options: ['Clásico elegante', 'Imperial de salón', 'Rústico / Campirano', 'Boho pastel', 'Temático'] },
      { k: 'estilo_tematico', label: 'Temático: ¿cuál?' },
      { k: 'sillas', label: 'Sillas', type: 'checks', options: ['Tiffany (blanca / chocolate)', 'Crossback (miel / nogal)', 'Boss', 'Lotus', 'Sillón Rey & Reyna / palo de rosa (novios)', 'Banca larga', 'Banco puff individual', 'Silla negra plegable (económica)'] },
      { k: 'mesas', label: 'Mesas', type: 'checks', options: ['Redonda', 'Tablón / imperial', 'Rect. madera (miel/nogal)', 'Tipo mármol', 'Plegable cuadrada', 'Infantil'] },
      { k: 'centros', label: 'Centros', type: 'radio', options: ['Altos', 'Bajos', 'Mixtos'] },
      { k: 'centros_notas', label: 'Notas de centros de mesa (altos / bajos)', type: 'textarea' },
      { k: 'follaje_flores', label: 'Follaje y flores', type: 'textarea' },
      { k: 'colores_deco', label: 'Colores de la decoración', type: 'textarea' },
      { k: 'manteleria', label: 'Mantelería y caminos — color', type: 'textarea' },
      { k: 'vajilla_color', label: 'Vajilla / cristalería / cubertería — color', type: 'textarea' },
      { k: 'mesa_novios', label: 'Mesa de novios / festejada', type: 'radio', options: ['Imperial', 'Redonda'] },
      { k: 'floral', label: 'Diseño floral / arco / backdrop', type: 'textarea' }
    ] },
    { id: 'amenidades', title: 'Amenidades y entretenimiento', fields: [
      { k: 'amenidades', label: 'Amenidades', type: 'checks', options: ['DJ profesional', 'Pista de baile LED Pixel 5x5', 'Letra gigante XV (1.10 / 1.80 m)', 'Letras L-O-V-E', 'Corazón gigante iluminado', 'Set de chisperos en frío (4 inalámbricos)', 'Detonación estelar en frío (6)', 'Fuegos artificiales tradicionales (exterior)', 'Show men animador (cabezones)', 'Cabina inflable de fotos', 'Espejo selfie / Cabina espejo', 'Cabina 360°', 'Magazine Cover Booth (portada de revista VOGUE)', 'Banda en vivo', 'Mariachi', 'Saxofonista', 'Robot LED', 'Torres iluminadas 2 m', 'Back redondo metálico', 'Portería dorada / negra (ecuestre)', 'Alfombra roja', 'Números de mesa personalizados', 'Máquina de humo', 'Láser / pantallas'] },
      { k: 'amenidades_otro', label: 'Otro' }
    ] },
    { id: 'foto', title: 'Fotografía y Video', fields: [
      { k: 'foto_incluye', label: '¿Incluye?', type: 'radio', options: SI_NO },
      { k: 'foto_paquete', label: 'Paquete', type: 'radio', options: ['Experiencia Deluxe', 'Cinematic Prestige', 'Royal Cinematic', 'Eternal Promise', 'Memoria Clásica', 'A medida'] },
      { k: 'foto_extras', label: 'Extras', type: 'checks', options: ['Sesión previa (E-Session)', 'Álbum impreso', 'Fotos impresas', 'Videoclip para proyección', 'Doble cámara', 'Dron', 'USB / película'] }
    ] },
    { id: 'servicios', title: 'Servicios adicionales e integrales', fields: [
      { k: 'invitacion_digital', label: 'Invitación digital (INIT IDEA)', type: 'radio', options: ['Básica', 'Premium', 'Deluxe', 'Personalizada'] },
      { k: 'servicios', label: 'Servicios', type: 'checks', options: ['Coordinación día del evento', 'Wedding / Event planner integral', 'Planeación bodas destino', 'Meseros / capitán', 'Bartender', 'Hostess', 'Coordinador general', 'Servicios de emergencia / salud', 'Valet parking', 'Transporte / Limusinas', 'Hospedaje / convenio hotel', 'Maquillaje y peinado', 'Diseño floral', 'Ceremonia civil', 'Ceremonia religiosa / misa', 'Ceremonia simbólica', 'Cruz de madera / arco', 'Tequila personalizado Don Ramón', 'Souvenirs personalizados', 'Merchandising Store', 'Coffee break (corporativo)'] },
      { k: 'servicios_otro', label: 'Otro' }
    ] },
    { id: 'presupuesto', title: 'Presupuesto y paquete', internal: true, fields: [
      { k: 'presupuesto', label: 'Presupuesto estimado (MXN)' },
      { k: 'rango', label: 'Rango', type: 'radio', options: ['<50k', '50–100k', '100–150k', '150k+'] },
      { k: 'por_persona', label: 'Inversión por persona objetivo' },
      { k: 'forma_pago', label: 'Forma de pago', type: 'checks', options: ['Contado', 'Mensualidades', 'Transf.', 'Tarjeta'] },
      { k: 'anticipo', label: 'Anticipo a reservar' },
      { k: 'fecha_limite', label: 'Fecha límite de decisión', type: 'date' },
      { k: 'paquete', label: 'Paquete de interés', type: 'radio', options: ['Presidente', 'Gobernador', 'Linaje Pura Sangre', 'Imperial Ecuestre', "Nature's Majesty", 'Esencia Floral', 'Destino Yolomecatl', 'Glow Graduation', 'Elite', 'Armonía', 'Vuelo Esmeralda', 'A medida / Personalizado'] },
      { k: 'inclusiones', label: 'Inclusiones solicitadas / notas de paquete', type: 'textarea' }
    ] },
    { id: 'logistica', title: 'Logística y accesos', fields: [
      { k: 'hora_montaje', label: 'Horario de montaje', type: 'time' },
      { k: 'hora_desmontaje', label: 'Horario de desmontaje', type: 'time' },
      { k: 'restricciones', label: 'Restricciones del venue / permisos / accesos', type: 'textarea' },
      { k: 'observaciones', label: 'Observaciones / peticiones especiales', type: 'textarea' }
    ] },
    { id: 'contrato', title: 'Notas para la redacción del contrato', internal: true, fields: [
      { type: 'notice', label: 'Restricción de servicios externos', text: 'Queda prohibido el uso de servicios o proveedores externos que impliquen pirotecnia, show de lumbre/fuego, efectos incandescentes, chisperos ajenos o similares que puedan quemar, dañar o comprometer la integridad del mobiliario, equipo, instalaciones o estructura de la locación. Cualquier daño ocasionado será responsabilidad del contratante. Todo proveedor externo deberá ser autorizado por escrito por Primavera Events Group.' },
      { k: 'clausulas', label: 'Acuerdos / cláusulas especiales a incluir en el contrato', type: 'textarea' }
    ] },
    { id: 'seguimiento', title: 'Seguimiento del planner', internal: true, fields: [
      { k: 'cotizacion_fecha', label: 'Cotización enviada — fecha', type: 'date' },
      { k: 'seguimiento', label: 'Avance', type: 'checks', options: ['Kit Planner entregado', 'Invitación demo enviada', 'Degustación agendada'] },
      { k: 'proxima_accion', label: 'Próxima cita / acción' },
      { k: 'pendientes_planner', label: 'Pendientes del planner (uno por renglón; salen en "Falta definir", bórralos al resolverse)', type: 'textarea' },
      { k: 'estatus', label: 'Estatus', type: 'radio', options: ['Prospecto', 'En negociación', 'Cerrado'] }
    ] }
  ];
  // Secciones propias del maquetador (no están en el formato impreso)
  var EXTRA_SECTIONS = [
    { id: 'minuto', title: 'Minuto a minuto' },
    { id: 'montaje_elegido', title: 'Montaje elegido y álbum de fotos' },
    { id: 'proveedores', title: 'Proveedores externos (del cliente o contratados por PEG)' }
  ];

  // Pasos del brief (un paso por pantalla); 'generar' es el cierre del planner
  var STEPS = [
    { title: 'Cliente y evento', sections: ['cita', 'cliente', 'evento', 'especificos'] },
    { title: 'Venue', sections: ['venue'] },
    { title: 'Banquete y bebidas', sections: ['menu', 'bebidas'] },
    { title: 'Montaje y mobiliario', sections: ['mobiliario'] },
    { title: 'Amenidades y proveedores', sections: ['amenidades', 'proveedores'] },
    { title: 'Foto, video y servicios', sections: ['foto', 'servicios'] },
    { title: 'Álbum del montaje', sections: ['montaje_elegido'] },
    { title: 'Minuto a minuto', sections: ['minuto'] },
    { title: 'Logística', sections: ['logistica'] },
    { title: 'Interno del planner', sections: ['presupuesto', 'contrato', 'seguimiento'], internal: true },
    { title: 'Generar plano', sections: [], generar: true, internal: true }
  ];

  // ── Estado ────────────────────────────────────────────────
  var _step = 0;
  var _conflictoAvisado = false;
  var _sb = null;
  var _event = null;          // { id, nombre, fecha_evento, venue_id, data: { brief, minuto, montaje, layout } }
  var _isPlanner = false;
  var _isAdmin = false;         // Alex (PrimaveraMC): privilegios más altos en todos los perfiles
  var _perfil = null;           // { nombre, rol, foto } del usuario con sesión activa
  var _capitan = null;          // nombre del capitán con sesión abierta (null = planner o solo lectura)
  var _capitanPermitidos = [];  // ids de eventos si el capitán entró con una clave en data.accesos (rol capitan/coordinador)
  var _rolVista = 'cliente';  // perfil que abrió la contraseña: cliente (invitados) | anfitrion | mesero
  var _dj = false;              // sesión de DJ: solo ve el plano y el minuto a minuto (solo lectura)
  var _cliente = null;          // sesión de acceso por evento (DJ, invitados, anfitriones, meseros): id si es único evento
  var _permitidos = [];         // eventos a los que da acceso esa contraseña (como los capitanes: solo esos)
  var _saveTimer = null;
  var _cambiosPendientes = false;
  var _planoGuardado = null; // el plano tal como está guardado en la base de datos
  var _lastLayoutJson = '';
  var _panel = null;

  function $(id) { return document.getElementById(id); }
  function toast(msg, type) { if (window.App && window.App.showToast) window.App.showToast(msg, type); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function eventIdFromUrl() {
    return new URLSearchParams(location.search).get('evento');
  }
  // Dirección pública del maquetador (para QR y enlaces compartidos, aunque se trabaje en una copia local)
  var PUBLIC_URL = 'https://5410m0n0c001.github.io/maquetador-/';
  // Protocolo de peticiones: se muestra junto al minuto a minuto en todos los perfiles, la ficha y los Markdown
  var AVISO_PETICIONES = 'Para cualquier petición (cambios en la música, dinámicas, anuncios, vocear a un invitado —por ejemplo, por el estacionamiento—, alguna corrección u otro detalle), solicita la hoja de peticiones al coordinador del evento. Por seguridad, el área del DJ es solo para personal autorizado y no se le hacen peticiones directas.';
  function publicEventUrl(id) {
    return PUBLIC_URL + '?evento=' + id;
  }

  function eventUrl(id) {
    return location.origin + location.pathname + '?evento=' + id;
  }
  function client() {
    if (!_sb && window.supabase && window.supabase.createClient) {
      _sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    }
    return _sb;
  }
  function emptyData() {
    return { brief: {}, minuto: [], montaje: { fotos: [] }, proveedores: [], layout: null };
  }

  function fotoDeNombre(texto) {
    var t = normNombre(texto);
    if (!t) return '';
    var hit = PERFIL_FOTOS.find(function (p) { return p.re.test(t); });
    return hit ? hit.foto : '';
  }
  function avatarHtml(p, cls) {
    if (!p || !p.foto) return '';
    return '<img class="perfil-avatar' + (cls ? ' ' + cls : '') + '" src="' + esc(p.foto) + '" alt="' + esc(p.nombre || 'Perfil') + '">';
  }

  // ── Modo planner / solo lectura ───────────────────────────
  function applyMode() {
    document.body.classList.toggle('peg-view-only', !_isPlanner);
    document.body.classList.toggle('modo-admin', _isAdmin);
    document.body.classList.toggle('modo-capitan', !!_capitan);
    document.body.classList.toggle('modo-dj', _dj);
    document.body.classList.toggle('modo-vista', _dj || _permitidos.length > 0);
    if ((_dj || _permitidos.length) && window.PEGDJ) window.PEGDJ.activar(_dj ? 'dj' : _rolVista);
    var btn = $('btn-planner-mode');
    if (btn) {
      var av = avatarHtml(_perfil, 'sm');
      var rolCap = rolActualCapitan();
      var etiqueta = _isPlanner
        ? (_isAdmin ? 'Admin: ' + esc((_perfil && _perfil.nombre) || 'Alex Salomón')
          : _capitan ? esc(rolCap) + ': ' + esc(_capitan)
          : esc((_perfil && _perfil.nombre) || 'Modo planner'))
        : (_dj ? esc((_perfil && _perfil.nombre) || 'DJ · solo ver')
          : _capitan ? esc(rolCap) + ': ' + esc(_capitan) + ' · solo ver'
          : 'Solo lectura');
      btn.innerHTML = (av || '<i class="fa-solid ' + (_isPlanner ? 'fa-unlock' : 'fa-lock') + '"></i>') + ' <b>' + etiqueta + '</b>';
      btn.title = _isPlanner
        ? (_isAdmin ? 'Sesión Admin activa (clic para salir)' : _capitan ? 'Sesión de capitán activa (clic para salir)' : 'Sesión de planner activa (clic para salir)')
        : 'Solo lectura: clic para entrar';
      btn.classList.toggle('active', _isPlanner);
    }
    updateEventBar();
    if (_panel) renderPanel();
  }

  function togglePlanner() {
    if (_dj || _cliente || _permitidos.length) { _dj = false; _cliente = null; _rolVista = 'cliente'; _permitidos = []; _perfil = null; applyMode(); }
    if (_isPlanner || _capitan) {
      if (!confirm(_isAdmin ? '¿Cerrar la sesión de Admin? Quedará en modo de solo lectura.' : _capitan ? '¿Cerrar la sesión de capitán? Quedará en modo de solo lectura.' : '¿Salir del modo planner? Quedará en modo de solo lectura.')) return;
      _isAdmin = false;
      _isPlanner = false;
      _capitan = null;
      _capitanPermitidos = [];
      _perfil = null;
      applyMode();
      toast('Modo solo lectura.', 'info');
      return;
    }
    entrar(function () {});
  }

  function normNombre(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); }
  // Capitán, DJ y anfitrión ven sus eventos en orden cronológico: primero los próximos (el más cercano arriba),
  // después los que ya pasaron (el más reciente primero) y al final los que no tienen fecha
  function ordenCronologico(lista) {
    var hoy = new Date();
    hoy = hoy.getFullYear() + '-' + ('0' + (hoy.getMonth() + 1)).slice(-2) + '-' + ('0' + hoy.getDate()).slice(-2);
    var grupo = function (f) { return !f ? 2 : f >= hoy ? 0 : 1; };
    return lista.slice().sort(function (a, b) {
      var fa = a.fecha_evento || '', fb = b.fecha_evento || '', ga = grupo(fa), gb = grupo(fb);
      if (ga !== gb) return ga - gb;
      return ga === 0 ? fa.localeCompare(fb) : fb.localeCompare(fa);
    });
  }
  // El evento está asignado al capitán si el Staff lo registra como Capitán o Coordinador
  function asignadoA(staff, nombre) {
    var b = normNombre(nombre);
    if (!b) return false;
    return (Array.isArray(staff) ? staff : []).some(function (p) {
      // Acepta variantes de rol (Capitán / Capitan / Capitán de meseros / Coordinador / Coordinadora)
      // y nombre completo o primer nombre (p. ej. "Cristian Góngora" ↔ "Cristian", "Isis" ↔ "Isis Uribe")
      var rol = normNombre(p.rol), a = normNombre(p.nombre);
      if (!a || !/^(capitan|coordinador)/.test(rol)) return false;
      return a === b || a.indexOf(b + ' ') === 0 || (a.length >= 3 && b.indexOf(a + ' ') === 0);
    });
  }
  // Determina el rol exacto del capitán/coordinador en un evento dado ('Coordinador' o 'Capitán')
  function rolEnStaff(staff, nombre) {
    var b = normNombre(nombre);
    if (!b) return '';
    var hit = (Array.isArray(staff) ? staff : []).find(function (p) {
      var rol = normNombre(p.rol), a = normNombre(p.nombre);
      if (!a || !/^(capitan|coordinador)/.test(rol)) return false;
      return a === b || a.indexOf(b + ' ') === 0 || (a.length >= 3 && b.indexOf(a + ' ') === 0);
    });
    if (!hit) return '';
    return /^coordinador/.test(normNombre(hit.rol)) ? 'Coordinador' : 'Capitán';
  }
  function rolActualCapitan() {
    if (!_capitan) return '';
    var r = _event ? rolEnStaff(_event.data && _event.data.staff, _capitan) : '';
    return r || 'Capitán / Coordinador';
  }
  // Determina si el evento pertenece al capitán (por Staff o por acceso de capitán en data.accesos)
  function esEventoDeCapitan(id, staff) {
    if (!_capitan) return false;
    if (_capitanPermitidos.length && id && _capitanPermitidos.indexOf(id) > -1) return true;
    return asignadoA(staff, _capitan);
  }
  // Con sesión de capitán solo se edita el evento asignado; los demás quedan en solo lectura
  function ajustarPermisoCapitan() {
    if (!_capitan) return;
    var antes = _isPlanner;
    _isPlanner = !_event || esEventoDeCapitan(_event.id, _event.data.staff);
    if (_perfil) _perfil.rol = rolActualCapitan();
    if (antes && !_isPlanner) toast('Este evento no te está asignado: solo puedes verlo.', 'warning');
  }
  // ── Acceso: al abrir la app no se muestra nada hasta escribir la contraseña de planner o de capitán ──
  var _accesoListo = false;
  function yaEligio() { document.body.classList.remove('sin-eleccion'); }
  function pedirAcceso(listo) {
    document.body.classList.add('acceso-bloqueado', 'sin-eleccion');
    var gate = document.createElement('div');
    gate.id = 'acceso-gate';
    gate.innerHTML =
      '<form class="acceso-caja" autocomplete="on">' +
        '<img src="assets/logo-primavera.png" alt="Primavera Events Group">' +
        '<h1>Virtual Planner</h1>' +
        '<p class="acceso-sub">Primavera Events Group</p>' +
        '<label class="form-label" for="acceso-clave">Contraseña de planner, capitán, DJ, anfitrión o invitado</label>' +
        '<div class="acceso-clave-wrap">' +
          '<input type="password" id="acceso-clave" class="form-input" autocomplete="current-password" required>' +
          '<button type="button" id="acceso-ver" title="Ver contraseña" aria-label="Ver contraseña"><i class="fa-solid fa-eye"></i></button>' +
        '</div>' +
        '<button type="submit" class="event-btn active">Entrar</button>' +
        '<p class="acceso-error" id="acceso-error" role="alert"></p>' +
      '</form>';
    document.body.appendChild(gate);
    var input = gate.querySelector('#acceso-clave');
    setTimeout(function () { input.focus(); }, 50);
    // Ver u ocultar lo que se escribió
    var ver = gate.querySelector('#acceso-ver');
    ver.onclick = function () {
      var mostrar = input.type === 'password';
      input.type = mostrar ? 'text' : 'password';
      ver.innerHTML = '<i class="fa-solid ' + (mostrar ? 'fa-eye-slash' : 'fa-eye') + '"></i>';
      ver.title = mostrar ? 'Ocultar contraseña' : 'Ver contraseña';
      ver.setAttribute('aria-label', mostrar ? 'Ocultar contraseña' : 'Ver contraseña');
      input.focus();
    };
    gate.querySelector('form').onsubmit = function (e) {
      e.preventDefault();
      var pwd = String(input.value || '').trim();
      var cap = CAPITANES.find(function (c) { return c.clave === pwd; });
      if (pwd === ADMIN_PASSWORD) {
        _isAdmin = true; _capitan = null; _capitanPermitidos = [];
        _perfil = { nombre: 'Alex Salomón', rol: 'Admin', foto: 'assets/perfil-alex.jpg' };
      } else if (pwd === PLANNER_PASSWORD) {
        _isAdmin = false; _capitan = null; _capitanPermitidos = [];
        _perfil = { nombre: 'Jessy y Richard', rol: 'Planner', foto: 'assets/perfil-jessy-richard.jpg' };
      } else if (cap) {
        _isAdmin = false; _capitan = cap.nombre; _capitanPermitidos = [];
        _perfil = { nombre: cap.nombre, rol: 'Capitán / Coordinador', foto: cap.foto || fotoDeNombre(cap.nombre) };
      } else {
        // Accesos por evento (data.accesos = [{ rol: 'dj' | 'cliente' | 'anfitrion' | 'mesero' | 'capitan', nombre, clave }]):
        // LA CONTRASEÑA IDENTIFICA EL EVENTO, sin importar la URL.
        var sb = client();
        if (!sb || !pwd) { gate.querySelector('#acceso-error').textContent = 'Contraseña incorrecta.'; input.select(); return; }
        sb.from(TABLE).select('id,nombre,fecha_evento,accesos:data->accesos').filter('data->accesos', 'cs', JSON.stringify([{ clave: pwd }])).limit(50).then(function (res) {
          var lista = (res && !res.error && res.data) || [];
          if (!lista.length) { gate.querySelector('#acceso-error').textContent = 'Contraseña incorrecta.'; input.select(); return; }
          // Si la misma contraseña está en varios eventos: el próximo por fecha (si ya pasaron todos, el más reciente)
          var hoy = new Date(); hoy.setHours(0, 0, 0, 0);
          var fechaDe = function (e) { return e.fecha_evento ? new Date(e.fecha_evento + 'T12:00:00') : new Date(0); };
          var proximos = lista.filter(function (e) { return fechaDe(e) >= hoy; }).sort(function (a, b) { return fechaDe(a) - fechaDe(b); });
          var ev = proximos[0] || lista.sort(function (a, b) { return fechaDe(b) - fechaDe(a); })[0];
          var acceso = (ev.accesos || []).find(function (a) { return a.clave === pwd; }) || {};
          // Si el acceso en data.accesos tiene rol de capitán/coordinador, entra con el mismo flujo completo de capitán
          if (/^(capitan|coordinador)/.test(normNombre(acceso.rol))) {
            _isAdmin = false;
            _capitan = acceso.nombre || 'Capitán';
            _capitanPermitidos = lista.map(function (e) { return e.id; });
            _perfil = { nombre: _capitan, rol: 'Capitán', foto: fotoDeNombre(_capitan) };
            _permitidos = []; _cliente = null; _dj = false;
            _isPlanner = true;
            history.replaceState(null, '', location.pathname);
            applyMode();
            _accesoListo = true;
            gate.remove();
            document.body.classList.remove('acceso-bloqueado');
            toast('Sesión de capitán: ' + _capitan + '.', 'success');
            listo();
            return;
          }
          _isAdmin = false;
          _dj = acceso.rol === 'dj';
          _rolVista = acceso.rol === 'mesero' ? 'mesero' : acceso.rol === 'anfitrion' ? 'anfitrion' : 'cliente';
          _capitan = null; _capitanPermitidos = []; _isPlanner = false;
          var nomAcc = _dj
            ? (acceso.nombre || (pwd === 'DJ' ? 'DJ Alfred' : 'DJ'))
            : _rolVista === 'mesero' ? (acceso.nombre || 'Meseros')
            : _rolVista === 'anfitrion' ? (acceso.nombre || 'Anfitriones')
            : (acceso.nombre && !/^anfitri/i.test(acceso.nombre) ? acceso.nombre : 'Invitados');
          var rolEtq = _dj ? 'DJ' : _rolVista === 'mesero' ? 'Meseros' : _rolVista === 'anfitrion' ? 'Anfitriones' : 'Invitados';
          _perfil = { nombre: nomAcc, rol: rolEtq, foto: fotoDeNombre(nomAcc + (pwd === 'DJ' ? ' Alfred' : '')) };
          _permitidos = lista.map(function (e) { return e.id; });
          _cliente = lista.length === 1 ? ev.id : null;
          history.replaceState(null, '', location.pathname);
          applyMode();
          _accesoListo = true;
          gate.remove();
          document.body.classList.remove('acceso-bloqueado');
          toast((_dj ? 'Perfil DJ: ' : 'Bienvenida: ') + nomAcc + '.', 'success');
          listo();
        });
        return;
      }
      _isPlanner = true;
      applyMode();
      _accesoListo = true;
      gate.remove();
      document.body.classList.remove('acceso-bloqueado');
      toast(_isAdmin ? 'Sesión Admin: Alex (acceso total).' : _capitan ? 'Sesión de capitán: ' + _capitan + '.' : 'Modo planner: Jessy y Richard.', 'success');
      listo();
    };
  }

  // Pide la contraseña; abre sesión de admin, planner o capitán
  function entrar(next, soloPlanner) {
    var pwd = prompt(soloPlanner ? 'Contraseña de admin o planner:' : 'Contraseña de admin, planner o capitán:');
    if (pwd === null) return;
    pwd = String(pwd).trim();
    if (pwd === ADMIN_PASSWORD) {
      _isAdmin = true;
      _capitan = null;
      _capitanPermitidos = [];
      _perfil = { nombre: 'Alex Salomón', rol: 'Admin', foto: 'assets/perfil-alex.jpg' };
      _isPlanner = true;
      applyMode();
      toast('Sesión Admin: Alex Salomón (acceso total).', 'success');
      next();
      return;
    }
    if (pwd === PLANNER_PASSWORD) {
      _isAdmin = false;
      _capitan = null;
      _capitanPermitidos = [];
      _perfil = { nombre: 'Jessy y Richard', rol: 'Planner', foto: 'assets/perfil-jessy-richard.jpg' };
      _isPlanner = true;
      applyMode();
      toast('Modo planner: Jessy y Richard.', 'success');
      next();
      return;
    }
    var cap = CAPITANES.find(function (c) { return c.clave === pwd; });
    if (!cap) { toast('Contraseña incorrecta.', 'error'); return; }
    if (soloPlanner) { toast('Esta acción es solo para admin o planner.', 'warning'); return; }
    _isAdmin = false;
    _capitan = cap.nombre;
    _capitanPermitidos = [];
    _perfil = { nombre: cap.nombre, rol: 'Capitán', foto: cap.foto || fotoDeNombre(cap.nombre) };
    _isPlanner = true;
    ajustarPermisoCapitan();
    applyMode();
    if (_isPlanner) toast('Sesión de capitán: ' + cap.nombre + '.', 'success');
    if (_isPlanner || !_event) next();
  }

  // ── Guardado ──────────────────────────────────────────────
  function setStatus(text, kind) {
    var el = $('event-save-status');
    if (!el) return;
    el.textContent = text;
    el.className = 'event-status' + (kind ? ' ' + kind : '');
  }

  function saveLocalCopy() {
    if (!_event) return;
    try { localStorage.setItem(LOCAL_PREFIX + _event.id, JSON.stringify(_event)); } catch (e) { /* cuota llena */ }
  }

  function scheduleSave() {
    if (!_event || !_isPlanner) return;
    setStatus('Guardando…', 'pending');
    _cambiosPendientes = true;
    clearTimeout(_saveTimer);
    _saveTimer = setTimeout(saveNow, 1200);
  }
  // Al cerrar un panel: si quedó un cambio sin guardar, se guarda ya
  function guardarPendiente() {
    if (!_cambiosPendientes || !_event || !_isPlanner) return;
    clearTimeout(_saveTimer);
    saveNow();
  }

  // Al salir de un evento (ir al inicio, crear otro, maquetar un salón): se guarda lo pendiente y se suelta,
  // para que el plano que se arme después NO se guarde encima de este evento
  function soltarEvento() {
    if (!_event) return;
    if (_isPlanner && window.App && window.App.getLayout) {
      var json = JSON.stringify(window.App.getLayout());
      if (json !== _lastLayoutJson) { _event.data.layout = JSON.parse(json); _cambiosPendientes = true; }
    }
    guardarPendiente();
    _event = null;
    _lastLayoutJson = '';
    if (_capitan) { ajustarPermisoCapitan(); applyMode(); }
    else updateEventBar();
  }

  // Qué se perdería del plano guardado si se guarda el actual (cambio de salón o terreno, muchos elementos
  // o invitados de menos). Vacío si el cambio es normal.
  function perdidasDelPlano(antes, ahora) {
    if (!antes || !ahora) return [];
    var r = [];
    var els = function (l) { return (l.elements || []).filter(function (e) { return !e.bg2d; }); };
    if (!els(antes).length) return r; // plano vacío (evento nuevo): no hay nada que perder
    var pases = function (l) {
      return (l.elements || []).reduce(function (s, e) {
        return s + ((e.mesaConfig && e.mesaConfig.invitados) || []).reduce(function (t, i) { return t + (parseInt(i.pases, 10) || 1); }, 0);
      }, 0);
    };
    if ((antes.venueId || null) !== (ahora.venueId || null)) r.push('el plano se cambia por otro salón o plantilla');
    else if (JSON.stringify(antes.terrain || {}) !== JSON.stringify(ahora.terrain || {})) r.push('cambia el tamaño del terreno');
    var menos = els(antes).length - els(ahora).length;
    if (menos >= 5) r.push('se quitan ' + menos + ' elementos del plano');
    var sinInv = pases(antes) - pases(ahora);
    if (sinInv >= 5) r.push('se quitan ' + sinInv + ' invitados de las mesas');
    return r;
  }

  // Ventana que pide la contraseña de planner para autorizar algo delicado (borrar mucho del plano, reiniciarlo…)
  var _pidiendoClave = false;
  function pedirClavePlanner(titulo, mensajeHtml, listo) {
    var m = document.createElement('div');
    m.className = 'venue-picker-overlay';
    m.style.zIndex = 60000;
    m.innerHTML = '<form class="venue-picker clave-planner" style="max-width:460px">' +
      '<div class="venue-picker-head"><h2><i class="fa-solid fa-shield-halved"></i> ' + esc(titulo) + '</h2></div>' + mensajeHtml +
      '<label class="form-label" for="clave-planner-input">Contraseña de admin o planner</label>' +
      '<input type="password" id="clave-planner-input" class="form-input" style="width:100%;margin:6px 0 4px" autocomplete="off">' +
      '<p class="acceso-error" id="clave-planner-error" role="alert"></p>' +
      '<div class="vale-acciones"><button type="submit" class="event-btn active">Autorizar</button>' +
      '<button type="button" class="event-btn" id="clave-planner-cancelar">Cancelar</button></div></form>';
    document.body.appendChild(m);
    var inp = m.querySelector('#clave-planner-input');
    setTimeout(function () { inp.focus(); }, 50);
    m.querySelector('#clave-planner-cancelar').onclick = function () { m.remove(); listo(false); };
    m.querySelector('form').onsubmit = function (e) {
      e.preventDefault();
      var v = String(inp.value || '').trim();
      if (v !== PLANNER_PASSWORD && v !== ADMIN_PASSWORD) { m.querySelector('#clave-planner-error').textContent = 'Contraseña incorrecta. Solo admin o planner puede autorizarlo.'; inp.select(); return; }
      m.remove();
      _autorizadoHasta = Date.now() + 60000; // la autorización vale un minuto (no se vuelve a pedir al guardar lo autorizado)
      listo(true);
    };
  }
  var _autorizadoHasta = 0;
  function regresarPlanoGuardado(aviso) {
    clearTimeout(_saveTimer);
    _cambiosPendientes = false;
    _event.data.layout = JSON.parse(JSON.stringify(_planoGuardado));
    if (window.App && window.App.loadLayout) window.App.loadLayout(_event.data.layout);
    _lastLayoutJson = window.App && window.App.getLayout ? JSON.stringify(window.App.getLayout()) : '';
    setStatus('Guardado', 'ok');
    toast(aviso || 'No se guardó: el plano regresó a como estaba guardado.', 'warning');
  }

  function saveNow(autorizado, desdeAnfitrion) {
    var puedeAnfitrion = !!(desdeAnfitrion && (_rolVista === 'anfitrion' || _isPlanner));
    if (!_event || (!_isPlanner && !puedeAnfitrion) || !client()) return;
    if (autorizado !== true) autorizado = !desdeAnfitrion && Date.now() < _autorizadoHasta; // setTimeout no manda argumentos; solo "true" o una autorización reciente
    var ev = _event;
    // Un plano no se pierde: borrar mucho, vaciarlo o cambiarlo por otra plantilla requiere la contraseña de planner.
    // Sin ella no se guarda y el plano regresa a como estaba guardado.
    var perdidas = perdidasDelPlano(_planoGuardado, _event.data.layout);
    // Anfitrión ("Asignar invitados"): su guardado parte del plano guardado, así que solo puede quitar invitados (sus propios
    // nombres), nunca elementos. Basta con que confirme; no se le pide la contraseña de planner.
    // Si no confirma, sus cambios siguen en el panel para que los corrija.
    if (perdidas.length && !autorizado && desdeAnfitrion) {
      if (!window.confirm('Vas a quitar invitados de tus mesas:\n\n• ' + perdidas.join('\n• ') + '\n\n¿Seguro que quieres guardar?')) {
        _event.data.layout = JSON.parse(JSON.stringify(_planoGuardado));
        return Promise.resolve('sin_confirmar');
      }
      autorizado = true;
    } else if (perdidas.length && !autorizado) {
      if (_pidiendoClave) return Promise.resolve('esperando');
      _pidiendoClave = true;
      clearTimeout(_saveTimer);
      return new Promise(function (resolver) {
        pedirClavePlanner('Cambio grande en el plano',
          '<p>Vas a guardar en <b>' + esc(_event.nombre) + '</b>:</p><ul>' + perdidas.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' +
          '<p>Para que un plano no se pierda, esto solo lo autoriza el planner. Si cancelas, el plano regresa a como estaba guardado.</p>',
          function (ok) {
            _pidiendoClave = false;
            if (ok) resolver(saveNow(true, desdeAnfitrion));
            else { regresarPlanoGuardado(); resolver('cancelado'); }
          });
      });
    }
    _cambiosPendientes = false;
    if (!desdeAnfitrion) {
      syncMinuto(_event.data);
      var b = _event.data.brief || {};
      _event.nombre = b.festejados || b.cliente_nombre || _event.nombre || 'Evento sin nombre';
      _event.fecha_evento = b.fecha_evento || null;
      _event.venue_id = (_event.data.layout && _event.data.layout.venueId) || null;
    }
    saveLocalCopy();
    updateEventBar();
    // Solo se guarda si nadie más lo modificó desde que se abrió (si no, se sobrescribirían sus cambios)
    // Con autorización del planner se manda una marca que la base de datos exige para aceptar un borrado grande
    var datos = autorizado && perdidas.length ? Object.assign({}, _event.data, { _autorizaBorrado: new Date().toISOString() }) : _event.data;
    var q = client().from(TABLE).update({
      nombre: _event.nombre,
      fecha_evento: _event.fecha_evento,
      venue_id: _event.venue_id,
      data: datos
    }).eq('id', _event.id);
    if (_event.updated_at) q = q.eq('updated_at', _event.updated_at);
    return q.select('updated_at').then(function (res) {
      if (res.error && /borrado masivo/i.test(res.error.message || '')) {
        // La base de datos rechazó un borrado grande sin autorización: el plano guardado sigue intacto
        regresarPlanoGuardado('La base de datos no permitió borrar gran parte del plano sin la contraseña de planner. El plano regresó a como estaba guardado.');
        return 'bloqueado';
      }
      if (res.error) {
        setStatus('Sin conexión · guardado en este equipo', 'error');
        console.warn('[Eventos] Error al guardar:', res.error);
        return 'error';
      } else if (!res.data || !res.data.length) {
        setStatus('No guardado: cambió en otro dispositivo', 'error');
        if (!_conflictoAvisado) {
          _conflictoAvisado = true;
          alert('Este evento se modificó en otro dispositivo o pestaña después de que lo abriste. Para no borrar esos cambios, lo que hiciste aquí NO se guardó. Recarga la página para ver la versión más reciente.');
        }
        return 'conflicto';
      } else {
        ev.updated_at = res.data[0].updated_at;
        if (_event === ev) { setStatus('Guardado', 'ok'); _planoGuardado = JSON.parse(JSON.stringify(ev.data.layout || null)); }
        return 'ok';
      }
    });
  }

  // Guardado de invitados por mesa desde el panel del anfitrión ("Asignar invitados").
  // Parte siempre de _planoGuardado para no permitir crear, borrar ni mover mesas ni tocar nada del resto del evento.
  function esMesaBanqueteLayout(e) {
    if (!e || e.bg2d || !e.type) return false;
    if (/^(table_periquera|lounge_set)/.test(e.type)) return false;
    if (/^(table_cake|table_gifts|table_candy|table_shots|table_buffet|table_photographers)$/.test(e.type)) return false;
    if (/^table_honor/.test(e.type)) return true;
    return e.type === 'table_imperial' || /^table_/.test(e.type);
  }
  function guardarMesasAnfitrion(mapaCambios) {
    if (!_event || !_planoGuardado || !(_rolVista === 'anfitrion' || _isPlanner) || !client()) {
      return Promise.resolve('error');
    }
    var nuevoLayout = JSON.parse(JSON.stringify(_planoGuardado));
    var els = Array.isArray(nuevoLayout.elements) ? nuevoLayout.elements : [];
    els.forEach(function (el, idx) {
      if (!esMesaBanqueteLayout(el)) return;
      var clave = el.id || ('_idx_' + idx);
      var cambio = mapaCambios && mapaCambios[clave];
      if (!cambio) return;
      var antesInv = (el.mesaConfig && Array.isArray(el.mesaConfig.invitados)) ? el.mesaConfig.invitados : [];
      var limpia = (Array.isArray(cambio.invitados) ? cambio.invitados : []).map(function (g) {
        var nom = String((g && g.nombre) || '').trim();
        var pas = parseInt(g && g.pases, 10);
        if (isNaN(pas) || pas < 1) pas = 1;
        return { nombre: nom, pases: pas };
      }).filter(function (g) { return g.nombre.length > 0; });
      // Nunca sobrescribir una mesa con lista vacía encima de una que tenía invitados si el usuario no la vació a mano
      if (antesInv.length > 0 && limpia.length === 0 && !cambio.vaciadaAMano) return;
      if (!el.mesaConfig) el.mesaConfig = {};
      el.mesaConfig.invitados = limpia;
      // Criterio: con lista de invitados cada mesa lleva tantas sillas como personas
      if (limpia.length > 0) {
        el.chairs = limpia.reduce(function (s, g) { return s + g.pases; }, 0);
      }
    });
    _event.data.layout = nuevoLayout;
    _conflictoAvisado = false;
    var p = saveNow(false, true);
    if (!p) {
      _event.data.layout = JSON.parse(JSON.stringify(_planoGuardado));
      return Promise.resolve('error');
    }
    return p.then(function (r) {
      if (r === 'ok') {
        if (window.App && window.App.loadLayout) window.App.loadLayout(_event.data.layout);
        _lastLayoutJson = window.App && window.App.getLayout ? JSON.stringify(window.App.getLayout()) : '';
      } else if (r === 'conflicto' || r === 'error') {
        _event.data.layout = JSON.parse(JSON.stringify(_planoGuardado));
      }
      return r;
    });
  }

  // ── Flujo de aprobación para data.aportaAnfitrion ──
  var APORTA_ESTADOS = { pendiente: 1, aprobado: 1, rechazado: 1 };
  function aportaEstado(item) {
    if (!item || typeof item !== 'object') return 'pendiente';
    if (item.quitar) return 'pendiente';
    return APORTA_ESTADOS[item.estado] ? item.estado : 'pendiente';
  }
  function aportaAprobado(item) {
    return !!(item && item.estado === 'aprobado' && !item.quitar);
  }
  function aportaTieneServicio(s) {
    return !!(s && (s.servicio || s.proveedor || s.telefono || s.llegada || s.hora || s.fin || s.notas));
  }
  function aportaTieneAlimentos(al) {
    return !!(al && (al.tipo || al.descripcion || al.hora || al.fin || al.notas));
  }
  function aportaTieneBebidas(beb) {
    return !!(beb && (beb.descripcion || beb.notas));
  }
  function aportaTieneInsumo(it) {
    return !!(it && (it.insumo || it.cantidad || it.notas));
  }
  function contarPendientesAporta(ap) {
    if (!ap || typeof ap !== 'object') return 0;
    var n = 0;
    (Array.isArray(ap.servicios) ? ap.servicios : []).forEach(function (s) {
      if (!s || (!aportaTieneServicio(s) && !s.quitar)) return;
      if (s.quitar || aportaEstado(s) === 'pendiente') n++;
    });
    var al = ap.alimentos && typeof ap.alimentos === 'object' ? ap.alimentos : null;
    if (al && (aportaTieneAlimentos(al) || al.quitar) && (al.quitar || aportaEstado(al) === 'pendiente')) n++;
    var beb = ap.bebidas && typeof ap.bebidas === 'object' ? ap.bebidas : null;
    if (beb && (aportaTieneBebidas(beb) || beb.quitar) && (beb.quitar || aportaEstado(beb) === 'pendiente')) n++;
    (Array.isArray(ap.insumos) ? ap.insumos : []).forEach(function (it) {
      if (!it || (!aportaTieneInsumo(it) && !it.quitar)) return;
      if (it.quitar || aportaEstado(it) === 'pendiente') n++;
    });
    (Array.isArray(ap.archivos) ? ap.archivos : []).forEach(function (f) {
      if (f && f.url && !f.revisado) n++;
    });
    return n;
  }
  function _nuevoAportaId(pref) {
    return pref + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }
  function _igualesCamposAporta(a, b, keys) {
    return keys.every(function (k) {
      return String((a && a[k]) || '').trim() === String((b && b[k]) || '').trim();
    });
  }
  function _copiarMetaEstadoAporta(dst, src) {
    dst.estado = (src && APORTA_ESTADOS[src.estado]) ? src.estado : 'pendiente';
    if (src && src.nota) dst.nota = String(src.nota).trim();
    if (src && src.revisado) dst.revisado = String(src.revisado);
    if (src && src.quitar) { dst.quitar = true; dst.estado = 'pendiente'; }
  }

  // Normaliza data.aportaAnfitrion antes de guardar comparando contra lo ya guardado en BD (prev):
  // todo elemento nuevo o editado vuelve a estado 'pendiente'; quitar uno aprobado genera solicitud (quitar: true).
  function normalizarAportaAnfitrion(raw, prev) {
    raw = raw && typeof raw === 'object' ? raw : {};
    prev = prev && typeof prev === 'object' ? prev : {};
    var SERV_KEYS = ['servicio', 'proveedor', 'telefono', 'llegada', 'hora', 'fin', 'notas'];
    var AL_KEYS = ['tipo', 'descripcion', 'hora', 'fin', 'notas'];
    var BEB_KEYS = ['descripcion', 'notas'];
    var INS_KEYS = ['insumo', 'cantidad', 'notas'];

    var prevServs = Array.isArray(prev.servicios) ? prev.servicios : [];
    var usadosS = {};
    var servs = [];
    (Array.isArray(raw.servicios) ? raw.servicios : []).forEach(function (s) {
      s = s || {};
      var clean = {
        _id: String(s._id || '').trim(),
        servicio: String(s.servicio || '').trim(),
        proveedor: String(s.proveedor || '').trim(),
        telefono: String(s.telefono || '').trim(),
        llegada: String(s.llegada || '').trim(),
        hora: String(s.hora || '').trim(),
        fin: String(s.fin || '').trim(),
        notas: String(s.notas || '').trim()
      };
      if (!aportaTieneServicio(clean) && !s.quitar) return;
      var matchIdx = -1;
      if (clean._id) {
        for (var i = 0; i < prevServs.length; i++) {
          if (!usadosS[i] && prevServs[i] && prevServs[i]._id === clean._id) { matchIdx = i; break; }
        }
      }
      if (matchIdx < 0 && typeof s._origIdx === 'number' && s._origIdx >= 0 && prevServs[s._origIdx] && !usadosS[s._origIdx]) {
        matchIdx = s._origIdx;
      }
      if (matchIdx < 0) {
        for (var j = 0; j < prevServs.length; j++) {
          if (!usadosS[j] && prevServs[j] && _igualesCamposAporta(clean, prevServs[j], SERV_KEYS)) { matchIdx = j; break; }
        }
      }
      var match = matchIdx >= 0 ? prevServs[matchIdx] : null;
      if (matchIdx >= 0) usadosS[matchIdx] = true;
      if (!clean._id) clean._id = (match && match._id) || _nuevoAportaId('as_');
      if (match && s.quitar && (match.estado === 'aprobado' || match.quitar)) {
        SERV_KEYS.forEach(function (k) { clean[k] = String(match[k] || '').trim(); });
        clean.estado = 'pendiente';
        clean.quitar = true;
      } else if (match && _igualesCamposAporta(clean, match, SERV_KEYS)) {
        _copiarMetaEstadoAporta(clean, match);
      } else {
        clean.estado = 'pendiente';
      }
      servs.push(clean);
    });

    var rawAl = raw.alimentos && typeof raw.alimentos === 'object' ? raw.alimentos : {};
    var prevAl = prev.alimentos && typeof prev.alimentos === 'object' ? prev.alimentos : {};
    var alimentos = {
      tipo: String(rawAl.tipo || '').trim(),
      descripcion: String(rawAl.descripcion || '').trim(),
      hora: String(rawAl.hora || '').trim(),
      fin: String(rawAl.fin || '').trim(),
      notas: String(rawAl.notas || '').trim()
    };
    if (rawAl.quitar && (prevAl.estado === 'aprobado' || prevAl.quitar)) {
      AL_KEYS.forEach(function (k) { alimentos[k] = String(prevAl[k] || '').trim(); });
      alimentos.estado = 'pendiente';
      alimentos.quitar = true;
    } else if (!aportaTieneAlimentos(alimentos)) {
      if (prevAl.estado === 'aprobado' || prevAl.quitar) {
        AL_KEYS.forEach(function (k) { alimentos[k] = String(prevAl[k] || '').trim(); });
        alimentos.estado = 'pendiente';
        alimentos.quitar = true;
      }
    } else if (aportaTieneAlimentos(prevAl) && _igualesCamposAporta(alimentos, prevAl, AL_KEYS)) {
      _copiarMetaEstadoAporta(alimentos, prevAl);
    } else {
      alimentos.estado = 'pendiente';
    }

    var rawBeb = raw.bebidas && typeof raw.bebidas === 'object' ? raw.bebidas : {};
    var prevBeb = prev.bebidas && typeof prev.bebidas === 'object' ? prev.bebidas : {};
    var bebidas = {
      descripcion: String(rawBeb.descripcion || '').trim(),
      notas: String(rawBeb.notas || '').trim()
    };
    if (rawBeb.quitar && (prevBeb.estado === 'aprobado' || prevBeb.quitar)) {
      BEB_KEYS.forEach(function (k) { bebidas[k] = String(prevBeb[k] || '').trim(); });
      bebidas.estado = 'pendiente';
      bebidas.quitar = true;
    } else if (!aportaTieneBebidas(bebidas)) {
      if (prevBeb.estado === 'aprobado' || prevBeb.quitar) {
        BEB_KEYS.forEach(function (k) { bebidas[k] = String(prevBeb[k] || '').trim(); });
        bebidas.estado = 'pendiente';
        bebidas.quitar = true;
      }
    } else if (aportaTieneBebidas(prevBeb) && _igualesCamposAporta(bebidas, prevBeb, BEB_KEYS)) {
      _copiarMetaEstadoAporta(bebidas, prevBeb);
    } else {
      bebidas.estado = 'pendiente';
    }

    var prevIns = Array.isArray(prev.insumos) ? prev.insumos : [];
    var usadosI = {};
    var insumos = [];
    (Array.isArray(raw.insumos) ? raw.insumos : []).forEach(function (it) {
      it = it || {};
      var clean = {
        _id: String(it._id || '').trim(),
        insumo: String(it.insumo || '').trim(),
        cantidad: String(it.cantidad || '').trim(),
        notas: String(it.notas || '').trim()
      };
      if (!aportaTieneInsumo(clean) && !it.quitar) return;
      var matchIdx = -1;
      if (clean._id) {
        for (var i = 0; i < prevIns.length; i++) {
          if (!usadosI[i] && prevIns[i] && prevIns[i]._id === clean._id) { matchIdx = i; break; }
        }
      }
      if (matchIdx < 0 && typeof it._origIdx === 'number' && it._origIdx >= 0 && prevIns[it._origIdx] && !usadosI[it._origIdx]) {
        matchIdx = it._origIdx;
      }
      if (matchIdx < 0) {
        for (var j = 0; j < prevIns.length; j++) {
          if (!usadosI[j] && prevIns[j] && _igualesCamposAporta(clean, prevIns[j], INS_KEYS)) { matchIdx = j; break; }
        }
      }
      var match = matchIdx >= 0 ? prevIns[matchIdx] : null;
      if (matchIdx >= 0) usadosI[matchIdx] = true;
      if (!clean._id) clean._id = (match && match._id) || _nuevoAportaId('ai_');
      if (match && it.quitar && (match.estado === 'aprobado' || match.quitar)) {
        INS_KEYS.forEach(function (k) { clean[k] = String(match[k] || '').trim(); });
        clean.estado = 'pendiente';
        clean.quitar = true;
      } else if (match && _igualesCamposAporta(clean, match, INS_KEYS)) {
        _copiarMetaEstadoAporta(clean, match);
      } else {
        clean.estado = 'pendiente';
      }
      insumos.push(clean);
    });

    var prevArch = Array.isArray(prev.archivos) ? prev.archivos : [];
    var archivos = (Array.isArray(raw.archivos) ? raw.archivos : []).map(function (f) {
      f = f || {};
      var url = String(f.url || '').trim();
      if (!url) return null;
      var path = String(f.path || '').trim();
      var item = {
        nombre: String(f.nombre || 'Archivo').trim(),
        url: url,
        path: path,
        kb: parseInt(f.kb, 10) || 0,
        subido: String(f.subido || new Date().toISOString())
      };
      var matchF = prevArch.find(function (pf) {
        return pf && ((path && pf.path === path) || pf.url === url);
      });
      if (matchF && matchF.revisado) item.revisado = String(matchF.revisado);
      return item;
    }).filter(Boolean);

    return {
      servicios: servs,
      alimentos: alimentos,
      bebidas: bebidas,
      insumos: insumos,
      archivos: archivos,
      actualizado: new Date().toISOString()
    };
  }

  // Sube un PDF o imagen del anfitrión al bucket maquetador-fotos (<eventId>/aporta/<timestamp>_<safeName>)
  var MAX_APORTA_BYTES = 10 * 1024 * 1024;
  function subirArchivoAporta(file) {
    if (!_event || !(_rolVista === 'anfitrion' || _isPlanner) || !client()) {
      return Promise.reject(new Error('No está disponible la carga de archivos en este momento.'));
    }
    if (!file) return Promise.reject(new Error('Selecciona un archivo.'));
    if (file.size > MAX_APORTA_BYTES) {
      return Promise.reject(new Error('El archivo supera el límite de 10 MB.'));
    }
    var esValido = file.type === 'application/pdf' || /^image\//i.test(file.type || '') ||
      /\.(pdf|png|jpe?g|webp|gif|heic)$/i.test(file.name || '');
    if (!esValido) {
      return Promise.reject(new Error('Solo se aceptan archivos PDF o imágenes.'));
    }
    var safeName = String(file.name || 'archivo')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9._-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 80) || 'archivo';
    var path = _event.id + '/aporta/' + Date.now() + '_' + safeName;
    var contentType = file.type || (/\.pdf$/i.test(file.name || '') ? 'application/pdf' : 'application/octet-stream');
    return client().storage.from(BUCKET_ARCHIVOS).upload(path, file, { contentType: contentType }).then(function (res) {
      if (res.error) throw res.error;
      var pub = client().storage.from(BUCKET_ARCHIVOS).getPublicUrl(path);
      return {
        nombre: String(file.name || safeName),
        url: pub.data.publicUrl,
        path: path,
        kb: Math.max(1, Math.round(file.size / 1024)),
        subido: new Date().toISOString()
      };
    });
  }

  // Guardado de data.aportaAnfitrion desde el panel del anfitrión ("Servicios y alimentos que traemos").
  // Lee la versión más reciente del evento, fusiona SOLO data.aportaAnfitrion y guarda con saveNow(false, true)
  // reutilizando el control updated_at y la sesión de contraseña del anfitrión. Nunca toca el plano ni otros datos.
  function guardarAportaAnfitrion(aporta) {
    if (!_event || !(_rolVista === 'anfitrion' || _isPlanner) || !client()) {
      return Promise.resolve('error');
    }
    var evId = _event.id;
    var previoData = _event.data;
    var previoUpdated = _event.updated_at;
    var previoPlano = _planoGuardado;
    var previoNombre = _event.nombre;
    var previoFecha = _event.fecha_evento;
    var previoVenue = _event.venue_id;
    return client().from(TABLE).select('*').eq('id', evId).maybeSingle().then(function (res) {
      if (!_event || _event.id !== evId) return 'error';
      if (res.error || !res.data) {
        console.warn('[Eventos] Error al leer evento antes de guardar aportaAnfitrion:', res.error);
        return 'error';
      }
      var fresh = res.data;
      var freshData = Object.assign(emptyData(), fresh.data || {});
      freshData.montaje = Object.assign({ fotos: [] }, freshData.montaje || {});
      if (!Array.isArray(freshData.proveedores)) freshData.proveedores = [];
      freshData.aportaAnfitrion = normalizarAportaAnfitrion(aporta, freshData.aportaAnfitrion);
      _event.nombre = fresh.nombre;
      _event.fecha_evento = fresh.fecha_evento;
      _event.venue_id = fresh.venue_id;
      _event.updated_at = fresh.updated_at;
      _event.data = freshData;
      _planoGuardado = JSON.parse(JSON.stringify(freshData.layout || null));
      _conflictoAvisado = false;
      var p = saveNow(false, true);
      if (!p) {
        _event.nombre = previoNombre;
        _event.fecha_evento = previoFecha;
        _event.venue_id = previoVenue;
        _event.updated_at = previoUpdated;
        _event.data = previoData;
        _planoGuardado = previoPlano;
        return 'error';
      }
      return p.then(function (r) {
        if (r !== 'ok') {
          _event.nombre = previoNombre;
          _event.fecha_evento = previoFecha;
          _event.venue_id = previoVenue;
          _event.updated_at = previoUpdated;
          _event.data = previoData;
          _planoGuardado = previoPlano;
        }
        return r;
      });
    }, function (err) {
      console.warn('[Eventos] Sin conexión al guardar aportaAnfitrion:', err);
      return 'error';
    });
  }

  // Botón Guardar: actualiza el evento abierto en ese momento (mismo evento, mismo nombre)
  function guardarAhora() {
    if (!_event) return;
    ensurePlanner(function () {
      if (window.App && window.App.getLayout) {
        _lastLayoutJson = JSON.stringify(window.App.getLayout());
        _event.data.layout = JSON.parse(_lastLayoutJson);
      }
      clearTimeout(_saveTimer);
      setStatus('Guardando…', 'pending');
      _conflictoAvisado = false; // al guardar a mano siempre se avisa si hubo conflicto
      var p = saveNow();
      if (!p) return;
      p.then(function (r) {
        if (r === 'ok') toast('Evento guardado: ' + _event.nombre + '.', 'success');
        else if (r === 'error') toast('Sin conexión: se guardó solo en este equipo. Vuelve a guardar cuando haya internet.', 'error');
      });
    });
  }

  // El plano cambia dentro de app.js: se compara cada pocos segundos y se guarda si cambió
  function watchLayout() {
    setInterval(function () {
      if (!_event || !_isPlanner || !window.App || !window.App.getLayout) return;
      var json = JSON.stringify(window.App.getLayout());
      if (json !== _lastLayoutJson) {
        _lastLayoutJson = json;
        _event.data.layout = JSON.parse(json);
        scheduleSave();
      }
    }, 4000);
  }

  // ── Cargar / crear eventos ────────────────────────────────
  var _cargaActual = 0; // solo la última carga pedida puede aplicarse (evita que una respuesta lenta pise a otra)
  function loadEvent(id) {
    var miCarga = ++_cargaActual;
    setStatus('Cargando evento…', 'pending');
    var local = null;
    try { local = JSON.parse(localStorage.getItem(LOCAL_PREFIX + id) || 'null'); } catch (e) { local = null; }
    var sb = client();
    var req = sb ? sb.from(TABLE).select('*').eq('id', id).maybeSingle() : Promise.resolve({ error: { message: 'Sin Supabase' } });
    return req.then(function (res) {
      if (miCarga !== _cargaActual) return null; // ya se pidió otro evento después
      var row = res && !res.error ? res.data : null;
      if (!row && local) {
        row = local;
        toast('Sin conexión: se muestra la última copia guardada en este equipo.', 'warning');
      }
      if (!row) {
        setStatus('', '');
        toast('No se encontró el evento.', 'error');
        return;
      }
      if (_permitidos.length && _permitidos.indexOf(row.id) < 0) {
        setStatus('', '');
        toast('Solo puedes ver tu evento.', 'warning');
        return null;
      }
      if (_capitan && !esEventoDeCapitan(row.id, (row.data || {}).staff)) {
        setStatus('', '');
        toast('Este evento no te está asignado.', 'warning');
        return null;
      }
      row.data = Object.assign(emptyData(), row.data || {});
      row.data.montaje = Object.assign({ fotos: [] }, row.data.montaje || {});
      if (!Array.isArray(row.data.proveedores)) row.data.proveedores = [];
      var minutoCambio = syncMinuto(row.data);
      _event = row;
      _planoGuardado = JSON.parse(JSON.stringify(row.data.layout || null)); // como está en la base: contra esto se valida al guardar
      if (_capitan) { ajustarPermisoCapitan(); applyMode(); }
      if (row.data.layout && window.App && window.App.loadLayout) {
        window.App.loadLayout(row.data.layout);
      }
      _lastLayoutJson = window.App && window.App.getLayout ? JSON.stringify(window.App.getLayout()) : '';
      saveLocalCopy();
      updateEventBar();
      setStatus(_isPlanner ? 'Guardado' : '', _isPlanner ? 'ok' : '');
      if (_isPlanner && !_capitan) {
        asegurarAccesos(row);
        if (row.data.layout) sincronizarAportaPlano();
        if (minutoCambio) scheduleSave();
      }
      return row;
    });
  }

  // ── Contraseñas automáticas de cada evento (data.accesos) ──
  // Invitados (rol 'cliente'): XV + iniciales de la festejada (boda: iniciales de los novios) ·
  // Anfitriones (rol 'anfitrion'): base de invitados + AN (p. ej. XVM -> XVMAN) ·
  // Meseros (rol 'mesero'): lo mismo + WT (p. ej. XVMWT) ·
  // DJ: la de su DJ (Alfred = DJ, Diego Corona = DJD). Solo se agregan las que faltan; nunca se cambian las que ya hay.
  // Si la de invitados, anfitriones o meseros ya la usa otro evento, se le agrega el día del evento (p. ej. XVM12, XVM12AN, XVM12WT).
  var DJS_PEG = [{ re: /alfred|ar producciones/i, clave: 'DJ', nombre: 'DJ Alfred · AR Producciones de Lux' }, { re: /diego\s*corona/i, clave: 'DJD', nombre: 'DJ Diego Corona' }];
  function inicialesEvento(b) {
    var boda = /boda/i.test(b.tipo_evento || '');
    var texto = boda ? [b.novia, b.novio, b.novios].filter(Boolean).join(' ') || b.festejados || '' : (b.festejados || '');
    var fuera = /^(xv|mis|15|quince|anos|años|boda|de|del|la|las|los|el|y|e|cumpleanos|cumpleaños|bautizo|graduacion|graduación)$/i;
    var ini = String(texto).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z\s]/g, ' ').split(/\s+/)
      .filter(function (w) { return w && !fuera.test(w); }).map(function (w) { return w.charAt(0).toUpperCase(); }).join('');
    return { prefijo: /xv|quince/i.test(b.tipo_evento || '') ? 'XV' : '', ini: ini };
  }
  function accesosSugeridos(ev) {
    var d = ev.data || {}, b = d.brief || {}, out = [];
    var i = inicialesEvento(b), base = i.ini ? i.prefijo + i.ini : '';
    var accCliente = (Array.isArray(d.accesos) ? d.accesos : []).find(function (x) { return x && x.rol === 'cliente' && x.clave; });
    var baseAnf = (accCliente && accCliente.clave) || base;
    if (base) out.push({ rol: 'cliente', nombre: 'Invitados', clave: base });
    if (baseAnf) out.push({ rol: 'anfitrion', nombre: 'Anfitriones', clave: baseAnf + 'AN' });
    if (base) out.push({ rol: 'mesero', nombre: 'Meseros', clave: base + 'WT' });
    var dj = (d.proveedores || []).find(function (p) { return /(^|[^a-z])dj([^a-z]|$)/i.test(p.servicio || '') && p.nombre; });
    var conocido = dj && DJS_PEG.find(function (x) { return x.re.test(dj.nombre); });
    if (conocido) out.push({ rol: 'dj', nombre: conocido.nombre, clave: conocido.clave });
    return out;
  }
  function asegurarAccesos(ev) {
    var actuales = Array.isArray(ev.data.accesos) ? ev.data.accesos : [];
    var faltan = accesosSugeridos(ev).filter(function (a) { return !actuales.some(function (x) { return x.rol === a.rol; }); });
    if (!faltan.length || !client()) return;
    client().from(TABLE).select('id,accesos:data->accesos').neq('id', ev.id).limit(1000).then(function (res) {
      if (res.error || !_event || _event.id !== ev.id) return;
      var usadas = {};
      (res.data || []).forEach(function (r) { (r.accesos || []).forEach(function (a) { usadas[a.clave] = true; }); });
      var dia = ev.fecha_evento ? String(parseInt(ev.fecha_evento.slice(8, 10), 10)) : '';
      var claveClienteResuelta = '', agregados = 0;
      faltan.forEach(function (a) {
        if (a.rol === 'anfitrion' && claveClienteResuelta) a.clave = claveClienteResuelta + 'AN';
        if (a.rol !== 'dj' && usadas[a.clave]) {
          a.clave = a.rol === 'mesero' ? a.clave.replace(/WT$/, '') + dia + 'WT'
            : a.rol === 'anfitrion' ? a.clave.replace(/AN$/, '') + dia + 'AN'
            : a.clave + dia;
        }
        if (a.rol !== 'dj' && usadas[a.clave]) return; // aun así repetida: la escribe el planner
        if (a.rol !== 'dj') usadas[a.clave] = true;
        if (a.rol === 'cliente') claveClienteResuelta = a.clave;
        actuales.push(a);
        agregados++;
      });
      if (!agregados) return;
      ev.data.accesos = actuales;
      scheduleSave();
      var etqRol = { anfitrion: 'anfitriones', cliente: 'invitados', mesero: 'meseros', dj: 'DJ' };
      toast('Contraseñas del evento: ' + actuales.map(function (a) { return (etqRol[a.rol] || a.rol) + ' ' + a.clave; }).join(' · '), 'info');
    });
  }

  // ── Sincronizar servicios del anfitrión con el plano (solo planner, aditivo) ──
  function normAportaId(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  }
  function tipoElementoAporta(servicio) {
    var t = normAportaId(servicio);
    if (/toro/.test(t)) return 'mechanical_bull';
    if (/elote|esquite/.test(t)) return 'cart_elotes';
    if (/360/.test(t)) return 'photobooth_360';
    if (/cabina inflable|inflable de fotos/.test(t)) return 'photobooth_inflatable';
    if (/\bdj\b/.test(t)) return 'dj_booth';
    if (/banda/.test(t)) return 'vendor_banda';
    if (/mariachi/.test(t)) return 'vendor_mariachi';
    if (/norte[n\u00f1]o/.test(t)) return 'vendor_norteno';
    if (/chinelo/.test(t)) return 'vendor_chinelos';
    if (/taquiza|tacos/.test(t)) return 'vendor_taquiza';
    if (/paleta|helado|nieve/.test(t)) return 'vendor_paletas';
    if (/letras/.test(t)) return 'giant_letters';
    if (/saxo/.test(t)) return 'vendor_saxo';
    if (/versatil/.test(t)) return 'vendor_versatil';
    var palabras = t.split(/[^a-z0-9]+/).filter(function (w) { return w.length >= 5; });
    var cat = window.ELEMENTS_CATALOG || [];
    for (var i = 0; i < palabras.length; i++) {
      var pal = palabras[i];
      var found = cat.find(function (c) {
        if (!c || c.bodega || c.type === 'table_imperial') return false;
        if (c.category === 'accesos' || /^(terrain|salon|salon_carpa|parking|street|garden|terrace|pool|chapel|waterfall|lobby_reception|dressing_room|kitchen|lake)$/.test(c.type)) return false;
        return normAportaId(c.name).indexOf(pal) > -1;
      });
      if (found) return found.type;
    }
    return 'vendor_generic';
  }
  function sincronizarAportaPlano() {
    if (!_event || !_isPlanner) return 0;
    if (!_event.data || !_event.data.layout) return 0;
    var ap = _event.data.aportaAnfitrion;
    var servs = ap && Array.isArray(ap.servicios) ? ap.servicios : [];
    var app = window.App;
    if (!app || !app.addElement || !app.getState || !app.getLayout) return 0;
    var st = app.getState();
    if (!st || !Array.isArray(st.elements)) return 0;
    var terrain = st.terrain || { w: 50, h: 40 };
    var tw = parseFloat(terrain.w) || 50;
    var th = parseFloat(terrain.h) || 40;

    // Solo se quitan elementos creados por el anfitrión (con aportaId) que sigan con porRevisar === true
    // cuando su servicio fue eliminado (aprobado quitar) o rechazado. Nunca se tocan elementos sin aportaId
    // ni elementos que el planner ya revisó (sin porRevisar).
    var mantenerIds = {};
    servs.forEach(function (s) {
      if (!s || typeof s !== 'object') return;
      if (s.estado === 'rechazado') return;
      var srv = String(s.servicio || '').trim();
      var idNorm = normAportaId(srv);
      if (idNorm) mantenerIds[idNorm] = true;
    });
    var eliminados = 0;
    for (var ri = st.elements.length - 1; ri >= 0; ri--) {
      var elEx = st.elements[ri];
      if (!elEx || !elEx.aportaId || elEx.porRevisar !== true) continue;
      if (!mantenerIds[normAportaId(elEx.aportaId)]) {
        st.elements.splice(ri, 1);
        eliminados++;
      }
    }

    // Caja envolvente de elementos no estructurales (del evento) para colocar nuevos afuera a la derecha
    var evEls = st.elements.filter(function (e) {
      return e && !e.bg2d && e.category !== 'estructuras' && e.category !== 'accesos';
    });
    var maxX = -Infinity, minY = Infinity;
    evEls.forEach(function (e) {
      var hw = (parseFloat(e.w) || 1) / 2;
      var hh = (parseFloat(e.h) || 1) / 2;
      if (e.x + hw > maxX) maxX = e.x + hw;
      if (e.y - hh < minY) minY = e.y - hh;
    });
    var baseX, baseY;
    if (isFinite(maxX) && isFinite(minY)) {
      baseX = maxX + 3;
      baseY = minY;
    } else {
      var salon = st.elements.find(function (e) { return e && (e.type === 'salon' || e.type === 'salon_carpa'); });
      baseX = salon ? (salon.x + (salon.w || 10) / 2 + 3) : (tw * 0.75);
      baseY = salon ? (salon.y - (salon.h || 10) / 2) : Math.max(3, th * 0.2);
    }

    // Solo servicios aprobados (estado === 'aprobado' y no quitar) agregan elementos al plano
    var agregados = 0;
    servs.forEach(function (s) {
      if (!aportaAprobado(s)) return;
      var srv = String(s.servicio || '').trim();
      if (!srv) return;
      var idNorm = normAportaId(srv);
      if (!idNorm) return;
      if (st.elements.some(function (e) { return e && e.aportaId === idNorm; })) return;

      var tipo = tipoElementoAporta(srv);
      var catEntry = window.getCatalogEntry ? window.getCatalogEntry(tipo) : null;
      if (!catEntry) {
        tipo = 'vendor_generic';
        catEntry = window.getCatalogEntry ? window.getCatalogEntry(tipo) : null;
      }
      var cw = (catEntry && catEntry.defaultW) || 3;
      var ch = (catEntry && catEntry.defaultH) || 3;
      var minXClamp = Math.min(tw / 2, cw / 2 + 0.5);
      var maxXClamp = Math.max(minXClamp, tw - cw / 2 - 0.5);
      var minYClamp = Math.min(th / 2, ch / 2 + 0.5);
      var maxYClamp = Math.max(minYClamp, th - ch / 2 - 0.5);
      var x = Math.round(Math.min(Math.max(baseX, minXClamp), maxXClamp) * 10) / 10;
      var y = Math.round(Math.min(Math.max(baseY + agregados * 4, minYClamp), maxYClamp) * 10) / 10;

      var el = app.addElement(tipo, x, y);
      if (!el) return;
      var hora = String(s.hora || '').trim();
      el.name = srv + (hora ? ' (' + hora12(hora) + ')' : '');
      el.aportaId = idNorm;
      el.porRevisar = true;
      el.proveeOtro = 'Anfitriones';
      if (!/^table_|^lounge_set$/.test(el.type)) delete el.mesaConfig;
      agregados++;
    });

    if (agregados > 0 || eliminados > 0) {
      if (app.deselectAll) app.deselectAll();
      if (app.refresh) app.refresh();
      if (app.updateCounters) app.updateCounters();
      _lastLayoutJson = JSON.stringify(app.getLayout());
      _event.data.layout = JSON.parse(_lastLayoutJson);
      scheduleSave();
      var msgs = [];
      if (agregados > 0) msgs.push('se agregaron ' + agregados + ' elemento' + (agregados === 1 ? '' : 's') + ' del anfitrión al plano (por revisar)');
      if (eliminados > 0) msgs.push('se quitaron ' + eliminados + ' elemento' + (eliminados === 1 ? '' : 's') + ' sin revisar');
      toast('Plano actualizado: ' + msgs.join(' y ') + '.', 'info');
    }
    return agregados + eliminados;
  }

  // Ningún evento se crea sin su fecha: se pide antes de crearlo (Cancelar = no se crea)
  function pedirFechaEvento(listo) {
    var modal = document.createElement('div');
    modal.className = 'venue-picker-overlay';
    modal.innerHTML =
      '<div class="venue-picker" style="max-width:420px">' +
        '<div class="venue-picker-head"><h2>¿Cuándo es el evento?</h2></div>' +
        '<p>Para crear un evento nuevo primero indica la fecha en que se realiza.</p>' +
        '<label class="form-label" for="nuevo-fecha">Fecha del evento</label>' +
        '<input type="date" id="nuevo-fecha" class="form-input" style="width:100%;margin:6px 0 14px">' +
        '<div class="vale-acciones">' +
          '<button type="button" class="event-btn active" id="nuevo-crear" disabled><i class="fa-solid fa-calendar-check"></i> Crear evento</button>' +
          '<button type="button" class="event-btn" id="nuevo-cancelar">Cancelar</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);
    var inp = modal.querySelector('#nuevo-fecha'), crear = modal.querySelector('#nuevo-crear');
    inp.oninput = inp.onchange = function () { crear.disabled = !/^\d{4}-\d{2}-\d{2}$/.test(inp.value); };
    modal.querySelector('#nuevo-cancelar').onclick = function () {
      modal.remove();
      toast('No se creó el evento: falta la fecha.', 'warning');
      if (!_event) openStartChooser(); // sin evento abierto: de regreso al inicio
    };
    crear.onclick = function () { if (crear.disabled) return; modal.remove(); listo(inp.value); };
    inp.focus();
  }

  function createEvent() {
    if (!client()) { toast('No hay conexión con Supabase.', 'error'); return; }
    pedirFechaEvento(crearEventoConFecha);
  }

  function crearEventoConFecha(fecha) {
    // Cada evento nuevo empieza en blanco: nunca hereda el plano ni los datos del evento que estaba abierto
    soltarEvento();
    var data = emptyData();
    data.brief = Object.assign({}, data.brief, { fecha_evento: fecha });
    data.layout = { terrain: { w: 50, h: 60 }, elements: [], flows: [], layers: {}, venueId: null };
    if (window.App && window.App.loadLayout) window.App.loadLayout(data.layout);
    client().from(TABLE).insert({
      nombre: 'Nuevo evento',
      fecha_evento: fecha,
      venue_id: data.layout && data.layout.venueId,
      data: data
    }).select('id').single().then(function (res) {
      if (res.error) { toast('No se pudo crear el evento: ' + res.error.message, 'error'); return; }
      goToEvent(res.data.id, function () { openPanel(); });
    });
  }

  function esBodega() {
    return !!(_event && _event.data.layout && _event.data.layout.mode === 'bodega');
  }

  function createBodega() {
    if (!client()) { toast('No hay conexión con Supabase.', 'error'); return; }
    soltarEvento();
    var data = emptyData();
    data.layout = { terrain: Object.assign({}, window.BODEGA.TERRENO), elements: [], flows: [], layers: {}, venueId: null, mode: 'bodega' };
    if (window.App && window.App.loadLayout) window.App.loadLayout(data.layout);
    client().from(TABLE).insert({ nombre: 'Nueva bodega', venue_id: null, data: data }).select('id').single().then(function (res) {
      if (res.error) { toast('No se pudo crear la bodega: ' + res.error.message, 'error'); return; }
      goToEvent(res.data.id);
    });
  }

  // En bodega no hay brief de donde tomar el nombre: se escribe directo
  function renombrarBodega() {
    if (!esBodega() || !_isPlanner) return;
    var nombre = prompt('Nombre de la bodega:', _event.nombre);
    if (!nombre || !nombre.trim()) return;
    _event.nombre = nombre.trim();
    updateEventBar();
    scheduleSave();
  }

  function urlExcelInvitados() {
    if (!_event || esBodega() || _cliente || _dj || !(_isPlanner || _capitan)) return '';
    var u = String(_event.data.excelInvitados || '').trim();
    return /^https?:\/\//i.test(u) ? u : '';
  }

  function irAlInicio() {
    closePanel();
    closeModals();
    soltarEvento();
    history.replaceState(null, '', location.pathname);
    document.body.classList.add('sin-eleccion');
    openEventsModal();
  }

  function updateEventBar() {
    var name = $('event-name');
    var has = !!_event;
    if (name) {
      name.textContent = has ? _event.nombre : '';
      name.classList.toggle('hidden', !has);
    }
    // Botón Inicio: visible para Admin, Planner, Coordinador y Capitán (y DJ con varios eventos) para cambiar de proyecto
    var inicioBtn = $('btn-inicio');
    if (inicioBtn) inicioBtn.classList.toggle('hidden', !(_isPlanner || _capitan || _permitidos.length > 0));
    // El planner siempre ve "Brief" (si no hay evento, lo crea); los demás solo dentro de un evento
    var brief = $('btn-brief');
    if (brief) brief.classList.toggle('hidden', esBodega() || (!has && !_isPlanner));
    // Ficha técnica PDF: accesible directamente desde el plano cuando hay evento abierto
    var fichaBtn = $('btn-ficha-pdf');
    if (fichaBtn) fichaBtn.classList.toggle('hidden', !has || esBodega() || _dj);
    var share = $('btn-share-event');
    if (share) share.classList.toggle('hidden', !has);
    // Vale de salida: el planner lo arma; los demás lo ven e imprimen cuando ya tiene artículos
    var vale = $('btn-vale');
    var conVale = has && _event.data.vale && _event.data.vale.items && _event.data.vale.items.length;
    if (vale) vale.classList.toggle('hidden', !has || esBodega() || (!_isPlanner && !conVale));
    var staffBtn = $('btn-staff');
    var conStaff = has && Array.isArray(_event.data.staff) && _event.data.staff.length;
    if (staffBtn) staffBtn.classList.toggle('hidden', !has || esBodega() || (!_isPlanner && !conStaff));
    var invBtn = $('btn-invitados');
    var conInv = has && window.PEGInvitados && window.PEGInvitados.tieneInvitados && window.PEGInvitados.tieneInvitados();
    if (invBtn) invBtn.classList.toggle('hidden', !has || esBodega() || (!_isPlanner && !conInv));
    // Excel de invitados por mesa (data.excelInvitados): planner y capitán; nunca meseros ni anfitriones
    var excelBtn = $('btn-excel'), excelUrl = urlExcelInvitados();
    if (excelBtn) { excelBtn.classList.toggle('hidden', !excelUrl); if (excelUrl) excelBtn.href = excelUrl; }
    var coordBtn = $('btn-coord');
    if (coordBtn) coordBtn.classList.toggle('hidden', !has || esBodega() || (!_isPlanner && !_event.data.coordinacion));
    updateVersionSelector();
  }

  // Versiones: si el evento trae data.versiones ([{ id, nombre }]), un botón por versión sobre el plano
  function updateVersionSelector() {
    var wrap = $('event-version-wrap');
    if (!wrap) return;
    var versiones = _event && _event.data && Array.isArray(_event.data.versiones) ? _event.data.versiones : [];
    if (versiones.length < 2) { wrap.classList.add('hidden'); wrap.innerHTML = ''; return; }
    wrap.innerHTML = '<span class="version-label"><i class="fa-solid fa-code-branch"></i> Versiones</span>' +
      versiones.map(function (v) {
        var activa = v.id === _event.id;
        return '<button type="button" data-version="' + esc(v.id) + '"' + (activa ? ' class="active" aria-pressed="true"' : ' aria-pressed="false"') + '>' +
          (activa ? '<i class="fa-solid fa-check"></i> ' : '') + esc(v.nombre) + '</button>';
      }).join('');
    wrap.classList.remove('hidden');
    Array.prototype.forEach.call(wrap.querySelectorAll('button[data-version]'), function (btn) {
      btn.onclick = function () {
        var id = btn.getAttribute('data-version');
        if (id === _event.id) return;
        Array.prototype.forEach.call(wrap.querySelectorAll('button'), function (b) { b.classList.remove('active'); });
        btn.classList.add('active', 'cargando');
        goToEvent(id);
      };
    });
  }

  // Pide la contraseña si hace falta y luego continúa
  function ensurePlanner(next, soloPlanner) {
    if (_isPlanner && !(soloPlanner && _capitan)) { next(); return; }
    if (_capitan && soloPlanner) { toast('Esta acción es solo para el planner.', 'warning'); return; }
    if (_capitan && !_isPlanner) { toast('Este evento no te está asignado: solo puedes verlo.', 'warning'); return; }
    entrar(next, soloPlanner);
  }

  // Abre otro evento sin recargar la página (así no se pierde el modo planner)
  function goToEvent(id, then) {
    history.pushState(null, '', eventUrl(id));
    loadEvent(id).then(function (row) { if (row && then) then(); });
  }

  function closeModals() {
    Array.prototype.forEach.call(document.querySelectorAll('.venue-picker-overlay'), function (m) { m.remove(); });
  }

  // Condensado de faltantes, incongruencias y recordatorio de revisión con bodega al abrir un evento
  function condensadoEventoHtml(ev, esCap) {
    var d = analizarEvento(ev);
    var lista = [];
    d.incongruencias.forEach(function (x) { lista.push({ tipo: 'Incongruencia', cls: 'danger', txt: x }); });
    d.staff.faltantes.forEach(function (x) { lista.push({ tipo: 'Personal', cls: 'danger', txt: x }); });
    d.pendientes.forEach(function (x) { lista.push({ tipo: 'Vale de salida / Por confirmar', cls: 'gold', txt: x }); });
    d.faltantes.forEach(function (x) { lista.push({ tipo: 'Faltante', cls: 'warn', txt: x }); });
    if (d.faltaReporte2h) lista.push({ tipo: 'Reporte c/2h', cls: 'danger', txt: 'Han pasado más de 2 horas sin enviar reporte de progreso de hoy.' });

    var modHtml = '<div class="cond-mod-row">' + d.modulos.map(function (m) {
      return '<span class="ev-chip ' + (m.ok ? 'ok' : m.pct >= 50 ? 'gold' : 'danger') + '">' + esc(m.nombre) + ': ' + esc(m.txt) + '</span>';
    }).join('') + '</div>';

    var nPendAporta = contarPendientesAporta(ev && ev.data && ev.data.aportaAnfitrion);
    var aportaBanner = nPendAporta > 0 ? (
      '<div class="aporta-pend-banner">' +
        '<div class="aporta-pend-txt"><span class="cond-tag tag-gold">Anfitrión</span> ' +
          '<strong>' + nPendAporta + ' sugerencia' + (nPendAporta === 1 ? '' : 's') + ' del anfitrión por aprobar</strong></div>' +
        '<button type="button" class="event-btn active" data-w="aporta-revisar"><i class="fa-solid fa-check-double"></i> Revisar y aprobar</button>' +
      '</div>'
    ) : '';

    var itemsHtml = lista.length
      ? '<ul class="cond-lista cap-cond-lista">' + lista.map(function (f) {
          return '<li><span class="cond-tag tag-' + f.cls + '">' + esc(f.tipo) + '</span> <span>' + esc(f.txt) + '</span></li>';
        }).join('') + '</ul>'
      : '<p class="exec-det-ok"><i class="fa-solid fa-circle-check"></i> Sin faltantes ni incongruencias registradas. Recuerda validar e inventariar todo al recibir de bodega.</p>';

    var avisoBodega = esCap ? (
      '<div class="cap-bodega-aviso">' +
        '<h4><i class="fa-solid fa-boxes-packing"></i> Recordatorio operativo · Revisión 1 día antes del evento</h4>' +
        '<p>Revisa y resuelve todos los <strong>faltantes, incongruencias y artículos por confirmar</strong> de tu <strong>vale de salida (mobiliario, insumos y suministros)</strong> <strong>al menos un día antes del evento</strong> para que <strong>bodega</strong> pueda confirmar y surtir completo.</p>' +
        '<p><strong>Al recibir tu surtido de bodega:</strong> cuenta, inventaría y revisa el estado de todo el mobiliario y suministros al llegar, para evitar faltantes, sobrantes o piezas en mal estado, y <strong>documenta cualquier novedad</strong> en <em>Coordinación</em>.</p>' +
      '</div>'
    ) : '';

    return '<section class="cap-condensado">' +
      avisoBodega +
      '<div class="cap-cond-head">' +
        '<h3><i class="fa-solid fa-clipboard-list"></i> Condensado del evento (' + (lista.length + (nPendAporta > 0 ? 1 : 0)) + ' punto(s) por atender · ' + d.score + '% listo)</h3>' +
        '<span class="ev-pill pill-' + d.estado + ' urg-' + d.urgencia + '">' + esc(d.cuentaRegresiva) + '</span>' +
      '</div>' +
      modHtml +
      aportaBanner +
      itemsHtml +
      '<div class="cap-cond-actions">' +
        '<button type="button" class="event-btn active" data-w="vale"><i class="fa-solid fa-clipboard-check"></i> Revisar vale de salida</button>' +
        '<button type="button" class="event-btn" data-w="staff"><i class="fa-solid fa-user-tie"></i> Revisar Staff y mesas</button>' +
        '<button type="button" class="event-btn" data-w="coord"><i class="fa-solid fa-satellite-dish"></i> Documentar / Reporte c/2h</button>' +
      '</div>' +
    '</section>';
  }

  // ── Bienvenida al abrir un evento: ¿qué quieres hacer? ──
  function openEventWelcome() {
    // DJ y cliente: eligen entre el plano en 3D y el minuto a minuto
    if (_dj || _permitidos.length) { yaEligio(); if (window.PEGDJ) window.PEGDJ.elegir(); return; }
    var b = _event.data.brief || {};
    var reps = (_event.data.coordinacion && Array.isArray(_event.data.coordinacion.reportes)) ? _event.data.coordinacion.reportes : [];
    var fecha = b.fecha_evento ? new Date(b.fecha_evento + 'T12:00:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
    var esFull = _isPlanner && !_capitan;
    var mostrarCond = _isPlanner && !esBodega();
    var modal = document.createElement('div');
    modal.className = 'venue-picker-overlay';
    modal.innerHTML =
      '<div class="venue-picker' + (mostrarCond ? ' exec-modal' : '') + '">' +
        '<div class="venue-picker-head"><div class="perfil-head">' + avatarHtml(_perfil, 'md') + '<div><h2>' + esc(_event.nombre) + '</h2>' +
        (_isAdmin ? '<span class="perfil-rol-badge">Admin · acceso total</span>' : _perfil && _perfil.rol ? '<span class="perfil-rol-badge">' + esc(_perfil.rol) + '</span>' : '') + '</div></div></div>' +
        '<p>' + (fecha ? esc(fecha.charAt(0).toUpperCase() + fecha.slice(1)) + ' · ' : '') +
          (_isPlanner ? (_isAdmin ? 'Sesión <strong>Admin: ' + esc((_perfil && _perfil.nombre) || 'Alex Salomón') + '</strong>. ¿Qué deseas hacer?' : _capitan ? 'Sesión de <strong>' + esc(rolActualCapitan()) + ': ' + esc(_capitan) + '</strong> (edición habilitada). ¿Qué deseas hacer?' : 'Sesión de <strong>' + esc((_perfil && _perfil.nombre) || 'planner') + '</strong>. ¿Qué deseas hacer?') : 'Estás en <strong>solo lectura</strong>. ¿Qué quieres hacer?') + '</p>' +
        (b.wifi_red || b.wifi_clave ? '<p class="wifi-aviso"><i class="fa-solid fa-wifi"></i> Wi-Fi para invitados: <strong>' + esc(b.wifi_red || '') + '</strong>' + (b.wifi_clave ? ' · Contraseña: <strong>' + esc(b.wifi_clave) + '</strong>' : '') + '</p>' : '') +
        (mostrarCond ? condensadoEventoHtml(_event, !!_capitan) : '') +
        '<div class="venue-grid">' +
          '<button class="venue-card" data-w="brief"><i class="fa-solid fa-clipboard-list"></i><strong>' + (_isPlanner ? 'Llenar / editar Brief' : 'Ver el brief') + '</strong><span>' + (_isPlanner ? 'Datos del evento, menú, montaje, minuto a minuto y fotos.' : 'Datos del evento, minuto a minuto y fotos del montaje.') + '</span></button>' +
          '<button class="venue-card" data-w="plano"><i class="fa-solid fa-map-location-dot"></i><strong>' + (_isPlanner ? 'Maquetar / ver Plano (2D y 3D)' : 'Ver el plano') + '</strong><span>' + (_isPlanner ? 'Editar o visualizar la distribución del salón en 2D y 3D.' : 'Distribución del salón en 2D y 3D.') + '</span></button>' +
          (!esBodega() ? '<button class="venue-card" data-w="ficha"><i class="fa-solid fa-file-pdf"></i><strong>Ficha Técnica PDF</strong><span>Abre la ficha completa lista para revisar o imprimir.</span></button>' : '') +
          (_isPlanner && !esBodega() ? '<button class="venue-card" data-w="invitados"><i class="fa-solid fa-users"></i><strong>Invitados por mesa</strong><span>Agrega, edita o mueve invitados entre mesas del plano.</span></button>' : '') +
          (_isPlanner && !esBodega() ? '<button class="venue-card" data-w="staff"><i class="fa-solid fa-user-tie"></i><strong>Staff y mesas</strong><span>Registra capitán y meseros, asigna mesas y radios.</span></button>' : '') +
          (_isPlanner && !esBodega() ? '<button class="venue-card" data-w="coord"><i class="fa-solid fa-satellite-dish"></i><strong>Coordinación · Reporte c/2h</strong><span>' + (reps.length ? reps.length + ' reporte(s) registrado(s) · ' : 'Sin reportes aún · ') + 'Avance cada 2 h, equipo, gastos y bitácora.</span></button>' : '') +
          (_isPlanner && !esBodega() ? '<button class="venue-card" data-w="vale"><i class="fa-solid fa-clipboard-check"></i><strong>Vale de salida</strong><span>Lo que se surte, contra el plano: sobrantes y faltantes.</span></button>' : '') +
          (_isPlanner && !esBodega() ? '<button class="venue-card" data-w="contingencia"><i class="fa-solid fa-file-arrow-down"></i><strong>Contingencia · Markdown para IA</strong><span>Archivos por perfil para consultar sin internet o en cualquier IA.</span></button>' : '') +
          (esFull ? '<button class="venue-card" data-w="bodega"><i class="fa-solid fa-warehouse"></i><strong>Maquetar bodega</strong><span>Repisas, islas de mesas, pisos y vehículos, sin brief.</span></button>' : '') +
          (_isPlanner ? '' : '<button class="venue-card" data-w="editar"><i class="fa-solid fa-unlock"></i><strong>Editar (planner o capitán)</strong><span>Pide la contraseña de planner o de capitán.</span></button>') +
          '<button class="venue-card venue-card-empty" data-w="inicio"><i class="fa-solid fa-arrow-left-long"></i><strong>Abrir otro evento</strong><span>Volver al inicio para elegir otro proyecto.</span></button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);
    var close = function () { modal.remove(); };
    Array.prototype.forEach.call(modal.querySelectorAll('[data-w]'), function (btn) {
      btn.onclick = function () {
        var w = btn.getAttribute('data-w');
        if (w === 'inicio') { close(); irAlInicio(); return; }
        if (w === 'bodega') { ensurePlanner(function () { close(); yaEligio(); createBodega(); }, true); return; }
        if (w === 'editar') { ensurePlanner(function () { close(); yaEligio(); openEventWelcome(); }); return; }
        close();
        yaEligio();
        if (w === 'brief') openPanel();
        else if (w === 'ficha' && window.App && window.App.exportPDF) window.App.exportPDF();
        else if (w === 'staff' && window.PEGStaff) window.PEGStaff.abrir();
        else if (w === 'invitados' && window.PEGInvitados) window.PEGInvitados.abrir();
        else if (w === 'coord' && window.PEGCoordinacion) window.PEGCoordinacion.abrir();
        else if (w === 'vale' && window.PEGVale) window.PEGVale.abrir();
        else if (w === 'contingencia' && window.PEGContingencia) window.PEGContingencia.abrirModal();
        else if (w === 'aporta-revisar') abrirRevisionAporta();
      };
    });
  }

  // ── Pantalla de inicio unificada: todos los perfiles ven primero los eventos a los que tienen acceso ──
  function openStartChooser() {
    openEventsModal();
  }

  function shareEvent() {
    if (!_event) return;
    var url = publicEventUrl(_event.id);
    if (navigator.share) {
      navigator.share({ title: _event.nombre + ' · Primavera Events Group', url: url }).catch(function () { /* cancelado */ });
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(function () { toast('Enlace copiado.', 'success'); });
    } else {
      prompt('Enlace del evento:', url);
    }
  }

  // ── Mis eventos ───────────────────────────────────────────
  function fmtBytes(b) {
    if (b > 1024 * 1024) return (b / 1024 / 1024).toFixed(1) + ' MB';
    return Math.round(b / 1024) + ' KB';
  }

  // Texto sin acentos ni mayúsculas para buscar
  function normBusqueda(t) {
    return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  // ── Diagnóstico por evento (para panel ejecutivo de Planners y Alex Salomón) ──
  function analizarEvento(ev) {
    var d = ev.data || {};
    var b = d.brief || {};
    var layout = d.layout || {};
    var els = Array.isArray(layout.elements) ? layout.elements : [];
    var esBod = layout.mode === 'bodega';
    var esPrueba = /\b(prueba|test|demo)\b/i.test(ev.nombre || '');
    var fechaStr = ev.fecha_evento || b.fecha_evento || '';
    var hoyD = new Date(); hoyD.setHours(0, 0, 0, 0);
    var diasFaltan = null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(fechaStr)) {
      var evD = new Date(fechaStr + 'T00:00:00');
      diasFaltan = Math.round((evD.getTime() - hoyD.getTime()) / 86400000);
    }
    var cuentaRegresiva = diasFaltan == null ? 'Sin fecha'
      : diasFaltan === 0 ? '¡Hoy!'
      : diasFaltan === 1 ? 'Mañana'
      : diasFaltan > 1 ? 'En ' + diasFaltan + ' días'
      : diasFaltan === -1 ? 'Ayer'
      : 'Hace ' + Math.abs(diasFaltan) + ' días';
    var urgencia = diasFaltan == null ? 'sin_fecha'
      : diasFaltan < 0 ? 'pasado'
      : diasFaltan <= 3 ? 'urgente'
      : diasFaltan <= 14 ? 'pronto' : 'normal';

    var inv = parseInt(b.invitados, 10) || 0;
    var C = window.PEGCalculo;
    var L = C ? C.lugares(els, inv) : { banquete: [], principal: [], total: 0 };
    var totalMesas = (L.banquete ? L.banquete.length : 0);
    var totalLugares = L.total || 0;

    // 1. Incongruencias (plano vs invitados, servicios faltantes, lista de invitados vs sillas, requisición)
    var incongruencias = [];
    if (!esBod) {
      if (C && C.diferencias) {
        C.diferencias(ev, els).forEach(function (df) { if (df && df.texto) incongruencias.push(df.texto); });
      }
      // Incongruencias en listas de invitados de mesas
      var invEnMesas = 0, mesasConLista = 0, mesasVacias = 0, mesasDescuadradasDet = [];
      (L.banquete || []).concat(L.principal || []).forEach(function (m) {
        var lista = m.mesaConfig && Array.isArray(m.mesaConfig.invitados) ? m.mesaConfig.invitados : [];
        var ch = parseInt(m.chairs, 10) || 0;
        if (lista.length) {
          mesasConLista++;
          var suma = lista.reduce(function (s, p) { return s + (parseInt(p.pases, 10) || 1); }, 0);
          invEnMesas += suma;
          if (ch && suma !== ch) {
            var nomM = (m.mesaConfig && m.mesaConfig.mesaNum) ? ('Mesa ' + m.mesaConfig.mesaNum) : (m.name || 'Mesa principal');
            mesasDescuadradasDet.push(nomM + ': ' + suma + ' inv. vs ' + ch + ' sillas');
          }
        } else if (ch > 0) {
          mesasVacias++;
        }
      });
      if (mesasDescuadradasDet.length > 0) {
        incongruencias.push('Lista de invitados desfasada (' + mesasDescuadradasDet.length + ' mesa(s)): ' + mesasDescuadradasDet.join(' · '));
      }
      if (mesasConLista > 0 && inv > 0 && invEnMesas !== inv) {
        incongruencias.push('Invitados en mesas: hay ' + invEnMesas + ' asignados y el brief indica ' + inv + '.');
      }
      // Incongruencias entre requisición guardada y cálculo del plano
      var vale = d.vale || {};
      var valeItems = Array.isArray(vale.items) ? vale.items : [];
      var reqDesfasadasDet = [], reqPorConfirmar = 0;
      if (valeItems.length && C && C.calcular) {
        var calcRes = C.calcular(ev);
        var calcMap = {};
        (calcRes.items || []).forEach(function (ci) { calcMap[normNombre(ci.nombre)] = ci.cant; });
        valeItems.forEach(function (vi) {
          if (vi.cant === '' || vi.cant == null) { reqPorConfirmar++; return; }
          var k = normNombre(vi.nombre);
          // El vale es lo contado físicamente: si trae de más, sobran (no es incongruencia); solo se avisa si faltan
          if (calcMap[k] !== undefined && calcMap[k] !== '' && parseInt(calcMap[k], 10) > parseInt(vi.cant, 10)) {
            reqDesfasadasDet.push(vi.nombre + ': en el vale hay ' + vi.cant + ' y el plano ocupa ' + calcMap[k] + ' (faltan ' + (parseInt(calcMap[k], 10) - parseInt(vi.cant, 10)) + ')');
          }
        });
      }
      if (reqDesfasadasDet.length > 0) {
        reqDesfasadasDet.forEach(function (txt) {
          incongruencias.push('Faltante (vale de salida vs plano) — ' + txt);
        });
      }
    }

    // 2. Datos faltantes en el evento
    var faltantes = [];
    if (!esBod) {
      if (!fechaStr) faltantes.push('Sin fecha del evento');
      if (!inv) faltantes.push('Sin número de invitados');
      if (!b.venue_red && !b.venue_externo && !layout.venueId) faltantes.push('Sin salón / venue definido');
      if (!b.hora_inicio) faltantes.push('Sin hora de inicio');
      if (!b.hora_cierre) faltantes.push('Sin hora de cierre');
      var tieneMenu = !!(b.proteina || (b.tiempos_menu && Object.keys(b.tiempos_menu).length));
      if (!tieneMenu) faltantes.push('Sin menú definido');
      if (!b.esquema_bebidas && !(b.tipo_barra && b.tipo_barra.length) && !b.bebidas_otro) faltantes.push('Sin esquema de bebidas / barra');
      var tieneMontaje = !!((d.montaje && d.montaje.nombre) || b.manteleria || b.vajilla_color);
      if (!tieneMontaje) faltantes.push('Sin montaje capturado');
      if (!(d.montaje && Array.isArray(d.montaje.fotos) && d.montaje.fotos.length)) faltantes.push('Sin fotos del montaje / centro de mesa');
      var tieneMinuto = Array.isArray(d.minuto) && d.minuto.length > 0;
      if (!tieneMinuto) faltantes.push('Sin minuto a minuto');
      if (!totalMesas) faltantes.push('Sin mesas en el plano');
      var hayListaInv = (L.banquete || []).some(function (m) { return m.mesaConfig && Array.isArray(m.mesaConfig.invitados) && m.mesaConfig.invitados.length > 0; });
      if (inv > 0 && !hayListaInv) faltantes.push('Falta lista de invitados asignada por mesa (0/' + inv + ' asignados)');
      else if (inv > 0 && mesasVacias > 0) faltantes.push('Lista de invitados incompleta: ' + mesasVacias + ' mesa(s) aún sin invitados asignados');
      if (!d.vale || !Array.isArray(d.vale.items) || !d.vale.items.length) faltantes.push('Vale de salida sin generar');
      if (!b.hora_montaje) faltantes.push('Sin horario de montaje en logística');
      (d.proveedores || []).forEach(function (p) {
        var srv = p.servicio && p.servicio !== 'Otro' ? p.servicio : (p.nombre || 'Proveedor');
        var detF = [];
        if (p.servicio && !p.nombre) detF.push('nombre');
        // Lo que llevan los propios anfitriones (mamá, papá, novios) llega con ellos: no se pide teléfono ni hora de llegada
        var lleva_anfitrion = /anfitri|mam[aá]|pap[aá]|novi[oa]s?/i.test(p.nombre || '');
        if (!p.telefono && !lleva_anfitrion) detF.push('teléfono');
        if (!p.llegada && !lleva_anfitrion) detF.push('hora de llegada');
        if (detF.length) faltantes.push('Proveedor ' + srv + ': falta ' + detF.join(', '));
      });
    }

    // 3. Pendientes por confirmar
    var pendientes = [];
    if (!esBod) {
      var seenP = {};
      var addP = function (txt) {
        var s = String(txt || '').trim();
        if (!s || seenP[s]) return;
        seenP[s] = true;
        pendientes.push(s);
      };
      (d.pendientesAnfitrion || []).forEach(function (p) { addP('Anfitrión: ' + p); });
      String(b.pendientes_planner || '').split('\n').forEach(function (p) { if (p.trim()) addP('Planner: ' + p.trim()); });
      ((d.vale && d.vale.pendientes) || []).forEach(function (p) { if (String(p).indexOf('Planner: ') !== 0) addP(p); });
      ((d.vale && d.vale.items) || []).forEach(function (vi) {
        if (vi.cant === '' || vi.cant == null) addP('Cantidad por confirmar en el vale de salida: ' + vi.nombre);
        if (vi.opciones && vi.opciones.length) addP('Elegir modelo en el vale de salida: ' + vi.nombre + ' (' + (vi.cant || '?') + ' pz)');
      });
      if (/por confirmar|por definir/i.test(b.observaciones || '')) {
        addP('Observaciones del brief mencionan puntos "por confirmar / por definir".');
      }
    }

    // 4. Personal / Staff (valida nombres reales, plazas "por asignar", duplicados y asignación de mesas)
    var st = Array.isArray(d.staff) ? d.staff : [];
    var esSinNombre = function (p) { return !String((p && p.nombre) || '').trim(); };
    var esPorAsignar = function (p) {
      var t = normNombre(p && p.nombre);
      return !!t && /\b(por asignar|por definir|por confirmar|pendiente|sin nombre|tbd)\b/.test(t);
    };
    var esConfirmado = function (p) { return !esSinNombre(p) && !esPorAsignar(p); };

    var capitanes = st.filter(function (p) { return /^(capitan|coordinador)/.test(normNombre(p.rol)) && esConfirmado(p); });
    var meserosTodos = st.filter(function (p) { return /mesero/.test(normNombre(p.rol)); });
    var meseros = meserosTodos.filter(esConfirmado);
    var staffVacios = st.filter(esSinNombre);
    var staffPorAsignar = st.filter(esPorAsignar);
    var sugeridosMeseros = inv ? Math.max(2, Math.ceil(inv / 20)) : (totalMesas ? Math.max(2, Math.ceil(totalMesas / 2)) : 0);

    // Mesas numeradas del plano cubiertas por algún mesero/staff
    var mesasNumeradas = (L.banquete || []).map(function (m) { return m.mesaConfig && parseInt(m.mesaConfig.mesaNum, 10); }).filter(function (n) { return n > 0; });
    var mesasCubiertasMap = {};
    st.forEach(function (p) {
      (Array.isArray(p.mesas) ? p.mesas : []).forEach(function (n) { mesasCubiertasMap[String(parseInt(n, 10) || n)] = true; });
    });
    var mesasSinMeseroLista = mesasNumeradas.filter(function (n) { return !mesasCubiertasMap[String(n)]; });
    var mesasSinMesero = mesasSinMeseroLista.length;
    var meserosSinMesas = meseros.filter(function (m) { return !(Array.isArray(m.mesas) && m.mesas.length > 0); });

    // Detectar nombres repetidos dentro del mismo rol (p. ej. dos "Laura" sin apellido)
    var cuentaNoms = {};
    st.forEach(function (p) {
      if (!esConfirmado(p)) return;
      var k = normNombre(p.rol) + '|' + normNombre(p.nombre);
      cuentaNoms[k] = (cuentaNoms[k] || 0) + 1;
    });
    var nombresRepetidos = [];
    Object.keys(cuentaNoms).forEach(function (k) {
      if (cuentaNoms[k] > 1) {
        var partes = k.split('|');
        nombresRepetidos.push(partes[1] + ' (' + partes[0] + ' ×' + cuentaNoms[k] + ')');
      }
    });

    var staffFaltantes = [];
    if (!esBod) {
      if (!capitanes.length) staffFaltantes.push('Falta asignar Capitán / Coordinador en Staff');
      if (staffVacios.length > 0) {
        var rolesVac = staffVacios.map(function (p) { return p.rol || 'Sin rol'; }).join(', ');
        staffFaltantes.push('Falta escribir nombre a ' + staffVacios.length + ' integrante(s) en Staff (' + rolesVac + ')');
      }
      if (staffPorAsignar.length > 0) {
        staffFaltantes.push('Personal por asignar (' + staffPorAsignar.length + '): ' + staffPorAsignar.map(function (p) { return p.nombre + ' [' + (p.rol || 'Staff') + ']'; }).join(' · '));
      }
      if (nombresRepetidos.length > 0) {
        staffFaltantes.push('Nombre repetido en Staff (agregar apellido para distinguir): ' + nombresRepetidos.join(', '));
      }
      if (meseros.length < sugeridosMeseros) {
        staffFaltantes.push('Faltan ' + (sugeridosMeseros - meseros.length) + ' mesero(s) confirmado(s) (' + meseros.length + ' de ' + sugeridosMeseros + ' sugeridos para ' + (inv || totalLugares) + ' invitados)');
      }
      if (mesasNumeradas.length > 0 && mesasSinMesero > 0) {
        var descMesas = mesasSinMesero === mesasNumeradas.length
          ? 'ninguna de las ' + mesasNumeradas.length + ' mesas tiene mesero asignado'
          : mesasSinMesero + ' de ' + mesasNumeradas.length + ' mesa(s) sin mesero asignado (Mesas ' + mesasSinMeseroLista.join(', ') + ')';
        staffFaltantes.push('Falta asignar meseros a mesas: ' + descMesas);
        incongruencias.push('Staff y mesas: ' + descMesas + '.');
      }
      if (meserosSinMesas.length > 0 && mesasNumeradas.length > 0) {
        staffFaltantes.push(meserosSinMesas.length + ' mesero(s) sin mesas asignadas: ' + meserosSinMesas.map(function (m) { return String(m.nombre).trim(); }).join(', '));
      }
      // El avance de Coordinación cuenta a partir de que inicia el evento (antes no es pendiente)
      var inicioEv = fechaStr ? new Date(fechaStr + 'T' + (/^\d{1,2}:\d{2}/.test(b.hora_inicio || '') ? ('0' + b.hora_inicio).slice(-5) : '00:00') + ':00') : null;
      var yaInicio = inicioEv && !isNaN(inicioEv) && Date.now() >= inicioEv.getTime();
      if (yaInicio && st.length > 0 && !(d.coordinacion && d.coordinacion.briefEquipo && d.coordinacion.briefEquipo.hecho)) {
        staffFaltantes.push('Brief con el equipo aún no marcado en Coordinación');
      }
    }

    var staffCompleto = !esBod
      && capitanes.length > 0
      && (sugeridosMeseros === 0 || meseros.length >= sugeridosMeseros)
      && staffVacios.length === 0
      && staffPorAsignar.length === 0
      && mesasSinMesero === 0
      && meserosSinMesas.length === 0;

    var staffTexto = esBod ? 'N/A'
      : staffCompleto ? 'Completo (' + capitanes.length + ' cap./coord., ' + meseros.length + ' meseros · mesas OK)'
      : !st.length ? 'Sin personal registrado (sug. ' + sugeridosMeseros + ' meseros)'
      : [
          !capitanes.length ? 'Falta cap./coord.' : null,
          meseros.length < sugeridosMeseros ? (meseros.length + '/' + sugeridosMeseros + ' meseros') : (meseros.length + ' meseros'),
          (staffVacios.length + staffPorAsignar.length) > 0 ? ((staffVacios.length + staffPorAsignar.length) + ' sin nombre/asignar') : null,
          mesasNumeradas.length > 0 && mesasSinMesero > 0 ? ((mesasNumeradas.length - mesasSinMesero) + '/' + mesasNumeradas.length + ' mesas asignadas') : null
        ].filter(Boolean).join(' · ');

    // 5. Reportes cada 2 horas y novedades de coordinación
    var coord = d.coordinacion || {};
    var reportes2h = (Array.isArray(coord.reportes) ? coord.reportes : []).slice().sort(function (a, c) { return (c.ts || 0) - (a.ts || 0); });
    var bitacoraInc = (Array.isArray(coord.bitacora) ? coord.bitacora : []).filter(function (n) { return n && (n.texto || '').trim(); });
    var ultimoRep = reportes2h[0] || null;
    var minsDesdeRep = ultimoRep && ultimoRep.ts ? Math.round((Date.now() - ultimoRep.ts) / 60000) : null;
    var tieneNovedad = reportes2h.some(function (r) { return r.estado === 'incidente' || r.estado === 'atencion'; })
      || bitacoraInc.some(function (n) { return /incidente|eventualidad/i.test(n.tipo || ''); });
    var esDiaEvento = diasFaltan === 0;
    // El reporte c/2h cuenta desde que inicia el evento (hora de inicio del brief), no desde la medianoche
    var inicioRep = fechaStr ? new Date(fechaStr + 'T' + (/^\d{1,2}:\d{2}/.test(b.hora_inicio || '') ? ('0' + b.hora_inicio).slice(-5) : '00:00') + ':00').getTime() : NaN;
    var desdeRep = Math.max(isNaN(inicioRep) ? 0 : inicioRep, (ultimoRep && ultimoRep.ts) || 0);
    var faltaReporte2h = esDiaEvento && !isNaN(inicioRep) && Date.now() >= inicioRep && (Date.now() - desdeRep) >= 120 * 60000;

    // 6. Porcentajes por eje (para las gráficas animadas)
    var briefCampos = [!!fechaStr, !!inv, !!(b.venue_red || b.venue_externo || layout.venueId), !!b.hora_inicio,
      !!(b.proteina || (b.tiempos_menu && Object.keys(b.tiempos_menu).length)),
      !!((d.montaje && d.montaje.nombre) || b.manteleria),
      Array.isArray(d.minuto) && d.minuto.length > 0];
    var briefPct = Math.round(briefCampos.filter(Boolean).length / briefCampos.length * 100);
    var planoPct = !totalMesas ? 0 : (inv && totalLugares === inv && !incongruencias.some(function (x) { return /plano|lugares/i.test(x); }) ? 100 : 70);
    var invAsignadosTotal = (L.banquete || []).concat(L.principal || []).reduce(function (s, m) {
      var l = m.mesaConfig && Array.isArray(m.mesaConfig.invitados) ? m.mesaConfig.invitados : [];
      return s + l.reduce(function (a, p) { return a + (parseInt(p.pases, 10) || 1); }, 0);
    }, 0);
    var invPct = !inv ? 0 : Math.min(100, Math.round(invAsignadosTotal / inv * 100));
    var reqPct = !(d.vale && d.vale.items && d.vale.items.length) ? 0
      : Math.max(25, 100 - Math.min(60, pendientes.length * 3) - (incongruencias.some(function (x) { return /vale de salida/i.test(x); }) ? 25 : 0));
    var pctCap = capitanes.length > 0 ? 25 : 0;
    var pctMes = sugeridosMeseros ? Math.min(1, meseros.length / sugeridosMeseros) * 30 : (meseros.length ? 30 : 0);
    var pctMesasAsig = mesasNumeradas.length ? ((mesasNumeradas.length - mesasSinMesero) / mesasNumeradas.length) * 30 : 30;
    var pctSinHuecos = (st.length > 0 && staffVacios.length === 0 && staffPorAsignar.length === 0) ? 15 : 0;
    var staffPct = Math.min(100, Math.round(pctCap + pctMes + pctMesasAsig + pctSinHuecos));
    var score = esBod ? 100 : Math.round((briefPct * 0.25) + (planoPct * 0.25) + (invPct * 0.15) + (reqPct * 0.15) + (staffPct * 0.20));

    // Resumen compacto por módulo (para ver estado completo de un vistazo en cada evento)
    var modulos = esBod ? [] : [
      { nombre: 'Brief', pct: briefPct, ok: briefPct === 100, txt: briefPct === 100 ? 'Completo' : briefPct + '% (' + briefCampos.filter(function (x) { return !x; }).length + ' faltante(s))' },
      { nombre: 'Plano', pct: planoPct, ok: planoPct === 100, txt: !totalMesas ? 'Sin mesas' : (totalMesas + ' mesas · ' + totalLugares + '/' + (inv || '?') + ' lugares') },
      { nombre: 'Invitados', pct: invPct, ok: inv > 0 && invAsignadosTotal === inv && !mesasDescuadradasDet.length, txt: inv ? (invAsignadosTotal + '/' + inv + ' asignados') : 'Sin definir' },
      { nombre: 'Vale de salida', pct: reqPct, ok: reqPct >= 90 && !reqPorConfirmar && !(reqDesfasadasDet && reqDesfasadasDet.length), txt: !(d.vale && d.vale.items && d.vale.items.length) ? 'Sin generar' : (d.vale.items.length + ' arts. · ' + reqPorConfirmar + ' por confirmar') },
      { nombre: 'Personal', pct: staffPct, ok: staffCompleto && !mesasSinMesero, txt: staffTexto },
      { nombre: 'Reportes c/2h', pct: reportes2h.length ? 100 : 0, ok: reportes2h.length > 0 && !tieneNovedad && !faltaReporte2h, txt: reportes2h.length ? (reportes2h.length + ' reporte(s)' + (tieneNovedad ? ' · con novedad' : '')) : (esDiaEvento ? 'Sin reporte hoy' : 'Sin reportes aún') }
    ];

    // 7. Clasificación de estado
    var estado = 'activo';
    if (esBod || esPrueba) estado = 'inactivo';
    else if (diasFaltan != null && diasFaltan < 0) estado = 'celebrado';
    else if (!fechaStr || !inv || !totalMesas || briefPct < 55) estado = 'incompleto';

    return {
      esBod: esBod, esPrueba: esPrueba, estado: estado,
      fechaStr: fechaStr, diasFaltan: diasFaltan, cuentaRegresiva: cuentaRegresiva, urgencia: urgencia,
      invitados: inv, lugares: totalLugares, mesas: totalMesas, invAsignados: invAsignadosTotal,
      score: score, ejes: { brief: briefPct, plano: planoPct, invitados: invPct, req: reqPct, staff: staffPct },
      modulos: modulos,
      faltantes: faltantes, incongruencias: incongruencias, pendientes: pendientes,
      staff: { completo: staffCompleto, capitanes: capitanes.length, capNombres: capitanes.map(function (c) { return (c.nombre || '') + (c.rol ? ' (' + c.rol + ')' : ''); }).filter(Boolean), meseros: meseros.length, sugeridos: sugeridosMeseros, texto: staffTexto, faltantes: staffFaltantes },
      reportes2h: reportes2h, bitacoraInc: bitacoraInc, ultimoRep: ultimoRep, minsDesdeRep: minsDesdeRep,
      tieneNovedad: tieneNovedad, faltaReporte2h: faltaReporte2h
    };
  }

  function archivarEvento(ev, onDone) {
    if (!_isAdmin || !client()) return;
    if (!confirm('¿Eliminar "' + ev.nombre + '" de la lista de eventos? (Se archivará de forma segura en la base de datos).')) return;
    var nuevoData = Object.assign({}, ev.data || {}, { archivado: true, archivadoEn: new Date().toISOString() });
    client().from(TABLE).update({ data: nuevoData }).eq('id', ev.id).then(function (res) {
      if (res.error) { toast('No se pudo eliminar: ' + res.error.message, 'error'); return; }
      toast('Evento eliminado de la lista: ' + ev.nombre + '.', 'success');
      if (onDone) onDone();
    });
  }

  function openEventsModal() {
    if (!client()) { toast('No hay conexión con Supabase.', 'error'); return; }
    closeModals();
    var esEjecutivo = !!(_isPlanner && !_capitan); // Admin (Alex Salomón) y Planners (Jessy y Richard)
    var sinEventoAtras = !_event;
    var modal = document.createElement('div');
    modal.className = 'venue-picker-overlay';
    var saludo = _perfil && _perfil.nombre
      ? 'Hola, ' + esc(_perfil.nombre)
      : (_capitan ? 'Hola, ' + esc(_capitan) : 'Eventos guardados');
    var subtitulo = esEjecutivo
      ? 'Panel de control y eventos: revisa fechas, avances, pendientes, incongruencias, personal y reportes cada 2 horas.'
      : _capitan
        ? 'Elige uno de tus eventos asignados para ver qué deseas editar o enviar tu reporte cada 2 horas.'
        : 'Elige el evento al que tienes acceso para continuar.';

    modal.innerHTML =
      '<div class="venue-picker' + (esEjecutivo ? ' exec-modal' : '') + '">' +
        '<div class="venue-picker-head">' +
          '<div class="perfil-head">' + avatarHtml(_perfil, 'md') +
            '<div><h2>' + saludo + '</h2>' +
            (_isAdmin ? '<span class="perfil-rol-badge">Admin · acceso total</span>' : _perfil && _perfil.rol ? '<span class="perfil-rol-badge">' + esc(_perfil.rol) + '</span>' : '') +
            '</div></div>' +
          (sinEventoAtras ? '' : '<button class="venue-picker-close" title="Volver al evento actual"><i class="fa-solid fa-xmark"></i></button>') +
        '</div>' +
        '<p class="exec-sub">' + subtitulo + '</p>' +
        (esEjecutivo ? (
          '<div class="exec-quick-actions">' +
            '<button type="button" class="event-btn active" id="btn-new-event"><i class="fa-solid fa-plus"></i> Nuevo evento (Brief)</button>' +
            '<button type="button" class="event-btn" id="btn-new-maquetar"><i class="fa-solid fa-map-location-dot"></i> Maquetar salón</button>' +
            '<button type="button" class="event-btn" id="btn-new-bodega"><i class="fa-solid fa-warehouse"></i> Maquetar bodega</button>' +
          '</div>' +
          '<div class="exec-kpis" id="exec-kpis"></div>' +
          '<div class="exec-tabs" id="exec-tabs">' +
            '<button type="button" class="exec-tab active" data-tab="resumen"><i class="fa-solid fa-chart-pie"></i> Resumen y gráficas</button>' +
            '<button type="button" class="exec-tab" data-tab="activo"><i class="fa-solid fa-calendar-check"></i> Próximos</button>' +
            '<button type="button" class="exec-tab" data-tab="incompleto"><i class="fa-solid fa-triangle-exclamation"></i> Incompletos</button>' +
            '<button type="button" class="exec-tab" data-tab="celebrado"><i class="fa-solid fa-flag-checkered"></i> Celebrados</button>' +
            '<button type="button" class="exec-tab" data-tab="inactivo"><i class="fa-solid fa-box-archive"></i> Inactivos / Bodega</button>' +
            '<button type="button" class="exec-tab" data-tab="todos"><i class="fa-solid fa-layer-group"></i> Todos</button>' +
          '</div>'
        ) : '') +
        '<input class="form-input eventos-buscar" id="events-buscar" type="search" placeholder="Buscar: nombre, festejados, tipo, fecha o salón…">' +
        '<p class="eventos-cuenta" id="events-cuenta">Cargando eventos…</p>' +
        '<div id="exec-dashboard" class="exec-dashboard' + (esEjecutivo ? '' : ' hidden') + '"></div>' +
        '<div class="venue-grid' + (esEjecutivo ? ' hidden' : '') + '" id="events-grid"></div>' +
        (esEjecutivo ? '<div class="usage-meter" id="usage-meter">Calculando espacio usado…</div>' : '') +
      '</div>';
    document.body.appendChild(modal);

    var close = function () { modal.remove(); };
    var btnClose = modal.querySelector('.venue-picker-close');
    if (btnClose) btnClose.onclick = close;
    if (!sinEventoAtras) modal.onclick = function (e) { if (e.target === modal) close(); };
    if ($('btn-new-event')) $('btn-new-event').onclick = function () { ensurePlanner(function () { close(); yaEligio(); createEvent(); }, true); };
    if ($('btn-new-maquetar')) $('btn-new-maquetar').onclick = function () {
      ensurePlanner(function () {
        close(); yaEligio(); soltarEvento();
        history.replaceState(null, '', location.pathname);
        if (window.App && window.App.openVenuePicker) window.App.openVenuePicker();
      }, true);
    };
    if ($('btn-new-bodega')) $('btn-new-bodega').onclick = function () { ensurePlanner(function () { close(); yaEligio(); createBodega(); }, true); };

    var abrirEventoSeleccionado = function (ev, esBod) {
      closeModals();
      goToEvent(ev.id, function () {
        if (esBod) { yaEligio(); return; }
        openEventWelcome();
      });
    };

    var queryCols = esEjecutivo
      ? 'id,nombre,fecha_evento,venue_id,updated_at,data'
      : 'id,nombre,fecha_evento,venue_id,updated_at,archivado:data->>archivado,modo:data->layout->>mode,' +
        'tipo:data->brief->>tipo_evento,tipoOtro:data->brief->>tipo_evento_otro,festejados:data->brief->>festejados,' +
        'cliente:data->brief->>cliente_nombre,invitados:data->brief->>invitados,venueRed:data->brief->>venue_red,' +
        'venueExt:data->brief->>venue_externo,staff:data->staff,reportes:data->coordinacion->reportes';

    client().from(TABLE).select(queryCols)
      .order('updated_at', { ascending: false }).limit(200)
      .then(function (res) {
        var grid = $('events-grid');
        var dash = $('exec-dashboard');
        if (!grid) return;
        if (res.error) { toast('No se pudieron cargar los eventos.', 'error'); return; }

        // Excluir eventos archivados/eliminados
        var lista = (res.data || []).filter(function (ev) {
          var arch = esEjecutivo ? (ev.data && ev.data.archivado) : (ev.archivado === 'true' || ev.archivado === true);
          return !arch;
        });

        if (_dj || _permitidos.length) {
          lista = ordenCronologico(lista.filter(function (ev) { return _permitidos.indexOf(ev.id) > -1; }));
          if (!lista.length) grid.innerHTML = '<p class="vale-vacio">Esta contraseña no tiene eventos asignados.</p>';
        } else if (_capitan) {
          lista = ordenCronologico(lista.filter(function (ev) { return esEventoDeCapitan(ev.id, ev.staff); }));
          if (!lista.length) grid.innerHTML = '<p class="vale-vacio">No tienes eventos asignados. El planner debe registrarte como Capitán en el Staff del evento.</p>';
        } else {
          lista = ordenCronologico(lista);
        }

        // Análisis completo para vista ejecutiva (Planners + Alex Salomón)
        var items = lista.map(function (ev) {
          var diag = esEjecutivo ? analizarEvento(ev) : null;
          var b = (ev.data && ev.data.brief) || {};
          var evBodega = esEjecutivo ? diag.esBod : (ev.modo === 'bodega');
          var tipo = esEjecutivo ? (b.tipo_evento === 'Otro' ? (b.tipo_evento_otro || 'Otro') : b.tipo_evento) : (ev.tipo === 'Otro' ? (ev.tipoOtro || 'Otro') : ev.tipo);
          var salon = esEjecutivo ? (b.venue_red || b.venue_externo || '') : (ev.venueRed || ev.venueExt || '');
          var invitadosN = esEjecutivo ? b.invitados : ev.invitados;
          var festejados = esEjecutivo ? b.festejados : ev.festejados;
          var cliente = esEjecutivo ? b.cliente_nombre : ev.cliente;
          var fechaTxt = ev.fecha_evento ? new Date(ev.fecha_evento + 'T12:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Sin fecha';
          var searchTxt = normBusqueda([ev.nombre, festejados, cliente, tipo, fechaTxt, salon, evBodega ? 'bodega' : '', diag ? diag.estado : ''].join(' '));
          return { ev: ev, diag: diag, evBodega: evBodega, tipo: tipo, salon: salon, invitadosN: invitadosN, festejados: festejados, cliente: cliente, fechaTxt: fechaTxt, searchTxt: searchTxt };
        });

        var tabActiva = esEjecutivo ? 'resumen' : 'todos';

        if (esEjecutivo) {
          var counts = { activo: 0, incompleto: 0, celebrado: 0, inactivo: 0 };
          var totPend = 0, totInc = 0, totNov = 0;
          items.forEach(function (it) {
            counts[it.diag.estado] = (counts[it.diag.estado] || 0) + 1;
            if (it.diag.estado === 'activo' || it.diag.estado === 'incompleto') {
              totPend += it.diag.pendientes.length;
              totInc += it.diag.incongruencias.length;
              if (it.diag.tieneNovedad || it.diag.faltaReporte2h) totNov++;
            }
          });
          var kpisEl = $('exec-kpis');
          if (kpisEl) {
            kpisEl.innerHTML =
              '<button type="button" class="exec-kpi kpi-ok" data-jump="activo"><span class="kpi-num">' + counts.activo + '</span><span class="kpi-lbl">Próximos</span></button>' +
              '<button type="button" class="exec-kpi kpi-warn" data-jump="incompleto"><span class="kpi-num">' + counts.incompleto + '</span><span class="kpi-lbl">Incompletos</span></button>' +
              '<button type="button" class="exec-kpi kpi-alert" data-jump="resumen"><span class="kpi-num">' + totInc + '</span><span class="kpi-lbl">Incongruencias</span></button>' +
              '<button type="button" class="exec-kpi kpi-gold" data-jump="resumen"><span class="kpi-num">' + totPend + '</span><span class="kpi-lbl">Pendientes</span></button>' +
              '<button type="button" class="exec-kpi kpi-nov' + (totNov ? ' pulse' : '') + '" data-jump="resumen"><span class="kpi-num">' + totNov + '</span><span class="kpi-lbl">Novedades c/2h</span></button>' +
              '<button type="button" class="exec-kpi kpi-muted" data-jump="celebrado"><span class="kpi-num">' + counts.celebrado + '</span><span class="kpi-lbl">Celebrados</span></button>';
            Array.prototype.forEach.call(kpisEl.querySelectorAll('[data-jump]'), function (btn) {
              btn.onclick = function () { setTab(btn.getAttribute('data-jump')); };
            });
          }
        }

        function renderCard(it) {
          var ev = it.ev, d = it.diag;
          var card = document.createElement('div');
          card.className = 'venue-card evento-card' + (d ? ' estado-' + d.estado : '');
          card.setAttribute('role', 'button');
          card.setAttribute('tabindex', '0');
          var salon = it.salon.length > 56 ? it.salon.slice(0, 54) + '…' : it.salon;
          var detalle = [it.tipo, it.invitadosN && it.invitadosN + ' invitados'].filter(Boolean).join(' · ');
          var quien = [it.festejados, it.cliente].filter(function (x) { return x && x !== ev.nombre; }).join(' · ');
          var badgeEstado = '';
          if (d) {
            var lblE = d.estado === 'activo' ? d.cuentaRegresiva : d.estado === 'incompleto' ? 'Incompleto · ' + d.cuentaRegresiva : d.estado === 'celebrado' ? 'Celebrado' : (d.esBod ? 'Bodega' : 'Prueba / Inactivo');
            badgeEstado = '<span class="ev-pill pill-' + d.estado + ' urg-' + d.urgencia + '">' + esc(lblE) + '</span>';
          } else if (_capitan) {
            var miRolEv = rolEnStaff(ev.staff, _capitan);
            if (miRolEv) badgeEstado = '<span class="ev-pill pill-activo urg-normal">' + esc(miRolEv) + '</span>';
          }
          var miniAlertas = '';
          if (d && !d.esBod && d.estado !== 'celebrado') {
            miniAlertas = '<div class="ev-mini-stats">' +
              '<span class="ev-chip ' + (d.score >= 80 ? 'ok' : d.score >= 55 ? 'gold' : 'warn') + '">' + d.score + '% listo</span>' +
              (d.incongruencias.length ? '<span class="ev-chip danger">' + d.incongruencias.length + ' incong.</span>' : '') +
              (d.pendientes.length ? '<span class="ev-chip gold">' + d.pendientes.length + ' pend.</span>' : '') +
              '<span class="ev-chip ' + (d.staff.completo ? 'ok' : 'warn') + '"><i class="fa-solid fa-user-tie"></i> ' + (d.staff.completo ? 'Staff OK' : 'Staff ' + d.staff.meseros + '/' + d.staff.sugeridos) + '</span>' +
            '</div>';
          } else if (!d && Array.isArray(ev.reportes) && ev.reportes.length) {
            miniAlertas = '<div class="ev-mini-stats"><span class="ev-chip ok"><i class="fa-solid fa-satellite-dish"></i> ' + ev.reportes.length + ' reporte(s) c/2h</span></div>';
          }
          card.innerHTML =
            '<div class="ev-card-top"><i class="fa-solid ' + (it.evBodega ? 'fa-warehouse' : 'fa-champagne-glasses') + '"></i>' + badgeEstado +
              (_isAdmin ? '<button type="button" class="ev-del-btn" title="Eliminar / archivar de la lista"><i class="fa-solid fa-trash-can"></i></button>' : '') +
            '</div>' +
            '<strong>' + esc(ev.nombre) + '</strong>' +
            (quien ? '<span>' + esc(quien) + '</span>' : '') +
            '<span>' + (it.evBodega ? 'Bodega' : esc(it.fechaTxt) + (detalle ? ' · ' + esc(detalle) : '')) + '</span>' +
            (salon ? '<span class="evento-salon"><i class="fa-solid fa-location-dot"></i> ' + esc(salon) + '</span>' : '') +
            miniAlertas +
            '<small>Editado ' + esc(new Date(ev.updated_at).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' })) + '</small>';
          card.onclick = function (e) {
            if (e.target.closest('.ev-del-btn')) return;
            abrirEventoSeleccionado(ev, it.evBodega);
          };
          card.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrirEventoSeleccionado(ev, it.evBodega); } };
          var del = card.querySelector('.ev-del-btn');
          if (del) del.onclick = function (e) { e.stopPropagation(); archivarEvento(ev, openEventsModal); };
          return card;
        }

        function renderExecDashboard(filtrados) {
          if (!dash) return;
          var vigentes = filtrados.filter(function (it) { return it.diag.estado === 'activo' || it.diag.estado === 'incompleto'; });
          // Eventos concluidos (ya pasaron): también en el panel principal, del más reciente al más antiguo
          var concluidos = filtrados.filter(function (it) { return it.diag.estado === 'celebrado'; });
          var agregarConcluidos = function () {
            if (!concluidos.length) return;
            var sec = document.createElement('section');
            sec.className = 'exec-condensado exec-concluidos';
            sec.innerHTML = '<div class="exec-cond-head"><div><h3><i class="fa-solid fa-flag-checkered"></i> Eventos concluidos (' + concluidos.length + ')</h3>' +
              '<p>Del más reciente al más antiguo. Toca uno para abrirlo.</p></div></div>';
            var g = document.createElement('div');
            g.className = 'venue-grid';
            concluidos.forEach(function (it) { g.appendChild(renderCard(it)); });
            sec.appendChild(g);
            dash.appendChild(sec);
          };
          if (!vigentes.length) {
            dash.innerHTML = '<p class="vale-vacio">No hay eventos próximos ni incompletos que coincidan con la búsqueda.</p>';
            agregarConcluidos();
            return;
          }
          var promAvance = Math.round(vigentes.reduce(function (s, it) { return s + it.diag.score; }, 0) / vigentes.length);
          var ringR = 26, ringC = Math.round(2 * Math.PI * ringR * 10) / 10;

          var cardsHtml = vigentes.map(function (it, idx) {
            var ev = it.ev, d = it.diag;
            var offset = Math.round((1 - d.score / 100) * ringC * 10) / 10;
            var colorRing = d.score >= 80 ? '#34d399' : d.score >= 55 ? '#C9A96E' : '#F65C7A';
            var barras = [
              ['Brief', d.ejes.brief],
              ['Plano', d.ejes.plano],
              ['Invitados', d.ejes.invitados],
              ['Vale de salida', d.ejes.req],
              ['Personal', d.ejes.staff]
            ].map(function (b) {
              var c = b[1] >= 80 ? '#34d399' : b[1] >= 50 ? '#C9A96E' : '#F65C7A';
              return '<div class="exec-bar-row"><span>' + b[0] + '</span>' +
                '<div class="exec-bar-track"><div class="exec-bar-fill" style="--w:' + b[1] + '%;--c:' + c + '"></div></div>' +
                '<b>' + b[1] + '%</b></div>';
            }).join('');

            var ultRepHtml = '';
            if (d.reportes2h.length) {
              var ur = d.reportes2h[0];
              ultRepHtml = '<div class="exec-rep-box st-' + esc(ur.estado || 'ok') + '">' +
                '<div class="exec-rep-head"><i class="fa-solid fa-satellite-dish"></i> <b>Último reporte c/2h</b> · ' +
                esc(hora12(ur.hora || '')) + ' (' + esc(ur.autor || 'Coordinador') + ')' +
                (d.faltaReporte2h ? ' <span class="ev-chip danger">+2 h sin actualizar</span>' : '') + '</div>' +
                '<p>' + esc(ur.texto) + '</p></div>';
            } else if (d.faltaReporte2h) {
              ultRepHtml = '<div class="exec-rep-box st-incidente"><div class="exec-rep-head"><i class="fa-solid fa-bell"></i> <b>Sin reporte de hoy</b> — El capitán/coordinador aún no registra su nota cada 2 horas.</div></div>';
            }

            var detList = function (titulo, icono, arr, cls, emptyMsg) {
              return '<div class="exec-det-block ' + cls + (arr.length ? '' : ' det-ok') + '"><h4><i class="fa-solid ' + (arr.length ? icono : 'fa-circle-check') + '"></i> ' + titulo + ' (' + arr.length + ')</h4>' +
                (arr.length
                  ? '<ul>' + arr.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'
                  : '<p class="exec-det-ok">' + esc(emptyMsg || 'Todo completo') + '</p>') +
              '</div>';
            };
            var staffBlockHtml = '<div class="exec-det-block det-staff' + (d.staff.faltantes.length ? ' det-warn' : ' det-ok') + '">' +
              '<h4><i class="fa-solid fa-user-tie"></i> Personal / Staff (' + (d.staff.completo ? 'Completo' : 'Pendiente') + ')</h4>' +
              '<p class="exec-det-meta">' +
                (d.staff.capNombres.length ? '<b>Capitán / Coord.:</b> ' + esc(d.staff.capNombres.join(', ')) + '<br>' : '<b>Capitán / Coord.:</b> Sin asignar<br>') +
                '<b>Meseros:</b> ' + (d.staff.meseros >= d.staff.sugeridos ? d.staff.meseros + ' asignados' : d.staff.meseros + ' de ' + d.staff.sugeridos + ' sugeridos') +
              '</p>' +
              (d.staff.faltantes.length
                ? '<ul>' + d.staff.faltantes.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'
                : '<p class="exec-det-ok">Personal completo y asignado.</p>') +
            '</div>';
            var repsListHtml = '<div class="exec-det-block det-rep"><h4><i class="fa-solid fa-satellite-dish"></i> Reportes c/2h y bitácora (' + (d.reportes2h.length + d.bitacoraInc.length) + ')</h4>' +
              ((d.reportes2h.length || d.bitacoraInc.length) ? '<ul>' +
                d.reportes2h.map(function (r) {
                  var st = r.estado === 'incidente' ? '🔴 Novedad' : r.estado === 'atencion' ? '🟡 Atención' : '🟢 En orden';
                  return '<li><b>' + esc(hora12(r.hora || '')) + '</b> · ' + st + ' · <em>' + esc(r.autor || 'Coord.') + '</em>: ' + esc(r.texto) + '</li>';
                }).join('') +
                d.bitacoraInc.map(function (n) {
                  return '<li><b>' + esc(hora12(n.hora || '')) + '</b> · [' + esc(n.tipo || 'Nota') + '] ' + esc(n.texto) + '</li>';
                }).join('') +
              '</ul>' : '<p class="exec-det-empty">Sin reportes de progreso ni notas en bitácora todavía.</p>') +
            '</div>';
            var modulosHtml = '<div class="exec-mod-grid">' + d.modulos.map(function (m) {
              return '<div class="exec-mod-pill ' + (m.ok ? 'ok' : m.pct >= 50 ? 'warn' : 'danger') + '">' +
                '<b><i class="fa-solid ' + (m.ok ? 'fa-circle-check' : 'fa-circle-exclamation') + '"></i> ' + esc(m.nombre) + '</b>' +
                '<span>' + esc(m.txt) + '</span></div>';
            }).join('') + '</div>';
            var totalAlertas = d.incongruencias.length + d.faltantes.length + d.pendientes.length + d.staff.faltantes.length;

            return '<article class="exec-ev-card" style="--delay:' + (idx * 65) + 'ms" data-ev-id="' + esc(ev.id) + '">' +
              '<div class="exec-ev-head">' +
                '<div class="exec-ring-wrap" title="Avance general: ' + d.score + '%">' +
                  '<svg class="exec-ring" viewBox="0 0 64 64">' +
                    '<circle class="ring-bg" cx="32" cy="32" r="' + ringR + '"></circle>' +
                    '<circle class="ring-fg" cx="32" cy="32" r="' + ringR + '" style="stroke:' + colorRing + ';stroke-dasharray:' + ringC + ';--dash:' + ringC + ';--off:' + offset + '"></circle>' +
                  '</svg>' +
                  '<span class="exec-ring-txt">' + d.score + '%</span>' +
                '</div>' +
                '<div class="exec-ev-title">' +
                  '<div class="exec-ev-toprow">' +
                    '<h3>' + esc(ev.nombre) + '</h3>' +
                    '<span class="ev-pill pill-' + d.estado + ' urg-' + d.urgencia + '">' + esc(d.cuentaRegresiva) + '</span>' +
                  '</div>' +
                  '<p class="exec-ev-meta">' + esc(it.fechaTxt) + (d.invitados ? ' · ' + d.invitados + ' inv. (' + d.lugares + ' lugares)' : ' · Sin invitados') +
                    (it.salon ? ' · ' + esc(it.salon.slice(0, 42)) : '') + '</p>' +
                  '<div class="ev-mini-stats">' +
                    '<span class="ev-chip ' + (d.incongruencias.length ? 'danger' : 'ok') + '"><i class="fa-solid ' + (d.incongruencias.length ? 'fa-triangle-exclamation' : 'fa-check') + '"></i> ' + d.incongruencias.length + ' incongruencias</span>' +
                    '<span class="ev-chip ' + (d.faltantes.length ? 'warn' : 'ok') + '">' + d.faltantes.length + ' datos faltantes</span>' +
                    '<span class="ev-chip ' + (d.pendientes.length ? 'gold' : 'ok') + '">' + d.pendientes.length + ' pendientes</span>' +
                    '<span class="ev-chip ' + (d.staff.completo ? 'ok' : 'warn') + '"><i class="fa-solid fa-user-tie"></i> ' + esc(d.staff.texto) + '</span>' +
                  '</div>' +
                '</div>' +
                '<div class="exec-ev-cta">' +
                  '<button type="button" class="event-btn active exec-open-btn" data-open="' + esc(ev.id) + '">Abrir <i class="fa-solid fa-arrow-right"></i></button>' +
                  (_isAdmin ? '<button type="button" class="ev-del-btn" data-del="' + esc(ev.id) + '" title="Eliminar de la lista"><i class="fa-solid fa-trash-can"></i></button>' : '') +
                '</div>' +
              '</div>' +
              '<div class="exec-bars">' + barras + '</div>' +
              ultRepHtml +
              '<details class="exec-details">' +
                '<summary><i class="fa-solid fa-list-check"></i> Ver detalle de este evento (' + totalAlertas + ' punto(s) por atender · ' + d.reportes2h.length + ' reporte(s) c/2h)</summary>' +
                modulosHtml +
                '<div class="exec-det-grid">' +
                  detList('Incongruencias detectadas', 'fa-triangle-exclamation', d.incongruencias, 'det-danger', 'Sin faltantes entre plano, invitados y vale de salida.') +
                  detList('Datos faltantes o vacíos', 'fa-circle-minus', d.faltantes, 'det-warn', 'Todos los datos principales están completos.') +
                  detList('Pendientes por confirmar', 'fa-clock', d.pendientes, 'det-gold', 'Sin pendientes por confirmar.') +
                  staffBlockHtml +
                  repsListHtml +
                '</div>' +
              '</details>' +
            '</article>';
          }).join('');

          // Condensado general independiente al final: estado completo de todos los faltantes por evento
          var condensadoRows = vigentes.map(function (it) {
            var ev = it.ev, d = it.diag;
            var todoFalta = [];
            d.incongruencias.forEach(function (x) { todoFalta.push({ tipo: 'Incongruencia', cls: 'danger', txt: x }); });
            d.faltantes.forEach(function (x) { todoFalta.push({ tipo: 'Faltante', cls: 'warn', txt: x }); });
            d.staff.faltantes.forEach(function (x) { todoFalta.push({ tipo: 'Personal', cls: 'warn', txt: x }); });
            d.pendientes.forEach(function (x) { todoFalta.push({ tipo: 'Por confirmar', cls: 'gold', txt: x }); });
            if (d.faltaReporte2h) todoFalta.push({ tipo: 'Reporte c/2h', cls: 'danger', txt: 'Más de 2 horas sin reporte de progreso hoy.' });
            return '<div class="cond-evento">' +
              '<div class="cond-ev-head">' +
                '<div><strong>' + esc(ev.nombre) + '</strong> <span class="ev-pill pill-' + d.estado + ' urg-' + d.urgencia + '">' + esc(d.cuentaRegresiva) + '</span>' +
                '<small>' + esc(it.fechaTxt) + (d.invitados ? ' · ' + d.invitados + ' inv.' : '') + ' · ' + d.score + '% listo' +
                (d.staff.capNombres.length ? ' · ' + esc(d.staff.capNombres.join(', ')) : ' · Sin coordinador/capitán') + '</small></div>' +
                '<button type="button" class="event-btn" data-open="' + esc(ev.id) + '">Abrir <i class="fa-solid fa-arrow-right"></i></button>' +
              '</div>' +
              '<div class="cond-mod-row">' + d.modulos.map(function (m) {
                return '<span class="ev-chip ' + (m.ok ? 'ok' : m.pct >= 50 ? 'gold' : 'danger') + '">' + esc(m.nombre) + ': ' + esc(m.txt) + '</span>';
              }).join('') + '</div>' +
              (todoFalta.length
                ? '<ul class="cond-lista">' + todoFalta.map(function (f) {
                    return '<li><span class="cond-tag tag-' + f.cls + '">' + esc(f.tipo) + '</span> ' + esc(f.txt) + '</li>';
                  }).join('') + '</ul>'
                : '<p class="exec-det-ok"><i class="fa-solid fa-circle-check"></i> Este evento está 100% completo y sin faltantes ni incongruencias.</p>') +
            '</div>';
          }).join('');

          dash.innerHTML =
            '<div class="exec-global-bar">' +
              '<div><strong>Avance promedio de eventos vigentes (' + vigentes.length + ')</strong>' +
              '<span>Incluye brief, plano, invitados, vale de salida, personal y reportes c/2h</span></div>' +
              '<div class="exec-global-right">' +
                '<button type="button" class="event-btn" id="exec-toggle-all"><i class="fa-solid fa-expand"></i> Expandir todos</button>' +
                '<div class="exec-global-meter"><div class="exec-bar-track lg"><div class="exec-bar-fill" style="--w:' + promAvance + '%;--c:' + (promAvance >= 80 ? '#34d399' : '#C9A96E') + '"></div></div><b>' + promAvance + '%</b></div>' +
              '</div>' +
            '</div>' +
            '<div class="exec-ev-list">' + cardsHtml + '</div>' +
            '<section class="exec-condensado">' +
              '<div class="exec-cond-head">' +
                '<div><h3><i class="fa-solid fa-clipboard-list"></i> Condensado general de faltantes por evento (' + vigentes.length + ' eventos vigentes)</h3>' +
                '<p>Resumen consolidado e independiente de todo lo que falta, incongruencias, personal y pendientes por confirmar de cada evento.</p></div>' +
                '<button type="button" class="event-btn active" id="exec-copiar-cond"><i class="fa-solid fa-copy"></i> Copiar condensado</button>' +
              '</div>' +
              '<div class="cond-list-wrap">' + condensadoRows + '</div>' +
            '</section>';

          var btnToggleAll = dash.querySelector('#exec-toggle-all');
          if (btnToggleAll) {
            var abiertos = false;
            btnToggleAll.onclick = function () {
              abiertos = !abiertos;
              Array.prototype.forEach.call(dash.querySelectorAll('.exec-details'), function (det) { det.open = abiertos; });
              btnToggleAll.innerHTML = abiertos
                ? '<i class="fa-solid fa-compress"></i> Contraer todos'
                : '<i class="fa-solid fa-expand"></i> Expandir todos';
            };
          }
          var btnCopiar = dash.querySelector('#exec-copiar-cond');
          if (btnCopiar) {
            btnCopiar.onclick = function () {
              var texto = 'CONDENSADO DE EVENTOS VIGENTES · PRIMAVERA EVENTS GROUP\n\n' + vigentes.map(function (it) {
                var d = it.diag;
                var lineas = ['▪ ' + it.ev.nombre + ' (' + it.fechaTxt + ' · ' + d.cuentaRegresiva + ' · ' + d.score + '% listo)'];
                if (d.staff.capNombres.length) lineas.push('  Responsable: ' + d.staff.capNombres.join(', '));
                d.incongruencias.forEach(function (x) { lineas.push('  [Incongruencia] ' + x); });
                d.faltantes.forEach(function (x) { lineas.push('  [Faltante] ' + x); });
                d.staff.faltantes.forEach(function (x) { lineas.push('  [Personal] ' + x); });
                d.pendientes.forEach(function (x) { lineas.push('  [Por confirmar] ' + x); });
                if (lineas.length <= 2) lineas.push('  ✓ Completo, sin faltantes ni incongruencias.');
                return lineas.join('\n');
              }).join('\n\n');
              if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(texto).then(function () { toast('Condensado copiado para WhatsApp.', 'success'); });
              } else {
                prompt('Copia el condensado:', texto);
              }
            };
          }

          Array.prototype.forEach.call(dash.querySelectorAll('[data-open]'), function (btn) {
            btn.onclick = function () {
              var id = btn.getAttribute('data-open');
              var hit = items.find(function (x) { return x.ev.id === id; });
              if (hit) abrirEventoSeleccionado(hit.ev, hit.evBodega);
            };
          });
          Array.prototype.forEach.call(dash.querySelectorAll('[data-del]'), function (btn) {
            btn.onclick = function () {
              var id = btn.getAttribute('data-del');
              var hit = items.find(function (x) { return x.ev.id === id; });
              if (hit) archivarEvento(hit.ev, openEventsModal);
            };
          });
          agregarConcluidos();
        }

        function setTab(t) {
          tabActiva = t;
          Array.prototype.forEach.call(modal.querySelectorAll('.exec-tab'), function (b) {
            b.classList.toggle('active', b.getAttribute('data-tab') === t);
          });
          pintarLista();
        }
        Array.prototype.forEach.call(modal.querySelectorAll('.exec-tab'), function (b) {
          b.onclick = function () { setTab(b.getAttribute('data-tab')); };
        });

        var cuenta = $('events-cuenta'), buscar = $('events-buscar');
        function pintarLista() {
          var q = normBusqueda(buscar ? buscar.value : '');
          var filtrados = items.filter(function (it) { return !q || it.searchTxt.indexOf(q) > -1; });
          if (esEjecutivo && tabActiva === 'resumen') {
            if (dash) dash.classList.remove('hidden');
            grid.classList.add('hidden');
            renderExecDashboard(filtrados);
            var nVig = filtrados.filter(function (it) { return it.diag.estado === 'activo' || it.diag.estado === 'incompleto'; }).length;
            if (cuenta) cuenta.textContent = nVig + ' evento(s) vigente(s) en resumen ejecutivo · ' + items.length + ' totales';
            return;
          }
          if (dash) dash.classList.add('hidden');
          grid.classList.remove('hidden');
          var mostrar = filtrados.filter(function (it) {
            if (!esEjecutivo || tabActiva === 'todos') return true;
            return it.diag && it.diag.estado === tabActiva;
          });
          grid.innerHTML = '';
          if (!mostrar.length) {
            grid.innerHTML = '<p class="vale-vacio">' + (q ? 'Ningún evento coincide con la búsqueda.' : 'No hay eventos en esta categoría.') + '</p>';
          } else {
            mostrar.forEach(function (it) { grid.appendChild(renderCard(it)); });
          }
          if (cuenta) {
            cuenta.textContent = q
              ? mostrar.length + ' resultado(s)'
              : mostrar.length + (_capitan ? (mostrar.length === 1 ? ' evento asignado' : ' eventos asignados') : ' evento(s)');
          }
        }

        if (buscar) { buscar.oninput = pintarLista; buscar.focus(); }
        pintarLista();
      });

    if (!esEjecutivo) return;
    client().rpc('maquetador_uso').then(function (res) {
      var el = $('usage-meter');
      if (!el) return;
      if (res.error || !res.data) { el.textContent = ''; return; }
      var u = res.data;
      var pctDb = Math.round(u.db_bytes / LIMITE_DB * 100);
      var pctFiles = Math.round(u.storage_bytes / LIMITE_ARCHIVOS * 100);
      el.className = 'usage-meter' + (Math.max(pctDb, pctFiles) >= 70 ? ' warn' : '');
      el.innerHTML = '<i class="fa-solid fa-database"></i> Base de datos ' + fmtBytes(u.db_bytes) + ' (' + pctDb + '%) · ' +
        'Archivos ' + fmtBytes(u.storage_bytes) + ' (' + pctFiles + '%) · ' +
        u.eventos + ' eventos · ' + u.fotos + ' fotos del maquetador' +
        (Math.max(pctDb, pctFiles) >= 70 ? ' — <strong>revisa el espacio en Supabase</strong>' : '');
    });
  }

  // ── Panel del brief ───────────────────────────────────────
  function openPanel() {
    if (!_event) {
      // Planner sin evento abierto: se crea el evento con el plano actual y se abre su brief
      if (_isPlanner && !_capitan) createEvent();
      return;
    }
    if (!_panel) {
      _panel = document.createElement('div');
      _panel.id = 'brief-panel';
      _panel.className = 'brief-overlay';
      document.body.appendChild(_panel);
    }
    _panel.classList.remove('hidden');
    _step = 0;
    renderPanel();
  }

  function closePanel() {
    if (_panel) _panel.classList.add('hidden');
    guardarPendiente();
  }

  function fieldHtml(f, brief, ro) {
    var dis = ro ? ' disabled' : '';
    if (f.type === 'heading') return '<h4 class="brief-subhead">' + esc(f.label) + '</h4>';
    if (f.type === 'notice') {
      return '<div class="brief-notice"><strong><i class="fa-solid fa-triangle-exclamation"></i> ' + esc(f.label) + '</strong><p>' + esc(f.text) + '</p></div>';
    }
    var v = brief[f.k];
    if (ro && vacio(v)) return '';
    var wide = ['checks', 'radio', 'textarea', 'palette', 'swatches', 'detail'].indexOf(f.type) > -1;
    var html = '<div class="brief-field' + (wide ? ' wide' : '') + '">' +
      '<label class="form-label">' + esc(f.label) + '</label>';
    if (f.type === 'palette' || f.type === 'swatches') {
      // Tarjetas con muestras de color (selección múltiple); en solo lectura solo las elegidas
      var chosen = Array.isArray(v) ? v : [];
      var opts = ro ? f.options.filter(function (o) { return chosen.indexOf(o.name) > -1; }) : f.options;
      if (ro && !opts.length) return html + '<p class="brief-empty">—</p></div>';
      html += '<div class="' + (f.type === 'palette' ? 'palette-grid' : 'brief-chips') + '">' + opts.map(function (o) {
        var on = chosen.indexOf(o.name) > -1;
        var dots = f.type === 'palette'
          ? '<span class="palette-swatches">' + o.colors.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('') + '</span>'
          : '<i class="color-dot" style="background:' + o.hex + '"></i>';
        return '<button type="button" class="brief-chip ' + (f.type === 'palette' ? 'palette-card' : 'swatch-chip') + (on ? ' on' : '') +
          '" data-k="' + f.k + '" data-v="' + esc(o.name) + '" data-multi="1"' + dis + '>' + dots + '<span>' + esc(o.name) + '</span></button>';
      }).join('') + '</div>';
      return html + '</div>';
    }
    if (f.type === 'detail') {
      // Lista de opciones; cada una marcada lleva sus datos (hora, lugar, quién, nombre…)
      var val = (v && typeof v === 'object' && !Array.isArray(v)) ? v : {};
      var names = f.options.concat(Object.keys(val).filter(function (n) { return f.options.indexOf(n) === -1; }));
      if (ro) names = names.filter(function (n) { return val[n]; });
      if (ro && !names.length) return html + '<p class="brief-empty">—</p></div>';
      html += '<div class="detail-list">' + names.map(function (n) {
        var on = !!val[n];
        var row = '<div class="detail-row' + (on ? ' on' : '') + '">' +
          '<button type="button" class="detail-toggle" data-dt="' + f.k + '" data-v="' + esc(n) + '"' + dis + '>' +
          '<i class="fa-solid ' + (on ? 'fa-circle-check' : 'fa-circle') + '"></i> ' + esc(n) + '</button>';
        if (on) {
          row += '<div class="detail-sub">' + f.sub.map(function (s) {
            var sv = val[n][s.k];
            var attrs = ' data-dk="' + f.k + '" data-dv="' + esc(n) + '" data-ds="' + s.k + '"' + dis;
            return s.type === 'textarea'
              ? '<textarea class="form-input detail-wide" placeholder="' + esc(s.label) + '"' + attrs + '>' + esc(sv) + '</textarea>'
              : '<input class="form-input" type="' + inputTipo(s.type, ro) + '" placeholder="' + esc(s.label) + '" title="' + esc(s.label) + '" value="' + esc(inputValor(s.type, sv, ro)) + '"' + attrs + ' />';
          }).join('') + '</div>';
        }
        return row + '</div>';
      }).join('') + '</div>';
      if (!ro) html += '<button type="button" class="detail-add" data-da="' + f.k + '"><i class="fa-solid fa-plus"></i> Agregar otro</button>';
      return html + '</div>';
    }
    if (f.type === 'radio' || f.type === 'checks') {
      var multi = f.type === 'checks';
      var sel = multi ? (Array.isArray(v) ? v : []) : v;
      var visibles = ro ? f.options.filter(function (o) { return multi ? sel.indexOf(o) > -1 : sel === o; }) : f.options;
      html += '<div class="brief-chips">' + visibles.map(function (o) {
        var on = multi ? sel.indexOf(o) > -1 : sel === o;
        return '<button type="button" class="brief-chip' + (on ? ' on' : '') + '" data-k="' + f.k + '" data-v="' + esc(o) + '" data-multi="' + (multi ? 1 : 0) + '"' + dis + '>' + esc(o) + '</button>';
      }).join('') + '</div>';
    } else if (f.type === 'textarea') {
      html += '<textarea class="form-input form-textarea" data-k="' + f.k + '"' + dis + '>' + esc(v) + '</textarea>';
    } else {
      html += '<input class="form-input" type="' + inputTipo(f.type, ro) + '" data-k="' + f.k + '" value="' + esc(inputValor(f.type, v, ro)) + '"' +
        (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : '') + dis + ' />';
    }
    return html + '</div>';
  }

  // Quién hace cada actividad: PEG (coordinación, cocina, meseros, bodega) o un proveedor externo del brief
  var RESPONSABLES_PEG = ['PEG — Coordinación', 'PEG — Capitán de meseros', 'PEG — Meseros', 'PEG — Cocina', 'PEG — Barra', 'PEG — Hostess', 'PEG — Lavado de loza', 'PEG — Servicios generales', 'PEG — Bodega / chofer'];
  function minutoHtml(rows, ro, provs) {
    var dis = ro ? ' disabled' : '';
    var sinProv = rows.filter(function (r) { return !String(r.responsable || '').trim(); }).length;
    var html = (!ro && sinProv ? '<p class="minuto-aviso"><i class="fa-solid fa-triangle-exclamation"></i> ' + sinProv + (sinProv === 1 ? ' actividad no tiene' : ' actividades no tienen') + ' quién la hace. Todo el minuto a minuto debe tener a PEG o a un proveedor responsable.</p>' : '') +
      '<datalist id="minuto-provs">' + RESPONSABLES_PEG.concat((provs || []).filter(function (p) { return p.servicio || p.nombre; }).map(function (p) {
        return 'Externo: ' + [p.servicio, p.nombre].filter(Boolean).join(' — ') + (p.telefono ? ' · ' + p.telefono : '');
      })).map(function (o) { return '<option value="' + esc(o) + '"></option>'; }).join('') + '</datalist>' +
      '<div class="minuto-list">';
    if (!rows.length) html += '<p class="brief-empty">Aún no hay actividades en el minuto a minuto.</p>';
    rows.forEach(function (r, i) {
      var fijo = ro || r.origen ? ' disabled' : '';
      html += '<div class="minuto-row' + (r.origen ? ' del-brief' : '') + '" data-i="' + i + '"' + (r.origen && !ro ? ' title="Viene del brief: se edita en su sección"' : '') + '>' +
        '<input class="form-input" type="' + inputTipo('time', ro) + '" data-m="hora" title="Inicia" value="' + esc(inputValor('time', r.hora, ro)) + '"' + fijo + ' />' +
        '<input class="form-input minuto-fin" type="' + inputTipo('time', ro) + '" data-m="fin" title="Termina" placeholder="Termina" value="' + esc(inputValor('time', r.fin, ro)) + '"' + dis + ' />' +
        '<input class="form-input" data-m="actividad" placeholder="Actividad" value="' + esc(r.actividad) + '"' + fijo + ' />' +
        '<input class="form-input' + (!ro && !String(r.responsable || '').trim() ? ' sin-prov' : '') + '" data-m="responsable" list="minuto-provs" placeholder="¿Quién lo hace? PEG o proveedor" value="' + esc(r.responsable) + '"' +
          (ro || String(r.origen || '').indexOf('prov|') === 0 ? ' disabled' : '') + ' />' +
        (ro ? '' : r.origen ? '<span class="minuto-badge" title="Se edita en el brief">brief</span>' : '<button type="button" class="minuto-del" title="Quitar"><i class="fa-solid fa-xmark"></i></button>') +
        '</div>';
    });
    html += '</div>';
    if (!ro) {
      html += '<p class="panel-hint">Cada actividad lleva la hora en que <b>inicia</b> y la hora en que <b>termina</b> (la de término se puede anotar también en las que vienen del brief). Los tiempos del menú salen juntos en una sola fila de <b>Banquete</b>.</p>' +
        '<p class="panel-hint">Las ceremonias, momentos, protocolo, tiempos del banquete, proveedores y entregas de objetos en resguardo con hora se agregan solos (marcados "brief") y se editan en su sección. Aquí puedes agregar otras actividades.</p>' +
        '<p class="panel-hint minuto-criterio"><b>Criterio:</b> siempre hay música del DJ, salvo en ceremonias dentro del venue o cuando toca otro grupo. Marca sobre todo los momentos en que <b>se detiene la música</b> (pastel, vals, coreografías, palabras con micrófono, entrada de un grupo). Lo que pasa con música de fondo (tornafiesta, chinelos, apertura de cabinas) corre en simultáneo: anota su hora, pero no corta la cronología.</p>' +
        '<div class="minuto-actions">' +
        '<button type="button" class="btn-ghost" id="minuto-add"><i class="fa-solid fa-plus"></i> Agregar actividad</button>' +
        '</div>';
    }
    return html;
  }

  var PROV_CAMPOS = [
    { k: 'nombre', label: 'Nombre del proveedor' },
    { k: 'contrata', label: 'Lo contrata (cliente o PEG)' },
    { k: 'telefono', label: 'Teléfono / WhatsApp', type: 'tel' },
    { k: 'recibe', label: 'Quién lo recibe en locación (coordinador, capitán…)' },
    { k: 'llegada', label: 'Llegada / montaje', type: 'time' },
    { k: 'inicio', label: 'Inicia', type: 'time' },
    { k: 'fin', label: 'Termina', type: 'time' },
    { k: 'condiciones', label: 'Condiciones de contratación (horas, pagos, qué incluye)', type: 'textarea' },
    { k: 'requerimientos', label: 'Requerimientos en el salón (luz, espacio, comida del staff, estacionamiento)', type: 'textarea' }
  ];

  function proveedoresHtml(list, ro) {
    var html = '';
    if (!ro) html += '<p class="panel-hint">Todo lo que no da PEG directamente: lo que contrató el cliente y lo que PEG contrata por fuera (chef del banquete, decoración y globoflexia, flores, cabinas, limusinas…). Anota quién lo contrata, quién lo recibe y sus horarios para coordinar el día del evento.</p>';
    if (!list.length) html += '<p class="brief-empty">' + (ro ? 'Sin proveedores externos registrados.' : 'Aún no hay proveedores externos.') + '</p>';
    html += '<div class="prov-list">';
    list.forEach(function (p, i) {
      if (ro) {
        var horario = [p.llegada && 'llega ' + p.llegada, p.inicio && 'inicia ' + p.inicio, p.fin && 'termina ' + p.fin].filter(Boolean).join(' · ');
        html += '<div class="prov-card"><strong>' + esc(p.servicio || 'Proveedor') + (p.red ? ' <span class="prov-red">Red Primavera</span>' : '') + '</strong>' +
          (p.nombre ? '<div>' + esc(p.nombre) + (p.telefono ? ' · <a href="tel:' + esc(p.telefono) + '">' + esc(p.telefono) + '</a>' : '') + '</div>' : '') +
          (horario ? '<div class="prov-horario"><i class="fa-regular fa-clock"></i> ' + esc(horario) + '</div>' : '') +
          (p.contrata ? '<div><b>Lo contrata:</b> ' + esc(p.contrata) + '</div>' : '') +
          (p.recibe ? '<div><b>Lo recibe:</b> ' + esc(p.recibe) + '</div>' : '') +
          (p.condiciones && !_capitan ? '<p><b>Condiciones:</b> ' + esc(p.condiciones) + '</p>' : '') +
          (p.requerimientos ? '<p><b>Requerimientos:</b> ' + esc(p.requerimientos) + '</p>' : '') + '</div>';
        return;
      }
      html += '<div class="prov-card" data-pi="' + i + '">' +
        '<div class="prov-head"><select class="form-input" data-pk="servicio">' +
          '<option value="">Servicio…</option>' + Object.keys(SERVICIOS_EXTERNOS).map(function (sv) {
            return '<option' + (p.servicio === sv ? ' selected' : '') + '>' + sv + '</option>';
          }).join('') + '</select>' +
        '<label class="prov-check"><input type="checkbox" data-pk="red"' + (p.red ? ' checked' : '') + ' /> Es de la red Primavera</label>' +
        '<button type="button" class="minuto-del prov-del" title="Quitar proveedor"><i class="fa-solid fa-xmark"></i></button></div>' +
        (p.servicio === 'Pirotecnia / efectos' ? '<div class="brief-notice"><strong><i class="fa-solid fa-triangle-exclamation"></i> Requiere autorización por escrito</strong><p>Ver la restricción de servicios externos en las notas del contrato.</p></div>' : '') +
        '<div class="brief-grid">' + PROV_CAMPOS.filter(function (f) { return !(_capitan && f.k === 'condiciones'); }).map(function (f) {
          var v = p[f.k];
          return '<div class="brief-field' + (f.type === 'textarea' ? ' wide' : '') + '"><label class="form-label">' + esc(f.label) + '</label>' +
            (f.type === 'textarea'
              ? '<textarea class="form-input form-textarea" data-pk="' + f.k + '">' + esc(v) + '</textarea>'
              : '<input class="form-input" type="' + (f.type || 'text') + '" data-pk="' + f.k + '" value="' + esc(v) + '" />') + '</div>';
        }).join('') + '</div></div>';
    });
    html += '</div>';
    if (!ro) html += '<button type="button" class="btn-ghost" id="prov-add"><i class="fa-solid fa-plus"></i> Agregar proveedor externo</button>';
    return html;
  }

  function _chipEstadoAportaHtml(item) {
    if (!item) return '';
    if (item.quitar) return '<span class="aporta-chip chip-quitar">Quitar · en revisión</span>';
    var est = aportaEstado(item);
    if (est === 'aprobado') return '<span class="aporta-chip chip-ok">Aprobado ✓</span>';
    if (est === 'rechazado') return '<span class="aporta-chip chip-no">No aprobado</span>';
    return '<span class="aporta-chip chip-pend">Por aprobar</span>';
  }
  function _fmtFechaCorta(iso) {
    if (!iso) return '';
    try {
      var dt = new Date(iso);
      if (isNaN(dt.getTime())) return '';
      return dt.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }) + ' ' +
        dt.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
    } catch (e) { return ''; }
  }

  function aportaAnfitrionResumenHtml(ap) {
    ap = ap && typeof ap === 'object' ? ap : {};
    var servs = (Array.isArray(ap.servicios) ? ap.servicios : []).filter(function (s) {
      return s && (aportaTieneServicio(s) || s.quitar);
    });
    var al = ap.alimentos && typeof ap.alimentos === 'object' ? ap.alimentos : {};
    var tieneAl = aportaTieneAlimentos(al) || !!al.quitar;
    var beb = ap.bebidas && typeof ap.bebidas === 'object' ? ap.bebidas : {};
    var tieneBeb = aportaTieneBebidas(beb) || !!beb.quitar;
    var ins = (Array.isArray(ap.insumos) ? ap.insumos : []).filter(function (x) {
      return x && (aportaTieneInsumo(x) || x.quitar);
    });
    var archs = (Array.isArray(ap.archivos) ? ap.archivos : []).filter(function (f) { return f && f.url; });
    var hayAlgo = servs.length || tieneAl || tieneBeb || ins.length || archs.length;
    var nPend = contarPendientesAporta(ap);
    var actTxt = ap.actualizado ? (' · Actualizado ' + _fmtFechaCorta(ap.actualizado)) : '';
    var btnRev = (_isPlanner && hayAlgo)
      ? '<button type="button" class="event-btn' + (nPend > 0 ? ' active' : '') + ' aporta-btn-rev" id="btn-aporta-revisar">' +
          '<i class="fa-solid fa-check-double"></i> ' + (nPend > 0 ? 'Revisar y aprobar (' + nPend + ')' : 'Revisar sugerencias') + '</button>'
      : '';
    var html = '<div class="aporta-brief-box">' +
      '<div class="aporta-brief-head"><div><strong><i class="fa-solid fa-utensils"></i> Lo que trae el anfitrión</strong>' +
      (actTxt ? '<span class="aporta-brief-act">' + esc(actTxt) + '</span>' : '') + '</div>' + btnRev + '</div>' +
      '<p class="panel-hint" style="margin-bottom:8px">Lo captura el anfitrión desde su acceso como sugerencias. Solo lo aprobado entra al minuto a minuto, al plano y a la ficha.</p>';
    if (!hayAlgo) {
      html += '<p class="brief-empty">El anfitrión todavía no ha capturado servicios, alimentos, bebidas, insumos ni archivos.</p></div>';
      return html;
    }
    if (servs.length) {
      html += '<div class="aporta-brief-sub"><b>Servicios / amenidades externas</b><ul>' + servs.map(function (s) {
        var partes = [];
        if (s.servicio) partes.push('<strong>' + esc(s.servicio) + '</strong>');
        if (s.proveedor) partes.push(esc(s.proveedor));
        if (s.telefono) partes.push('<a href="tel:' + esc(s.telefono) + '">' + esc(s.telefono) + '</a>');
        if (s.llegada) partes.push('llega ' + esc(hora12(s.llegada)));
        var hor = [s.hora && hora12(s.hora), s.fin && hora12(s.fin)].filter(Boolean).join(' – ');
        if (hor) partes.push('horario ' + esc(hor));
        if (s.notas) partes.push(esc(s.notas));
        return '<li>' + _chipEstadoAportaHtml(s) + ' ' + partes.join(' · ') +
          (s.nota ? '<div class="aporta-brief-nota"><b>Nota Primavera:</b> ' + esc(s.nota) + '</div>' : '') + '</li>';
      }).join('') + '</ul></div>';
    }
    if (tieneAl) {
      var horAl = [al.hora && hora12(al.hora), al.fin && hora12(al.fin)].filter(Boolean).join(' – ');
      html += '<div class="aporta-brief-sub"><b>Alimentos</b> ' + _chipEstadoAportaHtml(al) +
        '<div>' + [al.tipo && '<strong>' + esc(al.tipo) + '</strong>', horAl && ('horario ' + esc(horAl))].filter(Boolean).join(' · ') + '</div>' +
        (al.descripcion ? '<div class="aporta-brief-pre">' + esc(al.descripcion) + '</div>' : '') +
        (al.notas ? '<div class="aporta-brief-nota"><b>Notas:</b> ' + esc(al.notas) + '</div>' : '') +
        (al.nota ? '<div class="aporta-brief-nota"><b>Nota Primavera:</b> ' + esc(al.nota) + '</div>' : '') + '</div>';
    }
    if (tieneBeb) {
      html += '<div class="aporta-brief-sub"><b>Bebidas</b> ' + _chipEstadoAportaHtml(beb) +
        (beb.descripcion ? '<div class="aporta-brief-pre">' + esc(beb.descripcion) + '</div>' : '') +
        (beb.notas ? '<div class="aporta-brief-nota"><b>Notas:</b> ' + esc(beb.notas) + '</div>' : '') +
        (beb.nota ? '<div class="aporta-brief-nota"><b>Nota Primavera:</b> ' + esc(beb.nota) + '</div>' : '') + '</div>';
    }
    if (ins.length) {
      html += '<div class="aporta-brief-sub"><b>Insumos que traen</b><ul>' + ins.map(function (it) {
        var p = [];
        if (it.insumo) p.push('<strong>' + esc(it.insumo) + '</strong>');
        if (it.cantidad) p.push(esc(it.cantidad));
        if (it.notas) p.push(esc(it.notas));
        return '<li>' + _chipEstadoAportaHtml(it) + ' ' + p.join(' · ') +
          (it.nota ? '<div class="aporta-brief-nota"><b>Nota Primavera:</b> ' + esc(it.nota) + '</div>' : '') + '</li>';
      }).join('') + '</ul></div>';
    }
    if (archs.length) {
      html += '<div class="aporta-brief-sub"><b>Archivos del anfitrión</b><ul>' + archs.map(function (f) {
        var chip = f.revisado
          ? '<span class="aporta-chip chip-ok">Revisado ✓</span>'
          : '<span class="aporta-chip chip-pend">Por revisar</span>';
        var tam = f.kb ? (f.kb >= 1024 ? (f.kb / 1024).toFixed(1) + ' MB' : f.kb + ' KB') : '';
        return '<li>' + chip + ' <a href="' + esc(f.url) + '" target="_blank" rel="noopener"><i class="fa-solid fa-file-pdf"></i> ' +
          esc(f.nombre || 'Archivo') + '</a>' + (tam ? ' <span class="aporta-brief-act">(' + esc(tam) + ')</span>' : '') + '</li>';
      }).join('') + '</ul></div>';
    }
    html += '</div>';
    return html;
  }

  // ── Panel de revisión y aprobación de sugerencias del anfitrión (planner / capitán asignado) ──
  var _revAportaModal = null;
  function abrirRevisionAporta() {
    if (!_event || !_isPlanner) {
      toast('Solo el planner o coordinador asignado puede aprobar sugerencias.', 'warning');
      return;
    }
    if (!_revAportaModal) {
      _revAportaModal = document.createElement('div');
      _revAportaModal.className = 'venue-picker-overlay aporta-rev-overlay';
      _revAportaModal.addEventListener('click', function (e) {
        if (e.target === _revAportaModal) _revAportaModal.remove();
      });
    }
    document.body.appendChild(_revAportaModal);
    pintarRevisionAporta();
  }

  function _aplicarCambioRevisionAporta() {
    if (!_event) return;
    syncMinuto(_event.data);
    sincronizarAportaPlano();
    scheduleSave();
    if (_panel) renderPanel();
  }

  function pintarRevisionAporta() {
    if (!_revAportaModal || !_revAportaModal.isConnected || !_event) return;
    var scrollPos = _revAportaModal.querySelector('.aporta-body') ? _revAportaModal.querySelector('.aporta-body').scrollTop : 0;
    var ap = (_event.data && _event.data.aportaAnfitrion && typeof _event.data.aportaAnfitrion === 'object') ? _event.data.aportaAnfitrion : {};
    var servs = Array.isArray(ap.servicios) ? ap.servicios : [];
    var al = ap.alimentos && typeof ap.alimentos === 'object' ? ap.alimentos : {};
    var tieneAl = aportaTieneAlimentos(al) || !!al.quitar;
    var beb = ap.bebidas && typeof ap.bebidas === 'object' ? ap.bebidas : {};
    var tieneBeb = aportaTieneBebidas(beb) || !!beb.quitar;
    var ins = Array.isArray(ap.insumos) ? ap.insumos : [];
    var archs = (Array.isArray(ap.archivos) ? ap.archivos : []).filter(function (f) { return f && f.url; });
    var nPend = contarPendientesAporta(ap);

    function btnsHtml(item, tipo, idx) {
      var attrs = ' data-rev-tipo="' + tipo + '"' + (idx != null ? ' data-rev-i="' + idx + '"' : '');
      if (item.quitar) {
        return '<div class="aporta-rev-actions">' +
          '<button type="button" class="event-btn active" data-rev-act="aprobar-quitar"' + attrs + '><i class="fa-solid fa-trash-can"></i> Aprobar quitar</button>' +
          '<button type="button" class="event-btn" data-rev-act="rechazar-quitar"' + attrs + '><i class="fa-solid fa-rotate-left"></i> No aprobar</button>' +
        '</div>';
      }
      var yaAprob = aportaAprobado(item);
      return '<div class="aporta-rev-actions">' +
        '<button type="button" class="event-btn' + (yaAprob ? '' : ' active') + '" data-rev-act="aprobar"' + attrs + (yaAprob ? ' disabled' : '') + '><i class="fa-solid fa-check"></i> ' + (yaAprob ? 'Aprobado ✓' : 'Aprobar') + '</button>' +
        '<button type="button" class="event-btn" data-rev-act="rechazar"' + attrs + '><i class="fa-solid fa-xmark"></i> No aprobar</button>' +
      '</div>';
    }
    function metaHtml(item) {
      var out = '';
      if (item && item.nota) out += '<div class="aporta-nota-planner"><i class="fa-solid fa-comment-dots"></i> Nota enviada: ' + esc(item.nota) + '</div>';
      if (item && item.revisado) out += '<div class="aporta-rev-fecha">Revisado ' + esc(_fmtFechaCorta(item.revisado)) + '</div>';
      return out;
    }

    var body = '';
    if (servs.length) {
      body += '<section class="aporta-rev-sec"><h4><i class="fa-solid fa-star"></i> Servicios / amenidades externas</h4>';
      servs.forEach(function (s, idx) {
        if (!s || (!aportaTieneServicio(s) && !s.quitar)) return;
        var hor = [s.hora && hora12(s.hora), s.fin && hora12(s.fin)].filter(Boolean).join(' – ');
        body += '<div class="aporta-rev-card' + (s.quitar ? ' is-quitar' : '') + '">' +
          '<div class="aporta-rev-card-head"><strong>' + esc(s.servicio || s.proveedor || ('Servicio ' + (idx + 1))) + '</strong>' + _chipEstadoAportaHtml(s) + '</div>' +
          '<div class="aporta-rev-fields">' +
            (s.proveedor ? '<div><span>Proveedor:</span> ' + esc(s.proveedor) + '</div>' : '') +
            (s.telefono ? '<div><span>Teléfono:</span> <a href="tel:' + esc(s.telefono) + '">' + esc(s.telefono) + '</a></div>' : '') +
            (s.llegada ? '<div><span>Llegada / instalación:</span> ' + esc(hora12(s.llegada)) + '</div>' : '') +
            (hor ? '<div><span>Horario:</span> ' + esc(hor) + '</div>' : '') +
            (s.notas ? '<div class="wide"><span>Notas:</span> ' + esc(s.notas) + '</div>' : '') +
          '</div>' +
          metaHtml(s) +
          btnsHtml(s, 'serv', idx) +
        '</div>';
      });
      body += '</section>';
    }
    if (tieneAl) {
      var horAl = [al.hora && hora12(al.hora), al.fin && hora12(al.fin)].filter(Boolean).join(' – ');
      body += '<section class="aporta-rev-sec"><h4><i class="fa-solid fa-plate-wheat"></i> Alimentos</h4>' +
        '<div class="aporta-rev-card' + (al.quitar ? ' is-quitar' : '') + '">' +
          '<div class="aporta-rev-card-head"><strong>' + esc(al.tipo || 'Alimentos') + '</strong>' + _chipEstadoAportaHtml(al) + '</div>' +
          '<div class="aporta-rev-fields">' +
            (al.tipo ? '<div><span>Tipo:</span> ' + esc(al.tipo) + '</div>' : '') +
            (horAl ? '<div><span>Horario:</span> ' + esc(horAl) + '</div>' : '') +
            (al.descripcion ? '<div class="wide"><span>Descripción:</span> ' + esc(al.descripcion) + '</div>' : '') +
            (al.notas ? '<div class="wide"><span>Notas:</span> ' + esc(al.notas) + '</div>' : '') +
          '</div>' +
          metaHtml(al) +
          btnsHtml(al, 'al', null) +
        '</div></section>';
    }
    if (tieneBeb) {
      body += '<section class="aporta-rev-sec"><h4><i class="fa-solid fa-champagne-glasses"></i> Bebidas</h4>' +
        '<div class="aporta-rev-card' + (beb.quitar ? ' is-quitar' : '') + '">' +
          '<div class="aporta-rev-card-head"><strong>Bebidas del anfitrión</strong>' + _chipEstadoAportaHtml(beb) + '</div>' +
          '<div class="aporta-rev-fields">' +
            (beb.descripcion ? '<div class="wide"><span>Descripción:</span> ' + esc(beb.descripcion) + '</div>' : '') +
            (beb.notas ? '<div class="wide"><span>Notas:</span> ' + esc(beb.notas) + '</div>' : '') +
          '</div>' +
          metaHtml(beb) +
          btnsHtml(beb, 'beb', null) +
        '</div></section>';
    }
    if (ins.length) {
      body += '<section class="aporta-rev-sec"><h4><i class="fa-solid fa-boxes-stacked"></i> Insumos que traen</h4>';
      ins.forEach(function (it, idx) {
        if (!it || (!aportaTieneInsumo(it) && !it.quitar)) return;
        body += '<div class="aporta-rev-card' + (it.quitar ? ' is-quitar' : '') + '">' +
          '<div class="aporta-rev-card-head"><strong>' + esc(it.insumo || ('Insumo ' + (idx + 1))) + '</strong>' + _chipEstadoAportaHtml(it) + '</div>' +
          '<div class="aporta-rev-fields">' +
            (it.cantidad ? '<div><span>Cantidad:</span> ' + esc(it.cantidad) + '</div>' : '') +
            (it.notas ? '<div class="wide"><span>Notas:</span> ' + esc(it.notas) + '</div>' : '') +
          '</div>' +
          metaHtml(it) +
          btnsHtml(it, 'ins', idx) +
        '</div>';
      });
      body += '</section>';
    }
    if (archs.length) {
      body += '<section class="aporta-rev-sec"><h4><i class="fa-solid fa-file-pdf"></i> Archivos subidos por el anfitrión</h4>';
      (Array.isArray(ap.archivos) ? ap.archivos : []).forEach(function (f, idx) {
        if (!f || !f.url) return;
        var tam = f.kb ? (f.kb >= 1024 ? (f.kb / 1024).toFixed(1) + ' MB' : f.kb + ' KB') : '';
        var chip = f.revisado
          ? '<span class="aporta-chip chip-ok">Revisado ✓</span>'
          : '<span class="aporta-chip chip-pend">Por revisar</span>';
        body += '<div class="aporta-rev-card">' +
          '<div class="aporta-rev-card-head">' +
            '<a href="' + esc(f.url) + '" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i> ' + esc(f.nombre || 'Archivo') + '</a>' +
            chip +
          '</div>' +
          '<div class="aporta-rev-fields">' +
            (tam ? '<div><span>Tamaño:</span> ' + esc(tam) + '</div>' : '') +
            (f.subido ? '<div><span>Subido:</span> ' + esc(_fmtFechaCorta(f.subido)) + '</div>' : '') +
          '</div>' +
          (f.revisado ? '<div class="aporta-rev-fecha">Revisado ' + esc(_fmtFechaCorta(f.revisado)) + '</div>' : '') +
          (!f.revisado ? '<div class="aporta-rev-actions"><button type="button" class="event-btn active" data-rev-act="revisar-arch" data-rev-i="' + idx + '"><i class="fa-solid fa-check"></i> Marcar como revisado</button></div>' : '') +
        '</div>';
      });
      body += '</section>';
    }
    if (!body) {
      body = '<p class="brief-empty" style="padding:14px 4px">El anfitrión aún no ha enviado sugerencias ni archivos para este evento.</p>';
    }

    _revAportaModal.innerHTML = '<div class="venue-picker inv-modal anf-modal aporta-rev-modal">' +
      '<div class="venue-picker-head">' +
        '<h2><i class="fa-solid fa-check-double"></i> Sugerencias del anfitrión · ' + esc(_event.nombre) + '</h2>' +
        '<button type="button" class="venue-picker-close" title="Cerrar"><i class="fa-solid fa-xmark"></i></button>' +
      '</div>' +
      '<p class="staff-como anf-ayuda"><i class="fa-solid fa-circle-info"></i> ' +
        (nPend > 0 ? '<strong>' + nPend + ' pendiente' + (nPend === 1 ? '' : 's') + ' por aprobar.</strong> ' : 'Todo está revisado. ') +
        'Al aprobar un servicio o alimento se actualiza automáticamente el minuto a minuto, el plano y la ficha técnica.</p>' +
      '<div class="aporta-body">' + body + '</div>' +
    '</div>';

    var bodyEl = _revAportaModal.querySelector('.aporta-body');
    if (bodyEl && scrollPos) bodyEl.scrollTop = scrollPos;
    _revAportaModal.querySelector('.venue-picker-close').onclick = function () { _revAportaModal.remove(); };

    Array.prototype.forEach.call(_revAportaModal.querySelectorAll('[data-rev-act]'), function (btn) {
      btn.onclick = function () {
        if (!_event || !_isPlanner) return;
        var act = btn.getAttribute('data-rev-act');
        var tipo = btn.getAttribute('data-rev-tipo');
        var idx = btn.hasAttribute('data-rev-i') ? parseInt(btn.getAttribute('data-rev-i'), 10) : -1;
        var dAp = _event.data.aportaAnfitrion;
        if (!dAp || typeof dAp !== 'object') return;
        var nowIso = new Date().toISOString();

        if (act === 'revisar-arch') {
          if (!Array.isArray(dAp.archivos) || !dAp.archivos[idx]) return;
          dAp.archivos[idx].revisado = nowIso;
          _aplicarCambioRevisionAporta();
          toast('Archivo marcado como revisado.', 'success');
          pintarRevisionAporta();
          return;
        }

        var target = tipo === 'serv' ? (dAp.servicios && dAp.servicios[idx])
          : tipo === 'ins' ? (dAp.insumos && dAp.insumos[idx])
          : tipo === 'al' ? dAp.alimentos
          : tipo === 'beb' ? dAp.bebidas : null;
        if (!target) return;

        if (act === 'aprobar') {
          target.estado = 'aprobado';
          delete target.quitar;
          delete target.nota;
          target.revisado = nowIso;
          _aplicarCambioRevisionAporta();
          toast('Sugerencia aprobada. Minuto y plano actualizados.', 'success');
        } else if (act === 'rechazar') {
          var nota = prompt('Nota opcional para el anfitrión (motivo o indicación):', target.nota || '');
          if (nota === null) return;
          target.estado = 'rechazado';
          delete target.quitar;
          target.revisado = nowIso;
          if (nota.trim()) target.nota = nota.trim();
          else delete target.nota;
          _aplicarCambioRevisionAporta();
          toast('Marcado como no aprobado.', 'info');
        } else if (act === 'aprobar-quitar') {
          if (tipo === 'serv' && Array.isArray(dAp.servicios)) dAp.servicios.splice(idx, 1);
          else if (tipo === 'ins' && Array.isArray(dAp.insumos)) dAp.insumos.splice(idx, 1);
          else if (tipo === 'al') dAp.alimentos = { tipo: '', descripcion: '', hora: '', fin: '', notas: '' };
          else if (tipo === 'beb') dAp.bebidas = { descripcion: '', notas: '' };
          _aplicarCambioRevisionAporta();
          toast('Eliminación aprobada. Minuto y plano actualizados.', 'success');
        } else if (act === 'rechazar-quitar') {
          var notaM = prompt('Nota opcional para el anfitrión (por qué se mantiene):', target.nota || '');
          if (notaM === null) return;
          target.estado = 'aprobado';
          delete target.quitar;
          target.revisado = nowIso;
          if (notaM.trim()) target.nota = notaM.trim();
          else delete target.nota;
          _aplicarCambioRevisionAporta();
          toast('Se mantuvo aprobado.', 'info');
        }
        pintarRevisionAporta();
      };
    });
  }

  // Orden del minuto a minuto: lo que pasa antes de las 6:00 es madrugada del día siguiente
  function minutosDelEvento(h) {
    if (!h) return 9999;
    var p = h.split(':'), m = parseInt(p[0], 10) * 60 + (parseInt(p[1], 10) || 0);
    return m < 360 ? m + 1440 : m;
  }
  function porHora(a, b) { return minutosDelEvento(a.hora) - minutosDelEvento(b.hora); }

  // Ceremonias, momentos, protocolo y tiempos del banquete con hora → filas del minuto a minuto
  var TIEMPOS_BANQUETE = ['Entrada', 'Sopa / Crema', 'Ensalada', 'Plato fuerte', 'Postre'];
  function timedFromBrief(brief) {
    var rows = [];
    SECTIONS.forEach(function (s) {
      s.fields.forEach(function (f) {
        if (f.type !== 'detail' || !f.timed) return;
        var val = brief[f.k] || {};
        var banquete = null;
        var claves = Object.keys(val);
        // Los tiempos del banquete en su orden (entrada, sopa, ensalada, plato fuerte, postre)
        if (f.k === 'tiempos_menu') claves.sort(function (x, y) { return (TIEMPOS_BANQUETE.indexOf(x) + 1 || 99) - (TIEMPOS_BANQUETE.indexOf(y) + 1 || 99); });
        claves.forEach(function (n) {
          var it = val[n] || {};
          // Entrada, sopa, ensalada, plato fuerte y postre son parte del banquete: van juntos en una fila
          if (f.k === 'tiempos_menu' && TIEMPOS_BANQUETE.indexOf(n) > -1) {
            banquete = banquete || { horas: [], partes: [], quien: '' };
            if (it.hora) banquete.horas.push(it.hora);
            banquete.partes.push(n + (it.platillo ? ' (' + it.platillo + ')' : ''));
            if (!banquete.quien && it.quien) banquete.quien = it.quien;
            return;
          }
          if (!it.hora) return;
          var extra = [it.lugar, it.platillo].filter(Boolean).join(' · ');
          rows.push({ hora: it.hora, actividad: n + (extra ? ' — ' + extra : ''), responsable: it.quien || '', origen: f.k + '|' + n });
        });
        if (banquete && banquete.horas.length) {
          banquete.horas.sort(function (a, b) { return minutosDelEvento(a) - minutosDelEvento(b); });
          rows.push({ hora: banquete.horas[0], actividad: 'Banquete — ' + banquete.partes.join(' · '), responsable: banquete.quien || 'PEG — Cocina', origen: 'tiempos_menu|Banquete' });
        }
      });
    });
    return rows;
  }

  // Todo lo que tiene hora en el brief y en los proveedores externos
  function horariosDelEvento(d) {
    var rows = timedFromBrief(d.brief || {});
    (d.proveedores || []).forEach(function (p) {
      if (!p._id) p._id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      var quien = [p.servicio, p.nombre].filter(Boolean).join(' — ') || 'Proveedor externo';
      [['llegada', 'Llegada y montaje: '], ['inicio', 'Inicia: '], ['fin', 'Termina: ']].forEach(function (h) {
        if (p[h[0]]) rows.push({ hora: p[h[0]], actividad: h[1] + quien, responsable: 'Externo: ' + quien + (p.telefono ? ' · ' + p.telefono : '') + (p.recibe ? ' · recibe ' + p.recibe : ''), origen: 'prov|' + p._id + '|' + h[0] });
      });
    });
    ((d.coordinacion && d.coordinacion.resguardo) || []).forEach(function (r) {
      if (!r.hora || !r.objeto) return;
      if (!r._id) r._id = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      rows.push({ hora: r.hora, actividad: 'Entregar ' + r.objeto + (r.aQuien ? ' a ' + r.aQuien : '') + (r.momento ? ' — ' + r.momento : ''), responsable: 'PEG — Coordinación', origen: 'resg|' + r._id });
    });
    // Lo que trae el anfitrión (data.aportaAnfitrion): SOLO elementos aprobados (estado === 'aprobado' y no quitar)
    var ap = d.aportaAnfitrion && typeof d.aportaAnfitrion === 'object' ? d.aportaAnfitrion : null;
    if (ap) {
      (Array.isArray(ap.servicios) ? ap.servicios : []).forEach(function (s) {
        if (!aportaAprobado(s)) return;
        var srv = String(s.servicio || '').trim();
        if (!srv) return;
        var resp = String(s.proveedor || '').trim() || 'Anfitriones';
        var hora = String(s.hora || '').trim();
        var fin = String(s.fin || '').trim();
        var notas = String(s.notas || '').trim();
        var llegada = String(s.llegada || '').trim();
        if (hora) {
          rows.push({
            hora: hora,
            actividad: srv + (fin ? ' (' + hora12(hora) + ' – ' + hora12(fin) + ')' : '') + (notas ? ' · ' + notas : ''),
            responsable: resp,
            origen: 'aporta|' + srv
          });
        }
        if (llegada) {
          rows.push({
            hora: llegada,
            actividad: 'Llegada e instalación: ' + srv,
            responsable: resp,
            origen: 'aporta-llegada|' + srv
          });
        }
      });
      var al = ap.alimentos && typeof ap.alimentos === 'object' ? ap.alimentos : null;
      if (aportaAprobado(al) && String(al.hora || '').trim()) {
        var alHora = String(al.hora || '').trim();
        var alFin = String(al.fin || '').trim();
        var alTipo = String(al.tipo || '').trim();
        var alDesc = String(al.descripcion || '').trim();
        rows.push({
          hora: alHora,
          actividad: 'Alimentos' + (alTipo ? ' (' + alTipo + ')' : '') + (alDesc ? ': ' + alDesc : '') + (alFin ? ' (' + hora12(alHora) + ' – ' + hora12(alFin) + ')' : ''),
          responsable: 'Anfitriones',
          origen: 'aporta|alimentos'
        });
      }
    }
    return rows;
  }

  // El minuto a minuto se mantiene al día con el brief: agrega, actualiza y quita
  // las actividades que vienen del brief; las que se agregaron a mano no se tocan.
  function syncMinuto(d) {
    var antes = JSON.stringify(d.minuto || []);
    var gen = horariosDelEvento(d);
    var vivos = {};
    var minuto = d.minuto || [];
    // Proveedor cuyo inicio ya está escrito a mano (misma hora y menciona su servicio, p. ej.
    // "Entrada de chinelos" 10:00 PM): no se duplica con "Inicia:/Termina:".
    var cubiertos = {};
    (d.proveedores || []).forEach(function (p) {
      var srv = normNombre(p.servicio);
      if (!p._id || !p.inicio || !srv) return;
      if (minuto.some(function (x) { return !x.origen && x.hora === p.inicio && normNombre(x.actividad).indexOf(srv) >= 0; })) cubiertos[p._id] = true;
    });
    gen = gen.filter(function (g) {
      var m = /^prov\|(.+)\|(inicio|fin)$/.exec(g.origen || '');
      return !(m && cubiertos[m[1]]);
    });
    gen.forEach(function (g) {
      vivos[g.origen] = true;
      var m = minuto.find(function (x) { return x.origen === g.origen; }) ||
        // Actividades traídas antes con el botón (sin origen): se adoptan para no duplicarlas
        minuto.find(function (x) { return !x.origen && x.actividad === g.actividad; });
      if (m) {
        m.origen = g.origen;
        m.hora = g.hora;
        m.actividad = g.actividad;
        if (g.responsable) m.responsable = g.responsable;
      } else {
        minuto.push(g);
      }
    });
    d.minuto = minuto.filter(function (x) { return !x.origen || vivos[x.origen]; }).sort(porHora);
    return JSON.stringify(d.minuto) !== antes;
  }

  // Texto legible de cualquier valor del brief (lo usa también la ficha PDF)
  function formatValue(f, v) {
    if (v == null || v === '') return '';
    if (f.type === 'detail') {
      return Object.keys(v || {}).map(function (n) {
        var it = v[n] || {};
        var parts = f.sub.map(function (s) { return s.type === 'time' ? hora12(it[s.k]) : it[s.k]; }).filter(Boolean);
        return n + (parts.length ? ': ' + parts.join(' · ') : '');
      }).join('\n');
    }
    if (f.type === 'time') return hora12(v);
    if (Array.isArray(v)) return v.join(' · ');
    return String(v);
  }

  var MONTAJE_FIELDS = [
    { k: 'nombre', label: 'Montaje seleccionado' },
    { k: 'complementario', label: 'Montaje complementario', type: 'textarea' },
    { k: 'cubierteria', label: 'Cubertería' },
    { k: 'loza', label: 'Loza' },
    { k: 'plato', label: 'Plato base / trinche' },
    { k: 'cristaleria', label: 'Cristalería' },
    { k: 'notas', label: 'Notas del montaje', type: 'textarea' }
  ];

  function montajeHtml(m, ro) {
    var dis = ro ? ' disabled' : '';
    var fotos = m.fotos || [];
    var html = '';
    // Álbum primero: es lo que se llena en la degustación con el teléfono
    if (!ro) {
      html += '<div class="album-actions">' + (fotos.length < MAX_FOTOS
        ? '<label class="btn-primary album-btn"><i class="fa-solid fa-camera"></i> Tomar foto' +
            '<input type="file" accept="image/*" capture="environment" class="foto-input" hidden /></label>' +
          '<label class="btn-ghost album-btn"><i class="fa-solid fa-images"></i> Galería' +
            '<input type="file" accept="image/*" multiple class="foto-input" hidden /></label>'
        : '') +
        '<span class="album-count">' + fotos.length + ' de ' + MAX_FOTOS + ' fotos</span></div>';
    }
    html += '<div class="foto-grid">';
    fotos.forEach(function (f, i) {
      html += '<div class="foto-item"><figure class="foto-card"><img src="' + esc(f.url) + '" alt="' + esc(f.etiqueta || 'Foto del montaje') + '" loading="lazy" data-zoom="' + i + '" />' +
        (ro
          ? (f.etiqueta ? '<figcaption>' + esc(f.etiqueta) + '</figcaption>' : '')
          : '<select class="foto-tag" data-i="' + i + '">' + ['<option value="">Etiqueta…</option>'].concat(FOTO_ETIQUETAS.map(function (t) {
              return '<option' + (f.etiqueta === t ? ' selected' : '') + '>' + t + '</option>';
            })).join('') + '</select>' +
            '<button type="button" class="foto-del" data-i="' + i + '" title="Quitar foto"><i class="fa-solid fa-xmark"></i></button>') +
        '</figure>' +
        // Qué se ve en la foto y qué lleva ese montaje (sale en la ficha técnica)
        (ro ? (f.descripcion ? '<p class="foto-desc-ro">' + esc(f.descripcion) + '</p>' : '')
          : '<textarea class="form-input foto-desc" data-i="' + i + '" placeholder="Describe lo que se ve y lo que lleva este montaje (mantel, camino, loza, copas, silla, centro…)">' + esc(f.descripcion) + '</textarea>') +
        '</div>';
    });
    if (ro && !fotos.length) html += '<p class="brief-empty">Sin fotos del montaje.</p>';
    html += '</div>';
    html += '<div class="brief-grid" style="margin-top:18px">' + MONTAJE_FIELDS.map(function (f) {
      var v = m[f.k];
      return '<div class="brief-field' + (f.type === 'textarea' ? ' wide' : '') + '"><label class="form-label">' + esc(f.label) + '</label>' +
        (f.type === 'textarea'
          ? '<textarea class="form-input form-textarea" data-mt="' + f.k + '"' + dis + '>' + esc(v) + '</textarea>'
          : '<input class="form-input" data-mt="' + f.k + '" value="' + esc(v) + '"' + dis + ' />') + '</div>';
    }).join('') + '</div>';
    return html;
  }

  // Vista ampliada de una foto del álbum
  function openLightbox(i) {
    var fotos = _event.data.montaje.fotos || [];
    if (!fotos[i]) return;
    var box = document.createElement('div');
    box.className = 'lightbox';
    var show = function () {
      box.innerHTML = '<button class="lightbox-close" title="Cerrar"><i class="fa-solid fa-xmark"></i></button>' +
        (fotos.length > 1 ? '<button class="lightbox-nav prev"><i class="fa-solid fa-chevron-left"></i></button><button class="lightbox-nav next"><i class="fa-solid fa-chevron-right"></i></button>' : '') +
        '<figure><img src="' + esc(fotos[i].url) + '" alt="" /><figcaption>' + esc(fotos[i].etiqueta || '') + ' · ' + (i + 1) + ' / ' + fotos.length +
          (fotos[i].descripcion ? '<br>' + esc(fotos[i].descripcion) : '') + '</figcaption></figure>';
      box.querySelector('.lightbox-close').onclick = function () { box.remove(); };
      var p = box.querySelector('.prev'), n = box.querySelector('.next');
      if (p) p.onclick = function (e) { e.stopPropagation(); i = (i - 1 + fotos.length) % fotos.length; show(); };
      if (n) n.onclick = function (e) { e.stopPropagation(); i = (i + 1) % fotos.length; show(); };
    };
    box.onclick = function (e) { if (e.target === box) box.remove(); };
    show();
    document.body.appendChild(box);
  }

  // ── Generar el plano desde el brief ───────────────────────
  function generarHtml() {
    var b = _event.data.brief;
    var adultos = parseInt(b.adultos, 10) || 0, ninos = parseInt(b.ninos, 10) || 0;
    var total = parseInt(b.invitados, 10) || (adultos + ninos);
    var falta = [];
    if (!total) falta.push('# de invitados (paso 1)');
    if (!b.plano_base) falta.push('plano base (paso 2: Venue)');
    return '<div class="generar-box">' +
      '<p>Con lo que se llenó en el brief se arma un <strong>plano de partida</strong>: se carga el plano base, se calculan las mesas, ' +
      'se colocan la mesa principal, la pista y las amenidades elegidas. Después lo ajustas a mano en el maquetador.</p>' +
      '<ul class="generar-resumen">' +
        '<li><b>Plano base:</b> ' + esc(b.plano_base || '—') + '</li>' +
        '<li><b>Invitados:</b> ' + (total || '—') + (ninos ? ' (' + ninos + ' niños)' : '') + '</li>' +
        '<li><b>Mesas:</b> ' + esc((b.mesas || []).join(' · ') || 'Redonda (por defecto)') + '</li>' +
        '<li><b>Amenidades:</b> ' + ((b.amenidades || []).length || 0) + ' elegidas</li>' +
      '</ul>' +
      (falta.length ? '<p class="generar-falta"><i class="fa-solid fa-triangle-exclamation"></i> Falta: ' + falta.join(', ') + '</p>' : '') +
      '<button type="button" class="btn-primary" id="btn-generar-plano"' + (falta.length ? ' disabled' : '') + '>' +
        '<i class="fa-solid fa-wand-magic-sparkles"></i> Generar plano desde el brief</button>' +
      '</div>';
  }

  var AMENIDAD_ELEMENTO = {
    'DJ profesional': ['dj_booth', 'Cabina de DJ'],
    'Letra gigante XV (1.10 / 1.80 m)': ['giant_letters_xv', 'Letras XV'],
    'Letras L-O-V-E': ['giant_letters', 'Letras L-O-V-E'],
    'Corazón gigante iluminado': ['heart_illuminated', 'Corazón iluminado'],
    'Set de chisperos en frío (4 inalámbricos)': ['sparklers', 'Chisperos en frío'],
    'Detonación estelar en frío (6)': ['sparklers', 'Detonación estelar'],
    'Show men animador (cabezones)': ['showmen_inflatables', 'Show men'],
    'Cabina inflable de fotos': ['photobooth_inflatable', 'Cabina inflable'],
    'Espejo selfie / Cabina espejo': ['photobooth_mirror', 'Cabina espejo'],
    'Cabina 360°': ['photobooth_360', 'Cabina 360°'],
    'Magazine Cover Booth (portada de revista VOGUE)': ['backdrop', 'Magazine Cover Booth'],
    'Banda en vivo': ['vendor_banda', 'Banda en vivo'],
    'Mariachi': ['vendor_mariachi', 'Mariachi'],
    'Saxofonista': ['vendor_saxo', 'Saxofonista'],
    'Robot LED': ['robot_led', 'Robot LED'],
    'Back redondo metálico': ['backdrop', 'Back redondo metálico'],
    'Alfombra roja': ['red_carpet', 'Alfombra roja'],
    'Láser / pantallas': ['projector_screen', 'Pantalla / láser']
  };
  var MESA_TIPO = {
    'Redonda': 'table_round', 'Tablón / imperial': 'table_imperial', 'Rect. madera (miel/nogal)': 'table_rectangular',
    'Tipo mármol': 'table_marble_round', 'Plegable cuadrada': 'table_square'
  };

  function generarPlano() {
    var b = _event.data.brief;
    var cat = window.getCatalogEntry;
    if (!cat || !window.App) return;

    // 1. Plano base sin mesas ni amenidades (se conserva el salón, accesos, croquis y flujos)
    var base;
    var tpl = (window.VENUE_TEMPLATES || []).find(function (t) { return t.name === b.plano_base; });
    if (tpl) base = tpl.layout;
    else if (b.plano_base === 'Jardín con alberca' && window.DEFAULT_LAYOUT) base = window.DEFAULT_LAYOUT;
    else base = { terrain: { w: 50, h: 60 }, elements: [], flows: [] };
    var layout = JSON.parse(JSON.stringify(base));
    layout.elements = (layout.elements || []).filter(function (e) {
      return e.bg2d || e.category === 'estructuras' || e.category === 'accesos';
    });
    layout.venueId = tpl ? tpl.id : null;

    var cur = window.App.getLayout();
    var tieneMesas = cur.elements.some(function (e) { return !e.bg2d && e.category !== 'estructuras' && e.category !== 'accesos'; });
    if (tieneMesas && !confirm('Se reemplazarán las mesas y amenidades del plano actual por las del brief. Puedes deshacer con Ctrl+Z. ¿Continuar?')) return;

    // 2. Zona útil: el salón más grande del plano base (o el terreno completo)
    var zonas = layout.elements.filter(function (e) { return /^(salon|salon_carpa|terrace|garden)$/.test(e.type); })
      .sort(function (a, c) { return c.w * c.h - a.w * a.h; });
    var z = zonas[0] && /^salon/.test(zonas[0].type) ? zonas[0] : (zonas[0] || null);
    var area = z
      ? { x: z.x - z.w / 2 + 1.5, y: z.y - z.h / 2 + 1.5, w: z.w - 3, h: z.h - 3 }
      : { x: 2, y: 2, w: layout.terrain.w - 4, h: layout.terrain.h - 4 };
    // Empezar debajo de escenario, baños o barra que estén en la parte alta del salón
    layout.elements.forEach(function (e) {
      if (e === z || !/^(stage|bathroom|bar_area|kitchen|dressing_room|lobby_reception)$/.test(e.type)) return;
      var top = e.y - e.h / 2, bottom = e.y + e.h / 2;
      var dentroX = e.x + e.w / 2 > area.x && e.x - e.w / 2 < area.x + area.w;
      if (dentroX && top < area.y + area.h * 0.35 && bottom > area.y) {
        var recorte = bottom + 1 - area.y;
        area.y += recorte;
        area.h -= recorte;
      }
    });

    var n = 0;
    var mesaNum = 0;
    var nuevos = [];
    var silla = (b.sillas || []).join(' ');
    var tipoSilla = /Crossback/.test(silla) ? 'crossback' : 'tiffany';
    function mk(type, props) {
      var c = cat(type);
      if (!c) return null;
      var isMesa = c.defaultChairs > 0 || type.indexOf('table_') === 0 || type === 'lounge_set';
      var e = {
        id: 'gen_' + Date.now() + '_' + (++n), type: type, category: c.category, name: c.name,
        x: 0, y: 0, w: c.defaultW, h: c.defaultH, rotation: 0, color: c.color, chairs: c.defaultChairs,
        editable: true, removable: true, layer: c.layer || c.category
      };
      if (isMesa) {
        var floral = b.centros === 'Altos' ? 'alto' : b.centros === 'Bajos' ? 'bajo' : b.centros === 'Mixtos' ? (mesaNum % 2 ? 'alto' : 'bajo') : 'bajo';
        e.mesaConfig = {
          mesaNum: ++mesaNum, capacidadMax: null, mantelColor: 'blanco', caminoColor: 'dorado', caminoAcomodo: 'diagonal',
          servilletaColorCorazon: 'dorado', servilletaColorCorbata: 'champagne', servilletaColorOtros: 'blanco',
          servilletaDoblez: ['corazon', 'corbata'], cubiertos: 'plateado', platoBase: 'ninguno', platoTrinche: 'redondo_blanco',
          cristal: 'cubero', copasColor: 'transparente', cristal2: 'ninguno', copasColor2: 'transparente',
          tipoSilla: tipoSilla, menu: '', arregloFloralTipo: floral, arregloFloralAcomodo: 'diagonal', ensambleTipo: 'angosto', invitados: []
        };
      }
      Object.keys(props || {}).forEach(function (k) { e[k] = props[k]; });
      nuevos.push(e);
      return e;
    }

    var cx = area.x + area.w / 2;
    var y = area.y;

    // 3. Mesa principal arriba, al centro
    var tipoEv = b.tipo_evento;
    var principal = tipoEv === 'XV años' ? b.xv_mesa_principal : tipoEv === 'Boda' ? b.boda_mesa_honor : '';
    if (principal && !/^Sin /.test(principal)) {
      var hType = principal === 'Redonda' || principal === 'Mesa de novios (sweetheart)'
        ? 'table_round' : (tipoEv === 'XV años' ? 'table_honor_xv' : 'table_honor_bride');
      var h = mk(hType, { name: tipoEv === 'XV años' ? 'Mesa principal XV' : 'Mesa principal novios' });
      if (h) { h.x = cx; h.y = y + h.h / 2 + 1; y += h.h + 2.5; }
    }

    // Pastel y dulces a los lados de la mesa principal
    var lateral = [];
    if (b.pastel === 'Sí') lateral.push(['table_cake', 'Mesa de pastel']);
    if ((b.dulces || []).some(function (d) { return d === 'Mesa de postres' || d === 'Candy bar'; })) lateral.push(['table_candy', 'Mesa de dulces']);

    // 4. Pista (LED pixel si se eligió) con DJ al lado
    var guests = parseInt(b.invitados, 10) || ((parseInt(b.adultos, 10) || 0) + (parseInt(b.ninos, 10) || 0));
    var amen = (b.amenidades || []).slice();
    var pixel = amen.indexOf('Pista de baile LED Pixel 5x5') > -1;
    var lado = pixel ? 5 : Math.max(5, Math.min(12, Math.round(Math.sqrt(guests) * 0.7)));
    var pista = mk(pixel ? 'dancefloor_pixel' : 'dancefloor', { name: pixel ? 'Pista LED Pixel 5x5' : 'Pista de baile', w: lado, h: lado });
    pista.x = cx; pista.y = y + lado / 2;
    var iDj = amen.indexOf('DJ profesional');
    if (iDj > -1) {
      amen.splice(iDj, 1);
      var dj = mk('dj_booth', { name: 'Cabina de DJ' });
      dj.x = cx + lado / 2 + dj.w / 2 + 1; dj.y = pista.y;
    }
    lateral.forEach(function (l, i) {
      var e = mk(l[0], { name: l[1] });
      if (e) { e.x = cx + (i % 2 ? 1 : -1) * (lado / 2 + e.w / 2 + 1.5); e.y = pista.y - lado / 4; }
    });
    y += lado + 2;

    // 5. Mesas en cuadrícula debajo de la pista
    var ninos = parseInt(b.ninos, 10) || 0;
    var kidsAparte = ninos > 0 && ((b.mesas || []).indexOf('Infantil') > -1 || b.menu_infantil === 'Sí');
    var adultos = kidsAparte ? Math.max(0, guests - ninos) : guests;
    var tipoMesa = MESA_TIPO[(b.mesas || []).filter(function (m) { return MESA_TIPO[m]; })[0]] || 'table_round';
    var cMesa = cat(tipoMesa);
    var porMesa = cMesa.defaultChairs || 10;
    var lista = [];
    for (var i = 0; i < Math.ceil(adultos / porMesa); i++) lista.push(tipoMesa);
    if (kidsAparte) { var ck = cat('table_kids'); for (i = 0; i < Math.ceil(ninos / (ck.defaultChairs || 8)); i++) lista.push('table_kids'); }
    var cellW = cMesa.defaultW + 2.6, cellH = cMesa.defaultH + 2.6;
    // Columnas según la proporción del espacio libre, para repartir las mesas a lo ancho y a lo alto
    var altoDisp = Math.max(cellH, area.y + area.h - y - 4);
    var maxCols = Math.max(1, Math.floor(area.w / cellW));
    var cols = Math.max(1, Math.min(maxCols, Math.round(Math.sqrt(lista.length * (area.w / altoDisp) * (cellH / cellW)))));
    var filas = Math.ceil(lista.length / cols);
    var pasoX = Math.min(cellW * 1.8, area.w / Math.min(cols, lista.length));
    var startX = cx - (Math.min(cols, lista.length) - 1) * pasoX / 2;
    lista.forEach(function (t, idx) {
      var e = mk(t, { name: (t === 'table_kids' ? 'Mesa infantil ' : 'Mesa ') + (mesaNum + 1) });
      var col = idx % cols, row = Math.floor(idx / cols);
      e.x = Math.round((startX + col * pasoX) * 10) / 10;
      e._fila = row;
    });
    // Repartir las filas en el alto disponible (sin separarlas de más)
    var paso = filas > 1 ? Math.min(cellH * 1.8, Math.max(cellH, altoDisp / filas)) : cellH;
    nuevos.forEach(function (e) {
      if (!e._fila && e._fila !== 0) return;
      e.y = Math.round((y + cellH / 2 + e._fila * paso) * 10) / 10;
      delete e._fila;
    });
    var fondoMesas = y + (filas - 1) * paso + cellH;
    var desborde = fondoMesas > area.y + area.h;

    // 6. Amenidades y servicios en una fila bajo las mesas
    var extras = [];
    amen.forEach(function (a) { if (AMENIDAD_ELEMENTO[a]) extras.push(AMENIDAD_ELEMENTO[a]); });
    if (b.tipo_servicio === 'Buffet') extras.push(['table_buffet', 'Mesa de buffet']);
    if (b.tipo_servicio === 'Taquiza') extras.push(['vendor_taquiza', 'Taquiza']);
    if ((b.bebidas_incluye || []).indexOf('Carrito de shots') > -1 || (b.dulces || []).indexOf('Carrito de shots dulces') > -1) extras.push(['table_shots', 'Carrito de shots']);
    (_event.data.proveedores || []).forEach(function (p) {
      var tipo = SERVICIOS_EXTERNOS[p.servicio];
      if (tipo === 'dj_booth' && nuevos.some(function (e) { return e.type === 'dj_booth'; })) return;
      if (tipo) extras.push([tipo, (p.nombre || p.servicio) + ' (externo)']);
    });
    var ex = area.x, ey = fondoMesas + 1.5, altoFila = 0;
    extras.forEach(function (x) {
      var e = mk(x[0], { name: x[1] });
      if (!e) return;
      if (ex + e.w > area.x + area.w) { ex = area.x; ey += altoFila + 1.5; altoFila = 0; }
      e.x = Math.round((ex + e.w / 2) * 10) / 10;
      e.y = Math.round((ey + e.h / 2) * 10) / 10;
      ex += e.w + 1.5;
      altoFila = Math.max(altoFila, e.h);
    });
    var noColocadas = (b.amenidades || []).filter(function (a) { return a !== 'DJ profesional' && a !== 'Pista de baile LED Pixel 5x5' && !AMENIDAD_ELEMENTO[a]; });

    // 7. Cargar en el maquetador
    layout.elements = layout.elements.concat(nuevos);
    var maxY = Math.max.apply(null, layout.elements.map(function (e) { return e.y + (e.h || 0) / 2; }));
    if (maxY + 2 > layout.terrain.h) layout.terrain.h = Math.ceil(maxY + 2);
    window.App.loadLayout(layout);
    _event.data.brief.plano_generado = new Date().toISOString();
    scheduleSave();
    closePanel();
    var v2 = $('btn-view-2d');
    if (v2) v2.click();
    var capacidad = nuevos.reduce(function (s2, e) { return s2 + (e.mesaConfig ? (parseInt(e.chairs, 10) || 0) : 0); }, 0);
    toast('Plano generado: ' + lista.length + ' mesas (' + capacidad + ' lugares)' +
      (desborde ? '. Las mesas no caben en el salón: revisa el acomodo.' : '') +
      (noColocadas.length ? '. Sin elemento en el inventario: ' + noColocadas.join(', ') : '') + '.', desborde ? 'warning' : 'success');
  }

  function visibleSteps(ro) {
    return STEPS.filter(function (st) { return !(ro && st.internal); });
  }

  function renderPanel() {
    if (!_panel || !_event) return;
    var ro = !_isPlanner;
    var oculto = ro || !!_capitan; // sin información sensible
    var d = _event.data;
    var steps = visibleSteps(oculto);
    if (_step >= steps.length) _step = steps.length - 1;
    var step = steps[_step];
    var byId = {};
    SECTIONS.concat(EXTRA_SECTIONS).forEach(function (sec) { byId[sec.id] = sec; });
    var pct = Math.round((_step + 1) / steps.length * 100);
    var html =
      '<div class="brief-shell">' +
        '<header class="brief-head">' +
          '<div class="perfil-head">' + avatarHtml(_perfil, 'md') + '<div><span class="brief-kicker">Brief de Evento · Primavera Events Group</span>' +
          '<h2>' + esc(_event.nombre) + '</h2></div></div>' +
          '<div class="brief-head-actions">' +
            (ro ? '<span class="brief-ro"><i class="fa-solid fa-eye"></i> Solo lectura</span>' : '') +
            (!esBodega() && (_isPlanner || (Array.isArray(d.staff) && d.staff.length)) ? '<button type="button" class="btn-ghost" id="brief-staff" title="Staff del evento: meseros, mesas y radios"><i class="fa-solid fa-user-tie"></i> Staff</button>' : '') +
            (!esBodega() && (_isPlanner || (window.PEGInvitados && window.PEGInvitados.tieneInvitados && window.PEGInvitados.tieneInvitados())) ? '<button type="button" class="btn-ghost" id="brief-invitados" title="Lista de invitados por mesa"><i class="fa-solid fa-users"></i> Invitados</button>' : '') +
            '<button type="button" class="btn-ghost" id="brief-share"><i class="fa-solid fa-share-nodes"></i> Compartir</button>' +
            '<button type="button" class="btn-ghost" id="brief-pdf"><i class="fa-solid fa-file-pdf"></i> Ficha PDF</button>' +
            (ro ? '' : '<button type="button" class="btn-ghost btn-guardar" id="brief-guardar" title="Guarda los cambios en la base de datos"><i class="fa-solid fa-floppy-disk"></i> Guardar</button>') +
            '<button type="button" class="btn-primary" id="brief-close"><i class="fa-solid fa-map"></i> Ver plano</button>' +
          '</div>' +
        '</header>' +
        '<div class="brief-progress"><span style="width:' + pct + '%"></span></div>' +
        // Pasos: chips en varias líneas (escritorio) y lista desplegable (teléfono)
        '<nav class="brief-nav">' + steps.map(function (st, i) {
          return '<a href="#" data-step="' + i + '" class="' + (i === _step ? 'active' : '') + '">' + (i + 1) + '. ' + esc(st.title) + '</a>';
        }).join('') + '</nav>' +
        '<div class="brief-nav-mobile"><select class="form-input" id="brief-nav-select">' + steps.map(function (st, i) {
          return '<option value="' + i + '"' + (i === _step ? ' selected' : '') + '>Paso ' + (i + 1) + ' de ' + steps.length + ': ' + esc(st.title) + '</option>';
        }).join('') + '</select></div>' +
        '<div class="brief-body">';
    if (ro) {
      html += '<div class="ro-banner"><div><strong><i class="fa-solid fa-eye"></i> Estás en solo lectura.</strong> ' +
        'Aquí se muestra solo lo que ya se capturó. Para llenar o editar el brief, entra como planner.</div>' +
        '<button type="button" class="btn-gold" id="ro-editar"><i class="fa-solid fa-unlock"></i> Editar (planner o capitán)</button></div>';
    }
    if (step.generar) {
      html += '<section class="brief-section"><h3><span>' + (_step + 1) + '</span>' + esc(step.title) + '</h3>' + generarHtml() + '</section>';
    }
    step.sections.forEach(function (id) {
      var sec = byId[id];
      if (!sec || (oculto && sec.internal)) return;
      html += '<section class="brief-section" id="brief-' + sec.id + '"><h3>' + esc(sec.title) + '</h3>';
      if (sec.id === 'minuto') {
        if (!ro && syncMinuto(d)) scheduleSave();
        html += minutoHtml(d.minuto || [], ro, d.proveedores);
      }
      else if (sec.id === 'montaje_elegido') html += montajeHtml(d.montaje || { fotos: [] }, ro);
      else if (sec.id === 'proveedores') html += proveedoresHtml(d.proveedores || [], ro) + aportaAnfitrionResumenHtml(d.aportaAnfitrion);
      else {
        var parts = sec.fields
          .filter(function (f) { return !(oculto && f.internal); })
          .map(function (f) { return { f: f, html: fieldHtml(f, d.brief, ro) }; });
        if (ro) {
          // Un subtítulo solo se muestra si debajo hay algo respondido
          parts = parts.filter(function (p, i) {
            if (p.f.type !== 'heading') return p.html !== '';
            for (var j = i + 1; j < parts.length && parts[j].f.type !== 'heading'; j++) if (parts[j].html) return true;
            return false;
          });
        }
        var inner = parts.map(function (p) { return p.html; }).join('');
        html += inner ? '<div class="brief-grid">' + inner + '</div>' : '<p class="brief-empty">Sin datos capturados todavía.</p>';
      }
      html += '</section>';
    });
    html += '<div class="brief-steps-nav">' +
      (_step > 0 ? '<button type="button" class="btn-ghost" id="step-prev"><i class="fa-solid fa-arrow-left"></i> Anterior</button>' : '<span></span>') +
      (_step < steps.length - 1 ? '<button type="button" class="btn-primary" id="step-next">Siguiente: ' + esc(steps[_step + 1].title) + ' <i class="fa-solid fa-arrow-right"></i></button>' : '') +
      '</div>';
    html += '</div></div>';
    var scroll = _panel.querySelector('.brief-body');
    var top = scroll ? scroll.scrollTop : 0;
    var sameStep = _panel.getAttribute('data-step') === String(_step);
    _panel.innerHTML = html;
    _panel.setAttribute('data-step', _step);
    if (top && sameStep) _panel.querySelector('.brief-body').scrollTop = top;
    wirePanel();
  }

  function goStep(i) {
    _step = i;
    renderPanel();
  }

  function wirePanel() {
    var d = _event.data;
    $('brief-close').onclick = closePanel;
    if ($('brief-staff')) $('brief-staff').onclick = function () { closePanel(); if (window.PEGStaff) window.PEGStaff.abrir(); };
    if ($('brief-invitados')) $('brief-invitados').onclick = function () { closePanel(); if (window.PEGInvitados) window.PEGInvitados.abrir(); };
    if ($('brief-guardar')) $('brief-guardar').onclick = guardarAhora;
    $('brief-share').onclick = shareEvent;
    $('brief-pdf').onclick = function () { if (window.App && window.App.exportPDF) window.App.exportPDF(); };
    _panel.querySelectorAll('.brief-nav a').forEach(function (a) {
      a.onclick = function (e) { e.preventDefault(); goStep(parseInt(a.getAttribute('data-step'), 10)); };
    });
    var navSel = $('brief-nav-select');
    if (navSel) navSel.onchange = function () { goStep(parseInt(navSel.value, 10)); };
    var prev = $('step-prev'), next = $('step-next');
    if (prev) prev.onclick = function () { goStep(_step - 1); };
    if (next) next.onclick = function () { goStep(_step + 1); };
    _panel.querySelectorAll('[data-zoom]').forEach(function (img) {
      img.onclick = function () { openLightbox(parseInt(img.getAttribute('data-zoom'), 10)); };
    });
    var gen = $('btn-generar-plano');
    if (gen) gen.onclick = generarPlano;
    var roEdit = $('ro-editar');
    if (roEdit) roEdit.onclick = function () { ensurePlanner(function () { renderPanel(); }); };
    var btnAportaRev = $('btn-aporta-revisar');
    if (btnAportaRev) btnAportaRev.onclick = abrirRevisionAporta;
    if (!_isPlanner) return;

    // Campos con detalle: marcar/desmarcar, editar datos y agregar opciones propias
    _panel.querySelectorAll('.detail-toggle').forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-dt'), n = b.getAttribute('data-v');
        var obj = (d.brief[k] && typeof d.brief[k] === 'object' && !Array.isArray(d.brief[k])) ? d.brief[k] : {};
        if (obj[n]) delete obj[n]; else obj[n] = {};
        d.brief[k] = obj;
        scheduleSave();
        renderPanel();
      };
    });
    _panel.querySelectorAll('[data-dk]').forEach(function (el) {
      var guarda = function () {
        var obj = d.brief[el.getAttribute('data-dk')];
        obj[el.getAttribute('data-dv')][el.getAttribute('data-ds')] = el.value;
        scheduleSave();
      };
      el.addEventListener('input', guarda);
      el.addEventListener('change', guarda);
    });
    _panel.querySelectorAll('.detail-add').forEach(function (b) {
      b.onclick = function () {
        var n = prompt('Nombre del elemento a agregar:');
        if (!n || !n.trim()) return;
        var k = b.getAttribute('data-da');
        var obj = (d.brief[k] && typeof d.brief[k] === 'object' && !Array.isArray(d.brief[k])) ? d.brief[k] : {};
        obj[n.trim()] = obj[n.trim()] || {};
        d.brief[k] = obj;
        scheduleSave();
        renderPanel();
      };
    });

    // Marca la opción relacionada sin redibujar (para no perder el foco del campo)
    function autoMarca(k, v) {
      var rel = AUTO_MARCA[k];
      if (!rel || vacio(v) || d.brief[rel[0]] === rel[1]) return;
      d.brief[rel[0]] = rel[1];
      _panel.querySelectorAll('.brief-chip[data-k="' + rel[0] + '"]').forEach(function (c) {
        c.classList.toggle('on', c.getAttribute('data-v') === rel[1]);
      });
    }

    _panel.querySelectorAll('[data-k]:not(.brief-chip)').forEach(function (el) {
      var guarda = function () {
        d.brief[el.getAttribute('data-k')] = el.value;
        autoMarca(el.getAttribute('data-k'), el.value);
        scheduleSave();
      };
      el.addEventListener('input', guarda);
      el.addEventListener('change', guarda);
    });
    _panel.querySelectorAll('.brief-chip').forEach(function (chip) {
      chip.onclick = function () {
        var k = chip.getAttribute('data-k'), v = chip.getAttribute('data-v');
        if (chip.getAttribute('data-multi') === '1') {
          var arr = Array.isArray(d.brief[k]) ? d.brief[k] : [];
          var i = arr.indexOf(v);
          if (i > -1) arr.splice(i, 1); else arr.push(v);
          d.brief[k] = arr;
          chip.classList.toggle('on', i === -1);
        } else {
          var same = d.brief[k] === v;
          d.brief[k] = same ? '' : v;
          if (k === 'venue_red' && !same && VENUE_A_PLANO[v] && !d.brief.plano_base) {
            d.brief.plano_base = VENUE_A_PLANO[v];
            d.brief.tiene_venue = 'Venue de la red Primavera';
            scheduleSave();
            renderPanel();
            return;
          }
          _panel.querySelectorAll('.brief-chip[data-k="' + k + '"]').forEach(function (c) { c.classList.remove('on'); });
          if (!same) chip.classList.add('on');
        }
        autoMarca(k, d.brief[k]);
        scheduleSave();
      };
    });

    // Proveedores externos
    _panel.querySelectorAll('.prov-card[data-pi]').forEach(function (card) {
      var p = d.proveedores[parseInt(card.getAttribute('data-pi'), 10)];
      card.querySelectorAll('[data-pk]').forEach(function (el) {
        var k = el.getAttribute('data-pk');
        var guarda = function (e) {
          p[k] = el.type === 'checkbox' ? el.checked : el.value;
          scheduleSave();
          if (k === 'servicio' && e.type === 'change') renderPanel(); // muestra/oculta el aviso de pirotecnia
        };
        el.addEventListener('change', guarda);
        if (el.tagName !== 'SELECT' && el.type !== 'checkbox') el.addEventListener('input', guarda);
      });
      card.querySelector('.prov-del').onclick = function () {
        if (!confirm('¿Quitar este proveedor?')) return;
        d.proveedores.splice(d.proveedores.indexOf(p), 1);
        scheduleSave();
        renderPanel();
      };
    });
    var provAdd = $('prov-add');
    if (provAdd) provAdd.onclick = function () { d.proveedores.push({}); renderPanel(); };

    // Minuto a minuto
    _panel.querySelectorAll('.minuto-row').forEach(function (row) {
      var i = parseInt(row.getAttribute('data-i'), 10);
      row.querySelectorAll('[data-m]:not(:disabled)').forEach(function (el) {
        var guarda = function () {
          d.minuto[i][el.getAttribute('data-m')] = el.value;
          if (el.getAttribute('data-m') === 'responsable') el.classList.toggle('sin-prov', !el.value.trim());
          scheduleSave();
        };
        el.addEventListener('input', guarda);
        el.addEventListener('change', guarda);
      });
      var hora = row.querySelector('[data-m="hora"]:not(:disabled)');
      if (hora) hora.addEventListener('change', function () {
        d.minuto.sort(porHora);
        renderPanel();
      });
      var del = row.querySelector('.minuto-del');
      if (del) del.onclick = function () { d.minuto.splice(i, 1); scheduleSave(); renderPanel(); };
    });
    var add = $('minuto-add');
    if (add) add.onclick = function () { d.minuto.push({ hora: '', actividad: '', responsable: '' }); renderPanel(); };
    // Montaje elegido
    _panel.querySelectorAll('[data-mt]').forEach(function (el) {
      el.addEventListener('input', function () { d.montaje[el.getAttribute('data-mt')] = el.value; scheduleSave(); });
    });
    _panel.querySelectorAll('.foto-del').forEach(function (b) {
      b.onclick = function () {
        if (!confirm('¿Quitar esta foto del evento?')) return;
        d.montaje.fotos.splice(parseInt(b.getAttribute('data-i'), 10), 1);
        scheduleSave();
        renderPanel();
      };
    });
    _panel.querySelectorAll('.foto-input').forEach(function (input) {
      input.onchange = function () {
        var libres = MAX_FOTOS - d.montaje.fotos.length;
        var files = Array.prototype.slice.call(input.files, 0, libres);
        if (input.files.length > libres) toast('Solo caben ' + libres + ' foto(s) más (máximo ' + MAX_FOTOS + ').', 'warning');
        // Una por una para no saturar la conexión del teléfono
        files.reduce(function (p, f) { return p.then(function () { return uploadPhoto(f); }); }, Promise.resolve());
      };
    });
    _panel.querySelectorAll('.foto-desc').forEach(function (ta) {
      ta.addEventListener('input', function () {
        d.montaje.fotos[parseInt(ta.getAttribute('data-i'), 10)].descripcion = ta.value;
        scheduleSave();
      });
    });
    _panel.querySelectorAll('.foto-tag').forEach(function (sel) {
      sel.onchange = function () {
        d.montaje.fotos[parseInt(sel.getAttribute('data-i'), 10)].etiqueta = sel.value;
        scheduleSave();
      };
    });
  }

  // ── Fotos: se comprimen en el teléfono y se suben a Supabase Storage ──
  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      var url = URL.createObjectURL(file);
      img.onload = function () {
        var MAX = 1600;
        var scale = Math.min(1, MAX / Math.max(img.width, img.height));
        var canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        canvas.toBlob(function (blob) {
          if (blob && blob.size > 900 * 1024) {
            canvas.toBlob(resolve, 'image/jpeg', 0.6);
          } else {
            resolve(blob);
          }
        }, 'image/jpeg', 0.8);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('No se pudo leer la imagen')); };
      img.src = url;
    });
  }

  function uploadPhoto(file) {
    if (!_event || !client()) return;
    toast('Subiendo foto…', 'info');
    return compressImage(file).then(function (blob) {
      var path = _event.id + '/' + Date.now() + '.jpg';
      return client().storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg' }).then(function (res) {
        if (res.error) throw res.error;
        var pub = client().storage.from(BUCKET).getPublicUrl(path);
        _event.data.montaje.fotos.push({ url: pub.data.publicUrl, path: path, kb: Math.round(blob.size / 1024) });
        scheduleSave();
        renderPanel();
        toast('Foto agregada (' + Math.round(blob.size / 1024) + ' KB).', 'success');
      });
    }).catch(function (err) {
      toast('No se pudo subir la foto: ' + (err.message || err), 'error');
    });
  }

  // ── Arranque ──────────────────────────────────────────────
  function init() {
    _isPlanner = false;
    try { localStorage.removeItem(PLANNER_FLAG); } catch (e) { /* sin almacenamiento */ }
    applyMode();
    var bind = function (id, fn) { var el = $(id); if (el) el.onclick = fn; };
    bind('btn-planner-mode', togglePlanner);
    bind('btn-inicio', irAlInicio);
    bind('btn-eventos', openEventsModal);
    bind('btn-brief', openPanel);
    bind('btn-ficha-pdf', function () { if (window.App && window.App.exportPDF) window.App.exportPDF(); });
    bind('btn-share-event', shareEvent);
    bind('event-name', renombrarBodega);
    watchLayout();

    pedirAcceso(function () {
      var id = eventIdFromUrl();
      if (id) history.replaceState(null, '', location.pathname);
      // Un solo evento en perfiles de acceso por evento (anfitrión, invitados, meseros, DJ): entra directo
      if (_permitidos.length === 1) {
        goToEvent(_permitidos[0], openEventWelcome);
        return;
      }
      openEventsModal();
    });
  }

  window.PEGEventos = {
    init: init,
    // Al inicio se muestra la pantalla "¿brief o maquetar?" de brief.js en lugar del selector de salón
    suppressStartPicker: function () { return true; },
    getEvent: function () { return _event; },
    publicEventUrl: publicEventUrl,
    avisoPeticiones: AVISO_PETICIONES,
    getSchema: function () { return { sections: SECTIONS, montajeFields: MONTAJE_FIELDS }; },
    formatValue: formatValue,
    hora12: hora12,
    syncMinuto: function () { if (_event) syncMinuto(_event.data); },
    isPlanner: function () { return _isPlanner; },
    esAdmin: function () { return _isAdmin; },
    perfil: function () { return _perfil; },
    // Presupuesto, pagos y datos internos: solo admin y planner
    verSensible: function () { return _isPlanner && !_capitan; },
    capitan: function () { return _capitan; },
    rolCapitan: rolActualCapitan,
    excelInvitados: urlExcelInvitados,
    refrescarBarra: updateEventBar,
    accesosSugeridos: accesosSugeridos,
    esDJ: function () { return _dj; },
    esCliente: function () { return !!_cliente; },
    rolVista: function () { return _rolVista; },
    esAnfitrion: function () { return _rolVista === 'anfitrion' && _permitidos.length > 0; },
    guardarMesasAnfitrion: guardarMesasAnfitrion,
    guardarAportaAnfitrion: guardarAportaAnfitrion,
    subirArchivoAporta: subirArchivoAporta,
    abrirRevisionAporta: abrirRevisionAporta,
    sincronizarAportaPlano: sincronizarAportaPlano,
    pedirClavePlanner: pedirClavePlanner,
    capitanes: function () { return CAPITANES.map(function (c) { return c.nombre; }); },
    client: client,
    scheduleSave: scheduleSave,
    guardarAhora: guardarAhora,
    guardarPendiente: guardarPendiente,
    irAlInicio: irAlInicio,
    comprimirFoto: compressImage
  };
})();

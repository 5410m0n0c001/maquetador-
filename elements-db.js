// ============================================================
// elements-db.js — Universal Venue Floor Plan Builder
// Primavera Events Group
// All globals, no ES modules.
// ============================================================

window.ELEMENTS_CATALOG = [

  // ──────────────────────────────────────────
  // ESTRUCTURAS
  // ──────────────────────────────────────────
  {
    type: 'terrain',
    name: 'Terreno Base',
    category: 'estructuras',
    icon: 'fa-border-all',
    defaultW: 50,
    defaultH: 60,
    shape: 'rect',
    color: '#1a2744',
    defaultChairs: 0,
    description: 'El terreno o lote base del evento.',
    layer: 'bg',
    planoOnly: false
  },
  {
    type: 'dressing_room',
    name: 'Vestidor (2do Piso)',
    category: 'estructuras',
    icon: 'fa-user-tie',
    defaultW: 4,
    defaultH: 3,
    shape: 'rect',
    color: '#475569',
    defaultChairs: 0,
    description: 'Área de vestidor (segundo piso).',
    layer: 'estructuras',
    planoOnly: false
  },
  {
    type: 'salon',
    name: 'Salón Techado',
    category: 'estructuras',
    icon: 'fa-home',
    defaultW: 20,
    defaultH: 30,
    shape: 'rect',
    color: '#1e293b',
    defaultChairs: 0,
    description: 'Área cubierta / salón cerrado.',
    layer: 'estructuras',
    planoOnly: false
  },
  {
    type: 'salon_carpa',
    name: 'Carpa para Eventos',
    category: 'estructuras',
    icon: 'fa-campground',
    defaultW: 20,
    defaultH: 30,
    shape: 'rect',
    color: '#f8fafc',
    defaultChairs: 0,
    description: 'Estructura de carpa abierta con postes y techo piramidal.',
    layer: 'estructuras',
    planoOnly: false
  },
  {
    type: 'garden',
    name: 'Área de Jardín',
    category: 'estructuras',
    icon: 'fa-leaf',
    defaultW: 10,
    defaultH: 15,
    shape: 'rect',
    color: '#166534',
    defaultChairs: 0,
    description: 'Zona de jardín / área verde.',
    layer: 'estructuras',
    planoOnly: false
  },
  {
    type: 'kitchen',
    name: 'Área de Cocina',
    category: 'estructuras',
    icon: 'fa-utensils',
    defaultW: 8,
    defaultH: 6,
    shape: 'rect',
    color: '#78350f',
    defaultChairs: 0,
    description: 'Área de cocina y preparación.',
    layer: 'estructuras',
    planoOnly: false
  },
  {
    type: 'bar_area',
    name: 'Área de Barra',
    category: 'estructuras',
    icon: 'fa-cocktail',
    defaultW: 6,
    defaultH: 2,
    shape: 'rect',
    color: '#92400e',
    defaultChairs: 0,
    description: 'Barra de bebidas.',
    layer: 'estructuras',
    planoOnly: false
  },
  {
    type: 'terrace',
    name: 'Terraza',
    category: 'estructuras',
    icon: 'fa-umbrella-beach',
    defaultW: 8,
    defaultH: 6,
    shape: 'rect',
    color: '#1e3a5f',
    defaultChairs: 0,
    description: 'Terraza exterior.',
    layer: 'estructuras',
    planoOnly: false
  },
  {
    type: 'parking',
    name: 'Estacionamiento',
    category: 'estructuras',
    icon: 'fa-car',
    defaultW: 10,
    defaultH: 8,
    shape: 'rect',
    color: '#374151',
    defaultChairs: 0,
    description: 'Área de estacionamiento.',
    layer: 'estructuras',
    planoOnly: false
  },
  {
    type: 'kids_area',
    name: 'Área Infantil',
    category: 'estructuras',
    icon: 'fa-child',
    defaultW: 6,
    defaultH: 5,
    shape: 'rect',
    color: '#7c3aed',
    defaultChairs: 0,
    description: 'Zona para niños.',
    layer: 'estructuras',
    planoOnly: false
  },
  {
    type: 'fountain',
    name: 'Fuente',
    category: 'estructuras',
    icon: 'fa-tint',
    defaultW: 2,
    defaultH: 2,
    shape: 'circle',
    color: '#1d4ed8',
    defaultChairs: 0,
    description: 'Fuente decorativa.',
    layer: 'estructuras',
    planoOnly: false
  },
  {
    type: 'pool',
    name: 'Alberca',
    category: 'estructuras',
    icon: 'fa-swimmer',
    defaultW: 10,
    defaultH: 5,
    shape: 'rect',
    color: '#0369a1',
    defaultChairs: 0,
    description: 'Alberca / piscina.',
    layer: 'estructuras',
    planoOnly: false
  },
  {
    type: 'chapel',
    name: 'Capilla',
    category: 'estructuras',
    icon: 'fa-church',
    defaultW: 8,
    defaultH: 10,
    shape: 'rect',
    color: '#854d0e',
    defaultChairs: 0,
    description: 'Capilla para ceremonias.',
    layer: 'estructuras',
    planoOnly: false
  },
  {
    type: 'waterfall',
    name: 'Cascada',
    category: 'estructuras',
    icon: 'fa-water',
    defaultW: 5,
    defaultH: 3,
    shape: 'rect',
    color: '#1e40af',
    defaultChairs: 0,
    description: 'Cascada decorativa.',
    layer: 'estructuras',
    planoOnly: false
  },
  {
    type: 'lobby_reception',
    name: 'Lobby/Recepción',
    category: 'estructuras',
    icon: 'fa-door-open',
    defaultW: 10,
    defaultH: 3,
    shape: 'rect',
    color: '#374151',
    defaultChairs: 0,
    description: 'Área de recepción y lobby.',
    layer: 'estructuras',
    planoOnly: false
  },
  {
    type: 'stage',
    name: 'Escenario/Templete',
    category: 'estructuras',
    icon: 'fa-star',
    defaultW: 6,
    defaultH: 4,
    shape: 'rect',
    color: '#5c3d2e',
    defaultChairs: 0,
    description: 'Escenario o templete para presentaciones.',
    layer: 'estructuras',
    planoOnly: false
  },

  // ──────────────────────────────────────────
  // ACCESOS
  // ──────────────────────────────────────────
  {
    type: 'door_main',
    name: 'Entrada Principal',
    category: 'accesos',
    icon: 'fa-door-open',
    defaultW: 3,
    defaultH: 0.3,
    shape: 'door',
    color: '#10b981',
    defaultChairs: 0,
    description: 'Acceso principal de invitados.',
    layer: 'accesos',
    planoOnly: false
  },
  {
    type: 'door_exit',
    name: 'Salida/Emergencia',
    category: 'accesos',
    icon: 'fa-sign-out-alt',
    defaultW: 2,
    defaultH: 0.3,
    shape: 'door',
    color: '#ef4444',
    defaultChairs: 0,
    description: 'Salida de emergencia.',
    layer: 'accesos',
    planoOnly: false
  },
  {
    type: 'door_service',
    name: 'Acceso Servicio',
    category: 'accesos',
    icon: 'fa-truck',
    defaultW: 2,
    defaultH: 0.3,
    shape: 'door',
    color: '#6b7280',
    defaultChairs: 0,
    description: 'Acceso para personal de servicio.',
    layer: 'accesos',
    planoOnly: false
  },
  {
    type: 'door_single',
    name: 'Puerta Sencilla',
    category: 'accesos',
    icon: 'fa-door-closed',
    defaultW: 1.2,
    defaultH: 0.2,
    shape: 'door',
    color: '#10b981',
    defaultChairs: 0,
    description: 'Puerta estándar de una hoja.',
    layer: 'accesos',
    planoOnly: false
  },
  {
    type: 'door_double',
    name: 'Puerta Doble',
    category: 'accesos',
    icon: 'fa-door-open',
    defaultW: 2.4,
    defaultH: 0.2,
    shape: 'door',
    color: '#10b981',
    defaultChairs: 0,
    description: 'Puerta doble de dos hojas.',
    layer: 'accesos',
    planoOnly: false
  },
  {
    type: 'gate_large',
    name: 'Portón de Acceso',
    category: 'accesos',
    icon: 'fa-archway',
    defaultW: 4.5,
    defaultH: 0.4,
    shape: 'door',
    color: '#334155',
    defaultChairs: 0,
    description: 'Portón grande para vehículos o equipo pesado.',
    layer: 'accesos',
    planoOnly: false
  },
  {
    type: 'bathroom',
    name: 'Baños',
    category: 'accesos',
    icon: 'fa-restroom',
    defaultW: 4,
    defaultH: 3,
    shape: 'rect',
    color: '#0891b2',
    defaultChairs: 0,
    description: 'Servicios sanitarios.',
    layer: 'accesos',
    planoOnly: false
  },
  {
    type: 'ramp',
    name: 'Rampa',
    category: 'accesos',
    icon: 'fa-wheelchair',
    defaultW: 3,
    defaultH: 1.5,
    shape: 'rect',
    color: '#475569',
    defaultChairs: 0,
    description: 'Rampa de accesibilidad.',
    layer: 'accesos',
    planoOnly: false
  },
  {
    type: 'stairs',
    name: 'Escaleras',
    category: 'accesos',
    icon: 'fa-stairs',
    defaultW: 2,
    defaultH: 1.5,
    shape: 'rect',
    color: '#64748b',
    defaultChairs: 0,
    description: 'Escaleras.',
    layer: 'accesos',
    planoOnly: false
  },
  {
    type: 'street',
    name: 'Calle/Avenida',
    category: 'accesos',
    icon: 'fa-road',
    defaultW: 6,
    defaultH: 2,
    shape: 'rect',
    color: '#374151',
    defaultChairs: 0,
    description: 'Calle o avenida frente al venue.',
    layer: 'accesos',
    planoOnly: false
  },
  {
    type: 'flow_guest',
    name: 'Flujo Invitados',
    category: 'accesos',
    icon: 'fa-route',
    defaultW: 0,
    defaultH: 0,
    shape: 'flow',
    color: '#22c55e',
    defaultChairs: 0,
    description: 'Línea de flujo / circulación de invitados.',
    layer: 'accesos',
    planoOnly: true
  },
  {
    type: 'flow_service',
    name: 'Flujo Servicio',
    category: 'accesos',
    icon: 'fa-truck-fast',
    defaultW: 0,
    defaultH: 0,
    shape: 'flow',
    color: '#f59e0b',
    defaultChairs: 0,
    description: 'Línea de flujo de servicio.',
    layer: 'accesos',
    planoOnly: true
  },
  {
    type: 'flow_emergency',
    name: 'Flujo Emergencia',
    category: 'accesos',
    icon: 'fa-ambulance',
    defaultW: 0,
    defaultH: 0,
    shape: 'flow',
    color: '#ef4444',
    defaultChairs: 0,
    description: 'Ruta de evacuación / emergencia.',
    layer: 'accesos',
    planoOnly: true
  },

  // ──────────────────────────────────────────
  // MOBILIARIO
  // ──────────────────────────────────────────
  {
    type: 'table_round',
    name: 'Mesa Redonda (10p)',
    category: 'mobiliario',
    icon: 'fa-circle',
    defaultW: 1.6,
    defaultH: 1.6,
    shape: 'circle',
    color: '#b45309',
    defaultChairs: 10,
    description: 'Mesa redonda para 10 personas.',
    layer: 'mobiliario',
    planoOnly: false
  },
  {
    type: 'table_square',
    name: 'Mesa Cuadrada (10p)',
    category: 'mobiliario',
    icon: 'fa-square',
    defaultW: 1.6,
    defaultH: 1.6,
    shape: 'square',
    color: '#92400e',
    defaultChairs: 10,
    description: 'Mesa cuadrada para 10 personas.',
    layer: 'mobiliario',
    planoOnly: false
  },
  {
    type: 'table_marble_round',
    name: 'Mesa Mármol Redonda',
    category: 'mobiliario',
    icon: 'fa-circle',
    defaultW: 1.6,
    defaultH: 1.6,
    shape: 'circle',
    color: '#e2e8f0',
    defaultChairs: 10,
    description: 'Mesa de mármol redonda para 10 personas.',
    layer: 'mobiliario',
    planoOnly: false
  },
  {
    type: 'table_marble_square',
    name: 'Mesa Mármol Rectangular',
    category: 'mobiliario',
    icon: 'fa-table',
    defaultW: 1.2,
    defaultH: 2.8,
    shape: 'rect',
    color: '#cbd5e1',
    defaultChairs: 10,
    description: 'Mesa de mármol rectangular para 10–12 personas.',
    layer: 'mobiliario',
    planoOnly: false
  },
  {
    type: 'table_campirana',
    name: 'Mesa Campirana Madera',
    category: 'mobiliario',
    icon: 'fa-table',
    defaultW: 1.6,
    defaultH: 1.6,
    shape: 'rect',
    color: '#78350f',
    defaultChairs: 10,
    description: 'Mesa campirana de madera.',
    layer: 'mobiliario',
    planoOnly: false
  },
  {
    type: 'table_rectangular',
    name: 'Mesa Rectangular Madera',
    category: 'mobiliario',
    icon: 'fa-table-columns',
    defaultW: 2.4,
    defaultH: 0.8,
    shape: 'rect',
    color: '#92400e',
    defaultChairs: 10,
    description: 'Mesa rectangular de madera.',
    layer: 'mobiliario',
    planoOnly: false
  },
  {
    type: 'table_imperial',
    name: 'Mesa Imperial (tablones)',
    category: 'mobiliario',
    icon: 'fa-grip-horizontal',
    defaultW: 7.2,
    defaultH: 0.8,
    shape: 'imperial',
    color: '#5c3d2e',
    defaultChairs: 30,
    description: 'Mesa imperial con tablones (ajustable).',
    layer: 'mobiliario',
    planoOnly: false
  },
  {
    type: 'table_periquera',
    name: 'Periquera Alta',
    category: 'mobiliario',
    icon: 'fa-circle-notch',
    defaultW: 0.7,
    defaultH: 0.7,
    shape: 'circle',
    color: '#b45309',
    defaultChairs: 4,
    description: 'Mesa periquera alta.',
    layer: 'mobiliario',
    planoOnly: false
  },
  {
    type: 'table_periquera_umbrella',
    name: 'Periquera con Sombrilla',
    category: 'mobiliario',
    icon: 'fa-umbrella',
    defaultW: 0.7,
    defaultH: 0.7,
    shape: 'circle',
    color: '#b45309',
    defaultChairs: 4,
    description: 'Mesa periquera alta con sombrilla (cóctel en jardín).',
    layer: 'mobiliario',
    planoOnly: false
  },
  {
    type: 'table_umbrella',
    name: 'Mesa con Sombrilla',
    category: 'mobiliario',
    icon: 'fa-umbrella',
    defaultW: 2,
    defaultH: 2,
    shape: 'circle',
    color: '#0369a1',
    defaultChairs: 6,
    description: 'Mesa exterior con sombrilla.',
    layer: 'mobiliario',
    planoOnly: false
  },
  {
    type: 'table_kids',
    name: 'Mesa Infantil',
    category: 'mobiliario',
    icon: 'fa-child',
    defaultW: 1,
    defaultH: 1,
    shape: 'square',
    color: '#7c3aed',
    defaultChairs: 8,
    description: 'Mesa para niños.',
    layer: 'mobiliario',
    planoOnly: false
  },
  {
    type: 'lounge_set',
    name: 'Sala Lounge',
    category: 'mobiliario',
    icon: 'fa-couch',
    defaultW: 2.9,
    defaultH: 2.9,
    shape: 'rect',
    color: '#be185d',
    defaultChairs: 5,
    description: 'Sala lounge: 4 bancas largas (del largo de una mesa rectangular, 2.4 m) alrededor de una mesa de centro pequeña.',
    layer: 'mobiliario',
    planoOnly: false
  },
  {
    type: 'table_cake',
    name: 'Mesa de Pastel',
    category: 'mobiliario',
    icon: 'fa-cake-candles',
    defaultW: 2,
    defaultH: 0.8,
    shape: 'rect',
    color: '#f472b6',
    defaultChairs: 0,
    description: 'Mesa de pastel o postres.',
    layer: 'mobiliario',
    planoOnly: false
  },
  {
    type: 'table_gifts',
    name: 'Mesa de Regalos',
    category: 'mobiliario',
    icon: 'fa-gift',
    defaultW: 2,
    defaultH: 0.8,
    shape: 'rect',
    color: '#a855f7',
    defaultChairs: 0,
    description: 'Mesa para regalos.',
    layer: 'mobiliario',
    planoOnly: false
  },
  {
    type: 'table_candy',
    name: 'Mesa de Dulces/Barra Mix',
    category: 'mobiliario',
    icon: 'fa-candy-cane',
    defaultW: 2,
    defaultH: 0.8,
    shape: 'rect',
    color: '#ec4899',
    defaultChairs: 0,
    description: 'Mesa de dulces o barra de mezclas.',
    layer: 'mobiliario',
    planoOnly: false
  },
  {
    type: 'table_honor_xv',
    name: 'Mesa Honor XV',
    category: 'mobiliario',
    icon: 'fa-crown',
    defaultW: 1.2,
    defaultH: 3.5,
    shape: 'rect',
    color: '#f472b6',
    defaultChairs: 10,
    description: 'Mesa de honor para quinceañera.',
    layer: 'mobiliario',
    planoOnly: false
  },
  {
    type: 'table_honor_bride',
    name: 'Mesa Novios (Rey & Reyna)',
    category: 'mobiliario',
    icon: 'fa-rings-wedding',
    defaultW: 1.2,
    defaultH: 3.5,
    shape: 'rect',
    color: '#c9a96e',
    defaultChairs: 2,
    description: 'Mesa de novios / pareja de honor.',
    layer: 'mobiliario',
    planoOnly: false
  },
  {
    type: 'table_honor_king',
    name: 'Sillones Imperiales',
    category: 'mobiliario',
    icon: 'fa-throne',
    defaultW: 1,
    defaultH: 1,
    shape: 'rect',
    color: '#c9a96e',
    defaultChairs: 2,
    description: 'Sillones imperiales / tronos.',
    layer: 'mobiliario',
    planoOnly: false
  },
  {
    type: 'table_photographers',
    name: 'Mesa de fotógrafos',
    category: 'mobiliario',
    icon: 'fa-camera',
    defaultW: 1.8,
    defaultH: 0.6,
    shape: 'rect',
    color: '#475569',
    defaultChairs: 0,
    description: 'Mesa de trabajo para foto y video (equipo, cargadores). No cuenta como lugares del banquete.',
    layer: 'mobiliario',
    planoOnly: false
  },
  {
    type: 'table_shots',
    name: 'Carrito de Shots',
    category: 'mobiliario',
    icon: 'fa-wine-glass',
    defaultW: 0.8,
    defaultH: 1.2,
    shape: 'rect',
    color: '#7c3aed',
    defaultChairs: 0,
    description: 'Carrito de shots y bebidas.',
    layer: 'mobiliario',
    planoOnly: false
  },
  {
    type: 'table_buffet',
    name: 'Mesa de Buffet',
    category: 'mobiliario',
    icon: 'fa-server',
    defaultW: 2.4,
    defaultH: 0.8,
    shape: 'rect',
    color: '#374151',
    defaultChairs: 0,
    description: 'Mesa de buffet o estación de comida.',
    layer: 'mobiliario',
    planoOnly: false
  },

  // ──────────────────────────────────────────
  // ENTRETENIMIENTO
  // ──────────────────────────────────────────
  {
    type: 'dancefloor',
    name: 'Pista de Baile',
    category: 'entretenimiento',
    icon: 'fa-music',
    defaultW: 5,
    defaultH: 5,
    shape: 'dancefloor',
    color: '#820ad1',
    defaultChairs: 0,
    description: 'Pista de baile estándar.',
    layer: 'entretenimiento',
    planoOnly: false
  },
  {
    type: 'dancefloor_pixel',
    name: 'Pista Pixel LED',
    category: 'entretenimiento',
    icon: 'fa-lightbulb',
    defaultW: 5,
    defaultH: 5,
    shape: 'dancefloor',
    color: '#4f46e5',
    defaultChairs: 0,
    description: 'Pista pixel LED interactiva.',
    layer: 'entretenimiento',
    planoOnly: false
  },
  {
    type: 'dancefloor_marble',
    name: 'Pista Mármol/Madera',
    category: 'entretenimiento',
    icon: 'fa-shapes',
    defaultW: 5,
    defaultH: 5,
    shape: 'dancefloor',
    color: '#1e293b',
    defaultChairs: 0,
    description: 'Pista de mármol o madera premium.',
    layer: 'entretenimiento',
    planoOnly: false
  },
  {
    type: 'dj_booth',
    name: 'Cabina de DJ',
    category: 'entretenimiento',
    icon: 'fa-headphones',
    defaultW: 3,
    defaultH: 1.5,
    shape: 'trapezoid',
    color: '#0d0c1d',
    defaultChairs: 0,
    description: 'Cabina de DJ.',
    layer: 'entretenimiento',
    planoOnly: false
  },
  {
    type: 'photobooth_360',
    name: 'Cabina 360°',
    category: 'entretenimiento',
    icon: 'fa-camera-rotate',
    defaultW: 3,
    defaultH: 3,
    shape: 'circle',
    color: '#1e3a8a',
    defaultChairs: 0,
    description: 'Cabina fotográfica 360 grados.',
    layer: 'entretenimiento',
    planoOnly: false
  },
  {
    type: 'photobooth_mirror',
    name: 'Espejo Selfie',
    category: 'entretenimiento',
    icon: 'fa-mirror',
    defaultW: 1.5,
    defaultH: 0.5,
    shape: 'rect',
    color: '#e2e8f0',
    defaultChairs: 0,
    description: 'Espejo selfie interactivo.',
    layer: 'entretenimiento',
    planoOnly: false
  },
  {
    type: 'photobooth_inflatable',
    name: 'Cabina Inflable',
    category: 'entretenimiento',
    icon: 'fa-box',
    defaultW: 3,
    defaultH: 3,
    shape: 'rect',
    color: '#0369a1',
    defaultChairs: 0,
    description: 'Cabina fotográfica inflable.',
    layer: 'entretenimiento',
    planoOnly: false
  },
  {
    type: 'giant_letters',
    name: 'Letras Gigantes',
    category: 'entretenimiento',
    icon: 'fa-font',
    defaultW: 4,
    defaultH: 1,
    shape: 'rect',
    color: '#f59e0b',
    defaultChairs: 0,
    description: 'Letras gigantes decorativas.',
    layer: 'entretenimiento',
    planoOnly: false
  },
  {
    type: 'giant_letters_xv',
    name: 'Letras XV',
    category: 'entretenimiento',
    icon: 'fa-font',
    defaultW: 2.2,
    defaultH: 0.5,
    shape: 'rect',
    color: '#f59e0b',
    defaultChairs: 0,
    description: 'Letras gigantes iluminadas XV (1.10 / 1.80 m de alto).',
    layer: 'entretenimiento',
    planoOnly: false
  },
  {
    type: 'heart_illuminated',
    name: 'Corazón Iluminado',
    category: 'entretenimiento',
    icon: 'fa-heart',
    defaultW: 1.5,
    defaultH: 1.5,
    shape: 'rect',
    color: '#ef4444',
    defaultChairs: 0,
    description: 'Corazón iluminado decorativo.',
    layer: 'entretenimiento',
    planoOnly: false
  },
  {
    type: 'sparklers',
    name: 'Chisperos',
    category: 'entretenimiento',
    icon: 'fa-fire',
    defaultW: 0.5,
    defaultH: 0.5,
    shape: 'circle',
    color: '#f97316',
    defaultChairs: 0,
    description: 'Chisperos / fuegos artificiales pequeños.',
    layer: 'entretenimiento',
    planoOnly: false
  },
  {
    type: 'red_carpet',
    name: 'Alfombra Roja',
    category: 'entretenimiento',
    icon: 'fa-scroll',
    defaultW: 1,
    defaultH: 4,
    shape: 'rect',
    color: '#dc2626',
    defaultChairs: 0,
    description: 'Alfombra roja de recepción.',
    layer: 'entretenimiento',
    planoOnly: false
  },
  {
    type: 'robot_led',
    name: 'Robot de LEDs',
    category: 'entretenimiento',
    icon: 'fa-robot',
    defaultW: 1,
    defaultH: 1,
    shape: 'rect',
    color: '#6366f1',
    defaultChairs: 0,
    description: 'Robot LED para entretenimiento.',
    layer: 'entretenimiento',
    planoOnly: false
  },
  {
    type: 'showmen_inflatables',
    name: 'Inflables en Pista',
    category: 'entretenimiento',
    icon: 'fa-dragon',
    defaultW: 2,
    defaultH: 2,
    shape: 'rect',
    color: '#7c3aed',
    defaultChairs: 0,
    description: 'Inflables de showmen en pista.',
    layer: 'entretenimiento',
    planoOnly: false
  },
  {
    type: 'mechanical_bull',
    name: 'Toro mecánico',
    category: 'entretenimiento',
    icon: 'fa-hat-cowboy',
    defaultW: 5,
    defaultH: 5,
    shape: 'circle',
    color: '#dc2626',
    defaultChairs: 0,
    description: 'Toro mecánico con colchón inflable.',
    layer: 'entretenimiento',
    planoOnly: false
  },
  {
    type: 'limo',
    name: 'Limusina',
    category: 'entretenimiento',
    icon: 'fa-car-side',
    defaultW: 6,
    defaultH: 2.5,
    shape: 'rect',
    color: '#1f2937',
    defaultChairs: 0,
    description: 'Limusina de lujo.',
    layer: 'entretenimiento',
    planoOnly: false
  },
  {
    type: 'photo_firma',
    name: 'Foto Firma Caballete',
    category: 'entretenimiento',
    icon: 'fa-image',
    defaultW: 1.2,
    defaultH: 0.8,
    shape: 'rect',
    color: '#92400e',
    defaultChairs: 0,
    description: 'Caballete con foto firma.',
    layer: 'entretenimiento',
    planoOnly: false
  },
  {
    type: 'projector_screen',
    name: 'Pantalla Proyección',
    category: 'entretenimiento',
    icon: 'fa-tv',
    defaultW: 3,
    defaultH: 2,
    shape: 'rect',
    color: '#1e293b',
    defaultChairs: 0,
    description: 'Pantalla de proyección / LED.',
    layer: 'entretenimiento',
    planoOnly: false
  },

  // ──────────────────────────────────────────
  // DECORACION
  // ──────────────────────────────────────────
  {
    type: 'centerpiece_tall',
    name: 'Centro Mesa Alto',
    category: 'decoracion',
    icon: 'fa-seedling',
    defaultW: 0.3,
    defaultH: 0.3,
    shape: 'circle',
    color: '#166534',
    defaultChairs: 0,
    description: 'Centro de mesa alto floral.',
    layer: 'decoracion',
    planoOnly: false
  },
  {
    type: 'centerpiece_round',
    name: 'Centro Mesa Bajo',
    category: 'decoracion',
    icon: 'fa-circle-dot',
    defaultW: 0.4,
    defaultH: 0.4,
    shape: 'circle',
    color: '#166534',
    defaultChairs: 0,
    description: 'Centro de mesa bajo redondo.',
    layer: 'decoracion',
    planoOnly: false
  },
  {
    type: 'centerpiece_long',
    name: 'Centro Mesa Largo',
    category: 'decoracion',
    icon: 'fa-minus',
    defaultW: 1,
    defaultH: 0.2,
    shape: 'rect',
    color: '#166534',
    defaultChairs: 0,
    description: 'Centro de mesa largo horizontal.',
    layer: 'decoracion',
    planoOnly: false
  },
  {
    type: 'flower_arch',
    name: 'Arco Floral',
    category: 'decoracion',
    icon: 'fa-archway',
    defaultW: 3,
    defaultH: 2.5,
    shape: 'arch',
    color: '#f472b6',
    defaultChairs: 0,
    description: 'Arco floral decorativo.',
    layer: 'decoracion',
    planoOnly: false
  },
  {
    type: 'flower_arch_wood',
    name: 'Arco de Madera Floral',
    category: 'decoracion',
    icon: 'fa-archway',
    defaultW: 3.5,
    defaultH: 0.8,
    shape: 'arch',
    color: '#854d0e',
    defaultChairs: 0,
    description: 'Arco de madera rústica decorado con flores.',
    layer: 'decoracion',
    planoOnly: false
  },
  {
    type: 'balloon_arch',
    name: 'Arco de Globos',
    category: 'decoracion',
    icon: 'fa-circle',
    defaultW: 3,
    defaultH: 2.5,
    shape: 'arch',
    color: '#a855f7',
    defaultChairs: 0,
    description: 'Arco de globos decorativo.',
    layer: 'decoracion',
    planoOnly: false
  },
  {
    type: 'backdrop',
    name: 'Fondo Fotográfico',
    category: 'decoracion',
    icon: 'fa-image',
    defaultW: 3,
    defaultH: 2.5,
    shape: 'rect',
    color: '#374151',
    defaultChairs: 0,
    description: 'Backdrop / fondo para fotos.',
    layer: 'decoracion',
    planoOnly: false
  },
  {
    type: 'shrub',
    name: 'Arbusto Decorativo',
    category: 'decoracion',
    icon: 'fa-tree',
    defaultW: 1,
    defaultH: 1,
    shape: 'circle',
    color: '#166534',
    defaultChairs: 0,
    description: 'Arbusto o planta decorativa.',
    layer: 'decoracion',
    planoOnly: false
  },
  {
    type: 'arch_decor',
    name: 'Arco Estructural/Salón',
    category: 'decoracion',
    icon: 'fa-archway',
    defaultW: 2.5,
    defaultH: 3.0,
    shape: 'arch',
    color: '#cbd5e1',
    defaultChairs: 0,
    description: 'Arco decorativo o columna de salón.',
    layer: 'decoracion',
    planoOnly: false
  },
  {
    type: 'tree_decor',
    name: 'Árbol Decorativo',
    category: 'decoracion',
    icon: 'fa-tree',
    defaultW: 1.5,
    defaultH: 1.5,
    shape: 'circle',
    color: '#15803d',
    defaultChairs: 0,
    description: 'Árbol decorativo mediano.',
    layer: 'decoracion',
    planoOnly: false
  },

  // ──────────────────────────────────────────
  // PROVEEDORES
  // ──────────────────────────────────────────
  {
    type: 'vendor_paletas',
    name: 'Paletas La Princesa',
    category: 'proveedores',
    icon: 'fa-ice-cream',
    defaultW: 2,
    defaultH: 1.5,
    shape: 'rect',
    color: '#f472b6',
    defaultChairs: 0,
    description: 'Carrito de paletas La Princesa.',
    layer: 'proveedores',
    planoOnly: false
  },
  {
    type: 'vendor_taquiza',
    name: 'Carrito de Taquiza',
    category: 'proveedores',
    icon: 'fa-fire-burner',
    defaultW: 2,
    defaultH: 1.5,
    shape: 'rect',
    color: '#b45309',
    defaultChairs: 0,
    description: 'Estación de taquiza.',
    layer: 'proveedores',
    planoOnly: false
  },
  {
    type: 'vendor_mariachi',
    name: 'Mariachi',
    category: 'proveedores',
    icon: 'fa-guitar',
    defaultW: 3,
    defaultH: 2,
    shape: 'rect',
    color: '#c9a96e',
    defaultChairs: 0,
    description: 'Espacio para mariachi.',
    layer: 'proveedores',
    planoOnly: false
  },
  {
    type: 'vendor_banda',
    name: 'Banda en Vivo',
    category: 'proveedores',
    icon: 'fa-drum',
    defaultW: 4,
    defaultH: 3,
    shape: 'rect',
    color: '#7c3aed',
    defaultChairs: 0,
    description: 'Espacio para banda en vivo.',
    layer: 'proveedores',
    planoOnly: false
  },
  {
    type: 'vendor_norteno',
    name: 'Grupo norteño',
    category: 'proveedores',
    icon: 'fa-guitar',
    defaultW: 5,
    defaultH: 3,
    shape: 'rect',
    color: '#0f766e',
    defaultChairs: 0,
    description: 'Espacio para grupo norteño (templete, instrumentos y bocinas).',
    layer: 'proveedores',
    planoOnly: false
  },
  {
    type: 'vendor_versatil',
    name: 'Grupo versátil',
    category: 'proveedores',
    icon: 'fa-music',
    defaultW: 5,
    defaultH: 3,
    shape: 'rect',
    color: '#be185d',
    defaultChairs: 0,
    description: 'Espacio para grupo versátil (templete, instrumentos y bocinas).',
    layer: 'proveedores',
    planoOnly: false
  },
  {
    type: 'vendor_chinelos',
    name: 'Chinelos',
    category: 'proveedores',
    icon: 'fa-people-group',
    defaultW: 3,
    defaultH: 2,
    shape: 'rect',
    color: '#ea580c',
    defaultChairs: 0,
    description: 'Lugar de espera y entrada de la comparsa de chinelos (con su banda de viento).',
    layer: 'proveedores',
    planoOnly: false
  },
  {
    type: 'vendor_saxo',
    name: 'Saxofonista',
    category: 'proveedores',
    icon: 'fa-music',
    defaultW: 1.5,
    defaultH: 1.5,
    shape: 'circle',
    color: '#d97706',
    defaultChairs: 0,
    description: 'Espacio para saxofonista.',
    layer: 'proveedores',
    planoOnly: false
  },
  {
    type: 'cart_esquites',
    name: 'Carrito de Esquites',
    category: 'proveedores',
    icon: 'fa-cart-shopping',
    defaultW: 2.0,
    defaultH: 1.2,
    shape: 'rect',
    color: '#eab308',
    defaultChairs: 0,
    description: 'Estación móvil / carrito de esquites y elotes.',
    layer: 'proveedores',
    planoOnly: false
  },
  {
    type: 'cart_elotes',
    name: 'Carretilla de elotes',
    category: 'proveedores',
    icon: 'fa-wheelbarrow',
    defaultW: 1.6,
    defaultH: 0.8,
    shape: 'rect',
    color: '#ca8a04',
    defaultChairs: 0,
    description: 'Carretilla con elotes (estación de snacks).',
    layer: 'proveedores',
    planoOnly: false
  },
  {
    type: 'vendor_generic',
    name: 'Proveedor Genérico',
    category: 'proveedores',
    icon: 'fa-store',
    defaultW: 3,
    defaultH: 3,
    shape: 'rect',
    color: '#374151',
    defaultChairs: 0,
    description: 'Proveedor o estación genérica.',
    layer: 'proveedores',
    planoOnly: false
  }
];

// ────────────────────────────────────────────────
// Category metadata
// ────────────────────────────────────────────────
window.ELEMENT_CATEGORIES = {
  estructuras:    { label: 'Estructuras',     icon: 'fa-building',        color: '#1e293b' },
  accesos:        { label: 'Accesos',         icon: 'fa-door-open',       color: '#10b981' },
  mobiliario:     { label: 'Mobiliario',      icon: 'fa-chair',           color: '#b45309' },
  entretenimiento:{ label: 'Entretenimiento', icon: 'fa-music',           color: '#820ad1' },
  decoracion:     { label: 'Decoración',      icon: 'fa-star',            color: '#f472b6' },
  proveedores:    { label: 'Proveedores',     icon: 'fa-store',           color: '#374151' }
};

window.CATEGORY_ICONS = {
  estructuras:     'fa-building',
  accesos:         'fa-door-open',
  mobiliario:      'fa-chair',
  entretenimiento: 'fa-music',
  decoracion:      'fa-star',
  proveedores:     'fa-store'
};

window.CATEGORY_LABELS = {
  estructuras:     'Estructuras',
  accesos:         'Accesos',
  mobiliario:      'Mobiliario',
  entretenimiento: 'Entretenimiento',
  decoracion:      'Decoración',
  proveedores:     'Proveedores'
};

// Helper: look up a catalog entry by type
// ────────────────────────────────────────────────
// Lago artificial (forma irregular con agua) y cabina inflable con forma de cámara
// Dibujo propio en 2D (dibujar2D) y 3D (construir3D), como los elementos del rancho
// ────────────────────────────────────────────────
(function () {
  // Contorno irregular dentro de un rectángulo w × h (siempre la misma forma para el mismo tamaño)
  function contornoLago(w, h, n) {
    var pts = [];
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2;
      var r = 1 + 0.11 * Math.sin(3 * a + 0.7) + 0.07 * Math.sin(5 * a + 1.9) + 0.05 * Math.cos(2 * a + 0.3);
      pts.push([Math.cos(a) * (w / 2) * r * 0.82, Math.sin(a) * (h / 2) * r * 0.82]);
    }
    return pts;
  }
  function trazo(pts, cx, cy, k) {
    return pts.map(function (p, i) { return (i ? 'L' : 'M') + (cx + p[0] * k).toFixed(1) + ' ' + (cy + p[1] * k).toFixed(1); }).join(' ') + ' Z';
  }

  window.ELEMENTS_CATALOG.push({
    type: 'lake',
    name: 'Lago artificial',
    category: 'estructuras',
    icon: 'fa-water',
    defaultW: 8,
    defaultH: 4,
    shape: 'rect',
    color: '#2563eb',
    defaultChairs: 0,
    description: 'Mini lago artificial de forma irregular, con agua.',
    layer: 'estructuras',
    planoOnly: false,
    dibujar2D: function (svgEl, g, e, o) {
      var pts = contornoLago(o.pw, o.ph, 36);
      g.appendChild(svgEl('path', { d: trazo(pts, o.px, o.py, 1.06), fill: '#78716c', opacity: 0.9 }));            // orilla de piedra
      g.appendChild(svgEl('path', { d: trazo(pts, o.px, o.py, 1), fill: o.color || '#2563eb',
        stroke: o.selected ? '#F65C7A' : '#93c5fd', 'stroke-width': o.selected ? 2 : 1 }));                      // agua
      g.appendChild(svgEl('path', { d: trazo(pts, o.px - o.pw * 0.06, o.py - o.ph * 0.08, 0.45), fill: '#93c5fd', opacity: 0.35, 'pointer-events': 'none' })); // reflejo
    },
    construir3D: function (group, e) {
      var T = window.THREE;
      var pts = contornoLago(e.w, e.h, 48);
      function forma(k) {
        var s = new T.Shape();
        pts.forEach(function (p, i) { if (i) s.lineTo(p[0] * k, p[1] * k); else s.moveTo(p[0] * k, p[1] * k); });
        s.closePath();
        return s;
      }
      // Orilla de piedra un poco elevada y agua azul con brillo
      var orilla = new T.Mesh(new T.ExtrudeGeometry(forma(1.08), { depth: 0.18, bevelEnabled: false }),
        new T.MeshStandardMaterial({ color: 0x8a8178, roughness: 0.9 }));
      orilla.rotation.x = -Math.PI / 2;
      orilla.receiveShadow = true;
      group.add(orilla);
      var agua = new T.Mesh(new T.ShapeGeometry(forma(1)),
        new T.MeshStandardMaterial({ color: 0x1e6fd9, roughness: 0.08, metalness: 0.55, transparent: true, opacity: 0.92 }));
      agua.rotation.x = -Math.PI / 2;
      agua.position.y = 0.2;
      group.add(agua);
      // Algunas piedras en la orilla
      var piedraMat = new T.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.95 });
      [3, 11, 19, 27, 40].forEach(function (i) {
        var p = pts[i % pts.length];
        var piedra = new T.Mesh(new T.DodecahedronGeometry(0.22 + (i % 3) * 0.06, 0), piedraMat);
        piedra.position.set(p[0] * 1.06, 0.22, -p[1] * 1.06);
        piedra.castShadow = true;
        group.add(piedra);
      });
    }
  });

  // Cabina inflable con forma de cámara fotográfica (el lente al frente)
  var cabina = window.ELEMENTS_CATALOG.find(function (c) { return c.type === 'photobooth_inflatable'; });
  if (cabina) {
    cabina.description = 'Cabina fotográfica inflable con forma de cámara.';
    cabina.dibujar2D = function (svgEl, g, e, o) {
      var bw = o.pw, bh = o.ph * 0.78, r = Math.min(bw, bh) * 0.18;
      var y0 = o.py - o.ph / 2 + o.ph * 0.22;
      g.appendChild(svgEl('rect', { x: o.px - bw * 0.22, y: o.py - o.ph / 2, width: bw * 0.44, height: o.ph * 0.26, rx: r * 0.6,
        fill: o.color, stroke: o.light, 'stroke-width': 1 }));                                                        // visor
      g.appendChild(svgEl('rect', { x: o.px - bw / 2, y: y0, width: bw, height: bh, rx: r,
        fill: o.color, stroke: o.selected ? '#F65C7A' : o.light, 'stroke-width': o.selected ? 2 : 1 }));             // cuerpo
      var cy = y0 + bh / 2, lr = Math.min(bw, bh) * 0.32;
      g.appendChild(svgEl('circle', { cx: o.px, cy: cy, r: lr, fill: '#111827', stroke: '#e5e7eb', 'stroke-width': 1.5 })); // lente
      g.appendChild(svgEl('circle', { cx: o.px, cy: cy, r: lr * 0.55, fill: '#1e3a8a' }));
      g.appendChild(svgEl('circle', { cx: o.px - lr * 0.2, cy: cy - lr * 0.2, r: lr * 0.15, fill: '#ffffff', opacity: 0.7 }));
      g.appendChild(svgEl('circle', { cx: o.px + bw * 0.34, cy: y0 + bh * 0.16, r: Math.min(bw, bh) * 0.06, fill: '#ef4444' })); // botón
    };
    cabina.construir3D = function (group, e) {
      var T = window.THREE, w = e.w, h = e.h;
      var color = (function () { try { return new T.Color(e.color || '#0369a1'); } catch (x) { return new T.Color(0x0369a1); } })();
      var inflado = new T.MeshStandardMaterial({ color: color, roughness: 0.55 });
      var blanco = new T.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
      var alto = 2.4, ancho = w, fondo = h * 0.8, rr = 0.35;
      // Cuerpo inflado: caja con bordes redondeados (cilindros y esferas en las aristas)
      var cuerpo = new T.Mesh(new T.BoxGeometry(ancho - 2 * rr, alto - 2 * rr, fondo), inflado);
      cuerpo.position.y = alto / 2; cuerpo.castShadow = true; group.add(cuerpo);
      var lados = new T.Mesh(new T.BoxGeometry(ancho, alto - 2 * rr, fondo - 2 * rr), inflado);
      lados.position.y = alto / 2; group.add(lados);
      var tapa = new T.Mesh(new T.BoxGeometry(ancho - 2 * rr, alto, fondo - 2 * rr), inflado);
      tapa.position.y = alto / 2; group.add(tapa);
      [-1, 1].forEach(function (sx) {
        [-1, 1].forEach(function (sz) {
          var col = new T.Mesh(new T.CylinderGeometry(rr, rr, alto - 2 * rr, 16), inflado);
          col.position.set(sx * (ancho / 2 - rr), alto / 2, sz * (fondo / 2 - rr)); group.add(col);
          [rr, alto - rr].forEach(function (y) {
            var esq = new T.Mesh(new T.SphereGeometry(rr, 12, 10), inflado);
            esq.position.set(sx * (ancho / 2 - rr), y, sz * (fondo / 2 - rr)); group.add(esq);
          });
        });
        [rr, alto - rr].forEach(function (y) {
          var bx = new T.Mesh(new T.CylinderGeometry(rr, rr, fondo - 2 * rr, 16), inflado);
          bx.rotation.x = Math.PI / 2; bx.position.set(sx * (ancho / 2 - rr), y, 0); group.add(bx);
          var bz = new T.Mesh(new T.CylinderGeometry(rr, rr, ancho - 2 * rr, 16), inflado);
          bz.rotation.z = Math.PI / 2; bz.position.set(0, y, sx * (fondo / 2 - rr)); group.add(bz);
        });
      });
      // Lente al frente (hacia +z): aro blanco, cuerpo negro y cristal azul oscuro con brillo
      var lr = Math.min(ancho, alto) * 0.3;
      var aro = new T.Mesh(new T.TorusGeometry(lr, 0.12, 12, 32), blanco);
      aro.position.set(0, alto * 0.48, fondo / 2 + 0.25); group.add(aro);
      var lente = new T.Mesh(new T.CylinderGeometry(lr, lr * 1.05, 0.5, 32), new T.MeshStandardMaterial({ color: 0x111827, roughness: 0.4 }));
      lente.rotation.x = Math.PI / 2; lente.position.set(0, alto * 0.48, fondo / 2 + 0.2); lente.castShadow = true; group.add(lente);
      var cristal = new T.Mesh(new T.CircleGeometry(lr * 0.62, 32), new T.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.05, metalness: 0.7, emissive: 0x0b1a4a, emissiveIntensity: 0.4 }));
      cristal.position.set(0, alto * 0.48, fondo / 2 + 0.46); group.add(cristal);
      var brillo = new T.Mesh(new T.CircleGeometry(lr * 0.14, 16), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 }));
      brillo.position.set(-lr * 0.22, alto * 0.48 + lr * 0.22, fondo / 2 + 0.47); group.add(brillo);
      // Visor arriba, flash y botón disparador
      var visor = new T.Mesh(new T.BoxGeometry(ancho * 0.36, 0.5, fondo * 0.5), inflado);
      visor.position.set(0, alto + 0.25, 0); visor.castShadow = true; group.add(visor);
      var flash = new T.Mesh(new T.BoxGeometry(ancho * 0.16, 0.3, 0.1), new T.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 0.5 }));
      flash.position.set(-ancho * 0.3, alto * 0.82, fondo / 2 + 0.36); group.add(flash);
      var boton = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 0.18, 16), new T.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 }));
      boton.position.set(ancho * 0.3, alto + rr * 0.3 + 0.05, 0); group.add(boton);
    };
  }

  // Toro mecánico: colchón inflable redondo (rojo/amarillo), poste central y toro con cuernos
  var toro = window.ELEMENTS_CATALOG.find(function (c) { return c.type === 'mechanical_bull'; });
  if (toro) {
    toro.dibujar2D = function (svgEl, g, e, o) {
      var rx = o.pw / 2, ry = o.ph / 2, r = Math.min(rx, ry);
      // Borde exterior inflable (rojo)
      g.appendChild(svgEl('ellipse', {
        cx: o.px, cy: o.py, rx: rx, ry: ry,
        fill: o.color || '#dc2626',
        stroke: o.selected ? '#F65C7A' : '#facc15',
        'stroke-width': o.selected ? 2.5 : 1.5
      }));
      // Colchón interior (amarillo)
      g.appendChild(svgEl('ellipse', {
        cx: o.px, cy: o.py, rx: rx * 0.76, ry: ry * 0.76,
        fill: '#facc15', stroke: '#b91c1c', 'stroke-width': 1, opacity: 0.92, 'pointer-events': 'none'
      }));
      // Zona central del mecanismo
      g.appendChild(svgEl('circle', {
        cx: o.px, cy: o.py, r: r * 0.3,
        fill: '#991b1b', stroke: '#fef08a', 'stroke-width': 1, 'stroke-dasharray': '3 2', 'pointer-events': 'none'
      }));
      // Ícono de toro (arriba del centro para no chocar con la etiqueta)
      var ico = svgEl('text', {
        x: o.px, y: o.py - ry * 0.28,
        'text-anchor': 'middle', 'dominant-baseline': 'central',
        'font-size': Math.max(10, r * 0.42), 'pointer-events': 'none'
      });
      ico.textContent = '\uD83D\uDC02';
      g.appendChild(ico);
    };
    toro.construir3D = function (group, e) {
      var T = window.THREE;
      var w = e.w || 5, h = e.h || 5, r = Math.min(w, h) / 2;
      var rojoColor = (function () { try { return new T.Color(e.color || '#dc2626'); } catch (x) { return new T.Color(0xdc2626); } })();
      var rojoMat = new T.MeshStandardMaterial({ color: rojoColor, roughness: 0.5 });
      var amarilloMat = new T.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });
      var metalMat = new T.MeshStandardMaterial({ color: 0x27272a, metalness: 0.75, roughness: 0.35 });
      var aceroMat = new T.MeshStandardMaterial({ color: 0x52525b, metalness: 0.8, roughness: 0.3 });
      var cafeMat = new T.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.75 });
      var cafeOscMat = new T.MeshStandardMaterial({ color: 0x3b2212, roughness: 0.8 });
      var sillaMat = new T.MeshStandardMaterial({ color: 0x92400e, roughness: 0.6 });
      var cuernoMat = new T.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 });

      // Colchón inflable redondo: piso amarillo y pared perimetral roja
      var piso = new T.Mesh(new T.CylinderGeometry(r * 0.86, r * 0.9, 0.32, 32), amarilloMat);
      piso.position.y = 0.16;
      group.add(piso);
      var tuboR = Math.min(0.42, r * 0.18);
      var borde = new T.Mesh(new T.TorusGeometry(r * 0.84, tuboR, 14, 36), rojoMat);
      borde.rotation.x = Math.PI / 2;
      borde.position.y = tuboR + 0.04;
      group.add(borde);
      var aroCentro = new T.Mesh(new T.CylinderGeometry(r * 0.32, r * 0.34, 0.06, 24), rojoMat);
      aroCentro.position.y = 0.34;
      group.add(aroCentro);

      // Base y poste central del mecanismo
      var baseMec = new T.Mesh(new T.CylinderGeometry(0.42, 0.5, 0.24, 20), metalMat);
      baseMec.position.y = 0.44;
      group.add(baseMec);
      var poste = new T.Mesh(new T.CylinderGeometry(0.12, 0.16, 0.75, 16), aceroMat);
      poste.position.y = 0.88;
      group.add(poste);

      // Cuerpo del toro (café) montado sobre el poste central
      var bull = new T.Group();
      bull.position.y = 1.32;
      var torso = new T.Mesh(new T.CylinderGeometry(0.24, 0.27, 1.05, 14), cafeMat);
      torso.rotation.x = Math.PI / 2;
      bull.add(torso);
      var pecho = new T.Mesh(new T.SphereGeometry(0.27, 12, 10), cafeMat);
      pecho.position.set(0, 0.02, 0.48);
      bull.add(pecho);
      var grupa = new T.Mesh(new T.SphereGeometry(0.24, 12, 10), cafeMat);
      grupa.position.set(0, -0.01, -0.48);
      bull.add(grupa);
      // Montura y agarradera
      var montura = new T.Mesh(new T.BoxGeometry(0.42, 0.1, 0.42), sillaMat);
      montura.position.set(0, 0.24, 0.02);
      bull.add(montura);
      // Cuello y cabeza
      var cuello = new T.Mesh(new T.CylinderGeometry(0.18, 0.23, 0.34, 12), cafeMat);
      cuello.rotation.x = Math.PI / 3;
      cuello.position.set(0, 0.14, 0.66);
      bull.add(cuello);
      var cabeza = new T.Mesh(new T.BoxGeometry(0.32, 0.28, 0.38), cafeMat);
      cabeza.position.set(0, 0.22, 0.86);
      cabeza.rotation.x = 0.18;
      bull.add(cabeza);
      var hocico = new T.Mesh(new T.BoxGeometry(0.22, 0.16, 0.16), cafeOscMat);
      hocico.position.set(0, 0.15, 1.06);
      bull.add(hocico);
      // Cuernos
      [-1, 1].forEach(function (s) {
        var cuerno = new T.Mesh(new T.ConeGeometry(0.05, 0.38, 10), cuernoMat);
        cuerno.position.set(s * 0.26, 0.36, 0.84);
        cuerno.rotation.z = -s * 1.15;
        cuerno.rotation.x = 0.25;
        bull.add(cuerno);
      });
      // Patas cortas y cola
      [[-0.17, 0.32], [0.17, 0.32], [-0.16, -0.34], [0.16, -0.34]].forEach(function (p) {
        var pata = new T.Mesh(new T.CylinderGeometry(0.055, 0.045, 0.36, 8), cafeOscMat);
        pata.position.set(p[0], -0.26, p[1]);
        bull.add(pata);
      });
      var cola = new T.Mesh(new T.CylinderGeometry(0.025, 0.015, 0.38, 8), cafeOscMat);
      cola.position.set(0, -0.1, -0.68);
      cola.rotation.x = -0.5;
      bull.add(cola);

      group.add(bull);
      group.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    };
  }
})();

window.getCatalogEntry = function(type) {
  return window.ELEMENTS_CATALOG.find(function(e) { return e.type === type; }) || null;
};

// La cabina del DJ siempre mira a la pista más cercana (normal, LED o mármol) y, si el plano no tiene pista,
// al centro de las mesas de invitados; su pantalla queda detrás del DJ. true = hay que voltearla (2D y 3D).
window.cabinaDJVolteada = function(elem, elements) {
  var dist = function(e) { return Math.hypot(e.x - elem.x, e.y - elem.y); };
  var pistas = (elements || []).filter(function(e) { return /^dancefloor/.test(e.type); });
  var meta = null;
  if (pistas.length) meta = pistas.reduce(function(a, b) { return dist(b) < dist(a) ? b : a; });
  else {
    var mesas = (elements || []).filter(function(e) { return /^table_/.test(e.type) && !/^table_periquera/.test(e.type) && parseInt(e.chairs, 10) > 0; });
    if (!mesas.length) return false;
    meta = {
      x: mesas.reduce(function(s, e) { return s + e.x; }, 0) / mesas.length,
      y: mesas.reduce(function(s, e) { return s + e.y; }, 0) / mesas.length
    };
  }
  var th = (elem.rotation || 0) * Math.PI / 180;
  // Frente de la cabina en el plano (eje +z local): (-sen θ, cos θ)
  return (meta.x - elem.x) * -Math.sin(th) + (meta.y - elem.y) * Math.cos(th) < -0.01;
};

console.log('[elements-db] Loaded', window.ELEMENTS_CATALOG.length, 'element types across', Object.keys(window.ELEMENT_CATEGORIES).length, 'categories.');

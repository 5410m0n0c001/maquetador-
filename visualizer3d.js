/* 
   Universal Venue Floor Plan Builder — 3D Visualizer Engine
   Primavera Events Group — Three.js procedural renderer
*/

window.Visualizer3D = (function () {
  'use strict';

  // ─── Constants ───────────────────────────────────────────
  var SCALE = 15; // match Editor2D scale (pixels per meter)
  
  var COLORS = {
    floorIndoor: 0xe2e8f0,
    floorOutdoor: 0x021526, // Midnight Navy
    walls: 0x475569,
    tableCloth: 0xffffff,
    woodDark: 0x3e2723,
    woodLight: 0x8d6e63,
    grass: 0x166534,
    water: 0x0284c7,
    gold: 0xd4af37,
    metal: 0x94a3b8,
    ledOn: 0x8b5cf6,
    limo: 0x1f2937,
    pink: 0xf472b6,
    orange: 0xf97316,
    white: 0xffffff
  };

  // ─── Internal State ───────────────────────────────────────
  var _scene = null;
  var _camera = null;
  var _renderer = null;
  var _controls = null;
  var _camaraMovida = false; // true en cuanto el usuario orbita/acerca la cámara
  var _container = null;
  
  var _active3dElements = {}; // id -> THREE.Group
  var _currentElements = [];
  var _selectedId = null;
  var _animationFrameId = null;
  
  var _selectionRing = null;
  var _terrainMesh = null;
  var _gridHelper = null;
  var _terrain = { w: 50, h: 60 };
  var _getState = null;
  var _perimeterWalls = null;

  function _getLayerVisibility(category) {
    if (_getState) {
      var state = _getState();
      if (state && state.layers) {
        return state.layers[category] !== false;
      }
    }
    return true;
  }

  // Helper to convert hex string to number
  function parseColor(hex, type) {
    if (hex && hex.startsWith('#')) {
      return parseInt(hex.replace('#', '0x'));
    }
    if (type && window.getCatalogEntry) {
      var cat = window.getCatalogEntry(type);
      if (cat && cat.color) {
        return parseInt(cat.color.replace('#', '0x'));
      }
    }
    return 0xffffff;
  }

  // 🌸 COLOR MAP AND MATERIAL HELPERS FOR TABLEWARE & LINENS
  var _colorMap = {
    blanco: 0xffffff,
    marfil: 0xfffff0,
    negro: 0x18181b,
    caqui: 0xc3b091,
    azul_marino: 0x0f172a,
    arena: 0xe5e5e5,
    chocolate: 0x3b2314,
    dorado: 0xd4af37,
    palo_de_rosa: 0xd39e9e,
    rojo: 0xb91c1c,
    verde: 0x15803d,
    amarillo: 0xeab308,
    champagne: 0xf7e7ce,
    verde_olivo: 0x556b2f,
    azul_rey: 0x0f52ba,
    azul_cielo: 0x87ceeb,
    azul_turquesa: 0x30d5c8,
    rosa_baby: 0xffb7c5,
    rosa_blush: 0xde5d83,
    rosa_brillante: 0xff69b4,
    fuchsia: 0xff00ff,
    corrugado_ivory: 0xfffff4,
    corrugado_verde_olivo: 0x6b8e23,
    verde_bandera: 0x006400,
    verde_navidad: 0x0b6623,
    shedron: 0xa0522d,
    beige: 0xf5f5dc,
    durazno: 0xffcbd1,
    lila: 0xc8a2c8,
    morado: 0x800080,
    salmon: 0xfa8072,
    rosa_mexicano: 0xe4007f,
    hueso: 0xf5f5f5,
    transparente: 0xffffff,
    ambar: 0xffbf00,
    uva: 0x5d3fd3,
    azul: 0x2563eb,
    plateado: 0xc0c0c0,
    gold_rose: 0xb76e79,
    humo: 0x6b6b6b,
    plata: 0xc0c0c0,
    azul_plumbago: 0x8fa9c9,
    corrugado_azul_plumbago: 0x8fa9c9
  };

  function getHexColor(name, defaultHex) {
    if (!name) return defaultHex || 0xffffff;
    var key = name.toLowerCase();
    if (_colorMap[key] !== undefined) return _colorMap[key];
    if (key.indexOf('#') === 0) return parseInt(key.replace('#', '0x'));
    return defaultHex || 0xffffff;
  }

  var _materialsCache = {};

  function _getPlatoBaseMaterial(style) {
    if (!style || style === 'ninguno') return null;
    var cacheKey = 'base_' + style;
    if (_materialsCache[cacheKey]) return _materialsCache[cacheKey];

    var mat;
    if (style === 'cristal_aperlado') {
      mat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.1,
        metalness: 0.1,
        transmission: 0.8,
        transparent: true,
        opacity: 0.7
      });
    } else if (style === 'vintage' || style === 'romano') {
      mat = new THREE.MeshStandardMaterial({
        color: 0xeadbc8,
        roughness: 0.5,
        metalness: 0.1
      });
    } else if (style === 'concha_dorado' || style === 'plateado') {
      mat = new THREE.MeshStandardMaterial({
        color: (style === 'plateado') ? 0xd1d5db : 0xd4af37,
        metalness: 0.9,
        roughness: 0.2
      });
    } else if (style === 'chocolate') {
      mat = new THREE.MeshStandardMaterial({
        color: 0x3b2314,
        roughness: 0.6
      });
    } else if (style === 'hacienda') {
      // Plato base tejido tipo ratán, tono dorado natural
      mat = new THREE.MeshStandardMaterial({
        color: 0xc8a165,
        roughness: 0.8,
        metalness: 0.3
      });
    } else if (style === 'gotico') {
      mat = new THREE.MeshStandardMaterial({
        color: 0x1c1917,
        roughness: 0.4,
        metalness: 0.2
      });
    } else {
      mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.3
      });
    }
    _materialsCache[cacheKey] = mat;
    return mat;
  }

  function _getPlatoTrincheMaterial(style) {
    var cacheKey = 'trinche_' + style;
    if (_materialsCache[cacheKey]) return _materialsCache[cacheKey];

    var mat;
    if (style === 'negro') {
      mat = new THREE.MeshStandardMaterial({
        color: 0x18181b,
        roughness: 0.5
      });
    } else if (style === 'entremes_blanco') {
      mat = new THREE.MeshStandardMaterial({
        color: 0xfafafa,
        roughness: 0.4
      });
    } else {
      mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.3
      });
    }
    _materialsCache[cacheKey] = mat;
    return mat;
  }

  function _getCutleryMaterial(color) {
    var cacheKey = 'cutlery_' + color;
    if (_materialsCache[cacheKey]) return _materialsCache[cacheKey];

    var hex = getHexColor(color, 0xc0c0c0);
    var mat = new THREE.MeshStandardMaterial({
      color: hex,
      metalness: 0.9,
      roughness: 0.2
    });
    _materialsCache[cacheKey] = mat;
    return mat;
  }

  function _getGlasswareMaterial(style, color) {
    var cacheKey = 'glass_' + style + '_' + color;
    if (_materialsCache[cacheKey]) return _materialsCache[cacheKey];

    var hex = getHexColor(color, 0xffffff);
    var mat = new THREE.MeshPhysicalMaterial({
      color: hex,
      roughness: 0.1,
      metalness: 0.1,
      transmission: 0.9,
      opacity: 1.0,
      transparent: true,
      thickness: 0.02
    });
    _materialsCache[cacheKey] = mat;
    return mat;
  }

  function _getNapkinMaterial(color) {
    var cacheKey = 'napkin_' + color;
    if (_materialsCache[cacheKey]) return _materialsCache[cacheKey];

    var hex = getHexColor(color, 0xffffff);
    var mat = new THREE.MeshStandardMaterial({
      color: hex,
      roughness: 0.7
    });
    _materialsCache[cacheKey] = mat;
    return mat;
  }

  function _create3DGlassware(style, glassMat) {
    var gGroup = new THREE.Group();
    if (style === 'cubero') {
      var cup = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.12, 12), glassMat);
      cup.position.y = 0.06;
      cup.castShadow = true;
      gGroup.add(cup);
    } else if (style === 'old_fashion') {
      var cup = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.08, 12), glassMat);
      cup.position.y = 0.04;
      cup.castShadow = true;
      gGroup.add(cup);
    } else if (style === 'tequilero') {
      var cup = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.015, 0.05, 10), glassMat);
      cup.position.y = 0.025;
      cup.castShadow = true;
      gGroup.add(cup);
    } else if (style === 'flauta') {
      var base = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.004, 12), glassMat);
      base.position.y = 0.002;
      gGroup.add(base);
      var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.07, 8), glassMat);
      stem.position.y = 0.039;
      gGroup.add(stem);
      var bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.018, 0.08, 12), glassMat);
      bowl.position.y = 0.114;
      gGroup.add(bowl);
    } else if (style === 'martinera') {
      var base = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 12), glassMat);
      base.position.y = 0.002;
      gGroup.add(base);
      var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.08, 8), glassMat);
      stem.position.y = 0.044;
      gGroup.add(stem);
      var bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.003, 0.05, 12, 1, true), glassMat);
      bowl.position.y = 0.109;
      gGroup.add(bowl);
    } else if (style === 'romana') {
      var base = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 12), glassMat);
      base.position.y = 0.002;
      gGroup.add(base);
      var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.05, 8), glassMat);
      stem.position.y = 0.029;
      gGroup.add(stem);
      var bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.07, 12), glassMat);
      bowl.position.y = 0.089;
      gGroup.add(bowl);
    } else {
      var base = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.004, 12), glassMat);
      base.position.y = 0.002;
      gGroup.add(base);
      var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.06, 8), glassMat);
      stem.position.y = 0.034;
      gGroup.add(stem);
      var bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.02, 0.065, 12), glassMat);
      bowl.position.y = 0.096;
      gGroup.add(bowl);
    }
    return gGroup;
  }

  // Una sola copa por lugar. Con dos copas se reparten por mesa: config.copasReparto lugares llevan la copa 1
  // y el resto la copa 2, intercaladas (si no se indica, mitad y mitad).
  function _copaDelLugar(tableGroup, tw, config, mat1, mat2) {
    var u = tableGroup.userData;
    var k = u.asiento || 0;
    u.asiento = k + 1;
    var n = u.numAsientos || 1;
    var usa2 = false;
    if (mat2) {
      var r = parseInt(config.copasReparto, 10);
      var n1 = isNaN(r) ? Math.ceil(n / 2) : Math.max(0, Math.min(n, r));
      var n2 = n - n1;
      usa2 = Math.floor((k + 1) * n2 / n) > Math.floor(k * n2 / n);
    }
    var g = usa2 ? _create3DGlassware(config.cristal2, mat2) : _create3DGlassware(config.cristal, mat1);
    g.position.set(0.12, 0, -0.12);
    tw.add(g);
  }

  // Servilletas como vienen en el montaje: cada doblez con su color, encimadas en el plato
  function _colorServilleta(config, f) {
    return config['servilletaColor_' + f] ||
      (f === 'corazon' ? config.servilletaColorCorazon : f === 'corbata' ? config.servilletaColorCorbata : config.servilletaColorOtros) ||
      config.servilletaColor || 'blanco';
  }
  function _formaServilleta(f, mat) {
    var g = new THREE.Group(), m;
    if (f === 'cartera') {
      // Cartera: rectángulo plano con tres pliegues
      m = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.008, 0.16), mat);
      m.position.y = 0.004; g.add(m);
      [-0.03, 0, 0.03].forEach(function (z) {
        var p = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.004, 0.012), mat);
        p.position.set(0, 0.01, z); g.add(p);
      });
    } else if (f === 'corazon') {
      var s = new THREE.Shape();
      s.moveTo(0, -0.035);
      s.bezierCurveTo(0.06, 0.0, 0.035, 0.05, 0, 0.022);
      s.bezierCurveTo(-0.035, 0.05, -0.06, 0.0, 0, -0.035);
      m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }), mat);
      m.rotation.x = -Math.PI / 2; m.position.y = 0.002; g.add(m);
    } else if (f === 'conito') {
      m = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.13, 12), mat);
      m.position.y = 0.065; g.add(m);
    } else if (f === 'corbata') {
      // Corbata: franja que cruza el plato de lado a lado y se mete por debajo (solo se ve la banda)
      m = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.004, 0.06), mat);
      m.position.y = 0.002; g.add(m);
    } else if (f === 'monito') {
      // Moñito: dos alas y nudo al centro
      [-1, 1].forEach(function (sx) {
        var ala = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.055, 8), mat);
        ala.rotation.z = sx * Math.PI / 2; ala.position.set(sx * 0.028, 0.02, 0); g.add(ala);
      });
      var nudo = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), mat);
      nudo.position.y = 0.02; g.add(nudo);
    } else if (f === 'loto') {
      m = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.06, 6), mat); m.position.y = 0.03; g.add(m);
    } else if (f === 'abanico') {
      m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.015), mat); m.position.y = 0.03; g.add(m);
    } else if (f === 'piramide') {
      m = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.06, 4), mat); m.position.y = 0.03; g.add(m);
    } else if (f === 'capullo') {
      m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 8), mat); m.position.y = 0.025; g.add(m);
    } else if (f === 'vela') {
      m = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.14, 8), mat); m.position.y = 0.07; g.add(m);
    } else {
      m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.004, 0.07), mat); m.position.y = 0.002; g.add(m);
    }
    g.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
    return g;
  }
  // Una sola servilleta por lugar. Con dos dobleces se reparten como las copas (copasReparto o mitad y mitad):
  // el primer doblez va con la copa 1 y el segundo con la copa 2; nunca dos servilletas en el mismo lugar.
  function _servilletas3D(tableGroup, tw, config, y) {
    var folds = Array.isArray(config.servilletaDoblez) ? config.servilletaDoblez : (config.servilletaDoblez ? [config.servilletaDoblez] : []);
    if (!folds.length) { if (!config.servilletaColor) return; folds = ['plana']; }
    var f = folds[0];
    if (folds.length > 1) {
      var u = tableGroup.userData;
      var k = u.asiento || 0;
      var n = u.numAsientos || 1;
      if (folds.length === 2) {
        var r = parseInt(config.copasReparto, 10);
        var n1 = isNaN(r) ? Math.ceil(n / 2) : Math.max(0, Math.min(n, r));
        var n2 = n - n1;
        f = Math.floor((k + 1) * n2 / n) > Math.floor(k * n2 / n) ? folds[1] : folds[0];
      } else {
        f = folds[k % folds.length];
      }
    }
    var forma = _formaServilleta(f, _getNapkinMaterial(_colorServilleta(config, f)));
    forma.position.y = y;
    tw.add(forma);
  }

  // Arreglo floral de la mesa: bajo (alargado, sobre el centro) o alto (base metálica con esfera de flores)
  var _floral = null;
  function _materialesFloral() {
    if (_floral) return _floral;
    _floral = {
      hoja: new THREE.MeshStandardMaterial({ color: 0x3f6b3a, roughness: 0.85 }),
      hoja2: new THREE.MeshStandardMaterial({ color: 0x5b8a4f, roughness: 0.85 }),
      flores: [0xf6f1e3, 0xf6f1e3, 0x9ec9e8, 0x4a7fb5, 0xc7c9cf].map(function (c) {
        return new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: c === 0xc7c9cf ? 0.6 : 0 });
      }),
      metal: new THREE.MeshStandardMaterial({ color: 0xc7c9cf, metalness: 0.85, roughness: 0.25 }),
      gHoja: new THREE.SphereGeometry(0.075, 8, 6),
      gFlor: new THREE.SphereGeometry(0.03, 8, 6)
    };
    return _floral;
  }
  function _centroDeMesa3D(group, elem) {
    var c = elem.mesaConfig || {};
    var tipo = c.arregloFloralTipo;
    if (!tipo || tipo === 'ninguno' || elem.type.indexOf('table_') !== 0) return;
    if (/^(table_periquera|table_cake|table_gifts|table_candy|table_shots|table_buffet|table_umbrella)/.test(elem.type)) return;
    var M = _materialesFloral();
    var arr = new THREE.Group();
    var azar = function (i) { var x = Math.sin(i * 12.9898 + (elem.w || 1) * 78.233) * 43758.5453; return x - Math.floor(x); };
    var y = 0.78;
    if (tipo === 'alto') {
      var poste = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.06, 0.6, 10), M.metal);
      poste.position.y = y + 0.3; arr.add(poste);
      var plato = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.05, 14), M.metal);
      plato.position.y = y + 0.62; arr.add(plato);
      for (var a = 0; a < 18; a++) {
        var t = azar(a) * Math.PI * 2, p = azar(a + 40) * Math.PI / 2, r = 0.2;
        var esf = new THREE.Mesh(a % 3 ? M.gFlor : M.gHoja, a % 3 ? M.flores[a % M.flores.length] : M.hoja);
        esf.position.set(Math.cos(t) * Math.cos(p) * r, y + 0.72 + Math.sin(p) * r * 0.8, Math.sin(t) * Math.cos(p) * r);
        arr.add(esf);
      }
    } else {
      // Bajo y alargado a lo largo de la mesa
      var cat = window.getCatalogEntry ? window.getCatalogEntry(elem.type) : null;
      var redonda = (elem.shape || (cat && cat.shape)) === 'circle';
      var largo = redonda ? elem.w * 0.35 : Math.max(elem.w, elem.h) * 0.55;
      var n = Math.max(3, Math.min(12, Math.round(largo / 0.16)));
      for (var i = 0; i < n; i++) {
        var x = -largo / 2 + largo * (i + 0.5) / n;
        var hoja = new THREE.Mesh(M.gHoja, i % 2 ? M.hoja : M.hoja2);
        hoja.scale.set(1.3, 0.6, 1); hoja.position.set(x, y + 0.04, (azar(i) - 0.5) * 0.06); arr.add(hoja);
        for (var j = 0; j < 2; j++) {
          var flor = new THREE.Mesh(M.gFlor, M.flores[(i * 2 + j) % M.flores.length]);
          flor.position.set(x + (azar(i * 3 + j) - 0.5) * 0.12, y + 0.08 + azar(i + j) * 0.03, (azar(i * 5 + j) - 0.5) * 0.12);
          arr.add(flor);
        }
      }
      if (!redonda && elem.h > elem.w) arr.rotation.y = Math.PI / 2;
    }
    arr.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
    group.add(arr);
  }

  // Silla según el montaje de la mesa (cross back de madera con cruz, Tiffany, con funda…).
  // El respaldo queda hacia +z, igual que antes.
  // Paleta de la decoración del evento (para el back): la del brief o, si no hay, los colores del montaje
  // (caminos, servilletas y manteles de las mesas). Devuelve colores hex sin repetir.
  // Cabina Magazine (portada de revista): un "back" o un proveedor genérico cuyo nombre diga magazine/revista.
  function _esMagazine(elem) {
    return (elem.type === 'backdrop' || elem.type === 'vendor_generic') && /magazine|revista/i.test(elem.name || elem.label || '');
  }

  // Merch store: proveedor genérico cuyo nombre diga merch / tienda
  function _esMerch(elem) {
    return elem.type === 'vendor_generic' && /merch|tienda/i.test(elem.name || elem.label || '');
  }

  // Tiendita blanca: nichos en arco iluminados con repisas (playeras, gorras, souvenirs) en el fondo y los costados,
  // frente con ventanas de cuadrícula blanca y puerta al centro, lámparas negras de pared y piso de madera.
  // Sin techo para que se vea por dentro desde arriba. Frente = +z.
  function _buildMerchStore(group, elem, w, h) {
    var ALTO = 2.4, G = 0.08;
    var mesh = function (geo, mat, x, y, z) { var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; group.add(m); return m; };
    var blanco = new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.6 });
    var luzLed = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8ee, emissiveIntensity: 0.55, roughness: 0.4 });
    var negro = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.4, metalness: 0.4 });
    var vidrio = new THREE.MeshStandardMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.18, roughness: 0.05 });
    var colores = [0x111111, 0xf9a8d4, 0xc4b5fd, 0xfda4af, 0xffffff, 0x93c5fd, 0xfacc15];
    // Piso de madera
    mesh(new THREE.BoxGeometry(w, 0.03, h), new THREE.MeshStandardMaterial({ color: 0xc8a27a, roughness: 0.7 }), 0, 0.015, 0);
    // Nicho en arco (en coordenadas de una pared que mira a +z local de "pared"): fondo con luz, marco, 3 repisas y mercancía
    function nicho(pared, cx, ancho, k) {
      var alto = 1.75, base = 0.25, r = ancho / 2;
      var forma = new THREE.Shape();
      forma.moveTo(-r, 0); forma.lineTo(r, 0); forma.lineTo(r, alto - r); forma.absarc(0, alto - r, r, 0, Math.PI, false); forma.lineTo(-r, 0);
      var fondo = new THREE.Mesh(new THREE.ShapeGeometry(forma, 16), luzLed);
      fondo.position.set(cx, base, 0.002); pared.add(fondo);
      var arco = new THREE.Mesh(new THREE.TorusGeometry(r + 0.03, 0.03, 6, 20, Math.PI), blanco);
      arco.position.set(cx, base + alto - r, 0.03); pared.add(arco);
      [-1, 1].forEach(function (sx) { var lado = new THREE.Mesh(new THREE.BoxGeometry(0.06, alto - r, 0.06), blanco); lado.position.set(cx + sx * (r + 0.03), base + (alto - r) / 2, 0.03); pared.add(lado); });
      // Playera colgada arriba
      var playera = new THREE.Mesh(new THREE.BoxGeometry(ancho * 0.55, 0.42, 0.03), new THREE.MeshStandardMaterial({ color: colores[k % colores.length], roughness: 0.9 }));
      playera.position.set(cx, base + alto - r - 0.05, 0.06); pared.add(playera);
      var mangas = new THREE.Mesh(new THREE.BoxGeometry(ancho * 0.8, 0.12, 0.03), playera.material);
      mangas.position.set(cx, base + alto - r + 0.1, 0.06); pared.add(mangas);
      // Repisas con mercancía (gorras, vasos, souvenirs)
      [0.45, 0.85].forEach(function (ry, j) {
        var rep = new THREE.Mesh(new THREE.BoxGeometry(ancho - 0.02, 0.025, 0.22), blanco);
        rep.position.set(cx, base + ry, 0.11); pared.add(rep);
        for (var q = 0; q < 3; q++) {
          var obj = new THREE.Mesh(j ? new THREE.CylinderGeometry(0.03, 0.03, 0.1, 10) : new THREE.BoxGeometry(0.1, 0.06, 0.1),
            new THREE.MeshStandardMaterial({ color: colores[(k + q + j * 2) % colores.length], roughness: 0.6 }));
          obj.position.set(cx - ancho * 0.3 + q * ancho * 0.3, base + ry + (j ? 0.065 : 0.045), 0.11); pared.add(obj);
        }
      });
    }
    // Pared con nichos: un grupo orientado para que su cara interior mire al centro de la tienda
    function pared(largo, x, z, rotY, nNichos, k0) {
      var gp = new THREE.Group(); gp.position.set(x, 0, z); gp.rotation.y = rotY; group.add(gp);
      var muro = new THREE.Mesh(new THREE.BoxGeometry(largo, ALTO, G), blanco);
      muro.position.set(0, ALTO / 2, -G / 2); muro.castShadow = true; muro.receiveShadow = true; gp.add(muro);
      var paso = largo / nNichos;
      for (var n = 0; n < nNichos; n++) nicho(gp, -largo / 2 + paso * (n + 0.5), Math.min(0.6, paso * 0.7), k0 + n);
      // Lámparas negras de pared entre nichos
      for (var l = 1; l < nNichos; l++) {
        var lx = -largo / 2 + paso * l;
        var brazo = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.15, 6), negro); brazo.rotation.x = Math.PI / 2; brazo.position.set(lx, 2.15, 0.07); gp.add(brazo);
        var pantalla = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.09, 12, 1, true), negro); pantalla.position.set(lx, 2.12, 0.15); gp.add(pantalla);
        var foco = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe9b0, emissiveIntensity: 1 })); foco.position.set(lx, 2.08, 0.15); gp.add(foco);
      }
    }
    pared(w, 0, -h / 2 + G, 0, Math.max(2, Math.round(w / 0.85)), 0);            // fondo
    pared(h - G, -w / 2 + G, 0, Math.PI / 2, Math.max(1, Math.round(h / 1.0)), 3);  // costado izquierdo
    pared(h - G, w / 2 - G, 0, -Math.PI / 2, Math.max(1, Math.round(h / 1.0)), 5);  // costado derecho
    // Frente: ventanas con cuadrícula blanca a los lados y puerta abierta al centro
    var puerta = Math.min(0.9, w * 0.35), anchoV = (w - puerta) / 2, zF = h / 2 - G / 2;
    [-1, 1].forEach(function (sx) {
      var cxV = sx * (puerta / 2 + anchoV / 2);
      mesh(new THREE.BoxGeometry(anchoV, 0.5, G), blanco, cxV, 0.25, zF);                  // zoclo
      mesh(new THREE.BoxGeometry(anchoV, 0.15, G), blanco, cxV, ALTO - 0.075, zF);         // cabezal
      var vH = ALTO - 0.65, y0 = 0.5;
      var cristal = mesh(new THREE.BoxGeometry(anchoV, vH, 0.01), vidrio, cxV, y0 + vH / 2, zF); cristal.castShadow = false;
      var nCol = Math.max(3, Math.round(anchoV / 0.3)), nFil = Math.max(4, Math.round(vH / 0.3));
      for (var c = 0; c <= nCol; c++) mesh(new THREE.BoxGeometry(0.035, vH, 0.05), blanco, cxV - anchoV / 2 + c * anchoV / nCol, y0 + vH / 2, zF);
      for (var f = 0; f <= nFil; f++) mesh(new THREE.BoxGeometry(anchoV, 0.035, 0.05), blanco, cxV, y0 + f * vH / nFil, zF);
    });
    mesh(new THREE.BoxGeometry(puerta, 0.15, G), blanco, 0, ALTO - 0.075, zF);              // dintel de la puerta
    var luz = new THREE.PointLight(0xfff4e0, 0.5, 4); luz.position.set(0, 2.2, 0); group.add(luz);
  }

  // Cabina Magazine como la real: caja negra (≈2 × 2.3 m) con interior blanco iluminado y frente de acrílico
  // transparente con la portada impresa (VOGUE, encabezados, diamante y el venue abajo). Frente = +z.
  function _buildMagazineBooth(group, elem, w, h) {
    var ev = window.PEGEventos && window.PEGEventos.getEvent ? window.PEGEventos.getEvent() : null;
    var b = (ev && ev.data && ev.data.brief) || {};
    var venue = String(b.plano_base || b.venue_red || b.venue || '').toUpperCase();
    var AN = Math.min(w, 2.1), AL = 2.3, FO = Math.min(h, 1.0), M = 0.1;   // ancho, alto, fondo y grosor del marco
    var zC = h / 2 - FO / 2;                                               // la caja al frente de su área
    var mesh = function (geo, mat, x, y, z) { var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; group.add(m); return m; };
    var negro = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.45, metalness: 0.2 });
    var interior = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25, roughness: 0.7 });
    // Caja: marco frontal negro, costados, techo y piso negros por fuera; fondo y costados blancos por dentro
    mesh(new THREE.BoxGeometry(AN, M, FO), negro, 0, AL - M / 2, zC);                       // techo
    mesh(new THREE.BoxGeometry(AN, 0.06, FO), negro, 0, 0.03, zC);                          // piso
    [-1, 1].forEach(function (sx) {
      mesh(new THREE.BoxGeometry(M, AL, FO), negro, sx * (AN / 2 - M / 2), AL / 2, zC);      // costados
      mesh(new THREE.BoxGeometry(0.01, AL - M - 0.06, FO - 0.04), interior, sx * (AN / 2 - M - 0.006), 0.06 + (AL - M - 0.06) / 2, zC);
    });
    mesh(new THREE.BoxGeometry(AN, AL, 0.05), negro, 0, AL / 2, zC - FO / 2 + 0.025);         // espalda
    mesh(new THREE.BoxGeometry(AN - 2 * M, AL - M - 0.06, 0.01), interior, 0, 0.06 + (AL - M - 0.06) / 2, zC - FO / 2 + 0.056);
    // Tira LED en el techo interior
    mesh(new THREE.BoxGeometry(AN - 2 * M - 0.1, 0.02, 0.05), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.2 }), 0, AL - M - 0.02, zC + FO / 2 - 0.12);
    var luz = new THREE.PointLight(0xffffff, 0.6, 3); luz.position.set(0, AL - 0.3, zC); group.add(luz);
    // Acrílico frontal con la portada
    var aW = AN - 2 * M, aH = AL - M - 0.06;
    var CW = 700, CH = Math.round(CW * aH / aW);
    var cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
    var g = cv.getContext('2d');
    g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(0, 0, CW, CH);
    var serif = '"Didot", "Bodoni MT", "Times New Roman", Georgia, serif', sans = 'Arial, Helvetica, sans-serif';
    var txt = function (t, x, y, font, color, align) { g.font = font; g.fillStyle = color; g.textAlign = align || 'left'; g.fillText(t, x, y); };
    var L = CW * 0.06, R = CW * 0.94, U = CH / 100;
    txt('VOGUE', CW / 2, U * 12, '700 ' + Math.round(CW * 0.2) + 'px ' + serif, '#111', 'center');
    txt('EDICIÓN Especial', R, U * 17.5, '600 ' + Math.round(CW * 0.035) + 'px ' + serif, '#111', 'right');
    txt('EN EXCLUSIVA', L, U * 20, '600 ' + Math.round(CW * 0.032) + 'px ' + serif, '#111');
    g.fillRect(L, U * 21, CW * 0.3, 3);
    ['LA MEJOR', 'FIESTA', 'DEL AÑO'].forEach(function (t, i) { txt(t, L, U * (30 + i * 4.5), '600 ' + Math.round(CW * 0.04) + 'px ' + serif, '#111'); });
    txt('¡A CELEBRAR!', L, U * 49, '600 ' + Math.round(CW * 0.038) + 'px ' + serif, '#111');
    g.fillRect(L, U * 50, CW * 0.31, 3);
    txt('FOTOS DE UNA', L, U * 64, Math.round(CW * 0.035) + 'px ' + sans, '#111');
    txt('NOCHE', L, U * 71, Math.round(CW * 0.075) + 'px ' + sans, '#111');
    txt('INOLVIDABLE', L, U * 76, Math.round(CW * 0.035) + 'px ' + sans, '#111');
    txt('PRIMAVERA', R, U * 30, Math.round(CW * 0.036) + 'px ' + sans, '#111', 'right');
    txt('EVENTS GROUP', R, U * 34, Math.round(CW * 0.036) + 'px ' + sans, '#111', 'right');
    txt('LOS MEJORES', R, U * 47, '600 ' + Math.round(CW * 0.032) + 'px ' + serif, '#6b2a7a', 'right');
    txt('OUTFITS', R, U * 51, '600 ' + Math.round(CW * 0.032) + 'px ' + serif, '#6b2a7a', 'right');
    ['UNA NOCHE.', 'UNA HISTORIA.', 'INOLVIDABLE.'].forEach(function (t, i) { txt(t, R, U * (65 + i * 4.5), '600 ' + Math.round(CW * 0.036) + 'px ' + serif, '#6b2a7a', 'right'); });
    // Diamante
    var dx = CW / 2, dy = U * 86, ds = CW * 0.045;
    g.strokeStyle = '#111'; g.lineWidth = 3; g.beginPath();
    g.moveTo(dx - ds, dy); g.lineTo(dx - ds * 0.6, dy - ds * 0.6); g.lineTo(dx + ds * 0.6, dy - ds * 0.6); g.lineTo(dx + ds, dy); g.lineTo(dx, dy + ds); g.closePath();
    g.moveTo(dx - ds, dy); g.lineTo(dx + ds, dy); g.stroke();
    if (venue) {
      var tv = Math.round(CW * 0.034); g.font = tv + 'px ' + sans;
      while (g.measureText(venue).width > CW * 0.9 && tv > 12) { tv -= 2; g.font = tv + 'px ' + sans; }
      txt(venue, CW / 2, U * 96, tv + 'px ' + sans, '#111', 'center');
    }
    var tex = new THREE.CanvasTexture(cv);
    var acrilico = new THREE.Mesh(new THREE.PlaneGeometry(aW, aH), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.1, metalness: 0.1 }));
    acrilico.position.set(0, 0.06 + aH / 2, zC + FO / 2 - 0.03); group.add(acrilico);
    // Marco negro al frente alrededor del acrílico
    mesh(new THREE.BoxGeometry(AN, M, 0.06), negro, 0, AL - M / 2, zC + FO / 2 - 0.03);
    mesh(new THREE.BoxGeometry(AN, 0.06, 0.06), negro, 0, 0.03, zC + FO / 2 - 0.03);
  }

  function _paletaDecoracion() {
    var HEX = { rojo: '#b91c1c', negro: '#111111', blanco: '#ffffff', dorado: '#c9a96e', plata: '#c0c0c0', plateado: '#c0c0c0',
      champagne: '#e8d8b8', beige: '#e7d8c0', arena: '#d6c3a3', rosa: '#f9a8d4', palo_de_rosa: '#d8a7a7', fucsia: '#db2777', fuchsia: '#db2777',
      azul: '#1d4ed8', azul_rey: '#1d4ed8', azul_marino: '#1e3a8a', azul_cielo: '#7dd3fc', turquesa: '#14b8a6', azul_turquesa: '#14b8a6',
      verde: '#15803d', verde_olivo: '#6b7a2f', morado: '#7c3aed', lila: '#c4b5fd', amarillo: '#facc15', naranja: '#f97316',
      durazno: '#fdba74', vino: '#7f1d1d', chocolate: '#5c3a21', caqui: '#a8956b', marfil: '#f3ead8', ivory: '#f3ead8' };
    var nombres = [];
    var ev = window.PEGEventos && window.PEGEventos.getEvent ? window.PEGEventos.getEvent() : null;
    var b = (ev && ev.data && ev.data.brief) || {};
    var txt = String([].concat(b.paleta || [], b.paletas || [], b.colores || []).join(' ')).toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/palo de rosa/g, 'palo_de_rosa').replace(/azul (rey|marino|cielo|turquesa)/g, 'azul_$1');
    txt.split(/[^a-z_]+/).forEach(function (w) { if (HEX[w]) nombres.push(w); });
    if (!nombres.length && _getState) {
      (_getState().elements || []).forEach(function (e) {
        var c = e.mesaConfig;
        if (!c || !/^table_/.test(e.type)) return;
        [c.caminoColor, c.servilletaColorCorazon, c.servilletaColorCorbata, c.servilletaColorOtros, c.mantelColor].forEach(function (x) {
          x = String(x || '').toLowerCase();
          if (HEX[x]) nombres.push(x);
        });
      });
    }
    var vistos = {};
    return nombres.filter(function (n) { if (vistos[HEX[n]]) return false; vistos[HEX[n]] = 1; return true; }).map(function (n) { return HEX[n]; }).slice(0, 4);
  }

  function _silla3D(cfg, inv) {
    cfg = cfg || {}; inv = inv || {};
    var g = new THREE.Group();
    var tipo = cfg.tipoSilla;
    var funda = cfg.sillaFunda && cfg.sillaFunda !== 'ninguna' ? cfg.sillaFunda : null;
    var box = function (w, h, d, mat, x, y, z) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
    if (funda) {
      // Funda completa: silla forrada hasta el piso
      var tonos = { arena: 0xd8c3a5, blanco: 0xf5f5f0, marfil: 0xf3ead8, ivory: 0xf3ead8, negro: 0x222222, dorado: 0xc9a96e, plata: 0xc7c9cf };
      var tela = new THREE.MeshStandardMaterial({ color: tonos[String(funda).toLowerCase()] || 0xd8c3a5, roughness: 0.9 });
      box(0.42, 0.46, 0.42, tela, 0, 0.23, 0);
      box(0.42, 0.5, 0.08, tela, 0, 0.71, 0.17);
      return g;
    }
    if (tipo === 'crossback') {
      var tono = /nogal/i.test(inv.silla || '') ? 0x5c3a21 : 0xb07a3b;
      var madera = new THREE.MeshStandardMaterial({ color: tono, roughness: 0.75 });
      var cojin = new THREE.MeshStandardMaterial({ color: 0xefe6d6, roughness: 0.95 });
      [-0.17, 0.17].forEach(function (x) {
        box(0.035, 0.44, 0.035, madera, x, 0.22, -0.17);   // patas delanteras
        box(0.035, 0.92, 0.035, madera, x, 0.46, 0.17);    // patas traseras (forman el respaldo)
      });
      box(0.4, 0.035, 0.4, madera, 0, 0.44, 0);            // asiento
      box(0.36, 0.035, 0.36, cojin, 0, 0.475, -0.01);      // cojín
      box(0.36, 0.05, 0.03, madera, 0, 0.87, 0.17);        // travesaño de arriba
      // Las dos tablas en cruz del respaldo
      var dx = 0.32, dy = 0.36, largo = Math.sqrt(dx * dx + dy * dy), ang = Math.atan2(dx, dy);
      [-1, 1].forEach(function (s) {
        var tabla = box(0.035, largo, 0.02, madera, 0, 0.665, 0.17);
        tabla.rotation.z = s * ang;
      });
      return g;
    }
    if (tipo === 'princesa') {
      // Sillón de princesa: capitoné rosa, respaldo alto redondeado y brazos
      var tapiz = new THREE.MeshStandardMaterial({ color: 0xf4a7c0, roughness: 0.85 });
      var marco = new THREE.MeshStandardMaterial({ color: 0xf8f4ee, roughness: 0.4 });
      box(0.62, 0.42, 0.56, marco, 0, 0.21, 0);           // base
      box(0.56, 0.1, 0.5, tapiz, 0, 0.47, -0.02);         // asiento
      box(0.62, 0.8, 0.1, tapiz, 0, 0.82, 0.24);          // respaldo
      var copete = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.1, 24, 1, false, -Math.PI / 2, Math.PI), tapiz);
      copete.rotation.x = Math.PI / 2; copete.position.set(0, 1.22, 0.24); copete.castShadow = true; g.add(copete);
      [-0.29, 0.29].forEach(function (x) { box(0.08, 0.22, 0.5, tapiz, x, 0.6, 0); }); // brazos
      return g;
    }
    if (tipo === 'tiffany') {
      var blanco = new THREE.MeshStandardMaterial({ color: 0xf8f8f4, roughness: 0.4 });
      [-0.16, 0.16].forEach(function (x) {
        box(0.025, 0.44, 0.025, blanco, x, 0.22, -0.16);
        box(0.025, 0.92, 0.025, blanco, x, 0.46, 0.16);
      });
      box(0.38, 0.035, 0.38, blanco, 0, 0.44, 0);
      box(0.34, 0.035, 0.34, new THREE.MeshStandardMaterial({ color: 0xf3ead8, roughness: 0.95 }), 0, 0.475, 0);
      box(0.34, 0.04, 0.025, blanco, 0, 0.88, 0.16);
      [-0.09, -0.03, 0.03, 0.09].forEach(function (x) { box(0.015, 0.4, 0.015, blanco, x, 0.68, 0.16); }); // barrotes
      return g;
    }
    // Silla genérica (como antes)
    var seatMat = new THREE.MeshStandardMaterial({ color: COLORS.chairSeat, roughness: 0.6 });
    var woodMat = new THREE.MeshStandardMaterial({ color: COLORS.chairWood, roughness: 0.8 });
    box(0.36, 0.08, 0.36, seatMat, 0, 0.42, 0);
    box(0.36, 0.42, 0.06, woodMat, 0, 0.63, 0.15);
    [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]].forEach(function (o) {
      var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 8), woodMat);
      leg.position.set(o[0], 0.2, o[1]); leg.castShadow = true; g.add(leg);
    });
    return g;
  }

  function _addTablewareRadial(group, tableRadius, numSeats, config) {
    if (numSeats <= 0) return;

    var baseMat = _getPlatoBaseMaterial(config.platoBase);
    var trincheMat = _getPlatoTrincheMaterial(config.platoTrinche);
    var cutleryMat = _getCutleryMaterial(config.cubiertos);
    var glassMat = _getGlasswareMaterial(config.cristal, config.copasColor);
    var glassMat2 = (config.cristal2 && config.cristal2 !== 'ninguno')
      ? _getGlasswareMaterial(config.cristal2, config.copasColor2 || 'transparente')
      : null;

    var plateRadius = tableRadius - 0.12;
    var tableSurfaceY = 0.775;

    for (var i = 0; i < numSeats; i++) {
      var angle = (i * 2 * Math.PI) / numSeats;
      var px = Math.sin(angle) * plateRadius;
      var pz = Math.cos(angle) * plateRadius;

      var tablewareGroup = new THREE.Group();
      tablewareGroup.position.set(px, tableSurfaceY, pz);
      tablewareGroup.rotation.y = angle;

      var currentY = 0.003;
      if (config.platoBase && config.platoBase !== 'ninguno') {
        var baseGeom = new THREE.CylinderGeometry(0.14, 0.14, 0.006, 16);
        var baseMesh = new THREE.Mesh(baseGeom, baseMat);
        baseMesh.position.y = currentY;
        baseMesh.castShadow = true;
        tablewareGroup.add(baseMesh);
        currentY += 0.006;
      }

      if (config.platoTrinche && config.platoTrinche !== 'ninguno') {
        var trincheGeom = (config.platoTrinche === 'cuadrado_blanco')
          ? new THREE.BoxGeometry(0.2, 0.006, 0.2)
          : new THREE.CylinderGeometry(0.1, 0.1, 0.006, 16);
        var trincheMesh = new THREE.Mesh(trincheGeom, trincheMat);
        trincheMesh.position.y = currentY;
        trincheMesh.castShadow = true;
        tablewareGroup.add(trincheMesh);
        currentY += 0.006;
      }

      _servilletas3D(group, tablewareGroup, config, currentY);

      var forkGeom = new THREE.BoxGeometry(0.012, 0.003, 0.14);
      var fork = new THREE.Mesh(forkGeom, cutleryMat);
      fork.position.set(-0.13, 0.0015, 0);
      fork.castShadow = true;
      tablewareGroup.add(fork);

      var knifeGeom = new THREE.BoxGeometry(0.01, 0.003, 0.14);
      var knife = new THREE.Mesh(knifeGeom, cutleryMat);
      knife.position.set(0.13, 0.0015, 0);
      knife.castShadow = true;
      tablewareGroup.add(knife);

      _copaDelLugar(group, tablewareGroup, config, glassMat, glassMat2);

      group.add(tablewareGroup);
    }
  }

  function _addTablewareLine(group, offsetZ, totalWidth, numSeats, config, plateRotY) {
    if (numSeats <= 0) return;

    var baseMat = _getPlatoBaseMaterial(config.platoBase);
    var trincheMat = _getPlatoTrincheMaterial(config.platoTrinche);
    var cutleryMat = _getCutleryMaterial(config.cubiertos);
    var glassMat = _getGlasswareMaterial(config.cristal, config.copasColor);
    var glassMat2 = (config.cristal2 && config.cristal2 !== 'ninguno')
      ? _getGlasswareMaterial(config.cristal2, config.copasColor2 || 'transparente')
      : null;

    var tableSurfaceY = 0.775;
    var step = totalWidth / numSeats;

    for (var i = 0; i < numSeats; i++) {
      var cx = -totalWidth/2 + step * (i + 0.5);

      var tablewareGroup = new THREE.Group();
      tablewareGroup.position.set(cx, tableSurfaceY, offsetZ);
      tablewareGroup.rotation.y = plateRotY;

      var currentY = 0.003;
      if (config.platoBase && config.platoBase !== 'ninguno') {
        var baseGeom = new THREE.CylinderGeometry(0.14, 0.14, 0.006, 16);
        var baseMesh = new THREE.Mesh(baseGeom, baseMat);
        baseMesh.position.y = currentY;
        baseMesh.castShadow = true;
        tablewareGroup.add(baseMesh);
        currentY += 0.006;
      }

      if (config.platoTrinche && config.platoTrinche !== 'ninguno') {
        var trincheGeom = (config.platoTrinche === 'cuadrado_blanco')
          ? new THREE.BoxGeometry(0.2, 0.006, 0.2)
          : new THREE.CylinderGeometry(0.1, 0.1, 0.006, 16);
        var trincheMesh = new THREE.Mesh(trincheGeom, trincheMat);
        trincheMesh.position.y = currentY;
        trincheMesh.castShadow = true;
        tablewareGroup.add(trincheMesh);
        currentY += 0.006;
      }

      _servilletas3D(group, tablewareGroup, config, currentY);

      var forkGeom = new THREE.BoxGeometry(0.012, 0.003, 0.14);
      var fork = new THREE.Mesh(forkGeom, cutleryMat);
      fork.position.set(-0.13, 0.0015, 0);
      fork.castShadow = true;
      tablewareGroup.add(fork);

      var knifeGeom = new THREE.BoxGeometry(0.01, 0.003, 0.14);
      var knife = new THREE.Mesh(knifeGeom, cutleryMat);
      knife.position.set(0.13, 0.0015, 0);
      knife.castShadow = true;
      tablewareGroup.add(knife);

      _copaDelLugar(group, tablewareGroup, config, glassMat, glassMat2);

      group.add(tablewareGroup);
    }
  }

  function _addChairsLineZ(group, offsetX, totalHeight, numChairs, tableHeight, chairRotY) {
    if (numChairs <= 0) return;

    var step = totalHeight / numChairs;
    for (var i = 0; i < numChairs; i++) {
      var cz = -totalHeight/2 + step * (i + 0.5);

      var cg = new THREE.Group();
      cg.position.set(offsetX, 0, cz);
      cg.rotation.y = chairRotY;

      cg.add(_silla3D(group.userData.mesaConfig, group.userData.inventario));

      group.add(cg);
    }
  }

  function _addTablewareLineZ(group, offsetX, totalHeight, numSeats, config, plateRotY) {
    if (numSeats <= 0) return;

    var baseMat = _getPlatoBaseMaterial(config.platoBase);
    var trincheMat = _getPlatoTrincheMaterial(config.platoTrinche);
    var cutleryMat = _getCutleryMaterial(config.cubiertos);
    var glassMat = _getGlasswareMaterial(config.cristal, config.copasColor);
    var glassMat2 = (config.cristal2 && config.cristal2 !== 'ninguno')
      ? _getGlasswareMaterial(config.cristal2, config.copasColor2 || 'transparente')
      : null;

    var tableSurfaceY = 0.775;
    var step = totalHeight / numSeats;

    for (var i = 0; i < numSeats; i++) {
      var cz = -totalHeight/2 + step * (i + 0.5);

      var tablewareGroup = new THREE.Group();
      tablewareGroup.position.set(offsetX, tableSurfaceY, cz);
      tablewareGroup.rotation.y = plateRotY;

      var currentY = 0.003;
      if (config.platoBase && config.platoBase !== 'ninguno') {
        var baseGeom = new THREE.CylinderGeometry(0.14, 0.14, 0.006, 16);
        var baseMesh = new THREE.Mesh(baseGeom, baseMat);
        baseMesh.position.y = currentY;
        baseMesh.castShadow = true;
        tablewareGroup.add(baseMesh);
        currentY += 0.006;
      }

      if (config.platoTrinche && config.platoTrinche !== 'ninguno') {
        var trincheGeom = (config.platoTrinche === 'cuadrado_blanco')
          ? new THREE.BoxGeometry(0.2, 0.006, 0.2)
          : new THREE.CylinderGeometry(0.1, 0.1, 0.006, 16);
        var trincheMesh = new THREE.Mesh(trincheGeom, trincheMat);
        trincheMesh.position.y = currentY;
        trincheMesh.castShadow = true;
        tablewareGroup.add(trincheMesh);
        currentY += 0.006;
      }

      _servilletas3D(group, tablewareGroup, config, currentY);

      var forkGeom = new THREE.BoxGeometry(0.012, 0.003, 0.14);
      var fork = new THREE.Mesh(forkGeom, cutleryMat);
      fork.position.set(-0.13, 0.0015, 0);
      fork.castShadow = true;
      tablewareGroup.add(fork);

      var knifeGeom = new THREE.BoxGeometry(0.01, 0.003, 0.14);
      var knife = new THREE.Mesh(knifeGeom, cutleryMat);
      knife.position.set(0.13, 0.0015, 0);
      knife.castShadow = true;
      tablewareGroup.add(knife);

      _copaDelLugar(group, tablewareGroup, config, glassMat, glassMat2);

      group.add(tablewareGroup);
    }
  }

  // ─── Init Three.js ────────────────────────────────────────
  function init(containerElement, initialElements, getState) {
    _container = containerElement;
    _getState = getState;
    _currentElements = (typeof initialElements === 'function') ? initialElements() : (initialElements || []);
    
    var state = getState ? getState() : {};
    _terrain = state.terrain || { w: 50, h: 60 };

    _container.innerHTML = '';

    // 1. Scene
    _scene = new THREE.Scene();
    _scene.background = new THREE.Color(0x141214); // Negro gala PEG
    _scene.fog = new THREE.FogExp2(0x141214, 0.015);

    // 2. Camera — defensive: guarantee non-zero dimensions
    var cw = _container.clientWidth || _container.parentElement.clientWidth || window.innerWidth;
    var ch = _container.clientHeight || _container.parentElement.clientHeight || window.innerHeight;
    console.log('[Visualizer3D] Init container size:', cw, 'x', ch);
    var aspect = cw / (ch || 1);
    _camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 1000);
    _camera.position.copy(_fitCameraPosition());

    // 3. Renderer
    // Celular: menos resolución, sin suavizado de bordes y sombras más ligeras para que gire fluido
    var movil = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || window.innerWidth < 768;
    _renderer = new THREE.WebGLRenderer({ antialias: !movil, alpha: false, powerPreference: 'high-performance' });
    _renderer.setSize(cw, ch);
    // Resolución máxima 1.5×: en celulares (2× y 3×) y en pantalla completa dibujar más pixeles lo vuelve lento sin verse mejor
    _renderer.setPixelRatio(Math.min(window.devicePixelRatio, movil ? 1 : 1.5));
    _renderer.shadowMap.enabled = !movil; // en celular sin sombras: el 3D gira fluido y no se traba
    // Las sombras solo se recalculan cuando cambia el plano o la luz, no al mover la cámara
    _renderer.shadowMap.autoUpdate = false;
    _renderer.shadowMap.needsUpdate = true;
    _renderer.shadowMap.type = movil ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    _renderer.toneMapping = THREE.ACESFilmicToneMapping;
    _renderer.toneMappingExposure = 1.0;
    _container.appendChild(_renderer.domElement);

    // 4. Orbit Controls
    _controls = new THREE.OrbitControls(_camera, _renderer.domElement);
    _controls.enableDamping = true;
    _controls.dampingFactor = 0.05;
    _controls.screenSpacePanning = false;
    _controls.minDistance = 5;
    _controls.maxDistance = Math.max(Math.max(_terrain.w, _terrain.h) * 2.5, _camera.position.distanceTo(new THREE.Vector3(_terrain.w / 2, 0, _terrain.h / 2)) * 1.5);
    _controls.maxPolarAngle = Math.PI / 2 - 0.05; // don't go below ground
    _controls.target.set(_terrain.w / 2, 0, _terrain.h / 2);
    _controls.update();
    // Si el usuario mueve la cámara, ya no se reencuadra sola al cambiar el tamaño del lienzo
    _controls.addEventListener('start', function () { _camaraMovida = true; });
    _controls.addEventListener('change', function () { _redibujar(false); });

    // 5. Lighting
    _setupLighting();

    // 6. Base Ground Sized to Terrain
    _buildTerrainFloor();

    // 7. Selection Ring
    _buildSelectionRing();

    // 8. Render Elements
    syncWithData(_currentElements);

    // 9. Start Loop
    _animate();

    window.addEventListener('resize', _onResize);
    // El lienzo también cambia de tamaño sin que cambie la ventana (paneles del modo planner, inspector)
    if (window.ResizeObserver) new ResizeObserver(function () { _onResize(); }).observe(_container);

    // Tocar/clic sin arrastrar sobre un elemento → avisa a la app (p. ej. lista de invitados de la mesa)
    var _toque = null;
    _renderer.domElement.addEventListener('pointerdown', function (e) { _toque = { x: e.clientX, y: e.clientY }; });
    _renderer.domElement.addEventListener('pointerup', function (e) {
      if (!_toque) return;
      var movido = Math.abs(e.clientX - _toque.x) + Math.abs(e.clientY - _toque.y);
      _toque = null;
      // Con el dedo siempre hay un poco de movimiento: en táctil se tolera más antes de tomarlo como giro de cámara
      if (movido > (e.pointerType === 'touch' ? 22 : 8)) return;
      var id = _elementoEnPantalla(e.clientX, e.clientY);
      var el = id && _currentElements.find(function (x) { return x.id === id; });
      if (el && (el.mesaConfig || el.type === 'dj_booth')) {
        window.dispatchEvent(new CustomEvent('plano:tocar', { detail: { id: id } }));
        return;
      }
      // No cayó justo sobre una mesa (en el celular se ven chicas): se busca la mesa más cercana al punto tocado
      var p = _puntoEnPiso(e.clientX, e.clientY);
      if (!p) return;
      // Tolerancia según el acercamiento: ~40 px de pantalla con el dedo (~15 px con mouse) convertidos a metros
      var px = e.pointerType === 'touch' ? 40 : 15;
      var p2 = _puntoEnPiso(e.clientX + px, e.clientY);
      var tol = Math.max(e.pointerType === 'touch' ? 1.5 : 0.8, p2 ? Math.min(6, p.distanceTo(p2)) : 0);
      window.dispatchEvent(new CustomEvent('plano:tocar', { detail: { x: p.x, y: p.z, tolerancia: tol, id3d: id || null } }));
    });
    console.log('[Visualizer3D] Initialized.');
  }

  function destroy() {
    if (_animationFrameId) {
      cancelAnimationFrame(_animationFrameId);
    }
    window.removeEventListener('resize', _onResize);
    if (_renderer) {
      _renderer.dispose();
    }
    _scene = null;
    _camera = null;
    _renderer = null;
    _controls = null;
    _active3dElements = {};
    console.log('[Visualizer3D] Destroyed.');
  }

  // Id del elemento que está bajo un punto de la pantalla (o null)
  // Punto del plano (en metros) bajo un punto de la pantalla, a la altura de las mesas
  function _puntoEnPiso(cx, cy) {
    if (!_renderer || !_camera) return null;
    var r = _renderer.domElement.getBoundingClientRect();
    var ndc = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    var ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, _camera);
    var p = new THREE.Vector3();
    return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.75), p) ? p : null;
  }

  function _elementoEnPantalla(cx, cy) {
    if (!_renderer || !_camera) return null;
    var r = _renderer.domElement.getBoundingClientRect();
    var ndc = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    var ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, _camera);
    var ids = Object.keys(_active3dElements);
    var grupos = ids.map(function (k) { return _active3dElements[k]; });
    var hits = ray.intersectObjects(grupos, true);
    var primero = null;
    for (var i = 0; i < hits.length; i++) {
      var o = hits[i].object;
      while (o && grupos.indexOf(o) === -1) o = o.parent;
      if (!o) continue;
      var id = ids[grupos.indexOf(o)];
      var el = _currentElements.find(function (x) { return x.id === id; });
      if (!el || el.type === 'terrain') continue; // el terreno no cuenta
      if (el.mesaConfig || el.type === 'dj_booth') return id; // una mesa (o la cabina del DJ) gana aunque haya un área debajo
      if (!primero) primero = id;
    }
    return primero;
  }

  // Dibujar solo cuando algo cambia (cámara, plano, luz o selección); quieto no gasta procesador
  var _sucio = true;
  function _redibujar(sombras) {
    _sucio = true;
    if (sombras && _renderer) _renderer.shadowMap.needsUpdate = true;
  }

  function _onResize() {
    _redibujar(false);
    if (!_container || !_camera || !_renderer) return;
    var width = _container.clientWidth || _container.parentElement.clientWidth || window.innerWidth;
    var height = _container.clientHeight || _container.parentElement.clientHeight || window.innerHeight;
    if (width === 0 || height === 0) return;
    _camera.aspect = width / height;
    _camera.updateProjectionMatrix();
    _renderer.setSize(width, height);
    // Mientras nadie haya movido la cámara, mantener el terreno completo y centrado
    // (p. ej. al abrir/cerrar los paneles del modo planner el lienzo cambia de ancho)
    if (!_camaraMovida && _controls) {
      _controls.target.set(_terrain.w / 2, 0, _terrain.h / 2);
      _camera.position.copy(_fitCameraPosition());
      _controls.update();
    }
  }

  // Posición de cámara que deja ver todo el terreno según el campo de visión y el ancho del lienzo
  function _fitCameraPosition() {
    var radius = 0.5 * Math.max(_terrain.w, _terrain.h) * 1.15;
    var vFov = _camera.fov * Math.PI / 180;
    var hFov = 2 * Math.atan(Math.tan(vFov / 2) * _camera.aspect);
    var dist = radius / Math.sin(Math.min(vFov, hFov) / 2);
    var dir = new THREE.Vector3(0, 0.8, 0.6).normalize(); // vista elevada desde el frente
    // La niebla se ajusta a la distancia para que un terreno grande no quede cubierto
    if (_scene && _scene.fog) _scene.fog.density = 0.45 / dist;
    return new THREE.Vector3(_terrain.w / 2, 0, _terrain.h / 2).add(dir.multiplyScalar(dist));
  }

  function resetCamera() {
    if (!_camera || !_controls) return;
    _camaraMovida = false;
    var startPos = _camera.position.clone();
    var startTarget = _controls.target.clone();
    var endPos = _fitCameraPosition();
    var endTarget = new THREE.Vector3(_terrain.w / 2, 0, _terrain.h / 2);
    
    var t = 0;
    function lerp() {
      t += 0.05;
      if (t <= 1) {
        _camera.position.lerpVectors(startPos, endPos, t);
        _controls.target.lerpVectors(startTarget, endTarget, t);
        _controls.update();
        requestAnimationFrame(lerp);
      } else {
        _camera.position.copy(endPos);
        _controls.target.copy(endTarget);
        _controls.update();
      }
    }
    lerp();
  }

  // Lleva la cámara a una zona (en metros) del plano: vistas como "Salón" o "Cóctel"
  function enfocar(x, y, w, h) {
    if (!_camera || !_controls) return;
    _camaraMovida = true; // que un cambio de tamaño no la regrese al terreno completo
    var radius = 0.5 * Math.max(w, h) * 1.2;
    var vFov = _camera.fov * Math.PI / 180;
    var hFov = 2 * Math.atan(Math.tan(vFov / 2) * _camera.aspect);
    var dist = radius / Math.sin(Math.min(vFov, hFov) / 2);
    var endTarget = new THREE.Vector3(x, 0, y);
    var endPos = endTarget.clone().add(new THREE.Vector3(0, 0.75, 0.66).normalize().multiplyScalar(dist));
    var startPos = _camera.position.clone(), startTarget = _controls.target.clone(), t = 0;
    (function paso() {
      t += 0.06;
      var k = Math.min(1, t);
      _camera.position.lerpVectors(startPos, endPos, k);
      _controls.target.lerpVectors(startTarget, endTarget, k);
      _controls.update();
      if (k < 1) requestAnimationFrame(paso);
    })();
  }

  var _ambientLight = null;
  var _sunLight = null;
  var _partyLight1 = null;
  var _partyLight2 = null;
  var _currentLightingMode = 'day';
  var _brightnessFactor = 1.0;

  function _updateLightIntensities() {
    if (!_ambientLight || !_sunLight || !_partyLight1 || !_partyLight2) return;
    
    var baseAmbient = 0.35;
    var baseSun = 0.75;
    var baseParty1 = 0.4;
    var baseParty2 = 0.4;

    if (_currentLightingMode === 'day') {
      _ambientLight.color.setHex(0xffffff);
      baseAmbient = 0.6;
      _sunLight.color.setHex(0xfff4e0);
      baseSun = 0.75;
      baseParty1 = 0;
      baseParty2 = 0;
    } else if (_currentLightingMode === 'night') {
      _ambientLight.color.setHex(0x1e1e38);
      baseAmbient = 0.15;
      baseSun = 0.05;
      _partyLight1.color.setHex(0x3b82f6);
      baseParty1 = 0.8;
      _partyLight2.color.setHex(0xec4899);
      baseParty2 = 0.8;
    } else if (_currentLightingMode === 'claro') {
      // Claro / impresión: luz pareja y blanca, sin luces de color
      _ambientLight.color.setHex(0xffffff);
      baseAmbient = 0.95;
      _sunLight.color.setHex(0xffffff);
      baseSun = 0.6;
      baseParty1 = 0;
      baseParty2 = 0;
    } else if (_currentLightingMode === 'gala') {
      _ambientLight.color.setHex(0xffedd5);
      baseAmbient = 0.35;
      _sunLight.color.setHex(0xfcd34d);
      baseSun = 0.3;
      _partyLight1.color.setHex(0xf59e0b);
      baseParty1 = 0.8;
      _partyLight2.color.setHex(0xf97316);
      baseParty2 = 0.8;
    }

    // Fondo y niebla de cada ambiente
    var AMBIENTE = { day: 0xbfd7ea, night: 0x070a16, gala: 0x1c120c, claro: 0xffffff };
    var fondo = AMBIENTE[_currentLightingMode] || 0x141214;
    if (_scene) {
      _scene.background = new THREE.Color(fondo);
      if (_scene.fog) _scene.fog.color.setHex(fondo);
    }
    if (_renderer) _renderer.toneMappingExposure = { day: 1.05, night: 0.85, gala: 0.95, claro: 1.15 }[_currentLightingMode] || 1;

    _ambientLight.intensity = baseAmbient * _brightnessFactor;
    _sunLight.intensity = baseSun * _brightnessFactor;
    _partyLight1.intensity = baseParty1 * _brightnessFactor;
    _partyLight2.intensity = baseParty2 * _brightnessFactor;
  }

  // ─── Setup Lighting ───────────────────────────────────────
  function _setupLighting() {
    // Ambient fill
    _ambientLight = new THREE.AmbientLight(0xffffff, 0.35);
    _scene.add(_ambientLight);

    // Sun / directional light (golden hour glow)
    _sunLight = new THREE.DirectionalLight(0xfff4e0, 0.75);
    _sunLight.position.set(_terrain.w * 0.5, 45, -_terrain.h * 0.3);
    _sunLight.castShadow = true;
    var sombraTam = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || window.innerWidth < 768 ? 1024 : 2048;
    _sunLight.shadow.mapSize.width = sombraTam;
    _sunLight.shadow.mapSize.height = sombraTam;
    _sunLight.shadow.camera.near = 0.5;
    _sunLight.shadow.camera.far = 250;
    
    var dX = _terrain.w * 0.7;
    var dZ = _terrain.h * 0.7;
    _sunLight.shadow.camera.left = -dX;
    _sunLight.shadow.camera.right = dX;
    _sunLight.shadow.camera.top = dZ;
    _sunLight.shadow.camera.bottom = -dZ;
    _sunLight.shadow.bias = -0.0005;
    _scene.add(_sunLight);

    // Evening overhead party lights (small blue and magenta accents)
    var alcance = Math.max(_terrain.w, _terrain.h) * 1.2; // que las luces de ambiente cubran todo el salón
    _partyLight1 = new THREE.PointLight(0x3b82f6, 0.4, alcance);
    _partyLight1.position.set(_terrain.w * 0.25, 12, _terrain.h * 0.5);
    _scene.add(_partyLight1);

    _partyLight2 = new THREE.PointLight(0xec4899, 0.4, alcance);
    _partyLight2.position.set(_terrain.w * 0.75, 12, _terrain.h * 0.5);
    _scene.add(_partyLight2);

    _updateLightIntensities();
  }

  function setLighting(mode) {
    _redibujar(true);
    _currentLightingMode = mode;
    _updateLightIntensities();
  }

  // ─── Ground & Sizing ──────────────────────────────────────
  function _buildTerrainFloor() {
    if (_terrainMesh) _scene.remove(_terrainMesh);
    if (_gridHelper) _scene.remove(_gridHelper);
    if (_perimeterWalls) _scene.remove(_perimeterWalls);

    // Main terrain base
    var geom = new THREE.BoxGeometry(_terrain.w, 0.2, _terrain.h);
    var mat = new THREE.MeshStandardMaterial({
      color: COLORS.floorOutdoor,
      roughness: 0.9,
      metalness: 0.1
    });
    _terrainMesh = new THREE.Mesh(geom, mat);
    _terrainMesh.position.set(_terrain.w / 2, -0.1, _terrain.h / 2);
    _terrainMesh.receiveShadow = true;
    _scene.add(_terrainMesh);

    // Perimeter boundary walls (barda perimetral)
    _perimeterWalls = new THREE.Group();
    _perimeterWalls.name = "Perimeter Walls";
    var wallH = 3.0; // construction floor height
    var wallT = 0.25; // thickness
    var wallMat = new THREE.MeshStandardMaterial({
      color: 0xd6d3d1, // warm stone-beige
      roughness: 0.85
    });

    // North wall (Z = 0)
    var wallN = new THREE.Mesh(new THREE.BoxGeometry(_terrain.w, wallH, wallT), wallMat);
    wallN.position.set(_terrain.w / 2, wallH / 2, 0);
    wallN.castShadow = true;
    wallN.receiveShadow = true;
    _perimeterWalls.add(wallN);

    // South wall (Z = _terrain.h)
    var wallS = new THREE.Mesh(new THREE.BoxGeometry(_terrain.w, wallH, wallT), wallMat);
    wallS.position.set(_terrain.w / 2, wallH / 2, _terrain.h);
    wallS.castShadow = true;
    wallS.receiveShadow = true;
    _perimeterWalls.add(wallS);

    // West wall (X = 0)
    var wallW = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, _terrain.h), wallMat);
    wallW.position.set(0, wallH / 2, _terrain.h / 2);
    wallW.castShadow = true;
    wallW.receiveShadow = true;
    _perimeterWalls.add(wallW);

    // East wall (X = _terrain.w)
    var wallE = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, _terrain.h), wallMat);
    wallE.position.set(_terrain.w, wallH / 2, _terrain.h / 2);
    wallE.castShadow = true;
    wallE.receiveShadow = true;
    _perimeterWalls.add(wallE);

    _scene.add(_perimeterWalls);

    // Grid helper overlay
    var gridDivisions = Math.max(_terrain.w, _terrain.h);
    _gridHelper = new THREE.GridHelper(gridDivisions, gridDivisions, 0xf05a7e, 0x334155);
    _gridHelper.position.set(_terrain.w / 2, 0.01, _terrain.h / 2);
    _gridHelper.material.opacity = 0.12;
    _gridHelper.material.transparent = true;
    _scene.add(_gridHelper);
  }

  function setTerrain(w, h) {
    _redibujar(true);
    _terrain = { w: w, h: h };
    _buildTerrainFloor();
    if (_controls) {
      _controls.maxDistance = Math.max(w, h) * 2.5;
      _controls.target.set(w / 2, 0, h / 2);
      _controls.update();
    }
  }

  // ─── Selection Ring ───────────────────────────────────────
  function _buildSelectionRing() {
    var geom = new THREE.RingGeometry(0.7, 0.8, 32);
    geom.rotateX(-Math.PI / 2); // lay flat
    var mat = new THREE.MeshBasicMaterial({
      color: COLORS.gold,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85
    });
    _selectionRing = new THREE.Mesh(geom, mat);
    _selectionRing.position.set(0, -100, 0);
    _scene.add(_selectionRing);
  }

  function selectElement(id) {
    _redibujar(false);
    _selectedId = id;
    _updateSelectionRing();
  }

  function _updateSelectionRing() {
    if (!_selectionRing) return;
    if (!_selectedId || !_active3dElements[_selectedId]) {
      _selectionRing.position.y = -100;
      return;
    }

    var group = _active3dElements[_selectedId];
    var elem = _currentElements.find(function (e) { return e.id === _selectedId; });
    if (!elem) return;

    _selectionRing.position.set(group.position.x, group.position.y + 0.05, group.position.z);
    var size = Math.max(elem.w, elem.h || elem.w) * 0.95;
    _selectionRing.scale.set(size, size, size);
  }

  // ─── Sync Data ────────────────────────────────────────────
  function syncWithData(elementsArray) {
    _currentElements = (typeof elementsArray === 'function') ? elementsArray() : (elementsArray || []);

    if (!_scene) return;

    // Si cambió el terreno (otra plantilla u otro evento), rehacer el piso y reencuadrar la cámara
    var st = _getState ? _getState() : null;
    if (st && st.terrain && (st.terrain.w !== _terrain.w || st.terrain.h !== _terrain.h)) {
      setTerrain(st.terrain.w, st.terrain.h);
      _camaraMovida = false;
      if (_camera) {
        _camera.position.copy(_fitCameraPosition());
        _controls.maxDistance = Math.max(_controls.maxDistance, _camera.position.distanceTo(_controls.target) * 1.5);
        _controls.update();
      }
    }

    // 1. Remove deleted
    var activeIds = _currentElements.map(function (e) { return e.id; });
    Object.keys(_active3dElements).forEach(function (id) {
      if (activeIds.indexOf(id) === -1) {
        _scene.remove(_active3dElements[id]);
        delete _active3dElements[id];
      }
    });

    // 2. Build or Update elements
    _currentElements.forEach(function (elem) {
      // Skip flow lines since they are drawing-only stubs
      if (elem.shape === 'flow') return;

      var cat = window.getCatalogEntry ? window.getCatalogEntry(elem.type) : null;
      var category = (cat && cat.category) ? cat.category : 'mobiliario';

      var group = _active3dElements[elem.id];

      // Layer visibility filter
      var layerVisible = _getLayerVisibility(cat && cat.bodega ? cat.layer : category);
      if (!layerVisible) {
        if (group) {
          _scene.remove(group);
          delete _active3dElements[elem.id];
        }
        return;
      }

      var needsRebuild = false;
      var currentTechosVisible = _getLayerVisibility('techos');

      if (group) {
        // Check if properties changed
        if (group.userData.w !== elem.w ||
            group.userData.h !== elem.h ||
            group.userData.chairs !== elem.chairs ||
            group.userData.color !== elem.color ||
            group.userData.type !== elem.type ||
            group.userData.salonType !== elem.salonType ||
            group.userData.elevation !== elem.elevation ||
            group.userData.nivel !== elem.nivel ||
            group.userData.claveBodega !== (cat && cat.bodega ? window.BODEGA.clave3D(elem) : undefined) ||
            group.userData.techos !== currentTechosVisible ||
            group.userData.mesaNum !== (elem.mesaConfig ? elem.mesaConfig.mesaNum : 0)) {
          needsRebuild = true;
          _scene.remove(group);
          delete _active3dElements[elem.id];
        }
      }

      if (!group || needsRebuild) {
        group = new THREE.Group();
        group.name = elem.name || elem.type;
        group.userData = {
          id: elem.id,
          type: elem.type,
          w: elem.w,
          h: elem.h,
          chairs: elem.chairs,
          color: elem.color,
          salonType: elem.salonType,
          elevation: elem.elevation,
          nivel: elem.nivel,
          claveBodega: cat && cat.bodega ? window.BODEGA.clave3D(elem) : undefined,
          techos: currentTechosVisible,
          mesaNum: elem.mesaConfig ? elem.mesaConfig.mesaNum : 0
        };

        _buildProceduralMesh(group, elem);

        // Add 3D Label
        if (cat && cat.sinEtiqueta && elem.name === cat.name && !cat.bodega) { /* sin rótulo (árboles) */ }
        else if (!cat || !cat.bodega || window.BODEGA.llevaEtiqueta3D(elem, cat)) {
          var labelInfo = cat && cat.bodega ? window.BODEGA.etiqueta3D(elem, cat) : _getElementLabelInfo(elem);
          var label = create3DLabel(labelInfo.title, labelInfo.subtitle, labelInfo.colorHex, "rgba(15, 23, 42, 0.85)", labelInfo.heightOffset);
          label.name = "label-3d";
          // La bodega tiene muchas piezas juntas: rótulos más chicos para no taparlas
          if (cat && cat.bodega) {
            label.traverse(function (o) {
              if (o.is3DLabel) { o.userData.baseScaleX *= 0.5; o.userData.baseScaleY *= 0.5; }
            });
          }
          group.add(label);
        }

        _scene.add(group);
        _active3dElements[elem.id] = group;
      }

      // Update positions (x -> X, y -> Z)
      var elev = (parseFloat(elem.elevation) || 0.0) + (elem.nivel || 0) * (window.BODEGA ? window.BODEGA.ALTURA_NIVEL : 0);
      group.position.set(elem.x, elev, elem.y);
      group.rotation.y = -(elem.rotation || 0) * Math.PI / 180;
    });

    _updatePisoBodega(st);
    _redibujar(true);
    _updateSelectionRing();
  }

  // Bodega: piso de concreto; si hay sótano, el piso se vuelve translúcido para verlo debajo
  function _updatePisoBodega(st) {
    if (!_terrainMesh) return;
    var bodega = !!(st && st.mode === 'bodega');
    var conSotano = bodega && _currentElements.some(function (e) { return (e.nivel || 0) < 0; });
    var mat = _terrainMesh.material;
    mat.color.setHex(bodega ? 0x8a8f98 : COLORS.floorOutdoor);
    mat.transparent = conSotano;
    mat.opacity = conSotano ? 0.3 : 1;
  }

  // ─── Animate loop ─────────────────────────────────────────
  function _animate() {
    _animationFrameId = requestAnimationFrame(_animate);

    if (_controls) _controls.update();

    if (_selectionRing && _selectedId) {
      _sucio = true; // el anillo de selección está animado
      var time = Date.now() * 0.003;
      _selectionRing.rotation.y = time * 0.35;
      var pulse = 1.0 + Math.sin(time * 2.5) * 0.03;
      _selectionRing.scale.set(
        _selectionRing.scale.x * pulse,
        _selectionRing.scale.y,
        _selectionRing.scale.z * pulse
      );
    }

    if (!_sucio) return;
    _sucio = false;

    if (_renderer && _scene && _camera) {
      // Rótulos que responden a la distancia: se dimensionan en pixeles de pantalla según su texto
      // (letra de ~15 px de cerca y ~6 px de lejos) para que en vista lejana se vean los elementos
      // y al acercarse crezcan. Todos se muestran siempre. Respetan A−/A+ y se achican en lienzos angostos.
      var stL = _getState ? _getState() : null;
      var escalaUsuario = (stL && stL.labelScale) || 1;
      var lienzo = _renderer.domElement;
      var anchoPx = lienzo.clientWidth || 1100, altoPx = lienzo.clientHeight || 700;
      var factorPantalla = Math.max(0.7, Math.min(1, anchoPx / 1100));
      var tanFov = Math.tan((_camera.fov * Math.PI / 180) / 2);
      var worldPos = new THREE.Vector3();
      _scene.traverse(function (object) {
        if (!object.is3DLabel) return;
        object.getWorldPosition(worldPos);
        var dist = _camera.position.distanceTo(worldPos);
        var u = object.userData;
        var proporcion = (u.baseScaleX || 6) / (u.baseScaleY || 0.75);
        var mult = u.escalaOriginal ? u.baseScaleY / u.escalaOriginal : 1; // la bodega usa rótulos más chicos
        var t = Math.max(0, Math.min(1, (dist - 10) / 80));
        var pxLetra = (15 - 9 * t) * escalaUsuario * factorPantalla * mult;
        var metrosPorPx = 2 * dist * tanFov / altoPx;
        var alto = pxLetra * (u.altoRelativo || 1.5) * metrosPorPx;
        object.scale.set(alto * proporcion, alto, 1);
        if (object.parent && !object.parent.visible) object.parent.visible = true;
      });

      _renderer.render(_scene, _camera);
    }
  }

  // ─── Procedural Builders ──────────────────────────────────
  function _buildProceduralMesh(group, elem) {
    var type = elem.type;
    var cat = window.getCatalogEntry ? window.getCatalogEntry(type) : null;
    var category = (cat && cat.category) ? cat.category : 'mobiliario';

    if (cat && (cat.bodega || cat.construir3D)) {
      (cat.construir3D || window.BODEGA.construir3D)(group, elem);
      return;
    }

    switch (category) {
      case 'estructuras':
        _buildStructure(group, elem);
        break;
      case 'accesos':
        _buildAccess(group, elem);
        break;
      case 'mobiliario':
        _buildFurniture(group, elem);
        _centroDeMesa3D(group, elem);
        break;
      case 'entretenimiento':
        _buildEntertainment(group, elem);
        break;
      case 'decoracion':
        _buildDecoration(group, elem);
        break;
      case 'proveedores':
        _buildProvider(group, elem);
        break;
      default:
        _buildGenericBox(group, elem, 0x64748b, 1.0);
        break;
    }
  }

  // ─── 1. Structures ────────────────────────────────────────
  function _buildStructure(group, elem) {
    var w = elem.w;
    var h = elem.h;
    var colorNum = parseColor(elem.color, elem.type);
    var showTechos = _getLayerVisibility('techos');

    if (elem.type === 'salon' || elem.type === 'salon_carpa') {
      var salonType = elem.type === 'salon_carpa' ? 'sin_muros' : (elem.salonType || 'muros');

      // Floor slab
      var floor = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.04, h),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.5 })
      );
      floor.position.y = 0.02;
      floor.receiveShadow = true;
      group.add(floor);

      if (salonType === 'sin_muros') {
        // --- CARPA / TENT STYLE ---
        // Metal columns
        var colGeom = new THREE.CylinderGeometry(0.08, 0.08, 4.0, 8);
        var colMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6, roughness: 0.2 });

        // Curtains
        var curtainMat = new THREE.MeshStandardMaterial({
          color: 0xf8fafc,
          roughness: 0.9,
          transparent: true,
          opacity: 0.85
        });
        var curtainGeom = new THREE.BoxGeometry(0.35, 3.8, 0.12);

        var pillars = [];
        // Corner pillars
        pillars.push({ x: -w/2 + 0.15, z: -h/2 + 0.15 });
        pillars.push({ x: w/2 - 0.15, z: -h/2 + 0.15 });
        pillars.push({ x: -w/2 + 0.15, z: h/2 - 0.15 });
        pillars.push({ x: w/2 - 0.15, z: h/2 - 0.15 });

        // Intermediate pillars
        if (w > 8) {
          var countW = Math.floor(w / 5);
          for (var i = 1; i < countW; i++) {
            var pct = i / countW;
            var xPos = -w/2 + pct * w;
            pillars.push({ x: xPos, z: -h/2 + 0.15 });
            pillars.push({ x: xPos, z: h/2 - 0.15 });
          }
        }
        if (h > 8) {
          var countH = Math.floor(h / 5);
          for (var j = 1; j < countH; j++) {
            var pct = j / countH;
            var zPos = -h/2 + pct * h;
            pillars.push({ x: -w/2 + 0.15, z: zPos });
            pillars.push({ x: w/2 - 0.15, z: zPos });
          }
        }

        pillars.forEach(function (pos) {
          var col = new THREE.Mesh(colGeom, colMat);
          col.position.set(pos.x, 2.0, pos.z);
          col.castShadow = true;
          col.receiveShadow = true;
          group.add(col);

          var curtain = new THREE.Mesh(curtainGeom, curtainMat);
          var offX = pos.x > 0 ? -0.12 : 0.12;
          var offZ = pos.z > 0 ? -0.12 : 0.12;
          curtain.position.set(pos.x + offX, 1.9, pos.z + offZ);
          curtain.castShadow = true;
          group.add(curtain);
        });

        // Pyramidal canvas roof
        if (showTechos) {
          var peakH = 4.0 + Math.max(2.0, Math.min(w, h) * 0.2);
          var vertices = new Float32Array([
            // Front face
            0, peakH, 0,   -w/2, 4.0, h/2,   w/2, 4.0, h/2,
            // Right face
            0, peakH, 0,   w/2, 4.0, h/2,    w/2, 4.0, -h/2,
            // Back face
            0, peakH, 0,   w/2, 4.0, -h/2,   -w/2, 4.0, -h/2,
            // Left face
            0, peakH, 0,   -w/2, 4.0, -h/2,  -w/2, 4.0, h/2
          ]);
          var roofGeom = new THREE.BufferGeometry();
          roofGeom.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
          roofGeom.computeVertexNormals();

          var roofMat = new THREE.MeshStandardMaterial({
            color: 0xf8fafc,
            roughness: 0.9,
            side: THREE.DoubleSide
          });
          var roofMesh = new THREE.Mesh(roofGeom, roofMat);
          roofMesh.castShadow = true;
          roofMesh.receiveShadow = true;
          group.add(roofMesh);
        }

      } else {
        // --- CLOSED MASONRY SALON STYLE ---
        var wallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 });

        // North wall
        var wallN = new THREE.Mesh(new THREE.BoxGeometry(w, 4.0, 0.2), wallMat);
        wallN.position.set(0, 2.0, -h/2 + 0.1);
        wallN.castShadow = true;
        wallN.receiveShadow = true;
        group.add(wallN);

        // West wall
        var wallW = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4.0, h), wallMat);
        wallW.position.set(-w/2 + 0.1, 2.0, 0);
        wallW.castShadow = true;
        wallW.receiveShadow = true;
        group.add(wallW);

        // East wall
        var wallE = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4.0, h), wallMat);
        wallE.position.set(w/2 - 0.1, 2.0, 0);
        wallE.castShadow = true;
        wallE.receiveShadow = true;
        group.add(wallE);

        // South wall with entrance gap
        var gapW = Math.min(4.0, w * 0.35);
        var sideWallW = (w - gapW) / 2;

        var wallSLeft = new THREE.Mesh(new THREE.BoxGeometry(sideWallW, 4.0, 0.2), wallMat);
        wallSLeft.position.set(-w/2 + sideWallW/2, 2.0, h/2 - 0.1);
        wallSLeft.castShadow = true;
        wallSLeft.receiveShadow = true;
        group.add(wallSLeft);

        var wallSRight = new THREE.Mesh(new THREE.BoxGeometry(sideWallW, 4.0, 0.2), wallMat);
        wallSRight.position.set(w/2 - sideWallW/2, 2.0, h/2 - 0.1);
        wallSRight.castShadow = true;
        wallSRight.receiveShadow = true;
        group.add(wallSRight);

        // Beam above door gap
        var beam = new THREE.Mesh(new THREE.BoxGeometry(gapW, 0.8, 0.2), wallMat);
        beam.position.set(0, 3.6, h/2 - 0.1);
        beam.castShadow = true;
        beam.receiveShadow = true;
        group.add(beam);

        // Flat concrete roof slab
        if (showTechos) {
          var roof = new THREE.Mesh(
            new THREE.BoxGeometry(w + 0.2, 0.15, h + 0.2),
            new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.7 })
          );
          roof.position.y = 4.075;
          roof.castShadow = true;
          group.add(roof);
        }
      }
      
    } else if (elem.type === 'dressing_room') {
      // Dressing Room structure (2nd floor)
      var wallMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8 });
      var room = new THREE.Mesh(
        new THREE.BoxGeometry(w, 2.8, h),
        wallMat
      );
      room.position.y = 1.4;
      room.castShadow = true;
      room.receiveShadow = true;
      group.add(room);

      // Glass door facade
      var doorMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.1, transparent: true, opacity: 0.5 });
      var door = new THREE.Mesh(new THREE.BoxGeometry(w * 0.4, 2.0, 0.1), doorMat);
      door.position.set(0, 1.0, h/2 - 0.05);
      group.add(door);

      // Label sign on top of door
      var sign = new THREE.Mesh(new THREE.BoxGeometry(w * 0.5, 0.3, 0.12), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
      sign.position.set(0, 2.2, h/2 - 0.02);
      group.add(sign);

      // 3D Floating label card
      var labelCard = _createFloatingLabel("Vestidor (2do Piso)", null, "#3b82f6");
      labelCard.position.set(0, 3.2, h/2 + 0.1);
      group.add(labelCard);

    } else if (elem.type === 'garden') {
      // Grass patch
      var grass = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.02, h),
        new THREE.MeshStandardMaterial({ color: COLORS.grass, roughness: 0.9 })
      );
      grass.position.y = 0.01;
      grass.receiveShadow = true;
      group.add(grass);

      // Add a couple of trees
      var trunkGeom = new THREE.CylinderGeometry(0.1, 0.15, 2.0, 8);
      var trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
      var foliageGeom = new THREE.SphereGeometry(0.8, 8, 8);
      var foliageMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.8 });

      var tree1 = new THREE.Group();
      tree1.position.set(-w * 0.25, 1.0, -h * 0.2);
      var tr1 = new THREE.Mesh(trunkGeom, trunkMat);
      var fol1 = new THREE.Mesh(foliageGeom, foliageMat);
      fol1.position.y = 1.2;
      tree1.add(tr1);
      tree1.add(fol1);
      group.add(tree1);

      var tree2 = new THREE.Group();
      tree2.position.set(w * 0.25, 1.0, h * 0.2);
      var tr2 = new THREE.Mesh(trunkGeom, trunkMat);
      var fol2 = new THREE.Mesh(foliageGeom, foliageMat);
      fol2.position.y = 1.2;
      tree2.add(tr2);
      tree2.add(fol2);
      group.add(tree2);

    } else if (elem.type === 'pool') {
      // Pool basin
      var border = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.2, h),
        new THREE.MeshStandardMaterial({ color: 0xe7e2d8, roughness: 0.6 }) // borde de concreto claro
      );
      border.position.y = 0.1;
      group.add(border);

      // Water surface (sin metalness: sin reflejos en la escena, lo metálico se veía gris).
      // Textura dibujada: azul profundo al centro, más claro en la orilla y destellos de luz como ondas.
      var cv = document.createElement('canvas');
      cv.width = 512; cv.height = 512;
      var cx2 = cv.getContext('2d');
      var grad = cx2.createRadialGradient(256, 256, 40, 256, 256, 360);
      grad.addColorStop(0, '#0b6fb8');
      grad.addColorStop(0.65, '#1a9ad6');
      grad.addColorStop(1, '#5fd0f0');
      cx2.fillStyle = grad;
      cx2.fillRect(0, 0, 512, 512);
      cx2.strokeStyle = 'rgba(255,255,255,0.28)';
      cx2.lineWidth = 3;
      for (var li = 0; li < 26; li++) {
        var yy = 10 + li * 19;
        cx2.beginPath();
        for (var xx = 0; xx <= 512; xx += 16) {
          var yv = yy + Math.sin(xx / 38 + li * 1.7) * 6 + Math.sin(xx / 13 + li) * 2;
          if (xx === 0) cx2.moveTo(xx, yv); else cx2.lineTo(xx, yv);
        }
        cx2.stroke();
      }
      var texAgua = new THREE.CanvasTexture(cv);
      var water = new THREE.Mesh(
        new THREE.BoxGeometry(w - 0.4, 0.02, h - 0.4),
        // emissiveMap: la alberca "iluminada" se distingue también de noche y en gala
        new THREE.MeshStandardMaterial({ map: texAgua, color: 0xffffff, emissiveMap: texAgua, emissive: 0xffffff, emissiveIntensity: 0.3, roughness: 0.1, metalness: 0 })
      );
      water.position.y = 0.21; // arriba del borde (que llega a 0.2); antes quedaba tapada y se veía gris
      group.add(water);

    } else if (elem.type === 'fountain') {
      // Fountain base ring
      var basin = new THREE.Mesh(
        new THREE.CylinderGeometry(w/2, w/2, 0.4, 16),
        new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.7 })
      );
      basin.position.y = 0.2;
      basin.castShadow = true;
      group.add(basin);

      // Water plane
      var fWater = new THREE.Mesh(
        new THREE.CylinderGeometry(w/2 - 0.1, w/2 - 0.1, 0.02, 16),
        new THREE.MeshStandardMaterial({ color: COLORS.water, roughness: 0.1, metalness: 0.6 })
      );
      fWater.position.y = 0.36;
      group.add(fWater);

      // Foutain central column
      var col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.2, 1.2, 8),
        new THREE.MeshStandardMaterial({ color: 0x78716c })
      );
      col.position.y = 0.8;
      col.castShadow = true;
      group.add(col);

    } else if (elem.type === 'chapel') {
      // Chapel floor
      var cFloor = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.04, h),
        new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.8 })
      );
      cFloor.position.y = 0.02;
      group.add(cFloor);

      // Altar table
      var altar = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, 0.9, 0.8),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 })
      );
      altar.position.set(0, 0.47, -h/2 + 1.2);
      altar.castShadow = true;
      group.add(altar);

      // Wooden cross on wall/altar
      var crossH = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 0.08), new THREE.MeshStandardMaterial({ color: 0x451a03 }));
      crossH.position.set(0, 1.6, -h/2 + 0.1);
      group.add(crossH);

      var crossV = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.4, 0.08), new THREE.MeshStandardMaterial({ color: 0x451a03 }));
      crossV.position.set(0, 1.5, -h/2 + 0.1);
      group.add(crossV);

    } else if (elem.type === 'kitchen' || elem.type === 'bar_area') {
      // Counter top block
      var base = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.9, h),
        new THREE.MeshStandardMaterial({ color: colorNum, roughness: 0.6 })
      );
      base.position.y = 0.45;
      base.castShadow = true;
      base.receiveShadow = true;
      group.add(base);

      // Top surface
      var top = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.05, 0.06, h + 0.05),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
      );
      top.position.y = 0.93;
      group.add(top);

    } else if (elem.type === 'terrain') {
      // Base Terrain element placed in the scene (flat 0.005m slab)
      var terrainMesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.005, h),
        new THREE.MeshStandardMaterial({ color: colorNum, roughness: 0.9 })
      );
      terrainMesh.position.y = 0.0025;
      terrainMesh.receiveShadow = true;
      group.add(terrainMesh);

    } else if (elem.type === 'stage') {
      // Templete de la mesa principal = plataforma de madera, sin truss (el back va como elemento aparte, detrás de la mesa)
      var esTemplete = /templete/i.test(elem.name || '');
      // Stage platform elevated 40cm
      var stagePlatform = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.4, h),
        new THREE.MeshStandardMaterial({ color: esTemplete ? 0x8b5e3c : 0x18181b, roughness: 0.8 })
      );
      stagePlatform.position.y = 0.2;
      stagePlatform.castShadow = true;
      stagePlatform.receiveShadow = true;
      group.add(stagePlatform);
      if (esTemplete) return;

      // Truss structure at the back of the stage
      var trussMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.2 });
      var trussRadius = 0.05;
      
      // Left vertical truss pillar
      var trussL = new THREE.Mesh(
        new THREE.CylinderGeometry(trussRadius, trussRadius, 3.0, 8),
        trussMat
      );
      trussL.position.set(-w / 2 + 0.15, 1.9, -h / 2 + 0.15);
      trussL.castShadow = true;
      group.add(trussL);

      // Right vertical truss pillar
      var trussR = new THREE.Mesh(
        new THREE.CylinderGeometry(trussRadius, trussRadius, 3.0, 8),
        trussMat
      );
      trussR.position.set(w / 2 - 0.15, 1.9, -h / 2 + 0.15);
      trussR.castShadow = true;
      group.add(trussR);

      // Horizontal cross truss beam
      var trussBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(trussRadius, trussRadius, w - 0.3, 8),
        trussMat
      );
      trussBeam.rotation.z = Math.PI / 2;
      trussBeam.position.set(0, 3.4, -h / 2 + 0.15);
      trussBeam.castShadow = true;
      group.add(trussBeam);

    } else if (elem.type === 'kids_area') {
      // Colourful foam rubber play mat floor
      var playMat = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.02, h),
        new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.9 })
      );
      playMat.position.y = 0.01;
      playMat.receiveShadow = true;
      group.add(playMat);

      // Simple colourful toy blocks scattered
      var blockMat1 = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.8 }); // blue
      var blockMat2 = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.8 }); // yellow
      
      var block1 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 0.8), blockMat1);
      block1.position.set(-w * 0.2, 0.31, -h * 0.1);
      block1.castShadow = true;
      group.add(block1);

      var block2 = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.8, 12), blockMat2);
      block2.position.set(w * 0.2, 0.41, h * 0.15);
      block2.castShadow = true;
      group.add(block2);

    } else if (elem.type === 'lobby_reception') {
      // Lobby ground floor
      var lobbyFloor = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.02, h),
        new THREE.MeshStandardMaterial({ color: 0xe4e4e7, roughness: 0.5 })
      );
      lobbyFloor.position.y = 0.01;
      lobbyFloor.receiveShadow = true;
      group.add(lobbyFloor);

      // Reception counter desk in the middle
      var deskMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 });
      var desk = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.5, 1.0, 0.6),
        deskMat
      );
      desk.position.set(0, 0.51, -h * 0.1);
      desk.castShadow = true;
      group.add(desk);

      // Glass divider panel on desk
      var glassMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.5, roughness: 0.1 });
      var divider = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.5 - 0.1, 0.4, 0.02),
        glassMat
      );
      divider.position.set(0, 1.21, -h * 0.1);
      group.add(divider);

    } else if (elem.type === 'parking') {
      // Asphalt floor
      var asphalt = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.02, h),
        new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.9 })
      );
      asphalt.position.y = 0.01;
      asphalt.receiveShadow = true;
      group.add(asphalt);

      // White parking lines
      var whiteLineMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
      var numSpaces = Math.max(2, Math.floor(w / 2.5));
      var spaceW = w / numSpaces;
      for (var pi = 1; pi < numSpaces; pi++) {
        var px = -w / 2 + pi * spaceW;
        var pLine = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.002, h * 0.8),
          whiteLineMat
        );
        pLine.position.set(px, 0.021, 0);
        group.add(pLine);
      }

    } else if (elem.type === 'terrace') {
      // Wooden deck floor
      var deck = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.04, h),
        new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7 })
      );
      deck.position.y = 0.02;
      deck.receiveShadow = true;
      group.add(deck);

      // Perimeter wooden railing (simple bars)
      var railMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
      // Back railing
      var railB = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, 0.06), railMat);
      railB.position.set(0, 0.49, -h/2 + 0.03);
      railB.castShadow = true;
      group.add(railB);

      // Left railing
      var railL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, h), railMat);
      railL.position.set(-w/2 + 0.03, 0.49, 0);
      railL.castShadow = true;
      group.add(railL);

      // Right railing
      var railR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, h), railMat);
      railR.position.set(w/2 - 0.03, 0.49, 0);
      railR.castShadow = true;
      group.add(railR);

    } else if (elem.type === 'waterfall') {
      // Stone back wall
      var stoneWallMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.9 });
      var backWall = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, 0.3),
        stoneWallMat
      );
      backWall.position.set(0, h/2, -0.15);
      backWall.castShadow = true;
      group.add(backWall);

      // Blue translucent water flow sheet in front of the wall
      var waterMat = new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        roughness: 0.1,
        metalness: 0.8,
        transparent: true,
        opacity: 0.7
      });
      var waterSheet = new THREE.Mesh(
        new THREE.BoxGeometry(w - 0.1, h, 0.05),
        waterMat
      );
      waterSheet.position.set(0, h/2, 0.035);
      group.add(waterSheet);

      // Splash bottom basin
      var basin = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.2, 0.6),
        stoneWallMat
      );
      basin.position.set(0, 0.1, 0.2);
      basin.castShadow = true;
      group.add(basin);

      var basinWater = new THREE.Mesh(
        new THREE.BoxGeometry(w - 0.1, 0.05, 0.5),
        waterMat
      );
      basinWater.position.set(0, 0.175, 0.2);
      group.add(basinWater);

    } else {
      _buildGenericBox(group, elem, colorNum, 1.2);
    }
  }

  // ─── 2. Accesses ──────────────────────────────────────────
  function _buildAccess(group, elem) {
    var w = elem.w;
    var h = elem.h;
    var colorNum = parseColor(elem.color, elem.type);
    var showTechos = _getLayerVisibility('techos');

    if (elem.type.indexOf('door') === 0) {
      // Detect if door is near a terrain edge and push geometry inward so it
      // isn't buried inside the perimeter wall (wallT=0.25m, wallH=3.0m).
      var wallT = 0.25;
      var terrainH = _terrain ? _terrain.h : 60;
      var terrainW = _terrain ? _terrain.w : 50;
      // Determine closest edge and compute how much to push inward (Z local axis)
      var distNorth = elem.y;               // distance to north wall (Z=0)
      var distSouth = terrainH - elem.y;    // distance to south wall
      var distWest  = elem.x;               // distance to west wall (X=0)
      var distEast  = terrainW - elem.x;    // distance to east wall
      var minDist = Math.min(distNorth, distSouth, distWest, distEast);
      // If the door center is within 1m of a wall, push geometry inward by wallT+0.1
      var wallPush = (minDist < 1.0) ? (wallT + 0.15) : 0;
      // For north/south walls (small y or near terrainH) push along Z; handled via group Z offset below
      // We apply the push along local Z (the element's forward axis before rotation)
      var zOff = 0;
      if (distNorth < 1.0 && distNorth <= distSouth) zOff =  wallPush; // push south (into terrain)
      if (distSouth < 1.0 && distSouth <  distNorth) zOff = -wallPush; // push north
      // (west/east handled by rotation — when rotated 90° local Z becomes world X)

      // Taller pillars (above wall height of 3m)
      var pilGeom = new THREE.BoxGeometry(0.45, 3.4, 0.45);
      var pilMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5, metalness: 0.15 });

      var pilL = new THREE.Mesh(pilGeom, pilMat);
      pilL.position.set(-w/2, 1.7, zOff);
      pilL.castShadow = true;
      group.add(pilL);

      var pilR = new THREE.Mesh(pilGeom, pilMat);
      pilR.position.set(w/2, 1.7, zOff);
      pilR.castShadow = true;
      group.add(pilR);

      // Pillar caps (colored tops to distinguish door type)
      var capGeom = new THREE.BoxGeometry(0.55, 0.18, 0.55);
      var capMat = new THREE.MeshStandardMaterial({ color: colorNum, emissive: colorNum, emissiveIntensity: 0.35, roughness: 0.3 });
      var capL = new THREE.Mesh(capGeom, capMat);
      capL.position.set(-w/2, 3.49, zOff);
      group.add(capL);
      var capR = new THREE.Mesh(capGeom, capMat);
      capR.position.set(w/2, 3.49, zOff);
      group.add(capR);

      // Horizontal beam across top (lintel)
      var lintelGeom = new THREE.BoxGeometry(w + 0.45, 0.18, 0.3);
      var lintelMat = new THREE.MeshStandardMaterial({ color: colorNum, emissive: colorNum, emissiveIntensity: 0.25, roughness: 0.35 });
      var lintel = new THREE.Mesh(lintelGeom, lintelMat);
      lintel.position.set(0, 2.5, zOff);
      lintel.castShadow = true;
      group.add(lintel);

      // Translucent gate door (more visible)
      var gateMat = new THREE.MeshStandardMaterial({
        color: colorNum,
        emissive: colorNum,
        emissiveIntensity: 0.15,
        transparent: true,
        opacity: 0.55,
        roughness: 0.15,
        metalness: 0.1
      });
      var gate = new THREE.Mesh(new THREE.BoxGeometry(w - 0.45, 2.28, 0.07), gateMat);
      gate.position.set(0, 1.14, zOff);
      group.add(gate);

    } else if (elem.type === 'bathroom') {
      // Restroom building block
      var bldg = new THREE.Mesh(
        new THREE.BoxGeometry(w, 2.5, h),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 })
      );
      bldg.position.y = 1.25;
      bldg.castShadow = true;
      bldg.receiveShadow = true;
      group.add(bldg);

      // Roof slab
      if (showTechos) {
        var roof = new THREE.Mesh(
          new THREE.BoxGeometry(w + 0.2, 0.15, h + 0.2),
          new THREE.MeshStandardMaterial({ color: 0x1e293b })
        );
        roof.position.y = 2.55;
        group.add(roof);
      }

      // 3D Floating label card
      var labelCard = _createFloatingLabel("Baños (1er Piso)", null, "#ef4444");
      labelCard.position.set(0, 2.8, h/2 + 0.1);
      group.add(labelCard);

    } else if (elem.type === 'ramp') {
      // Sloped Plane
      var rampMesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.05, h),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 })
      );
      rampMesh.rotation.x = -Math.PI / 18; // sloped
      rampMesh.position.y = 0.1;
      rampMesh.receiveShadow = true;
      group.add(rampMesh);

    } else if (elem.type === 'stairs') {
      // 3 steps
      var stepMat = new THREE.MeshStandardMaterial({ color: 0x475569 });
      for (var s = 0; s < 3; s++) {
        var sw = w;
        var sh = 0.15;
        var sd = h * (1 - s * 0.3);
        
        var step = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, sd), stepMat);
        step.position.set(0, sh/2 + s * sh, -s * (h*0.15));
        step.castShadow = true;
        step.receiveShadow = true;
        group.add(step);
      }

    } else if (elem.type === 'street') {
      // Street asphalt
      var street = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.02, h),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 })
      );
      street.position.y = 0.01;
      street.receiveShadow = true;
      group.add(street);

      // Yellow lines
      var yellowLine = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.03, 0.1),
        new THREE.MeshBasicMaterial({ color: 0xeab308 })
      );
      yellowLine.position.set(0, 0.021, 0);
      group.add(yellowLine);

    } else if (elem.type === 'gate_large') {
      // Large vehicle gate with pillars and horizontal bars
      var gatePillarMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.7 });
      var gatePillarGeom = new THREE.BoxGeometry(0.5, 2.5, 0.5);

      var gatePilL = new THREE.Mesh(gatePillarGeom, gatePillarMat);
      gatePilL.position.set(-w / 2 + 0.25, 1.25, 0);
      gatePilL.castShadow = true;
      group.add(gatePilL);

      var gatePilR = new THREE.Mesh(gatePillarGeom, gatePillarMat);
      gatePilR.position.set(w / 2 - 0.25, 1.25, 0);
      gatePilR.castShadow = true;
      group.add(gatePilR);

      // Horizontal bars
      var gateBarMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.7 });
      var gateSpan = w - 0.5;
      for (var gb = 0; gb < 5; gb++) {
        var gateBar = new THREE.Mesh(
          new THREE.BoxGeometry(gateSpan, 0.06, 0.06),
          gateBarMat
        );
        gateBar.position.set(0, 0.3 + gb * 0.5, 0);
        gateBar.castShadow = true;
        group.add(gateBar);
      }

      // Ground rail strip
      var gateRail = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.03, 0.15),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6, metalness: 0.5 })
      );
      gateRail.position.set(0, 0.015, 0);
      gateRail.receiveShadow = true;
      group.add(gateRail);

    } else {
      _buildGenericBox(group, elem, colorNum, 0.8);
    }
  }

  // ─── 3. Furniture ─────────────────────────────────────────
  function _buildFurniture(group, elem) {
    var w = elem.w;
    var h = elem.h;
    var colorNum = parseColor(elem.color, elem.type);
    var cat = window.getCatalogEntry ? window.getCatalogEntry(elem.type) : null;
    var shape = elem.shape || (cat && cat.shape) || 'rect';
    var isCircle = shape === 'circle';
    var numChairs = elem.chairs || 0;
    group.userData.numAsientos = numChairs;
    group.userData.asiento = 0;
    group.userData.mesaConfig = elem.mesaConfig || {};
    group.userData.inventario = elem.inventario || {};

    // A) Table top (rendered with tablecloth or custom natural material)
    var tableTop;
    var clothMat;
    var legMat = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.7, roughness: 0.3 });
    
    var isSinMantel = elem.mesaConfig && elem.mesaConfig.mantelColor === 'sin_mantel';
    if (isSinMantel) {
      if (elem.type.indexOf('campirana') > -1 || elem.type.indexOf('rectangular') > -1) {
        // Wood texture/color (rough wooden board)
        clothMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7, metalness: 0.05 });
        // Wood legs instead of metal legs for campirana/rustic table
        legMat = new THREE.MeshStandardMaterial({ color: 0x5c2c06, roughness: 0.8 });
      } else if (elem.type.indexOf('marble') > -1) {
        // Mármol piedra (montaje complementario / inventario piedra) vs mármol blanco
        var esPiedra = (elem.inventario && /piedra/i.test(elem.inventario.mesa || '')) ||
          (elem.mesaConfig && elem.mesaConfig.montaje === 'complementario');
        clothMat = new THREE.MeshStandardMaterial({
          color: esPiedra ? 0x8c857b : 0xf1f5f9,
          roughness: esPiedra ? 0.35 : 0.15,
          metalness: 0.05
        });
      } else {
        // Fallback to table natural color (plastic/fiberglass)
        clothMat = new THREE.MeshStandardMaterial({ color: colorNum, roughness: 0.5 });
      }
    } else {
      var mantelHex = (elem.mesaConfig && elem.mesaConfig.mantelColor)
        ? getHexColor(elem.mesaConfig.mantelColor, colorNum)
        : colorNum;
      clothMat = new THREE.MeshStandardMaterial({ color: mantelHex, roughness: 0.4 });
    }

    var modeloPropio = /^(table_periquera|table_periquera_umbrella|table_umbrella|lounge_set)$/.test(elem.type);
    if (isCircle && !modeloPropio) {
      tableTop = new THREE.Mesh(new THREE.CylinderGeometry(w/2, w/2, 0.05, 24), clothMat);
      tableTop.position.y = 0.75;
      tableTop.castShadow = true;
      group.add(tableTop);

      // Central leg column
      var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.72, 8), legMat);
      leg.position.y = 0.36;
      leg.castShadow = true;
      group.add(leg);

      // Table runner (Camino de mesa)
      if (elem.mesaConfig && elem.mesaConfig.caminoColor && elem.mesaConfig.caminoColor !== 'ninguno') {
        var runnerMat = new THREE.MeshStandardMaterial({
          color: getHexColor(elem.mesaConfig.caminoColor, 0xc9a96e),
          roughness: 0.5
        });
        var runner = new THREE.Mesh(new THREE.BoxGeometry(w, 0.002, 0.4), runnerMat);
        runner.position.y = 0.776;
        group.add(runner);
      }

      // Tableware
      if (elem.mesaConfig) {
        _addTablewareRadial(group, w/2, numChairs, elem.mesaConfig);
      }

      // Radial chairs
      _addChairsRadial(group, w/2 + 0.18, numChairs, 0.75);

    } else if ((shape === 'square' || shape === 'rect') && !modeloPropio) {
      tableTop = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, h), clothMat);
      tableTop.position.y = 0.75;
      tableTop.castShadow = true;
      group.add(tableTop);

      // 4 legs at corners
      var legGeom = new THREE.CylinderGeometry(0.03, 0.03, 0.72, 8);
      var offsets = [
        { x: -w/2 + 0.1, z: -h/2 + 0.1 },
        { x: w/2 - 0.1, z: -h/2 + 0.1 },
        { x: -w/2 + 0.1, z: h/2 - 0.1 },
        { x: w/2 - 0.1, z: h/2 - 0.1 }
      ];
      offsets.forEach(function (off) {
        var tLeg = new THREE.Mesh(legGeom, legMat);
        tLeg.position.set(off.x, 0.36, off.z);
        tLeg.castShadow = true;
        group.add(tLeg);
      });

      // Table runner (Camino de mesa)
      if (elem.mesaConfig && elem.mesaConfig.caminoColor && elem.mesaConfig.caminoColor !== 'ninguno') {
        var runnerMat = new THREE.MeshStandardMaterial({
          color: getHexColor(elem.mesaConfig.caminoColor, 0xc9a96e),
          roughness: 0.5
        });
        var runner = new THREE.Mesh(new THREE.BoxGeometry(w, 0.002, 0.4), runnerMat);
        runner.position.y = 0.776;
        group.add(runner);
      }

      // Sweetheart or honor table special chairs & tableware
      if (elem.type === 'table_honor_bride' || elem.type === 'table_honor_xv') {
        _addChairsLine(group, -h/2 - 0.18, w, numChairs, 0.75, Math.PI); // facing South/table center
        if (elem.mesaConfig) {
          _addTablewareLine(group, -h/2 + 0.12, w, numChairs, elem.mesaConfig, Math.PI);
        }
      } else if (elem.type === 'table_marble_square' && numChairs >= 6 && numChairs <= 12) {
        // Marble rectangular (6–12p): lados largos + cabeceras exactas para que coincida con el número de invitados
        var topN = numChairs >= 11 ? 4 : 3;
        var botN = numChairs >= 11 ? 4 : 3;
        var resto = numChairs - topN - botN;
        var leftN = Math.ceil(resto / 2);
        var rightN = Math.floor(resto / 2);
        _addChairsLine(group, -h/2 - 0.18, w - 0.2, topN, 0.75, Math.PI);
        _addChairsLine(group, h/2 + 0.18, w - 0.2, botN, 0.75, 0);
        if (leftN > 0) _addChairsLineZ(group, -w/2 - 0.18, h - 0.3, leftN, 0.75, -Math.PI / 2);
        if (rightN > 0) _addChairsLineZ(group, w/2 + 0.18, h - 0.3, rightN, 0.75, Math.PI / 2);
        if (elem.mesaConfig) {
          _addTablewareLine(group, -h/2 + 0.12, w - 0.2, topN, elem.mesaConfig, Math.PI);
          _addTablewareLine(group, h/2 - 0.12, w - 0.2, botN, elem.mesaConfig, 0);
          if (leftN > 0) _addTablewareLineZ(group, -w/2 + 0.12, h - 0.3, leftN, elem.mesaConfig, -Math.PI / 2);
          if (rightN > 0) _addTablewareLineZ(group, w/2 - 0.12, h - 0.3, rightN, elem.mesaConfig, Math.PI / 2);
        }
      } else if (shape === 'square' && numChairs === 10) {
        // Configuration: 3 chairs on left/right sides (Z axis), 2 chairs on top/bottom sides (X axis)
        // Cabeceras (X axis): 2 top (Z axis negative) and 2 bottom (Z axis positive)
        _addChairsLine(group, -h/2 - 0.18, w - 0.4, 2, 0.75, Math.PI); // Top (facing South/table center)
        _addChairsLine(group, h/2 + 0.18, w - 0.4, 2, 0.75, 0); // Bottom (facing North/table center)
        // Costados (Z axis): 3 left (X axis negative) and 3 right (X axis positive)
        _addChairsLineZ(group, -w/2 - 0.18, h - 0.4, 3, 0.75, -Math.PI / 2); // Left (facing East/table center)
        _addChairsLineZ(group, w/2 + 0.18, h - 0.4, 3, 0.75, Math.PI / 2); // Right (facing West/table center)

        if (elem.mesaConfig) {
          _addTablewareLine(group, -h/2 + 0.12, w - 0.4, 2, elem.mesaConfig, Math.PI);
          _addTablewareLine(group, h/2 - 0.12, w - 0.4, 2, elem.mesaConfig, 0);
          _addTablewareLineZ(group, -w/2 + 0.12, h - 0.4, 3, elem.mesaConfig, -Math.PI / 2);
          _addTablewareLineZ(group, w/2 - 0.12, h - 0.4, 3, elem.mesaConfig, Math.PI / 2);
        }
      } else {
        // Standard rectangular table chairs & tableware on long edges (conserva sillas impares)
        var side1 = Math.ceil(numChairs / 2);
        var side2 = Math.floor(numChairs / 2);
        if (side1 > 0) {
          _addChairsLine(group, -h/2 - 0.18, w, side1, 0.75, Math.PI); // Side 1 (facing South/table center)
          if (side2 > 0) _addChairsLine(group, h/2 + 0.18, w, side2, 0.75, 0); // Side 2 (facing North/table center)
          if (elem.mesaConfig) {
            _addTablewareLine(group, -h/2 + 0.12, w, side1, elem.mesaConfig, Math.PI);
            if (side2 > 0) _addTablewareLine(group, h/2 - 0.12, w, side2, elem.mesaConfig, 0);
          }
        }
      }

    } else if (elem.type === 'table_imperial') {
      // Long rectangular table
      tableTop = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, h), clothMat);
      tableTop.position.y = 0.75;
      tableTop.castShadow = true;
      group.add(tableTop);

      // Support legs (every 2.4 meters)
      var numLegPairs = Math.max(2, Math.ceil(w / 2.4));
      var legG = new THREE.CylinderGeometry(0.04, 0.04, 0.72, 8);
      for (var li = 0; li < numLegPairs; li++) {
        var lx = -w/2 + (w / (numLegPairs - 1)) * li;
        var legL = new THREE.Mesh(legG, legMat);
        legL.position.set(lx, 0.36, -h/2 + 0.1);
        group.add(legL);

        var legR = new THREE.Mesh(legG, legMat);
        legR.position.set(lx, 0.36, h/2 - 0.1);
        group.add(legR);
      }

      // Table runner (Camino de mesa)
      if (elem.mesaConfig && elem.mesaConfig.caminoColor && elem.mesaConfig.caminoColor !== 'ninguno') {
        var runnerMat = new THREE.MeshStandardMaterial({
          color: getHexColor(elem.mesaConfig.caminoColor, 0xc9a96e),
          roughness: 0.5
        });
        var runner = new THREE.Mesh(new THREE.BoxGeometry(w, 0.002, 0.4), runnerMat);
        runner.position.y = 0.776;
        group.add(runner);
      }

      // Chairs and tableware on both long edges (minus 6 end chairs)
      var sideChairs = Math.max(0, Math.floor((numChairs - 6) / 2));
      _addChairsLine(group, -h/2 - 0.18, w - 0.8, sideChairs, 0.75, Math.PI); // Top side (facing South/table center)
      _addChairsLine(group, h/2 + 0.18, w - 0.8, sideChairs, 0.75, 0); // Bottom side (facing North/table center)
      
      // Chairs on both short ends (3 chairs on each end)
      _addChairsLineZ(group, -w/2 - 0.18, h - 0.4, 3, 0.75, -Math.PI / 2); // Left end (facing East)
      _addChairsLineZ(group, w/2 + 0.18, h - 0.4, 3, 0.75, Math.PI / 2); // Right end (facing West)

      if (elem.mesaConfig) {
        _addTablewareLine(group, -h/2 + 0.12, w - 0.8, sideChairs, elem.mesaConfig, Math.PI);
        _addTablewareLine(group, h/2 - 0.12, w - 0.8, sideChairs, elem.mesaConfig, 0);
        
        _addTablewareLineZ(group, -w/2 + 0.12, h - 0.4, 3, elem.mesaConfig, -Math.PI / 2); // Left tableware
        _addTablewareLineZ(group, w/2 - 0.12, h - 0.4, 3, elem.mesaConfig, Math.PI / 2); // Right tableware
      }

    } else if (elem.type === 'table_umbrella') {
      // Table
      tableTop = new THREE.Mesh(new THREE.CylinderGeometry(w/2, w/2, 0.05, 16), clothMat);
      tableTop.position.y = 0.75;
      group.add(tableTop);

      // Umbrella pole
      var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.6, 8), legMat);
      pole.position.y = 1.3;
      group.add(pole);

      // Table runner (Camino de mesa)
      if (elem.mesaConfig && elem.mesaConfig.caminoColor && elem.mesaConfig.caminoColor !== 'ninguno') {
        var runnerMat = new THREE.MeshStandardMaterial({
          color: getHexColor(elem.mesaConfig.caminoColor, 0xc9a96e),
          roughness: 0.5
        });
        var runner = new THREE.Mesh(new THREE.BoxGeometry(w, 0.002, 0.4), runnerMat);
        runner.position.y = 0.776;
        group.add(runner);
      }

      // Tableware
      if (elem.mesaConfig) {
        _addTablewareRadial(group, w/2, numChairs, elem.mesaConfig);
      }

      // Umbrella cone canvas
      var canvasMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 });
      var canvas = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1.4, 0.6, 12, 1, true), canvasMat);
      canvas.position.y = 2.3;
      canvas.castShadow = true;
      group.add(canvas);

      // Radial chairs
      _addChairsRadial(group, w/2 + 0.18, numChairs, 0.75);

    } else if (elem.type === 'lounge_set') {
      // Sala lounge: 4 bancas de madera con cojín alrededor de una mesa de centro
      // Bancas largas en molinete: cada una ocupa todo su lado sin chocar en las esquinas
      var cojinMat = new THREE.MeshStandardMaterial({ color: parseColor(elem.color, elem.type), roughness: 0.8 });
      var bancaMat = new THREE.MeshStandardMaterial({ color: COLORS.woodDark, roughness: 0.6 });
      var fondo = Math.min(0.45, Math.min(w, h) * 0.2);
      function _banca(largo, x, z, rotY) {
        var b = new THREE.Group();
        var asiento = new THREE.Mesh(new THREE.BoxGeometry(largo, 0.06, fondo), bancaMat);
        asiento.position.y = 0.42;
        asiento.castShadow = true;
        b.add(asiento);
        [-1, 1].forEach(function (lx) {
          [-1, 1].forEach(function (lz) {
            var pata = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.4, 0.06), bancaMat);
            pata.position.set(lx * (largo / 2 - 0.08), 0.2, lz * (fondo / 2 - 0.06));
            pata.castShadow = true;
            b.add(pata);
          });
        });
        var cojin = new THREE.Mesh(new THREE.BoxGeometry(largo - 0.06, 0.07, fondo - 0.04), cojinMat);
        cojin.position.y = 0.485;
        b.add(cojin);
        b.position.set(x, 0, z);
        b.rotation.y = rotY;
        group.add(b);
      }
      var lx = w - fondo, lz = h - fondo;
      _banca(lx, -fondo / 2, -h / 2 + fondo / 2, 0);          // arriba
      _banca(lz, w / 2 - fondo / 2, -fondo / 2, Math.PI / 2);  // derecha
      _banca(lx, fondo / 2, h / 2 - fondo / 2, 0);            // abajo
      _banca(lz, -w / 2 + fondo / 2, fondo / 2, Math.PI / 2); // izquierda

      // Mesa de centro pequeña
      var mc = Math.min(0.7, (Math.min(w, h) - 2 * fondo) * 0.5);
      var coffeeTable = new THREE.Mesh(
        new THREE.BoxGeometry(mc, 0.04, mc),
        new THREE.MeshStandardMaterial({ color: COLORS.woodDark, roughness: 0.5 })
      );
      coffeeTable.position.set(0, 0.42, 0);
      coffeeTable.castShadow = true;
      group.add(coffeeTable);
      var mcPata = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.4, 10), bancaMat);
      mcPata.position.set(0, 0.2, 0);
      group.add(mcPata);

    } else if (elem.type === 'table_periquera' || elem.type === 'table_periquera_umbrella') {
      // High bar table with cylindrical pedestal
      var perMat = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.8, roughness: 0.2 });

      // Circular foot base
      var perBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.04, 16), perMat);
      perBase.position.y = 0.02;
      perBase.castShadow = true;
      perBase.receiveShadow = true;
      group.add(perBase);

      // Thin cylindrical pedestal
      var perPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.06, 8), perMat);
      perPedestal.position.y = 0.57;
      perPedestal.castShadow = true;
      group.add(perPedestal);

      // Small round top
      var perTopMat = new THREE.MeshStandardMaterial({ color: colorNum, roughness: 0.4 });
      // Periquera rectangular (forma: 'rectangular'): cubierta de w × h
      var perTop = new THREE.Mesh((elem.forma === 'rectangular' || elem.forma === 'cuadrada') ? new THREE.BoxGeometry(w, 0.04, h) : new THREE.CylinderGeometry(w / 2, w / 2, 0.04, 24), perTopMat);
      perTop.position.y = 1.12;
      perTop.castShadow = true;
      group.add(perTop);

      // Bancos altos alrededor (asiento a 0.78 m, poste, aro para los pies y base)
      var bancoMat = new THREE.MeshStandardMaterial({ color: 0x3f3f46, metalness: 0.6, roughness: 0.35 });
      var asientoMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 });
      var nBancos = Math.max(0, numChairs);
      var rBanco = w / 2 + 0.32;
      for (var bi = 0; bi < nBancos; bi++) {
        var ang = (bi / nBancos) * Math.PI * 2 + Math.PI / 4;
        var banco = new THREE.Group();
        var bAsiento = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 16), asientoMat);
        bAsiento.position.y = 0.78;
        bAsiento.castShadow = true;
        banco.add(bAsiento);
        var bPoste = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.76, 8), bancoMat);
        bPoste.position.y = 0.38;
        banco.add(bPoste);
        var bAro = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.012, 6, 16), bancoMat);
        bAro.rotation.x = Math.PI / 2;
        bAro.position.y = 0.3;
        banco.add(bAro);
        var bBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.02, 16), bancoMat);
        bBase.position.y = 0.01;
        banco.add(bBase);
        banco.position.set(Math.cos(ang) * rBanco, 0, Math.sin(ang) * rBanco);
        group.add(banco);
      }

      // Sombrilla: poste al centro y lona de ≈ 2.2 m
      if (elem.type === 'table_periquera_umbrella') {
        // Base de la sombrilla en el piso y poste desde la base
        var sbBase = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.5), new THREE.MeshStandardMaterial({ color: 0x1f1f23, roughness: 0.7 }));
        sbBase.position.y = 0.035;
        sbBase.castShadow = true;
        sbBase.receiveShadow = true;
        group.add(sbBase);
        var perPole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.7, 8), perMat);
        perPole.position.y = 1.35;
        perPole.castShadow = true;
        group.add(perPole);
        // Lona abierta en gajos (8 lados) con remate arriba, color de la periquera o marfil
        var lonaColor = elem.sombrillaColor ? parseColor(elem.sombrillaColor, elem.type) : 0xf5efe3;
        var perLona = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.5, 8, 1, true),
          new THREE.MeshStandardMaterial({ color: lonaColor, roughness: 0.85, side: THREE.DoubleSide }));
        perLona.position.y = 2.55;
        perLona.castShadow = true;
        group.add(perLona);
        var perRemate = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), perMat);
        perRemate.position.y = 2.82;
        group.add(perRemate);
      }

    } else if (elem.type === 'table_buffet') {
      // Buffet table with chafing dishes
      var bufTableMat = new THREE.MeshStandardMaterial({ color: colorNum, roughness: 0.4 });
      var bufLegMat = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.7, roughness: 0.3 });

      // Table top
      var bufTop = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, h), bufTableMat);
      bufTop.position.y = 0.8;
      bufTop.castShadow = true;
      bufTop.receiveShadow = true;
      group.add(bufTop);

      // 4 legs at corners
      var bufLegGeom = new THREE.CylinderGeometry(0.03, 0.03, 0.77, 8);
      var bufOffsets = [
        { x: -w / 2 + 0.1, z: -h / 2 + 0.1 },
        { x: w / 2 - 0.1, z: -h / 2 + 0.1 },
        { x: -w / 2 + 0.1, z: h / 2 - 0.1 },
        { x: w / 2 - 0.1, z: h / 2 - 0.1 }
      ];
      bufOffsets.forEach(function(off) {
        var bLeg = new THREE.Mesh(bufLegGeom, bufLegMat);
        bLeg.position.set(off.x, 0.385, off.z);
        bLeg.castShadow = true;
        group.add(bLeg);
      });

      // 3 chafing dishes on top (stainless steel)
      var chaferMat = new THREE.MeshStandardMaterial({ color: 0xc0c0c0, metalness: 0.85, roughness: 0.15 });
      var chaferSpacing = w / 4;
      for (var ci = -1; ci <= 1; ci++) {
        // Tray base
        var chaferBase = new THREE.Mesh(new THREE.BoxGeometry(w * 0.22, 0.04, h * 0.5), chaferMat);
        chaferBase.position.set(ci * chaferSpacing, 0.845, 0);
        chaferBase.castShadow = true;
        group.add(chaferBase);

        // Lid (half cylinder approximation using a flattened box with rounded top)
        var chaferLid = new THREE.Mesh(new THREE.BoxGeometry(w * 0.20, 0.08, h * 0.45), chaferMat);
        chaferLid.position.set(ci * chaferSpacing, 0.905, 0);
        chaferLid.castShadow = true;
        group.add(chaferLid);

        // Handle knob on lid
        var knob = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), chaferMat);
        knob.position.set(ci * chaferSpacing, 0.955, 0);
        knob.castShadow = true;
        group.add(knob);
      }

    } else if (elem.type === 'table_cake') {
      // Cake table with 3-tier wedding cake
      var cakeTableMat = new THREE.MeshStandardMaterial({ color: colorNum, roughness: 0.4 });
      var cakeLegMat = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.7, roughness: 0.3 });

      // Table top
      var cakeTop = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, h), cakeTableMat);
      cakeTop.position.y = 0.75;
      cakeTop.castShadow = true;
      cakeTop.receiveShadow = true;
      group.add(cakeTop);

      // 4 legs
      var cakeLegGeom = new THREE.CylinderGeometry(0.03, 0.03, 0.72, 8);
      var cakeLegOffs = [
        { x: -w / 2 + 0.1, z: -h / 2 + 0.1 },
        { x: w / 2 - 0.1, z: -h / 2 + 0.1 },
        { x: -w / 2 + 0.1, z: h / 2 - 0.1 },
        { x: w / 2 - 0.1, z: h / 2 - 0.1 }
      ];
      cakeLegOffs.forEach(function(off) {
        var ckLeg = new THREE.Mesh(cakeLegGeom, cakeLegMat);
        ckLeg.position.set(off.x, 0.36, off.z);
        ckLeg.castShadow = true;
        group.add(ckLeg);
      });

      // 3-tier wedding cake
      var cakeWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
      var cakeGold = new THREE.MeshStandardMaterial({ color: COLORS.gold, metalness: 0.6, roughness: 0.3 });

      // Bottom tier
      var tier1 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 24), cakeWhite);
      tier1.position.set(0, 0.845, 0);
      tier1.castShadow = true;
      group.add(tier1);
      // Gold band
      var band1 = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.015, 24), cakeGold);
      band1.position.set(0, 0.78, 0);
      group.add(band1);

      // Middle tier
      var tier2 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 24), cakeWhite);
      tier2.position.set(0, 0.975, 0);
      tier2.castShadow = true;
      group.add(tier2);
      // Gold band
      var band2 = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.015, 24), cakeGold);
      band2.position.set(0, 0.92, 0);
      group.add(band2);

      // Top tier
      var tier3 = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.10, 24), cakeWhite);
      tier3.position.set(0, 1.085, 0);
      tier3.castShadow = true;
      group.add(tier3);
      // Gold band
      var band3 = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.015, 24), cakeGold);
      band3.position.set(0, 1.04, 0);
      group.add(band3);

      // Topper sphere
      var topper = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 12), cakeGold);
      topper.position.set(0, 1.165, 0);
      topper.castShadow = true;
      group.add(topper);

    } else if (elem.type === 'table_gifts') {
      // Gift table with gift boxes
      var giftTableMat = new THREE.MeshStandardMaterial({ color: colorNum, roughness: 0.4 });
      var giftLegMat = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.7, roughness: 0.3 });

      // Table top
      var giftTop = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, h), giftTableMat);
      giftTop.position.y = 0.75;
      giftTop.castShadow = true;
      giftTop.receiveShadow = true;
      group.add(giftTop);

      // 4 legs
      var giftLegGeom = new THREE.CylinderGeometry(0.03, 0.03, 0.72, 8);
      var giftLegOffs = [
        { x: -w / 2 + 0.1, z: -h / 2 + 0.1 },
        { x: w / 2 - 0.1, z: -h / 2 + 0.1 },
        { x: -w / 2 + 0.1, z: h / 2 - 0.1 },
        { x: w / 2 - 0.1, z: h / 2 - 0.1 }
      ];
      giftLegOffs.forEach(function(off) {
        var gLeg = new THREE.Mesh(giftLegGeom, giftLegMat);
        gLeg.position.set(off.x, 0.36, off.z);
        gLeg.castShadow = true;
        group.add(gLeg);
      });

      // Gift boxes with different sizes and colors
      var giftColors = [
        { color: COLORS.gold, w: 0.18, h: 0.16, d: 0.18, x: -0.25, z: -0.08 },
        { color: COLORS.pink, w: 0.14, h: 0.12, d: 0.14, x: 0.10, z: 0.10 },
        { color: 0x7c3aed, w: 0.16, h: 0.20, d: 0.16, x: 0.30, z: -0.05 },
        { color: COLORS.gold, w: 0.12, h: 0.10, d: 0.12, x: -0.05, z: 0.12 }
      ];
      giftColors.forEach(function(g) {
        var gMat = new THREE.MeshStandardMaterial({ color: g.color, roughness: 0.4 });
        var gBox = new THREE.Mesh(new THREE.BoxGeometry(g.w, g.h, g.d), gMat);
        gBox.position.set(g.x, 0.775 + g.h / 2, g.z);
        gBox.castShadow = true;
        group.add(gBox);

        // Ribbon on top
        var ribbonMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
        var ribbon = new THREE.Mesh(new THREE.BoxGeometry(g.w + 0.01, 0.015, 0.025), ribbonMat);
        ribbon.position.set(g.x, 0.775 + g.h + 0.007, g.z);
        group.add(ribbon);
      });

    } else if (elem.type === 'table_candy') {
      // Candy bar table with glass jars
      var candyTableMat = new THREE.MeshStandardMaterial({ color: colorNum, roughness: 0.4 });
      var candyLegMat = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.7, roughness: 0.3 });

      // Table top
      var candyTop = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, h), candyTableMat);
      candyTop.position.y = 0.75;
      candyTop.castShadow = true;
      candyTop.receiveShadow = true;
      group.add(candyTop);

      // 4 legs
      var candyLegGeom = new THREE.CylinderGeometry(0.03, 0.03, 0.72, 8);
      var candyLegOffs = [
        { x: -w / 2 + 0.1, z: -h / 2 + 0.1 },
        { x: w / 2 - 0.1, z: -h / 2 + 0.1 },
        { x: -w / 2 + 0.1, z: h / 2 - 0.1 },
        { x: w / 2 - 0.1, z: h / 2 - 0.1 }
      ];
      candyLegOffs.forEach(function(off) {
        var cLeg = new THREE.Mesh(candyLegGeom, candyLegMat);
        cLeg.position.set(off.x, 0.36, off.z);
        cLeg.castShadow = true;
        group.add(cLeg);
      });

      // Glass jars (transparent look)
      var glassMat = new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        roughness: 0.1,
        metalness: 0.1,
        transparent: true,
        opacity: 0.45
      });
      var jarPositions = [
        { x: -0.30, z: 0, r: 0.07, jarH: 0.20 },
        { x: -0.05, z: 0.05, r: 0.08, jarH: 0.24 },
        { x: 0.20, z: -0.03, r: 0.06, jarH: 0.18 },
        { x: 0.40, z: 0.04, r: 0.07, jarH: 0.22 }
      ];
      jarPositions.forEach(function(jp) {
        // Jar body (open cylinder)
        var jar = new THREE.Mesh(
          new THREE.CylinderGeometry(jp.r, jp.r, jp.jarH, 16, 1, true),
          glassMat
        );
        jar.position.set(jp.x, 0.775 + jp.jarH / 2, jp.z);
        jar.castShadow = true;
        group.add(jar);

        // Jar bottom disc
        var jarBottom = new THREE.Mesh(
          new THREE.CylinderGeometry(jp.r, jp.r, 0.005, 16),
          glassMat
        );
        jarBottom.position.set(jp.x, 0.7775, jp.z);
        group.add(jarBottom);

        // Candy fill inside (opaque colored cylinder)
        var candyFillMat = new THREE.MeshStandardMaterial({
          color: [0xf472b6, 0x60a5fa, 0xfbbf24, 0xa78bfa][Math.floor(Math.random() * 4)],
          roughness: 0.6
        });
        var fill = new THREE.Mesh(
          new THREE.CylinderGeometry(jp.r - 0.01, jp.r - 0.01, jp.jarH * 0.6, 16),
          candyFillMat
        );
        fill.position.set(jp.x, 0.775 + jp.jarH * 0.3, jp.z);
        group.add(fill);
      });

    } else if (elem.type === 'table_kids') {
      // Kids table — small, low, colorful
      var kidsTopMat = new THREE.MeshStandardMaterial({ color: colorNum, roughness: 0.4 });
      var kidsLegMat = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.7, roughness: 0.3 });

      // Short table top at 0.55m
      var kidsTop = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, h), kidsTopMat);
      kidsTop.position.y = 0.55;
      kidsTop.castShadow = true;
      kidsTop.receiveShadow = true;
      group.add(kidsTop);

      // 4 short legs
      var kidsLegGeom = new THREE.CylinderGeometry(0.025, 0.025, 0.53, 8);
      var kidsLegOffs = [
        { x: -w / 2 + 0.08, z: -h / 2 + 0.08 },
        { x: w / 2 - 0.08, z: -h / 2 + 0.08 },
        { x: -w / 2 + 0.08, z: h / 2 - 0.08 },
        { x: w / 2 - 0.08, z: h / 2 - 0.08 }
      ];
      kidsLegOffs.forEach(function(off) {
        var kLeg = new THREE.Mesh(kidsLegGeom, kidsLegMat);
        kLeg.position.set(off.x, 0.265, off.z);
        kLeg.castShadow = true;
        group.add(kLeg);
      });

    } else if (elem.type === 'table_honor_king') {
      // Two ornate imperial thrones side by side (no table)
      var throneMat = new THREE.MeshStandardMaterial({ color: COLORS.gold, metalness: 0.6, roughness: 0.3 });
      var throneVelvet = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.8 });

      for (var ti = -1; ti <= 1; ti += 2) {
        var throneX = ti * 0.4;

        // Seat
        var tSeat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.50), throneVelvet);
        tSeat.position.set(throneX, 0.42, 0);
        tSeat.castShadow = true;
        group.add(tSeat);

        // Seat base / frame
        var tBase = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.39, 0.55), throneMat);
        tBase.position.set(throneX, 0.195, 0);
        tBase.castShadow = true;
        group.add(tBase);

        // High backrest
        var tBack = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.95, 0.06), throneMat);
        tBack.position.set(throneX, 0.925, 0.25);
        tBack.castShadow = true;
        group.add(tBack);

        // Backrest velvet padding
        var tBackPad = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.85, 0.03), throneVelvet);
        tBackPad.position.set(throneX, 0.895, 0.22);
        group.add(tBackPad);

        // Backrest crown / arch top
        var tCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 16, 1, false, 0, Math.PI), throneMat);
        tCrown.rotation.z = Math.PI / 2;
        tCrown.rotation.y = Math.PI / 2;
        tCrown.position.set(throneX, 1.40, 0.25);
        tCrown.castShadow = true;
        group.add(tCrown);

        // Left armrest
        var tArmL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.25, 0.45), throneMat);
        tArmL.position.set(throneX - 0.28, 0.575, 0.02);
        tArmL.castShadow = true;
        group.add(tArmL);

        // Right armrest
        var tArmR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.25, 0.45), throneMat);
        tArmR.position.set(throneX + 0.28, 0.575, 0.02);
        tArmR.castShadow = true;
        group.add(tArmR);

        // Armrest top pads
        var armTopGeom = new THREE.BoxGeometry(0.08, 0.04, 0.48);
        var tArmTopL = new THREE.Mesh(armTopGeom, throneMat);
        tArmTopL.position.set(throneX - 0.28, 0.70, 0.02);
        group.add(tArmTopL);
        var tArmTopR = new THREE.Mesh(armTopGeom, throneMat);
        tArmTopR.position.set(throneX + 0.28, 0.70, 0.02);
        group.add(tArmTopR);
      }

    } else if (elem.type === 'table_shots') {
      // Shots cart with wheels, handle, and bottles
      var cartMat = new THREE.MeshStandardMaterial({ color: colorNum, roughness: 0.4 });
      var cartMetalMat = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.8, roughness: 0.2 });

      // Cart surface
      var cartTop = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, h), cartMat);
      cartTop.position.y = 0.90;
      cartTop.castShadow = true;
      cartTop.receiveShadow = true;
      group.add(cartTop);

      // Lower shelf
      var cartShelf = new THREE.Mesh(new THREE.BoxGeometry(w - 0.06, 0.03, h - 0.06), cartMat);
      cartShelf.position.y = 0.45;
      cartShelf.castShadow = true;
      group.add(cartShelf);

      // 4 legs connecting shelves
      var cartLegGeom = new THREE.CylinderGeometry(0.02, 0.02, 0.86, 8);
      var cartLegOffs = [
        { x: -w / 2 + 0.06, z: -h / 2 + 0.06 },
        { x: w / 2 - 0.06, z: -h / 2 + 0.06 },
        { x: -w / 2 + 0.06, z: h / 2 - 0.06 },
        { x: w / 2 - 0.06, z: h / 2 - 0.06 }
      ];
      cartLegOffs.forEach(function(off) {
        var crtLeg = new THREE.Mesh(cartLegGeom, cartMetalMat);
        crtLeg.position.set(off.x, 0.47, off.z);
        crtLeg.castShadow = true;
        group.add(crtLeg);
      });

      // 4 small wheels at corners
      var wheelGeom = new THREE.CylinderGeometry(0.04, 0.04, 0.03, 12);
      cartLegOffs.forEach(function(off) {
        var wheel = new THREE.Mesh(wheelGeom, cartMetalMat);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(off.x, 0.04, off.z);
        wheel.castShadow = true;
        group.add(wheel);
      });

      // Handle bar on one end (along -z side)
      var handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, w - 0.10, 8), cartMetalMat);
      handleBar.rotation.z = Math.PI / 2;
      handleBar.position.set(0, 1.10, -h / 2 + 0.04);
      handleBar.castShadow = true;
      group.add(handleBar);

      // Handle uprights
      var handleUpGeom = new THREE.CylinderGeometry(0.015, 0.015, 0.20, 8);
      var hUpL = new THREE.Mesh(handleUpGeom, cartMetalMat);
      hUpL.position.set(-w / 2 + 0.10, 1.0, -h / 2 + 0.04);
      group.add(hUpL);
      var hUpR = new THREE.Mesh(handleUpGeom, cartMetalMat);
      hUpR.position.set(w / 2 - 0.10, 1.0, -h / 2 + 0.04);
      group.add(hUpR);

      // Small bottles on top (row of thin cylinders)
      var bottleMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.3, metalness: 0.2 });
      var numBottles = Math.max(3, Math.floor(w / 0.08));
      var bottleSpacing = (w - 0.16) / (numBottles - 1);
      for (var bi = 0; bi < numBottles; bi++) {
        var bx = -w / 2 + 0.08 + bi * bottleSpacing;
        var bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.14, 8), bottleMat);
        bottle.position.set(bx, 0.99, 0);
        bottle.castShadow = true;
        group.add(bottle);

        // Bottle cap
        var capMat = new THREE.MeshStandardMaterial({ color: COLORS.metal, metalness: 0.8, roughness: 0.2 });
        var cap = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.02, 8), capMat);
        cap.position.set(bx, 1.07, 0);
        group.add(cap);
      }

    } else if (elem.type === 'cart_elotes') {
      // Carretilla: caja de madera inclinada sobre una rueda al frente, dos patas y dos manijas atrás, llena de elotes
      var madera = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.8 });
      var fierro = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.7, roughness: 0.35 });
      var elote = new THREE.MeshStandardMaterial({ color: 0xf2c94c, roughness: 0.6 });
      var hoja = new THREE.MeshStandardMaterial({ color: 0x9cbf5a, roughness: 0.8 });
      var largo = Math.max(w, h), ancho = Math.min(w, h);
      var carr = new THREE.Group();
      var caja = new THREE.Group();
      var fondo = new THREE.Mesh(new THREE.BoxGeometry(largo * 0.7, 0.04, ancho * 0.9), madera);
      caja.add(fondo);
      [[0, ancho * 0.45, largo * 0.7, ancho], [0, -ancho * 0.45, largo * 0.7, ancho]].forEach(function (p) {
        var lado = new THREE.Mesh(new THREE.BoxGeometry(p[2], 0.28, 0.03), madera);
        lado.position.set(0, 0.14, p[1]); caja.add(lado);
      });
      [largo * 0.35, -largo * 0.35].forEach(function (x) {
        var tapa = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.28, ancho * 0.9), madera);
        tapa.position.set(x, 0.14, 0); caja.add(tapa);
      });
      // Elotes acostados, unos sobre otros
      for (var ei = 0; ei < 18; ei++) {
        var fila = ei % 6, capa = Math.floor(ei / 6);
        var e1 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, largo * 0.32, 8), ei % 4 === 0 ? hoja : elote);
        e1.rotation.z = Math.PI / 2;
        e1.position.set((ei % 2 ? 0.1 : -0.1) * largo, 0.07 + capa * 0.06, -ancho * 0.36 + fila * ancho * 0.145);
        caja.add(e1);
      }
      caja.position.set(largo * 0.05, 0.42, 0);
      caja.rotation.z = -0.08;
      carr.add(caja);
      var rueda = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 18), fierro);
      rueda.rotation.x = Math.PI / 2; rueda.position.set(largo * 0.38, 0.2, 0); carr.add(rueda);
      [ancho * 0.3, -ancho * 0.3].forEach(function (z) {
        var manija = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, largo * 0.55, 8), fierro);
        manija.rotation.z = Math.PI / 2 - 0.15; manija.position.set(-largo * 0.4, 0.5, z); carr.add(manija);
        var pata = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 8), fierro);
        pata.position.set(-largo * 0.25, 0.2, z); carr.add(pata);
      });
      carr.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      if (h > w) carr.rotation.y = Math.PI / 2;
      group.add(carr);
    } else if (elem.type === 'cart_esquites') {
      var cartMat = new THREE.MeshStandardMaterial({ color: colorNum, roughness: 0.5 });
      var metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.1 });
      var blackMetalMat = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.8, roughness: 0.2 });

      var cartTop = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, h), cartMat);
      cartTop.position.y = 0.90;
      cartTop.castShadow = true;
      cartTop.receiveShadow = true;
      group.add(cartTop);

      var cartShelf = new THREE.Mesh(new THREE.BoxGeometry(w - 0.06, 0.03, h - 0.06), cartMat);
      cartShelf.position.y = 0.45;
      cartShelf.castShadow = true;
      group.add(cartShelf);

      var legGeom = new THREE.CylinderGeometry(0.02, 0.02, 0.86, 8);
      var legOffs = [
        { x: -w / 2 + 0.06, z: -h / 2 + 0.06 },
        { x: w / 2 - 0.06, z: -h / 2 + 0.06 },
        { x: -w / 2 + 0.06, z: h / 2 - 0.06 },
        { x: w / 2 - 0.06, z: h / 2 - 0.06 }
      ];
      legOffs.forEach(function(off) {
        var leg = new THREE.Mesh(legGeom, blackMetalMat);
        leg.position.set(off.x, 0.47, off.z);
        leg.castShadow = true;
        group.add(leg);
      });

      var wheelGeom = new THREE.CylinderGeometry(0.04, 0.04, 0.03, 12);
      legOffs.forEach(function(off) {
        var wheel = new THREE.Mesh(wheelGeom, blackMetalMat);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(off.x, 0.04, off.z);
        wheel.castShadow = true;
        group.add(wheel);
      });

      var handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, w - 0.10, 8), blackMetalMat);
      handleBar.rotation.z = Math.PI / 2;
      handleBar.position.set(0, 1.10, -h / 2 + 0.04);
      handleBar.castShadow = true;
      group.add(handleBar);

      var handleUpGeom = new THREE.CylinderGeometry(0.015, 0.015, 0.20, 8);
      var hUpL = new THREE.Mesh(handleUpGeom, blackMetalMat);
      hUpL.position.set(-w / 2 + 0.10, 1.0, -h / 2 + 0.04);
      group.add(hUpL);
      var hUpR = new THREE.Mesh(handleUpGeom, blackMetalMat);
      hUpR.position.set(w / 2 - 0.10, 1.0, -h / 2 + 0.04);
      group.add(hUpR);

      var pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 16), metalMat);
      pot.position.set(-w / 4, 1.04, 0);
      pot.castShadow = true;
      group.add(pot);

      var potLid = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.02, 16), metalMat);
      potLid.position.set(-w / 4, 1.17, 0);
      group.add(potLid);

      var potHandle = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.01, 8, 12), metalMat);
      potHandle.position.set(-w / 4, 1.20, 0);
      group.add(potHandle);

      var jarGeom = new THREE.CylinderGeometry(0.04, 0.04, 0.10, 12);
      
      var mayoMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
      var mayoJar = new THREE.Mesh(jarGeom, mayoMat);
      mayoJar.position.set(w / 4, 0.97, -0.10);
      mayoJar.castShadow = true;
      group.add(mayoJar);

      var cheeseMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.6 });
      var cheeseJar = new THREE.Mesh(jarGeom, cheeseMat);
      cheeseJar.position.set(w / 4, 0.97, 0);
      cheeseJar.castShadow = true;
      group.add(cheeseJar);

      var chiliMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 });
      var chiliJar = new THREE.Mesh(jarGeom, chiliMat);
      chiliJar.position.set(w / 4, 0.97, 0.10);
      chiliJar.castShadow = true;
      group.add(chiliJar);

      var shakerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.02, 12), metalMat);
      shakerCap.position.set(w / 4, 1.03, 0.10);
      group.add(shakerCap);

    } else {
      _buildGenericBox(group, elem, colorNum, 0.85);
    }
  }

  // ─── 4. Entertainment ─────────────────────────────────────
  function _buildEntertainment(group, elem) {
    var w = elem.w;
    var h = elem.h;
    var colorNum = parseColor(elem.color, elem.type);

    if (elem.type.indexOf('dancefloor') === 0) {
      // Dancefloor deck
      var deck = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.08, h),
        new THREE.MeshStandardMaterial({ color: colorNum, roughness: 0.2, metalness: 0.2 })
      );
      deck.position.y = 0.04;
      deck.receiveShadow = true;
      group.add(deck);

      // Gold bevel border (más bajo que la pista para que no la tape)
      var border = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.08, 0.06, h + 0.08),
        new THREE.MeshStandardMaterial({ color: COLORS.gold, metalness: 0.8 })
      );
      border.position.y = 0.03;
      group.add(border);

      // Pixel grids
      if (elem.type === 'dancefloor_pixel') {
        var gridHelper = new THREE.GridHelper(w, Math.floor(w), 0xec4899, 0x8b5cf6);
        gridHelper.position.set(0, 0.085, 0);
        group.add(gridHelper);
      }

    } else if (elem.type === 'dj_booth') {
      // Cabina de DJ: mesa con frente de luz LED, 2 tornamesas (CDJ) y mezcladora, laptop,
      // 2 bocinas en tripié, pantalla detrás y truss con luces robóticas. El público queda del lado +z
      // (al final se voltea si la pista de baile está del otro lado).
      var n0Cabina = group.children.length;
      var negro = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.5, metalness: 0.2 });
      var gris = new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.4, metalness: 0.5 });
      var metalT = new THREE.MeshStandardMaterial({ color: 0xb8bcc4, roughness: 0.3, metalness: 0.8 });
      var pieza = function (gw, gh, gd, mat, x, y, z) { var m = new THREE.Mesh(new THREE.BoxGeometry(gw, gh, gd), mat); m.position.set(x, y, z); m.castShadow = true; group.add(m); return m; };
      // Frente de luz LED (degradado rosa-morado-azul)
      var cvF = document.createElement('canvas'); cvF.width = 256; cvF.height = 64;
      var gF = cvF.getContext('2d'), grF = gF.createLinearGradient(0, 0, 256, 0);
      grF.addColorStop(0, '#F65C7A'); grF.addColorStop(0.5, '#7c3aed'); grF.addColorStop(1, '#0ea5e9');
      gF.fillStyle = grF; gF.fillRect(0, 0, 256, 64);
      gF.fillStyle = 'rgba(255,255,255,0.25)'; for (var lx = 8; lx < 256; lx += 16) for (var ly = 8; ly < 64; ly += 16) gF.fillRect(lx, ly, 4, 4);
      var texF = new THREE.CanvasTexture(cvF);
      pieza(w, 1.0, 0.08, new THREE.MeshStandardMaterial({ map: texF, emissive: 0xffffff, emissiveMap: texF, emissiveIntensity: 0.55 }), 0, 0.5, h / 2 - 0.04);
      pieza(w, 1.0, h - 0.1, negro, 0, 0.5, -0.05);                 // cuerpo de la mesa
      pieza(w + 0.06, 0.05, h + 0.06, gris, 0, 1.02, 0);              // cubierta
      // Tornamesas (CDJ) con su plato y mezcladora al centro
      [-1, 1].forEach(function (s) {
        pieza(0.34, 0.08, 0.42, gris, s * 0.5, 1.09, 0.05);
        var plato = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 24), metalT);
        plato.position.set(s * 0.5, 1.14, 0.08); group.add(plato);
        var luzPlato = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.008, 6, 24), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.8 }));
        luzPlato.rotation.x = Math.PI / 2; luzPlato.position.set(s * 0.5, 1.15, 0.08); group.add(luzPlato);
      });
      pieza(0.36, 0.09, 0.42, negro, 0, 1.095, 0.05);
      for (var kn = 0; kn < 4; kn++) { var perilla = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.03, 8), metalT); perilla.position.set(-0.12 + kn * 0.08, 1.155, -0.05); group.add(perilla); }
      // Laptop abierta a un lado
      var lapX = Math.min(w / 2 - 0.25, 1.05);
      pieza(0.34, 0.015, 0.24, metalT, lapX, 1.06, 0.05);
      var pantallaLap = pieza(0.34, 0.22, 0.012, new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x1e3a8a, emissiveIntensity: 0.6 }), lapX, 1.17, -0.07);
      pantallaLap.rotation.x = -0.25;
      // Bocinas en tripié a los lados
      [-1, 1].forEach(function (s) {
        var bx = s * (w / 2 + 0.55), bz = h / 2 - 0.2;
        for (var p = 0; p < 3; p++) {
          var a = p * Math.PI * 2 / 3;
          var pata = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.1, 6), metalT);
          pata.position.set(bx + Math.cos(a) * 0.2, 0.5, bz + Math.sin(a) * 0.2);
          pata.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); group.add(pata);
        }
        pieza(0.03, 0.8, 0.03, metalT, bx, 1.2, bz);
        var caja = pieza(0.45, 0.72, 0.38, negro, bx, 1.95, bz);
        caja.rotation.y = -s * 0.25;
        [0.12, -0.17].forEach(function (dy, i) {
          var cono = new THREE.Mesh(new THREE.CircleGeometry(i ? 0.14 : 0.07, 20), gris);
          cono.position.set(bx, 1.95 + dy, bz + 0.195); cono.rotation.y = -s * 0.25; group.add(cono);
        });
      });
      // Pantalla detrás del DJ
      var cvP = document.createElement('canvas'); cvP.width = 256; cvP.height = 144;
      var gP = cvP.getContext('2d'), grP = gP.createLinearGradient(0, 0, 256, 144);
      grP.addColorStop(0, '#1e1b4b'); grP.addColorStop(0.5, '#7c3aed'); grP.addColorStop(1, '#F65C7A');
      gP.fillStyle = grP; gP.fillRect(0, 0, 256, 144);
      gP.fillStyle = '#ffffff'; gP.font = 'bold 56px Arial'; gP.textAlign = 'center'; gP.textBaseline = 'middle'; gP.fillText('DJ', 128, 74);
      var texP = new THREE.CanvasTexture(cvP);
      var zFondo = -h / 2 - 0.45;
      pieza(Math.min(w, 2.6) + 0.1, 1.45, 0.06, negro, 0, 2.15, zFondo - 0.04);
      var pantallaDJ = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w, 2.6), 1.35), new THREE.MeshStandardMaterial({ map: texP, emissive: 0xffffff, emissiveMap: texP, emissiveIntensity: 0.6 }));
      pantallaDJ.position.set(0, 2.15, zFondo); group.add(pantallaDJ);
      [-1, 1].forEach(function (s) { pieza(0.05, 1.5, 0.05, metalT, s * Math.min(w, 2.6) * 0.45, 0.75, zFondo - 0.05); });
      // Truss con luces robóticas
      var tx = w / 2 + 0.25, alto = 3.2;
      [-1, 1].forEach(function (s) { pieza(0.18, alto, 0.18, metalT, s * tx, alto / 2, zFondo - 0.3); });
      pieza(2 * tx + 0.18, 0.18, 0.18, metalT, 0, alto, zFondo - 0.3);
      [-0.6, 0, 0.6].forEach(function (f, i) {
        var cab = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.22, 12), negro);
        cab.position.set(f * tx, alto - 0.22, zFondo - 0.3); group.add(cab);
        var cono = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.2, 16, 1, true),
          new THREE.MeshBasicMaterial({ color: [0xF65C7A, 0x38bdf8, 0xa78bfa][i], transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
        cono.position.set(f * tx, alto - 1.35, zFondo + 0.4); cono.rotation.x = 0.45; group.add(cono);
      });
      // El frente (LED y DJ viendo al público) mira hacia la pista de baile más cercana
      var cabina = new THREE.Group();
      group.children.slice(n0Cabina).forEach(function (o) { group.remove(o); cabina.add(o); });
      group.add(cabina);
      var pistas = (_currentElements || []).filter(function (e) { return e.type === 'dancefloor'; });
      if (pistas.length) {
        var pc = pistas.reduce(function (a, b) { return Math.hypot(b.x - elem.x, b.y - elem.y) < Math.hypot(a.x - elem.x, a.y - elem.y) ? b : a; });
        var th = (elem.rotation || 0) * Math.PI / 180;
        // Eje +z local de la cabina en el plano: (-sen θ, cos θ)
        if ((pc.x - elem.x) * -Math.sin(th) + (pc.y - elem.y) * Math.cos(th) < 0) cabina.rotation.y = Math.PI;
      }

    } else if (elem.type === 'giant_letters') {
      // Lit Giant Letters "XV" / "LOVE"
      var lMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
      
      // Con texto (elem.letras, p. ej. "M&E"): cada letra se dibuja con su forma; sin texto, bloques genéricos
      var textoL = String(elem.letras || '').replace(/\s+/g, '');
      var numChars = textoL ? textoL.length : 4;
      var charW = w / numChars;
      for (var c = 0; c < numChars; c++) {
        var charBox;
        if (textoL) {
          var cvL = document.createElement('canvas'); cvL.width = 128; cvL.height = 192;
          var gL = cvL.getContext('2d');
          gL.fillStyle = '#ffffff'; gL.font = 'bold 170px Arial, sans-serif'; gL.textAlign = 'center'; gL.textBaseline = 'middle';
          gL.fillText(textoL[c], 64, 104);
          gL.fillStyle = '#ffe9a8';
          for (var fy = 30; fy < 180; fy += 28) for (var fx = 24; fx < 110; fx += 28) { if (gL.getImageData(fx, fy, 1, 1).data[3] > 200) { gL.beginPath(); gL.arc(fx, fy, 5, 0, Math.PI * 2); gL.fill(); } }
          var texL = new THREE.CanvasTexture(cvL);
          charBox = new THREE.Mesh(new THREE.PlaneGeometry(charW * 0.95, 1.5),
            new THREE.MeshStandardMaterial({ map: texL, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: texL, emissiveIntensity: 0.25 }));
        } else {
          charBox = new THREE.Mesh(new THREE.BoxGeometry(charW * 0.7, 1.5, 0.2), lMat);
        }
        charBox.position.set(-w/2 + charW * (c + 0.5), 0.75, 0);
        charBox.castShadow = true;
        group.add(charBox);

        // Lit bulb pointlight on each letter
        var light = new THREE.PointLight(0xffedd5, 0.3, 3);
        light.position.set(-w/2 + charW * (c + 0.5), 1.0, 0.2);
        group.add(light);
      }

    } else if (elem.type === 'giant_letters_xv') {
      // Letras XV iluminadas: una X y una V de 1.80 m con foquitos
      var xvMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, emissive: 0xffedd5, emissiveIntensity: 0.15 });
      var alto = 1.8, grosor = 0.22, prof = 0.25;
      var ancho = Math.min(w / 2, 1.1);
      var trazo = function (x, y, ang, largo) {
        var b = new THREE.Mesh(new THREE.BoxGeometry(grosor, largo, prof), xvMat);
        b.position.set(x, y, 0);
        b.rotation.z = ang;
        b.castShadow = true;
        group.add(b);
      };
      var cx = -w / 4, cv = w / 4;
      var diag = Math.sqrt(ancho * ancho + alto * alto);
      var angX = Math.atan2(ancho, alto);
      // X: dos diagonales cruzadas
      trazo(cx, alto / 2, angX, diag);
      trazo(cx, alto / 2, -angX, diag);
      // V: dos trazos que se juntan abajo
      var mitad = Math.sqrt((ancho / 2) * (ancho / 2) + alto * alto);
      var angV = Math.atan2(ancho / 2, alto);
      trazo(cv - ancho / 4, alto / 2, angV, mitad);
      trazo(cv + ancho / 4, alto / 2, -angV, mitad);
      [cx, cv].forEach(function (lx) {
        var foco = new THREE.PointLight(0xffedd5, 0.35, 3);
        foco.position.set(lx, alto * 0.6, 0.4);
        group.add(foco);
      });

    } else if (elem.type === 'sparklers') {
      // Sparkler column (chispero)
      var sparklerBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.12, 0.3, 8),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8 })
      );
      sparklerBase.position.y = 0.15;
      sparklerBase.castShadow = true;
      group.add(sparklerBase);

      // Glowing spark visual (orange cylinder)
      var sparkMat = new THREE.MeshBasicMaterial({ color: 0xffa500, transparent: true, opacity: 0.7 });
      var sparks = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.2, 2.0, 8, 1, true), sparkMat);
      sparks.position.y = 1.15;
      group.add(sparks);

    } else if (elem.type === 'limo') {
      // Long Limo body
      var limoMat = new THREE.MeshStandardMaterial({ color: colorNum, roughness: 0.2, metalness: 0.8 });
      
      // Chassis
      var carBody = new THREE.Mesh(new THREE.BoxGeometry(w, 0.8, h), limoMat);
      carBody.position.y = 0.5;
      carBody.castShadow = true;
      group.add(carBody);

      // Cabin top
      var cab = new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, 0.5, h * 0.9), limoMat);
      cab.position.set(w * 0.05, 1.15, 0);
      cab.castShadow = true;
      group.add(cab);

      // Cylinder wheels
      var wheelG = new THREE.CylinderGeometry(0.25, 0.25, 0.15, 12);
      wheelG.rotateX(Math.PI / 2); // align wheel axial
      var wheelMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.9 });

      var wheelOffsets = [
        { x: -w/2 + 0.6, z: -h/2 }, { x: -w/2 + 0.6, z: h/2 },
        { x: w/2 - 0.6, z: -h/2 }, { x: w/2 - 0.6, z: h/2 },
        { x: 0, z: -h/2 }, { x: 0, z: h/2 }
      ];
      wheelOffsets.forEach(function (off) {
        var wh = new THREE.Mesh(wheelG, wheelMat);
        wh.position.set(off.x, 0.25, off.z);
        wh.castShadow = true;
        group.add(wh);
      });

    } else if (elem.type === 'photobooth_360') {
      // 360 photo platform
      var pb360Disc = new THREE.Mesh(
        new THREE.CylinderGeometry(w / 2, w / 2, 0.08, 24),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
      );
      pb360Disc.position.y = 0.04;
      pb360Disc.receiveShadow = true;
      group.add(pb360Disc);

      // Central vertical pole
      var pb360Pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 2.5, 8),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.2, metalness: 0.8 })
      );
      pb360Pole.position.y = 1.33;
      pb360Pole.castShadow = true;
      group.add(pb360Pole);

      // Camera arm (horizontal bar)
      var pb360Arm = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 0.05, 0.05),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.2, metalness: 0.8 })
      );
      pb360Arm.position.set(0.6, 2.55, 0);
      pb360Arm.castShadow = true;
      group.add(pb360Arm);

      // Camera box at end of arm
      var pb360Cam = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.1, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.5 })
      );
      pb360Cam.position.set(1.2, 2.52, 0);
      pb360Cam.castShadow = true;
      group.add(pb360Cam);

    } else if (elem.type === 'photobooth_mirror') {
      // Selfie mirror – black border frame
      var mirrorFrame = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 1.8, 0.1),
        new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.5 })
      );
      mirrorFrame.position.y = 0.9;
      mirrorFrame.castShadow = true;
      group.add(mirrorFrame);

      // Reflective white front surface
      var mirrorFace = new THREE.Mesh(
        new THREE.BoxGeometry(1.0, 1.6, 0.02),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.05, metalness: 0.9 })
      );
      mirrorFace.position.set(0, 0.9, 0.06);
      group.add(mirrorFace);

    } else if (elem.type === 'photobooth_inflatable') {
      // Inflatable booth – box structure
      var infColor = colorNum || 0x8b5cf6;
      var infMat = new THREE.MeshStandardMaterial({ color: infColor, roughness: 0.7 });

      var infBody = new THREE.Mesh(
        new THREE.BoxGeometry(w, 2.2, h),
        infMat
      );
      infBody.position.y = 1.1;
      infBody.castShadow = true;
      group.add(infBody);

      // Rounded top half-sphere
      var infTop = new THREE.Mesh(
        new THREE.SphereGeometry(Math.min(w, h) / 2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        infMat
      );
      infTop.position.y = 2.2;
      infTop.castShadow = true;
      group.add(infTop);

    } else if (elem.type === 'heart_illuminated') {
      // LED heart – two lobes + cone pointing down
      var heartMat = new THREE.MeshStandardMaterial({
        color: 0xff0000, roughness: 0.4,
        emissive: 0xff0000, emissiveIntensity: 0.5
      });

      var heartLobeL = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 12, 12),
        heartMat
      );
      heartLobeL.position.set(-0.22, 1.3, 0);
      heartLobeL.castShadow = true;
      group.add(heartLobeL);

      var heartLobeR = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 12, 12),
        heartMat
      );
      heartLobeR.position.set(0.22, 1.3, 0);
      heartLobeR.castShadow = true;
      group.add(heartLobeR);

      var heartCone = new THREE.Mesh(
        new THREE.ConeGeometry(0.42, 0.8, 12),
        heartMat
      );
      heartCone.position.set(0, 0.7, 0);
      heartCone.rotation.z = Math.PI; // point down
      heartCone.castShadow = true;
      group.add(heartCone);

      // Red point light inside
      var heartLight = new THREE.PointLight(0xff0000, 0.6, 4);
      heartLight.position.set(0, 1.0, 0);
      group.add(heartLight);

    } else if (elem.type === 'red_carpet') {
      // Flat red carpet
      var carpet = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.02, h),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.8 })
      );
      carpet.position.y = 0.01;
      carpet.receiveShadow = true;
      group.add(carpet);

      // Gold border strips on long edges
      var carpetBorderMat = new THREE.MeshStandardMaterial({ color: COLORS.gold, metalness: 0.7 });
      var carpetBorderL = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.025, h),
        carpetBorderMat
      );
      carpetBorderL.position.set(-w / 2, 0.012, 0);
      group.add(carpetBorderL);

      var carpetBorderR = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.025, h),
        carpetBorderMat
      );
      carpetBorderR.position.set(w / 2, 0.012, 0);
      group.add(carpetBorderR);

    } else if (elem.type === 'robot_led') {
      // LED robot – cylindrical body
      var robotMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.1, metalness: 0.9 });

      var robotBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.2, 1.5, 12),
        robotMat
      );
      robotBody.position.y = 0.75;
      robotBody.castShadow = true;
      group.add(robotBody);

      // Sphere head
      var robotHead = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 12, 12),
        robotMat
      );
      robotHead.position.y = 1.68;
      robotHead.castShadow = true;
      group.add(robotHead);

      // Small colored point light inside
      var robotLight = new THREE.PointLight(0x00ffff, 0.5, 3);
      robotLight.position.set(0, 1.0, 0);
      group.add(robotLight);

    } else if (elem.type === 'projector_screen') {
      // Thin white rectangular screen panel
      var screenPanel = new THREE.Mesh(
        new THREE.BoxGeometry(w, 2.0, 0.04),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
      );
      screenPanel.position.y = 1.2;
      screenPanel.castShadow = true;
      group.add(screenPanel);

      // Black border frame around screen
      var screenBorderMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.7 });
      // Top border
      var scrBorderTop = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.06, 0.06), screenBorderMat);
      scrBorderTop.position.set(0, 2.23, 0);
      group.add(scrBorderTop);
      // Bottom border
      var scrBorderBot = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.06, 0.06), screenBorderMat);
      scrBorderBot.position.set(0, 0.17, 0);
      group.add(scrBorderBot);
      // Left border
      var scrBorderL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.12, 0.06), screenBorderMat);
      scrBorderL.position.set(-w / 2 - 0.01, 1.2, 0);
      group.add(scrBorderL);
      // Right border
      var scrBorderR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.12, 0.06), screenBorderMat);
      scrBorderR.position.set(w / 2 + 0.01, 1.2, 0);
      group.add(scrBorderR);

      // Two tripod legs angled behind
      var tripodMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6 });
      var tripodLegGeom = new THREE.CylinderGeometry(0.025, 0.025, 2.0, 6);

      var tripodL = new THREE.Mesh(tripodLegGeom, tripodMat);
      tripodL.position.set(-w / 3, 0.9, -0.4);
      tripodL.rotation.x = 0.2;
      tripodL.castShadow = true;
      group.add(tripodL);

      var tripodR = new THREE.Mesh(tripodLegGeom, tripodMat);
      tripodR.position.set(w / 3, 0.9, -0.4);
      tripodR.rotation.x = 0.2;
      tripodR.castShadow = true;
      group.add(tripodR);

    } else if (elem.type === 'photo_firma') {
      // Easel with photo – two angled legs
      var easelMat = new THREE.MeshStandardMaterial({ color: COLORS.woodDark || 0x78350f, roughness: 0.8 });
      var easelLegGeom = new THREE.CylinderGeometry(0.025, 0.025, 1.6, 6);

      var easelLegL = new THREE.Mesh(easelLegGeom, easelMat);
      easelLegL.position.set(-0.25, 0.8, 0.1);
      easelLegL.rotation.z = 0.12;
      easelLegL.castShadow = true;
      group.add(easelLegL);

      var easelLegR = new THREE.Mesh(easelLegGeom, easelMat);
      easelLegR.position.set(0.25, 0.8, 0.1);
      easelLegR.rotation.z = -0.12;
      easelLegR.castShadow = true;
      group.add(easelLegR);

      // Rear support leg
      var easelBack = new THREE.Mesh(easelLegGeom, easelMat);
      easelBack.position.set(0, 0.7, -0.25);
      easelBack.rotation.x = -0.3;
      easelBack.castShadow = true;
      group.add(easelBack);

      // Canvas / photo panel
      var canvasPanel = new THREE.Mesh(
        new THREE.BoxGeometry(0.8, 1.0, 0.03),
        new THREE.MeshStandardMaterial({ color: colorNum || 0xf8fafc, roughness: 0.4 })
      );
      canvasPanel.position.set(0, 1.1, 0.08);
      canvasPanel.castShadow = true;
      group.add(canvasPanel);

    } else if (elem.type === 'showmen_inflatables') {
      // Inflatable showman – tall tapered body
      var showmanColor = colorNum || 0xf97316;
      var showmanMat = new THREE.MeshStandardMaterial({ color: showmanColor, roughness: 0.7 });

      var showmanBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.45, 2.5, 12),
        showmanMat
      );
      showmanBody.position.y = 1.25;
      showmanBody.castShadow = true;
      group.add(showmanBody);

      // Sphere head
      var showmanHead = new THREE.Mesh(
        new THREE.SphereGeometry(0.25, 12, 12),
        showmanMat
      );
      showmanHead.position.y = 2.75;
      showmanHead.castShadow = true;
      group.add(showmanHead);

      // Waving arm
      var showmanArm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.8, 6),
        showmanMat
      );
      showmanArm.position.set(0.4, 2.3, 0);
      showmanArm.rotation.z = -Math.PI / 4;
      showmanArm.castShadow = true;
      group.add(showmanArm);

    } else {
      _buildGenericBox(group, elem, colorNum, 0.8);
    }
  }

  // ─── 5. Decoration ────────────────────────────────────────
  function _buildDecoration(group, elem) {
    var w = elem.w;
    var h = elem.h;
    var colorNum = parseColor(elem.color, elem.type);

    if (elem.type.indexOf('centerpiece') === 0) {
      // Vase cylinder
      var vase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.4, 8),
        new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.1, transparent: true, opacity: 0.6 })
      );
      vase.position.y = 0.95; // sits on table
      group.add(vase);

      // Flowers sphere
      var flowers = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 8, 8),
        new THREE.MeshStandardMaterial({ color: colorNum, roughness: 0.9 })
      );
      flowers.position.set(0, 1.2, 0);
      group.add(flowers);

    } else if (elem.type === 'flower_arch_wood') {
      // Wooden Floral Arch (Archway)
      var woodMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 }); // Dark wood
      var leafMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.95 }); // Foliage green
      var flowerMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.9 }); // Pink flowers
      
      var archWidth = w;
      var archHeight = 3.0; // 3m tall

      // 2 square pillars (wooden columns)
      var pillarGeom = new THREE.BoxGeometry(0.18, archHeight, 0.18);
      var pillarL = new THREE.Mesh(pillarGeom, woodMat);
      pillarL.position.set(-archWidth / 2, archHeight / 2, 0);
      pillarL.castShadow = true;
      group.add(pillarL);

      var pillarR = new THREE.Mesh(pillarGeom, woodMat);
      pillarR.position.set(archWidth / 2, archHeight / 2, 0);
      pillarR.castShadow = true;
      group.add(pillarR);

      // Top crossbeam
      var beamGeom = new THREE.BoxGeometry(archWidth + 0.36, 0.18, 0.18);
      var crossbeam = new THREE.Mesh(beamGeom, woodMat);
      crossbeam.position.set(0, archHeight - 0.09, 0);
      crossbeam.castShadow = true;
      group.add(crossbeam);

      // Floral decorations (foliage blocks on top corners)
      var foliageGeom = new THREE.BoxGeometry(0.4, 0.4, 0.4);
      var foliageL = new THREE.Mesh(foliageGeom, leafMat);
      foliageL.position.set(-archWidth / 2, archHeight, 0);
      group.add(foliageL);

      var foliageR = new THREE.Mesh(foliageGeom, leafMat);
      foliageR.position.set(archWidth / 2, archHeight, 0);
      group.add(foliageR);

      // Some flowers spheres on corners
      var flGeom = new THREE.SphereGeometry(0.12, 6, 6);
      for (var fIdx = 0; fIdx < 3; fIdx++) {
        var flL = new THREE.Mesh(flGeom, flowerMat);
        flL.position.set(-archWidth / 2 + (fIdx - 1) * 0.15, archHeight + 0.1, 0.1);
        group.add(flL);

        var flR = new THREE.Mesh(flGeom, flowerMat);
        flR.position.set(archWidth / 2 + (fIdx - 1) * 0.15, archHeight + 0.1, 0.1);
        group.add(flR);
      }

    } else if (elem.type.indexOf('arch') > -1) {
      // Flower arch archway
      var archMat = new THREE.MeshStandardMaterial({ color: colorNum, roughness: 0.8 });
      var archWidth = w;
      var archHeight = h;
      
      // Procedural frame (arch composed of pillars and a top box)
      var colL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, archHeight, 8), archMat);
      colL.position.set(-archWidth/2, archHeight/2, 0);
      colL.castShadow = true;
      group.add(colL);

      var colR = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, archHeight, 8), archMat);
      colR.position.set(archWidth/2, archHeight/2, 0);
      colR.castShadow = true;
      group.add(colR);

      var topBar = new THREE.Mesh(new THREE.BoxGeometry(archWidth + 0.24, 0.24, 0.24), archMat);
      topBar.position.set(0, archHeight, 0);
      topBar.castShadow = true;
      group.add(topBar);

    } else if (elem.type === 'shrub') {
      // Green decorative foliage sphere
      var shrubMesh = new THREE.Mesh(
        new THREE.SphereGeometry(w/2, 12, 12),
        new THREE.MeshStandardMaterial({ color: COLORS.grass, roughness: 0.95 })
      );
      shrubMesh.position.y = w/2;
      shrubMesh.castShadow = true;
      group.add(shrubMesh);

    } else if (elem.type === 'tree_decor') {
      // Procedural decorative tree
      var trunkH = h * 0.6;
      var trunkR = w * 0.08;
      var trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(trunkR * 0.8, trunkR, trunkH, 8),
        new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 })
      );
      trunk.position.y = trunkH / 2;
      trunk.castShadow = true;
      group.add(trunk);

      var folR = w * 0.45;
      var foliage = new THREE.Mesh(
        new THREE.SphereGeometry(folR, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.8 })
      );
      foliage.position.y = trunkH + folR * 0.7;
      foliage.castShadow = true;
      group.add(foliage);

    } else if (_esMagazine(elem)) {
      _buildMagazineBooth(group, elem, w, h);

    } else if (elem.type === 'backdrop') {
      // Back: portería metálica (2 postes y travesaño) con cortinas plisadas y guirnalda de globos.
      // La altura es fija (2.6 m): en el plano "h" es solo la profundidad.
      var ALTO_BACK = 2.6;
      var marco = new THREE.MeshStandardMaterial({ color: elem.porteria === 'negra' ? 0x1f1f1f : 0xc9a96e, metalness: 0.6, roughness: 0.35 });
      [-w / 2, w / 2].forEach(function (px) {
        var poste = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, ALTO_BACK, 10), marco);
        poste.position.set(px, ALTO_BACK / 2, 0); poste.castShadow = true; group.add(poste);
        var base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.5), marco);
        base.position.set(px, 0.02, 0); group.add(base);
      });
      var trav = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, w, 10), marco);
      trav.rotation.z = Math.PI / 2; trav.position.y = ALTO_BACK; group.add(trav);
      // Cortinas: pliegues verticales que cuelgan del travesaño
      var tela = new THREE.MeshStandardMaterial({ color: elem.cortinaColor ? new THREE.Color(elem.cortinaColor).getHex() : 0xf5efe6, roughness: 0.85, side: THREE.DoubleSide });
      var nPl = Math.max(6, Math.round(w / 0.18));
      for (var pl = 0; pl < nPl; pl++) {
        var pliegue = new THREE.Mesh(new THREE.BoxGeometry(w / nPl * 1.05, ALTO_BACK - 0.05, 0.03), tela);
        pliegue.position.set(-w / 2 + (pl + 0.5) * w / nPl, (ALTO_BACK - 0.05) / 2, pl % 2 ? 0.05 : -0.02);
        pliegue.castShadow = true; group.add(pliegue);
      }
      // Guirnalda de globos: a lo largo del travesaño y bajando por un costado
      var paletaEv = _paletaDecoracion();
      var colores = (elem.globosColores && elem.globosColores.length ? elem.globosColores : (paletaEv.length ? paletaEv : ['#F65C7A', '#C9A96E', '#ffffff'])).map(function (c) {
        return new THREE.MeshStandardMaterial({ color: new THREE.Color(c).getHex(), roughness: 0.3, metalness: 0.1 });
      });
      var gGlobo = new THREE.SphereGeometry(1, 12, 10);
      var globo = function (x, y, z, r, k) { var m = new THREE.Mesh(gGlobo, colores[k % colores.length]); m.position.set(x, y, z); m.scale.setScalar(r); m.castShadow = true; group.add(m); };
      var nG = Math.round(w / 0.16);
      for (var gi = 0; gi <= nG; gi++) {
        var gx = -w / 2 + gi * w / nG;
        globo(gx, ALTO_BACK + 0.05 + Math.sin(gi * 1.7) * 0.08, 0.12, 0.13 + (gi % 3) * 0.03, gi);
        if (gi % 2 === 0) globo(gx + 0.05, ALTO_BACK - 0.12, 0.2, 0.09, gi + 1);
      }
      for (var gj = 0; gj < 14; gj++) {
        var gy = ALTO_BACK - gj * (ALTO_BACK * 0.75 / 14);
        globo(w / 2 + Math.sin(gj * 1.3) * 0.08, gy, 0.12, 0.12 + (gj % 3) * 0.03, gj + 2);
      }

    } else {
      _buildGenericBox(group, elem, colorNum, 1.5);
    }
  }

  // ─── 6. Providers ─────────────────────────────────────────
  function _buildProvider(group, elem) {
    var w = elem.w;
    var h = elem.h;
    var colorNum = parseColor(elem.color, elem.type);

    if (elem.type === 'vendor_paletas') {
      // Paletas La Princesa pushcart
      var cartMat = new THREE.MeshStandardMaterial({ color: 0xfbcfe8, roughness: 0.5 }); // pink
      var cartBody = new THREE.Mesh(new THREE.BoxGeometry(w, 0.7, h), cartMat);
      cartBody.position.y = 0.5;
      cartBody.castShadow = true;
      group.add(cartBody);

      // Cart handle
      var handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, h + 0.2), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
      handle.position.set(-w/2 - 0.04, 0.7, 0);
      group.add(handle);

      // Cart wheels
      var whG = new THREE.CylinderGeometry(0.2, 0.2, 0.08, 12);
      whG.rotateX(Math.PI / 2);
      var whMat = new THREE.MeshStandardMaterial({ color: 0x1f2937 });
      
      var whL = new THREE.Mesh(whG, whMat);
      whL.position.set(w * 0.2, 0.2, -h/2);
      group.add(whL);

      var whR = new THREE.Mesh(whG, whMat);
      whR.position.set(w * 0.2, 0.2, h/2);
      group.add(whR);

      // Sign post with mini umbrella
      var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.6, 8), new THREE.MeshStandardMaterial({ color: 0xd1d5db }));
      pole.position.set(0, 1.4, 0);
      group.add(pole);

      var canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.8, 0.3, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff }));
      canopy.position.y = 2.0;
      canopy.castShadow = true;
      group.add(canopy);

    } else if (elem.type === 'vendor_taquiza') {
      // Food stall stand
      var stallBase = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.9, h),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 })
      );
      stallBase.position.y = 0.45;
      stallBase.castShadow = true;
      group.add(stallBase);

      // Metal pans on top
      var panG = new THREE.BoxGeometry(w * 0.25, 0.08, h * 0.5);
      var panMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.2 });
      
      for (var pIdx = 0; pIdx < 3; pIdx++) {
        var pan = new THREE.Mesh(panG, panMat);
        pan.position.set(-w * 0.3 + w * 0.3 * pIdx, 0.94, 0);
        group.add(pan);
      }

    } else if (elem.type === 'vendor_mariachi' || elem.type === 'vendor_chinelos') {
      // Mariachi space – semi-circular arrangement of standing figures
      var mariFigMat = new THREE.MeshStandardMaterial({ color: 0xc9a96e, roughness: 0.6 });
      var mariCount = 5;
      for (var mi = 0; mi < mariCount; mi++) {
        var mariAngle = Math.PI * (mi / (mariCount - 1)) - Math.PI / 2;
        var mariRadius = w / 3;
        var mariX = Math.cos(mariAngle) * mariRadius;
        var mariZ = Math.sin(mariAngle) * mariRadius;

        // Body cylinder
        var mariBody = new THREE.Mesh(
          new THREE.CylinderGeometry(0.1, 0.1, 1.6, 8),
          mariFigMat
        );
        mariBody.position.set(mariX, 0.8, mariZ);
        mariBody.castShadow = true;
        group.add(mariBody);

        // Head sphere
        var mariHead = new THREE.Mesh(
          new THREE.SphereGeometry(0.15, 8, 8),
          mariFigMat
        );
        mariHead.position.set(mariX, 1.75, mariZ);
        mariHead.castShadow = true;
        group.add(mariHead);
      }

    } else if (elem.type === 'vendor_banda' || elem.type === 'vendor_norteno' || elem.type === 'vendor_versatil') {
      // Live band – raised platform
      var bandaPlatform = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.15, h),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 })
      );
      bandaPlatform.position.y = 0.075;
      bandaPlatform.receiveShadow = true;
      group.add(bandaPlatform);

      // Standing figures
      var bandaFigMat = new THREE.MeshStandardMaterial({ color: 0xc9a96e, roughness: 0.6 });
      var bandaPositions = [
        { x: -w * 0.3, z: 0 }, { x: -w * 0.1, z: 0 },
        { x: w * 0.1, z: 0 }, { x: w * 0.3, z: -h * 0.15 }
      ];
      for (var bi = 0; bi < bandaPositions.length; bi++) {
        var bBody = new THREE.Mesh(
          new THREE.CylinderGeometry(0.1, 0.1, 1.6, 8),
          bandaFigMat
        );
        bBody.position.set(bandaPositions[bi].x, 0.95, bandaPositions[bi].z);
        bBody.castShadow = true;
        group.add(bBody);

        var bHead = new THREE.Mesh(
          new THREE.SphereGeometry(0.15, 8, 8),
          bandaFigMat
        );
        bHead.position.set(bandaPositions[bi].x, 1.9, bandaPositions[bi].z);
        bHead.castShadow = true;
        group.add(bHead);
      }

      // Drum set on the right side
      var drumMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.4 });
      var drumBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.25, 0.5, 12),
        drumMat
      );
      drumBase.position.set(w * 0.35, 0.4, h * 0.2);
      drumBase.castShadow = true;
      group.add(drumBase);

      var drumSmall = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 0.3, 10),
        drumMat
      );
      drumSmall.position.set(w * 0.4, 0.65, h * 0.3);
      drumSmall.castShadow = true;
      group.add(drumSmall);

      // Speaker boxes on edges
      var speakerMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.8 });
      var speakerL = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 0.5, 0.35),
        speakerMat
      );
      speakerL.position.set(-w / 2 + 0.25, 0.4, -h / 2 + 0.2);
      speakerL.castShadow = true;
      group.add(speakerL);

      var speakerR = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 0.5, 0.35),
        speakerMat
      );
      speakerR.position.set(w / 2 - 0.25, 0.4, -h / 2 + 0.2);
      speakerR.castShadow = true;
      group.add(speakerR);

    } else if (elem.type === 'vendor_saxo') {
      // Saxophonist – single standing figure
      var saxoFigMat = new THREE.MeshStandardMaterial({ color: 0xc9a96e, roughness: 0.6 });

      var saxoBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 1.6, 8),
        saxoFigMat
      );
      saxoBody.position.y = 0.8;
      saxoBody.castShadow = true;
      group.add(saxoBody);

      var saxoHead = new THREE.Mesh(
        new THREE.SphereGeometry(0.15, 8, 8),
        saxoFigMat
      );
      saxoHead.position.y = 1.75;
      saxoHead.castShadow = true;
      group.add(saxoHead);

      // Spotlight above
      var saxoLight = new THREE.PointLight(0xffedd5, 0.6, 4);
      saxoLight.position.set(0, 2.5, 0);
      group.add(saxoLight);

    } else if (_esMagazine(elem)) {
      _buildMagazineBooth(group, elem, w, h);

    } else if (_esMerch(elem)) {
      _buildMerchStore(group, elem, w, h);

    } else if (elem.type === 'vendor_generic') {
      // Generic vendor booth / stall
      // Back wall panel
      var vendorWallMat = new THREE.MeshStandardMaterial({ color: colorNum || 0x475569, roughness: 0.7 });
      var vendorWall = new THREE.Mesh(
        new THREE.BoxGeometry(w, 2.0, 0.08),
        vendorWallMat
      );
      vendorWall.position.set(0, 1.0, -h / 2 + 0.04);
      vendorWall.castShadow = true;
      group.add(vendorWall);

      // Counter at 0.9m height
      var vendorCounter = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.08, h),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 })
      );
      vendorCounter.position.set(0, 0.9, 0);
      vendorCounter.castShadow = true;
      vendorCounter.receiveShadow = true;
      group.add(vendorCounter);

      // Counter front panel
      var vendorFront = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.9, 0.05),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 })
      );
      vendorFront.position.set(0, 0.45, h / 2 - 0.025);
      vendorFront.castShadow = true;
      group.add(vendorFront);

      // Small canopy / awning on top
      var vendorCanopy = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.2, 0.05, h + 0.3),
        new THREE.MeshStandardMaterial({ color: colorNum || 0x475569, roughness: 0.5 })
      );
      vendorCanopy.position.set(0, 2.1, 0.1);
      vendorCanopy.castShadow = true;
      group.add(vendorCanopy);

    } else {
      _buildGenericBox(group, elem, colorNum, 1.0);
    }
  }

  // ─── Utility Builders ─────────────────────────────────────
  function _buildGenericBox(group, elem, color, heightVal) {
    var w = elem.w;
    var h = elem.h || w;
    var shape = elem.shape || 'rect';

    var geom;
    if (shape === 'circle') {
      geom = new THREE.CylinderGeometry(w/2, w/2, heightVal, 16);
    } else {
      geom = new THREE.BoxGeometry(w, heightVal, h);
    }

    var mat = new THREE.MeshStandardMaterial({
      color: color,
      roughness: 0.7,
      metalness: 0.1
    });

    var mesh = new THREE.Mesh(geom, mat);
    mesh.position.y = heightVal / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Add chairs radially around a central point
  function _addChairsRadial(group, radius, numChairs, tableHeight) {
    if (numChairs <= 0) return;

    for (var i = 0; i < numChairs; i++) {
      var angle = (i * 2 * Math.PI) / numChairs;
      
      var cg = new THREE.Group();
      
      // Radial position offset
      cg.position.set(
        Math.sin(angle) * radius,
        0,
        Math.cos(angle) * radius
      );

      // Rotate chair to face table center
      cg.rotation.y = angle;

      cg.add(_silla3D(group.userData.mesaConfig, group.userData.inventario));

      group.add(cg);
    }
  }

  // Add chairs along a straight line (axial)
  function _addChairsLine(group, offsetZ, totalWidth, numChairs, tableHeight, chairRotY) {
    if (numChairs <= 0) return;

    var step = totalWidth / (numChairs);
    // Mesa principal con N sillones de princesa al centro y sillas normales a los lados
    var cfg = group.userData.mesaConfig || {};
    var nSillones = cfg.tipoSilla === 'princesa' ? Math.min(numChairs, parseInt(cfg.sillonesPrincesa, 10) || numChairs) : 0;
    var desde = Math.floor((numChairs - nSillones) / 2);
    var cfgLados = Object.assign({}, cfg, { tipoSilla: cfg.sillaAcompanantes || 'tiffany' });
    for (var i = 0; i < numChairs; i++) {
      var cx = -totalWidth/2 + step * (i + 0.5);

      var cg = new THREE.Group();
      cg.position.set(cx, 0, offsetZ);
      cg.rotation.y = chairRotY;

      var esSillon = !nSillones || (i >= desde && i < desde + nSillones);
      cg.add(_silla3D(esSillon ? cfg : cfgLados, group.userData.inventario));

      group.add(cg);
    }
  }

  function _getElementLabelInfo(elem) {
    var type = elem.type;
    var cat = window.getCatalogEntry ? window.getCatalogEntry(type) : null;
    var name = elem.name || (cat ? cat.name : type);
    var category = (cat && cat.category) ? cat.category : 'mobiliario';
    
    var title = name;
    var subtitle = '';
    var heightOffset = 2.0;
    var colorHex = elem.color || '#d4af37';
    
    // Check if it is a table or has chairs
    var isTable = type.startsWith('table_') || type === 'lounge_set';
    if (isTable) {
      if (elem.mesaConfig && elem.mesaConfig.mesaNum) {
        title = 'Mesa ' + elem.mesaConfig.mesaNum;
      }
      if (type === 'table_imperial') {
        var numTablones = elem.tablones || Math.max(2, Math.round(elem.w / 2.4));
        subtitle = numTablones + ' Tablones - ' + (elem.chairs || (numTablones * 10)) + ' Invitados';
      } else if (elem.chairs) {
        subtitle = elem.chairs + ' Invitados';
      } else {
        subtitle = 'Mesa Auxiliar';
      }
      // Con arreglo floral alto (llega a ~1.7 m) la etiqueta va por encima para no taparlo
      heightOffset = elem.mesaConfig && elem.mesaConfig.arregloFloralTipo === 'alto' ? 2.7 : 1.6;
    } else {
      switch (category) {
        case 'estructuras':
          heightOffset = 4.5;
          if (type === 'salon') heightOffset = 5.5;
          if (type === 'pool') { heightOffset = 4.0; subtitle = 'Alberca'; }
          if (type === 'terrace') { heightOffset = 4.0; subtitle = 'Terraza'; }
          if (elem.w && elem.h) {
            subtitle = subtitle || (elem.w + 'x' + elem.h + 'm');
          }
          break;
        case 'decoracion':
          heightOffset = 4.0;
          if (type === 'tree_decor') { heightOffset = 5.0; subtitle = 'Árbol Decorativo'; }
          else { subtitle = 'Decoración'; }
          break;
        case 'entretenimiento':
          heightOffset = 4.0;
          if (type === 'stage') { heightOffset = 4.5; subtitle = 'Escenario'; }
          else if (type === 'dj_booth') { subtitle = 'Cabina DJ'; heightOffset = 4.2; } // arriba del truss de luces
          else { subtitle = 'Entretenimiento'; }
          break;
        case 'accesos':
          // Above perimeter walls (3.0m height) so labels are always visible
          heightOffset = 4.5;
          if (type === 'street') heightOffset = 2.5;
          subtitle = 'Acceso';
          break;
        case 'proveedores':
          heightOffset = 4.0;
          subtitle = 'Servicio';
          break;
        default:
          heightOffset = 4.0;
          subtitle = 'Elemento';
          break;
      }
    }
    
    return {
      title: title,
      subtitle: subtitle,
      colorHex: colorHex,
      heightOffset: heightOffset
    };
  }

  function create3DLabel(text, subtext, colorHex, bgColor, heightOffset) {
    bgColor = bgColor || "rgba(15, 23, 42, 0.85)";
    heightOffset = heightOffset || 2.0;

    // La caja mide lo que su texto más un margen chico: "Mesa 10" no ocupa lo mismo que un nombre largo
    var F1 = 34, F2 = 24, padX = 12, padY = 7, sep = 3;
    var medir = document.createElement("canvas").getContext("2d");
    medir.font = "bold " + F1 + "px Arial, sans-serif";
    var w1 = medir.measureText(text).width;
    var w2 = 0;
    if (subtext) {
      medir.font = "600 " + F2 + "px Arial, sans-serif";
      w2 = medir.measureText(subtext).width;
    }
    var cw = Math.ceil(Math.min(900, Math.max(w1, w2)) + padX * 2);
    var ch = Math.ceil(padY * 2 + F1 + (subtext ? sep + F2 : 0));
    var canvas = document.createElement("canvas");
    canvas.width = cw;
    canvas.height = ch;
    var ctx = canvas.getContext("2d");

    // Fondo redondeado con borde del color del elemento
    var lw = 3, r = 9, x0 = lw / 2, y0 = lw / 2, x1 = cw - lw / 2, y1 = ch - lw / 2;
    ctx.fillStyle = bgColor;
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(x0 + r, y0);
    ctx.lineTo(x1 - r, y0);
    ctx.quadraticCurveTo(x1, y0, x1, y0 + r);
    ctx.lineTo(x1, y1 - r);
    ctx.quadraticCurveTo(x1, y1, x1 - r, y1);
    ctx.lineTo(x0 + r, y1);
    ctx.quadraticCurveTo(x0, y1, x0, y1 - r);
    ctx.lineTo(x0, y0 + r);
    ctx.quadraticCurveTo(x0, y0, x0 + r, y0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold " + F1 + "px Arial, sans-serif";
    var yTitulo = padY + F1 / 2 + 1;
    ctx.fillText(text, cw / 2, yTitulo, cw - padX * 2);
    if (subtext) {
      ctx.fillStyle = colorHex;
      ctx.font = "600 " + F2 + "px Arial, sans-serif";
      ctx.fillText(subtext, cw / 2, yTitulo + F1 / 2 + sep + F2 / 2, cw - padX * 2);
    }

    var texture = new THREE.CanvasTexture(canvas);
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    var spriteMaterial = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: true,
      depthWrite: false
    });

    var sprite = new THREE.Sprite(spriteMaterial);
    var scaleY = 0.6 * ch / (padY * 2 + F1);
    var scaleX = scaleY * cw / ch;
    sprite.scale.set(scaleX, scaleY, 1);

    // Datos para dimensionarla en pantalla según la distancia (ver el ciclo de dibujo)
    sprite.is3DLabel = true;
    sprite.userData = {
      baseScaleX: scaleX,
      baseScaleY: scaleY,
      baseScaleZ: 1,
      escalaOriginal: scaleY,
      altoRelativo: ch / F1, // alto de la caja en "tamaños de letra" del título
      heightOffset: heightOffset
    };

    var labelGroup = new THREE.Group();
    labelGroup.add(sprite);

    // Line pointing down to the ground
    var colorVal = 0xd4af37;
    if (typeof colorHex === "string" && colorHex.indexOf("#") === 0) {
      colorVal = parseInt(colorHex.replace("#", "0x"), 16);
    }

    var points = [];
    points.push(new THREE.Vector3(0, 0, 0));
    points.push(new THREE.Vector3(0, -heightOffset + 0.1, 0));
    
    var lineGeom = new THREE.BufferGeometry().setFromPoints(points);
    var lineMat = new THREE.LineBasicMaterial({
      color: colorVal,
      transparent: true,
      opacity: 0.7
    });
    var line = new THREE.Line(lineGeom, lineMat);
    labelGroup.add(line);

    // Ground dot indicator
    var dotGeom = new THREE.SphereGeometry(0.12, 8, 8);
    var dotMat = new THREE.MeshBasicMaterial({
      color: colorVal,
      transparent: true,
      opacity: 0.9
    });
    var dot = new THREE.Mesh(dotGeom, dotMat);
    dot.position.set(0, -heightOffset + 0.1, 0);
    labelGroup.add(dot);

    labelGroup.position.set(0, heightOffset, 0);
    return labelGroup;
  }

  function _createFloatingLabel(text, colorHex, borderHex) {
    var canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    var ctx = canvas.getContext('2d');
    
    // Background card (dark, high contrast)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    
    // Draw rounded rect
    var x = 0, y = 0, width = 512, height = 128, radius = 16;
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.fill();
    
    // Colorful border
    ctx.strokeStyle = borderHex || '#f43f5e';
    ctx.lineWidth = 8;
    ctx.stroke();
    
    // Text Label
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 64);
    
    var texture = new THREE.CanvasTexture(canvas);
    var labelMat = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      side: THREE.DoubleSide
    });
    var labelGeom = new THREE.PlaneGeometry(3.0, 0.75);
    var labelMesh = new THREE.Mesh(labelGeom, labelMat);
    return labelMesh;
  }

  function setExposure(val) {
    _redibujar(true);
    _brightnessFactor = val;
    _updateLightIntensities();
    if (_renderer) {
      _renderer.toneMappingExposure = val;
    }
  }

  // ─── Public API ───────────────────────────────────────────
  return {
    init: init,
    syncWithData: syncWithData,
    sync: syncWithData,
    selectElement: selectElement,
    select: selectElement,
    deselect: function () { selectElement(null); },
    resetCamera: resetCamera,
    enfocar: enfocar,
    setTerrain: setTerrain,
    setLighting: setLighting,
    setExposure: setExposure,
    resize: _onResize,
    destroy: destroy
  };
})();

console.log('[visualizer3d] Visualizer3D module loaded.');

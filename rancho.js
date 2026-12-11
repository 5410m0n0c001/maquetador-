// ============================================================
// rancho.js — Elementos de rancho y plantilla de Rancho Los Potrillos
// Camino de terracería, picadero, caballerizas, puente ondulado,
// rotonda con estatua y árboles; y el plano base del rancho
// (medido sobre la vista satelital, ~0.3 m por pixel).
// Se carga después de elements-db.js y templates.js.
// ============================================================
(function () {
  'use strict';

  var NP = { 'pointer-events': 'none' };

  // ── Dibujos 2D ─────────────────────────────────────────────
  function base(svgEl, g, o, attrs) {
    g.appendChild(svgEl(attrs.circle ? 'circle' : 'rect', Object.assign(attrs.circle
      ? { cx: o.px, cy: o.py, r: o.pw / 2 }
      : { x: o.px - o.pw / 2, y: o.py - o.ph / 2, width: o.pw, height: o.ph, rx: attrs.rx || 0 }, {
      fill: attrs.fill || o.color, 'fill-opacity': attrs.opacity == null ? 0.9 : attrs.opacity,
      stroke: o.selected ? '#F65C7A' : (attrs.stroke || o.light), 'stroke-width': o.selected ? 2 : (attrs.sw || 1)
    })));
  }

  // Mobiliario fijo del rancho dentro de la palapa (en metros, desde el centro): mesas metálicas
  // rectangulares con sus sillas (al centro, a lo largo) y una barrita en la esquina del puente y del camino (noreste).
  // Es parte de la palapa: no cuenta como lugares del banquete ni va en la requisición.
  function mobiliarioPalapa(e) {
    var w = e.w, d = e.h, piezas = [];
    var nMesas = e.mesasMetalicas == null ? 2 : e.mesasMetalicas, porMesa = e.sillasMesa || 10, porLado = Math.ceil(porMesa / 2);
    // Mesas al centro, una tras otra a lo largo de la palapa, repartidas en todo el largo
    for (var i = 0; i < nMesas; i++) {
      var mx = 0, mz = -d / 2 + (i + 1) * d / (nMesas + 1), largo = 2.4;
      piezas.push({ x: mx, z: mz, w: 0.8, d: largo, mesa: true });
      for (var k = 0; k < porMesa; k++) {
        var lado = k < porLado ? -1 : 1, j = k < porLado ? k : k - porLado, cuantos = k < porLado ? porLado : porMesa - porLado;
        piezas.push({ x: mx + lado * 0.72, z: mz - largo / 2 + (j + 0.5) * largo / cuantos, w: 0.42, d: 0.42, silla: true, mira: -lado });
      }
    }
    // Barrita: esquina del lado del puente (norte) y del camino a la entrada del rancho (oriente)
    if (e.barra !== false) piezas.push({ x: (e.barraLado === 'poniente' ? -1 : 1) * (w / 2 - 1.4), z: -d / 2 + 0.75, w: 2, d: 0.6, barra: true });
    return piezas;
  }

  var D2 = {
    rancho_path: function (svgEl, g, e, o) {
      base(svgEl, g, o, { opacity: 0.85, stroke: 'rgba(0,0,0,0.25)' });
      var largo = Math.max(o.pw, o.ph), horiz = o.pw >= o.ph, n = Math.floor(largo / o.mToPx(3));
      for (var i = 1; i < n; i++) {
        var t = -largo / 2 + i * largo / n;
        g.appendChild(svgEl('circle', Object.assign({ cx: o.px + (horiz ? t : 0), cy: o.py + (horiz ? 0 : t), r: o.mToPx(0.25), fill: 'rgba(255,255,255,0.18)' }, NP)));
      }
    },
    rancho_arena: function (svgEl, g, e, o) {
      base(svgEl, g, o, { circle: true, fill: '#c2a878', opacity: 0.9, stroke: '#6b4f2a', sw: 2 });
      g.appendChild(svgEl('circle', Object.assign({ cx: o.px, cy: o.py, r: o.pw / 2 - o.mToPx(0.6), fill: 'none', stroke: '#5b3d1e', 'stroke-width': 1.5, 'stroke-dasharray': '6 4' }, NP)));
    },
    rancho_stables: function (svgEl, g, e, o) {
      base(svgEl, g, o, {});
      var n = Math.max(2, Math.round(e.w / 3.5));
      for (var i = 1; i < n; i++) {
        var x = o.px - o.pw / 2 + i * o.pw / n;
        g.appendChild(svgEl('line', Object.assign({ x1: x, y1: o.py - o.ph / 2, x2: x, y2: o.py + o.ph / 2, stroke: 'rgba(255,255,255,0.5)', 'stroke-width': 1 }, NP)));
      }
      g.appendChild(svgEl('line', Object.assign({ x1: o.px - o.pw / 2, y1: o.py + o.ph / 2 - o.mToPx(1), x2: o.px + o.pw / 2, y2: o.py + o.ph / 2 - o.mToPx(1), stroke: '#e7d3a8', 'stroke-width': 1, 'stroke-dasharray': '4 3' }, NP)));
    },
    rancho_bridge: function (svgEl, g, e, o) {
      // Puente recto (visto desde arriba): tablones a lo largo y barandales a los lados; en 3D sube en medio arco
      var ancho = Math.min(o.pw, o.mToPx(1.8));
      g.appendChild(svgEl('rect', { x: o.px - o.pw / 2, y: o.py - o.ph / 2, width: o.pw, height: o.ph, fill: 'rgba(0,0,0,0.01)', stroke: o.selected ? '#F65C7A' : 'none' }));
      g.appendChild(svgEl('rect', Object.assign({ x: o.px - ancho / 2, y: o.py - o.ph / 2, width: ancho, height: o.ph, fill: '#8b5a2b', stroke: '#5b3d1e', 'stroke-width': 1.5 }, NP)));
      var nT = Math.max(4, Math.floor(o.ph / o.mToPx(0.5)));
      for (var i = 1; i < nT; i++) {
        var yT = o.py - o.ph / 2 + i * o.ph / nT;
        g.appendChild(svgEl('line', Object.assign({ x1: o.px - ancho / 2, y1: yT, x2: o.px + ancho / 2, y2: yT, stroke: 'rgba(214,180,138,0.55)', 'stroke-width': 1 }, NP)));
      }
    },
    rancho_roundabout: function (svgEl, g, e, o) {
      base(svgEl, g, o, { circle: true, fill: '#a8916b', opacity: 0.85, stroke: 'rgba(0,0,0,0.3)' });
      g.appendChild(svgEl('circle', Object.assign({ cx: o.px, cy: o.py, r: o.pw * 0.3, fill: '#2f6b35' }, NP)));
      g.appendChild(svgEl('circle', Object.assign({ cx: o.px, cy: o.py, r: o.pw * 0.1, fill: '#b08d57', stroke: '#5b3d1e' }, NP)));
    },
    // Salón abierto: arcos en norte y oriente, barandal en sur (con el acceso del puente) y poniente
    rancho_salon: function (svgEl, g, e, o) {
      base(svgEl, g, o, { fill: '#2a2420', opacity: 0.9, stroke: 'rgba(255,255,255,0.15)' });
      var x0 = o.px - o.pw / 2, y0 = o.py - o.ph / 2, x1 = o.px + o.pw / 2, y1 = o.py + o.ph / 2;
      var hierro = { stroke: '#d1d5db', 'stroke-width': 1.5, 'stroke-dasharray': '3 2', fill: 'none' };
      // Sur: barandal con hueco donde llega el puente
      var hueco = o.mToPx(e.accesoAncho || 3), cx = o.px + o.mToPx(e.accesoSur || 0);
      g.appendChild(svgEl('line', Object.assign({ x1: x0, y1: y1, x2: cx - hueco / 2, y2: y1 }, hierro, NP)));
      g.appendChild(svgEl('line', Object.assign({ x1: cx + hueco / 2, y1: y1, x2: x1, y2: y1 }, hierro, NP)));
      g.appendChild(svgEl('line', Object.assign({ x1: x0, y1: y0, x2: x0, y2: y1 }, hierro, NP)));
      // Norte y oriente: 4 arcos por lado
      function arcos(ax, ay, bx, by, haciaAfuera) {
        var n = e.arcos || 4;
        for (var i = 0; i < n; i++) {
          var t0 = (i + 0.15) / n, t1 = (i + 0.85) / n;
          var p0 = { x: ax + (bx - ax) * t0, y: ay + (by - ay) * t0 }, p1 = { x: ax + (bx - ax) * t1, y: ay + (by - ay) * t1 };
          var r = Math.hypot(p1.x - p0.x, p1.y - p0.y) / 2;
          g.appendChild(svgEl('path', Object.assign({ d: 'M ' + p0.x + ' ' + p0.y + ' A ' + r + ' ' + r + ' 0 0 ' + (haciaAfuera ? 1 : 0) + ' ' + p1.x + ' ' + p1.y, fill: 'none', stroke: '#e7d3a8', 'stroke-width': 1.5 }, NP)));
        }
        for (var k = 0; k <= n; k++) {
          var c = { x: ax + (bx - ax) * k / n, y: ay + (by - ay) * k / n };
          g.appendChild(svgEl('rect', Object.assign({ x: c.x - 2.5, y: c.y - 2.5, width: 5, height: 5, fill: '#e7d3a8' }, NP)));
        }
      }
      arcos(x0, y0, x1, y0, false);
      arcos(x1, y0, x1, y1, false);
    },
    // Construcción de una planta (cocina, baños, apartado): todas a la misma altura
    rancho_room: function (svgEl, g, e, o) {
      base(svgEl, g, o, { opacity: e.abierto ? 0.45 : 0.9 });
      if (e.abierto) {
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) {
          g.appendChild(svgEl('rect', Object.assign({ x: o.px + p[0] * o.pw / 2 - 2.5, y: o.py + p[1] * o.ph / 2 - 2.5, width: 5, height: 5, fill: '#e7d3a8' }, NP)));
        });
      } else {
        // Puerta al sur (por omisión) o al norte
        var puerta = o.mToPx(1.2), yP = e.puerta === 'norte' ? o.py - o.ph / 2 : o.py + o.ph / 2;
        g.appendChild(svgEl('line', Object.assign({ x1: o.px - puerta / 2, y1: yP, x2: o.px + puerta / 2, y2: yP, stroke: '#1f1f1f', 'stroke-width': 3 }, NP)));
      }
    },
    // Palapa de concreto abierta: arcos en los 4 lados; adentro, mobiliario del rancho (mesas metálicas y barrita)
    rancho_palapa: function (svgEl, g, e, o) {
      base(svgEl, g, o, { fill: '#9c958a', opacity: 0.9, stroke: 'rgba(255,255,255,0.25)' });
      var x0 = o.px - o.pw / 2, y0 = o.py - o.ph / 2, x1 = o.px + o.pw / 2, y1 = o.py + o.ph / 2;
      [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]].forEach(function (s) {
        var largo = Math.hypot(s[2] - s[0], s[3] - s[1]), n = Math.max(2, Math.round(largo / o.mToPx(2.6)));
        for (var k = 0; k <= n; k++) {
          var c = { x: s[0] + (s[2] - s[0]) * k / n, y: s[1] + (s[3] - s[1]) * k / n };
          g.appendChild(svgEl('rect', Object.assign({ x: c.x - 2.5, y: c.y - 2.5, width: 5, height: 5, fill: '#e7d3a8' }, NP)));
        }
        for (var i = 0; i < n; i++) {
          var t0 = (i + 0.15) / n, t1 = (i + 0.85) / n;
          var p0 = { x: s[0] + (s[2] - s[0]) * t0, y: s[1] + (s[3] - s[1]) * t0 }, p1 = { x: s[0] + (s[2] - s[0]) * t1, y: s[1] + (s[3] - s[1]) * t1 };
          var r = Math.hypot(p1.x - p0.x, p1.y - p0.y) / 2;
          g.appendChild(svgEl('path', Object.assign({ d: 'M ' + p0.x + ' ' + p0.y + ' A ' + r + ' ' + r + ' 0 0 0 ' + p1.x + ' ' + p1.y, fill: 'none', stroke: '#e7d3a8', 'stroke-width': 1.5 }, NP)));
        }
      });
      mobiliarioPalapa(e).forEach(function (m) {
        g.appendChild(svgEl('rect', Object.assign({ x: o.px + o.mToPx(m.x - m.w / 2), y: o.py + o.mToPx(m.z - m.d / 2), width: o.mToPx(m.w), height: o.mToPx(m.d),
          fill: m.barra ? '#6b4423' : (m.silla ? '#cbd5e1' : '#94a3b8'), stroke: m.silla ? 'none' : '#334155', 'stroke-width': 0.8 }, NP)));
      });
    },
    // Juegos infantiles del rancho: área de arena con columpio, resbaladilla y sube y baja
    rancho_playground: function (svgEl, g, e, o) {
      base(svgEl, g, o, { fill: '#e7d3a8', opacity: 0.9, stroke: '#a8916b', rx: 6 });
      var m = o.mToPx;
      // Columpio (arriba a la izquierda)
      g.appendChild(svgEl('rect', Object.assign({ x: o.px - o.pw / 2 + m(1), y: o.py - o.ph / 2 + m(1), width: m(3.5), height: m(1.6), fill: 'none', stroke: '#b91c1c', 'stroke-width': 2 }, NP)));
      [1.9, 3.6].forEach(function (dx) { g.appendChild(svgEl('rect', Object.assign({ x: o.px - o.pw / 2 + m(dx), y: o.py - o.ph / 2 + m(1.6), width: m(0.5), height: m(0.3), fill: '#1d4ed8' }, NP))); });
      // Resbaladilla (derecha)
      g.appendChild(svgEl('rect', Object.assign({ x: o.px + o.pw / 2 - m(2.2), y: o.py - o.ph / 2 + m(1), width: m(1), height: m(4), fill: '#facc15', stroke: '#a16207' }, NP)));
      // Sube y baja (abajo)
      g.appendChild(svgEl('rect', Object.assign({ x: o.px - m(1.8), y: o.py + o.ph / 2 - m(1.8), width: m(3.6), height: m(0.35), fill: '#15803d' }, NP)));
    },
    rancho_cascade: function (svgEl, g, e, o) {
      base(svgEl, g, o, { fill: '#1b6fa8', opacity: 0.85, stroke: '#7dd3fc' });
      for (var i = 1; i <= 3; i++) {
        var y = o.py - o.ph / 2 + i * o.ph / 4;
        g.appendChild(svgEl('path', Object.assign({ d: 'M ' + (o.px - o.pw / 2) + ' ' + y + ' q ' + o.pw / 8 + ' -3 ' + o.pw / 4 + ' 0 t ' + o.pw / 4 + ' 0 t ' + o.pw / 4 + ' 0 t ' + o.pw / 4 + ' 0', fill: 'none', stroke: 'rgba(255,255,255,0.6)', 'stroke-width': 1 }, NP)));
      }
    },
    rancho_tree: function (svgEl, g, e, o) {
      base(svgEl, g, o, { circle: true, fill: '#1f5e2c', opacity: 0.85, stroke: '#14421f' });
      g.appendChild(svgEl('circle', Object.assign({ cx: o.px - o.pw * 0.12, cy: o.py - o.pw * 0.12, r: o.pw * 0.22, fill: 'rgba(255,255,255,0.08)' }, NP)));
    }
  };

  // ── Modelos 3D ─────────────────────────────────────────────
  function caja(T, g, w, h, d, x, y, z, color, opts) {
    opts = opts || {};
    var m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ color: color, roughness: opts.rough == null ? 0.8 : opts.rough, metalness: opts.metal || 0 }));
    m.position.set(x, y + h / 2, z);
    m.castShadow = !opts.sinSombra;
    m.receiveShadow = true;
    if (opts.rotY) m.rotation.y = opts.rotY;
    g.add(m);
    return m;
  }
  function cilindro(T, g, r1, r2, h, x, y, z, color, seg) {
    var m = new T.Mesh(new T.CylinderGeometry(r1, r2, h, seg || 24), new T.MeshStandardMaterial({ color: color, roughness: 0.85 }));
    m.position.set(x, y + h / 2, z);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return m;
  }
  // Silueta sencilla de un caballo (cuerpo, cuello, cabeza y patas)
  function caballo(T, g, x, z, rotY, color, escala) {
    var c = new T.Group(), s = escala || 1;
    caja(T, c, 1.4 * s, 0.6 * s, 0.45 * s, 0, 0.9 * s, 0, color, { metal: 0.4, rough: 0.4 });
    var cuello = caja(T, c, 0.3 * s, 0.8 * s, 0.3 * s, 0.6 * s, 1.2 * s, 0, color, { metal: 0.4, rough: 0.4 });
    cuello.rotation.z = -0.5;
    caja(T, c, 0.55 * s, 0.25 * s, 0.25 * s, 0.95 * s, 1.85 * s, 0, color, { metal: 0.4, rough: 0.4 });
    [[-0.5, -0.15], [-0.5, 0.15], [0.5, -0.15], [0.5, 0.15]].forEach(function (p) {
      caja(T, c, 0.12 * s, 0.9 * s, 0.12 * s, p[0] * s, 0, p[1] * s, color, { metal: 0.4, rough: 0.4 });
    });
    c.position.set(x, 0, z);
    c.rotation.y = rotY || 0;
    g.add(c);
  }

  var D3 = {
    rancho_path: function (T, g, e) { caja(T, g, e.w, 0.05, e.h, 0, 0, 0, 0xa8916b, { sinSombra: true }); },
    rancho_arena: function (T, g, e) {
      var r = e.w / 2;
      cilindro(T, g, r, r, 0.05, 0, 0, 0, 0xc2a878, 48);
      var n = Math.max(16, Math.round(2 * Math.PI * r / 2.5));
      for (var i = 0; i < n; i++) {
        var a = i / n * Math.PI * 2;
        caja(T, g, 0.15, 1.4, 0.15, Math.cos(a) * r, 0, Math.sin(a) * r, 0x5b3d1e);
      }
      [0.6, 1.2].forEach(function (y) {
        var riel = new T.Mesh(new T.TorusGeometry(r, 0.05, 6, 64), new T.MeshStandardMaterial({ color: 0x7a5230 }));
        riel.rotation.x = Math.PI / 2;
        riel.position.y = y;
        g.add(riel);
      });
    },
    rancho_stables: function (T, g, e) {
      var w = e.w, d = e.h, n = Math.max(2, Math.round(w / 3.5));
      caja(T, g, w, 0.1, d, 0, 0, 0, 0x6b5a45, { sinSombra: true });
      caja(T, g, w, 2.6, 0.2, 0, 0, -d / 2 + 0.1, 0x8b6b4a);
      caja(T, g, w + 0.6, 0.15, d + 1, 0, 2.8, 0, 0x7c4a2a);
      for (var i = 0; i <= n; i++) caja(T, g, 0.15, 2.6, d, -w / 2 + i * w / n, 0, 0, 0x8b6b4a);
      for (var k = 0; k < n; k++) caja(T, g, w / n - 0.4, 1.2, 0.08, -w / 2 + (k + 0.5) * w / n, 0, d / 2 - 0.05, 0xc9a96e);
    },
    rancho_bridge: function (T, g, e) {
      // Puente regular: recto, con curva de medio arco hacia arriba para pasar sobre el agua
      var n = 24, largo = e.h, alto = Math.min(1.2, largo * 0.12), prev = null;
      for (var i = 0; i <= n; i++) {
        var t = i / n, p = { x: 0, z: -largo / 2 + t * largo, y: 0.15 + Math.sin(t * Math.PI) * alto };
        if (prev) {
          var dx = p.x - prev.x, dz = p.z - prev.z, len = Math.sqrt(dx * dx + dz * dz);
          var tabla = caja(T, g, 1.8, 0.12, len + 0.05, (p.x + prev.x) / 2, (p.y + prev.y) / 2, (p.z + prev.z) / 2, 0x8b5a2b, { rotY: Math.atan2(dx, dz) });
          tabla.rotation.y = Math.atan2(dx, dz);
          if (i % 3 === 0) {
            [-0.85, 0.85].forEach(function (off) {
              var nx = Math.cos(Math.atan2(dx, dz)) * off, nz = -Math.sin(Math.atan2(dx, dz)) * off;
              caja(T, g, 0.08, 0.9, 0.08, p.x + nx, p.y, p.z + nz, 0x5b3d1e);
            });
          }
        }
        prev = p;
      }
    },
    rancho_roundabout: function (T, g, e) {
      var r = e.w / 2;
      cilindro(T, g, r, r, 0.05, 0, 0, 0, 0xa8916b, 40);
      cilindro(T, g, r * 0.6, r * 0.6, 0.25, 0, 0, 0, 0x2f6b35, 40);
      cilindro(T, g, r * 0.18, r * 0.2, 0.9, 0, 0.25, 0, 0xb8a58a, 16);
      var esc = Math.max(0.8, Math.min(1.4, r / 4));
      var est = new T.Group();
      est.position.y = 1.15;
      caballo(T, est, -0.5 * esc, -0.25 * esc, 0.3, 0x8c6a3a, esc);
      caballo(T, est, 0.5 * esc, 0.35 * esc, -0.4, 0x8c6a3a, esc * 0.85);
      g.add(est);
    },
    rancho_salon: function (T, g, e) {
      var w = e.w, d = e.h, ALTO_ARRANQUE = 2.8, POSTE = 0.6;
      var techo = !!(window.App && window.App.getState && window.App.getState().layers.techos);
      caja(T, g, w, 0.02, d, 0, 0, 0, 0x5a4a3c, { sinSombra: true }); // delgado: la pista (0.09 m) debe quedar por encima
      var n = e.arcos || 4;
      var claro = Math.min(w, d) / n;
      var altoMuro = ALTO_ARRANQUE + claro / 2 + 0.6;
      // Arcos a lo largo de un lado: pilares, medio arco y muro arriba
      function lado(largo, alongX, fijo) {
        var paso = largo / n;
        for (var k = 0; k <= n; k++) {
          var t = -largo / 2 + k * paso;
          caja(T, g, POSTE, altoMuro, POSTE, alongX ? t : fijo, 0, alongX ? fijo : t, 0xe8dcc4);
        }
        for (var i = 0; i < n; i++) {
          var c = -largo / 2 + (i + 0.5) * paso, r = (paso - POSTE) / 2;
          var arco = new T.Mesh(new T.TorusGeometry(r, 0.18, 8, 24, Math.PI), new T.MeshStandardMaterial({ color: 0xe8dcc4, roughness: 0.8 }));
          arco.position.set(alongX ? c : fijo, ALTO_ARRANQUE, alongX ? fijo : c);
          if (!alongX) arco.rotation.y = Math.PI / 2;
          arco.castShadow = true;
          g.add(arco);
          var sobre = altoMuro - ALTO_ARRANQUE - r;
          if (sobre > 0.05) caja(T, g, alongX ? paso - POSTE : 0.35, sobre, alongX ? 0.35 : paso - POSTE, alongX ? c : fijo, ALTO_ARRANQUE + r, alongX ? fijo : c, 0xe8dcc4);
        }
      }
      lado(w, true, -d / 2);   // norte
      lado(d, false, w / 2);   // oriente
      // Barandal de herrería: sur (con el acceso del puente) y poniente
      function barandal(x0, z0, x1, z1) {
        var largo = Math.hypot(x1 - x0, z1 - z0);
        if (largo < 0.3) return;
        var postes = Math.max(2, Math.round(largo / 1.5));
        for (var k = 0; k <= postes; k++) {
          var t = k / postes;
          caja(T, g, 0.06, 1, 0.06, x0 + (x1 - x0) * t, 0, z0 + (z1 - z0) * t, 0x1f2937, { metal: 0.7, rough: 0.35 });
        }
        var riel = caja(T, g, Math.abs(x1 - x0) || 0.06, 0.06, Math.abs(z1 - z0) || 0.06, (x0 + x1) / 2, 1, (z0 + z1) / 2, 0x1f2937, { metal: 0.7, rough: 0.35 });
        return riel;
      }
      var cx = e.accesoSur || 0, hueco = (e.accesoAncho || 3) / 2;
      barandal(-w / 2, d / 2, cx - hueco, d / 2);
      barandal(cx + hueco, d / 2, w / 2, d / 2);
      barandal(-w / 2, -d / 2, -w / 2, d / 2);
      // Columnas en la orilla de barandal para sostener el techo
      [[-w / 2, d / 2], [w / 2, d / 2], [-w / 2, -d / 2], [-w / 2, 0], [cx - hueco, d / 2], [cx + hueco, d / 2]].forEach(function (p) {
        caja(T, g, POSTE, altoMuro, POSTE, p[0], 0, p[1], 0xe8dcc4);
      });
      if (techo) caja(T, g, w + 1.2, 0.35, d + 1.2, 0, altoMuro, 0, 0x9a4a2a);
    },
    rancho_room: function (T, g, e) {
      var w = e.w, d = e.h, ALTO = 3;
      var techo = !!(window.App && window.App.getState && window.App.getState().layers.techos);
      var color = new T.Color(e.color || '#888888').getHex();
      caja(T, g, w, 0.12, d, 0, 0, 0, 0x5a4a3c, { sinSombra: true });
      if (e.abierto) {
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { caja(T, g, 0.35, ALTO, 0.35, p[0] * (w / 2 - 0.2), 0, p[1] * (d / 2 - 0.2), 0xe8dcc4); });
        caja(T, g, w * 0.6, 0.75, 0.9, 0, 0, 0, 0x8b5a2b);
      } else {
        var t = 0.2, puerta = 1.2, norte = e.puerta === 'norte';
        var zPuerta = norte ? -d / 2 + t / 2 : d / 2 - t / 2, zMuro = norte ? d / 2 - t / 2 : -d / 2 + t / 2;
        caja(T, g, w, ALTO, t, 0, 0, zMuro, color);
        caja(T, g, t, ALTO, d, -w / 2 + t / 2, 0, 0, color);
        caja(T, g, t, ALTO, d, w / 2 - t / 2, 0, 0, color);
        var lado = (w - puerta) / 2;
        caja(T, g, lado, ALTO, t, -w / 2 + lado / 2, 0, zPuerta, color);
        caja(T, g, lado, ALTO, t, w / 2 - lado / 2, 0, zPuerta, color);
        caja(T, g, puerta, ALTO - 2.1, t, 0, 2.1, zPuerta, color);
      }
      if (techo || e.abierto) caja(T, g, w + 0.6, 0.25, d + 0.6, 0, ALTO, 0, 0x9a4a2a);
    },
    rancho_palapa: function (T, g, e) {
      var w = e.w, d = e.h, ARRANQUE = 2.4, POSTE = 0.4, CONCRETO = 0xd9d2c5;
      var techo = !!(window.App && window.App.getState && window.App.getState().layers.techos);
      caja(T, g, w, 0.12, d, 0, 0, 0, 0xa8a29e, { sinSombra: true }); // piso de concreto
      var altoMax = 0;
      // Arcos en los 4 lados (abierta): pilares, medio arco y viga arriba
      function lado(largo, alongX, fijo) {
        var n = Math.max(2, Math.round(largo / 2.6)), paso = largo / n, r = (paso - POSTE) / 2, alto = ARRANQUE + r + 0.35;
        altoMax = Math.max(altoMax, alto);
        for (var k = 0; k <= n; k++) {
          var t = -largo / 2 + k * paso;
          caja(T, g, POSTE, alto, POSTE, alongX ? t : fijo, 0, alongX ? fijo : t, CONCRETO);
        }
        for (var i = 0; i < n; i++) {
          var c = -largo / 2 + (i + 0.5) * paso;
          var arco = new T.Mesh(new T.TorusGeometry(r, 0.12, 8, 24, Math.PI), new T.MeshStandardMaterial({ color: CONCRETO, roughness: 0.85 }));
          arco.position.set(alongX ? c : fijo, ARRANQUE, alongX ? fijo : c);
          if (!alongX) arco.rotation.y = Math.PI / 2;
          arco.castShadow = true;
          g.add(arco);
        }
        caja(T, g, alongX ? largo : 0.3, 0.3, alongX ? 0.3 : largo, alongX ? 0 : fijo, alto - 0.3, alongX ? fijo : 0, CONCRETO);
      }
      lado(w, true, -d / 2); lado(w, true, d / 2); lado(d, false, -w / 2); lado(d, false, w / 2);
      if (techo) caja(T, g, w + 1, 0.3, d + 1, 0, altoMax, 0, 0x9a7b4f);
      // Mobiliario del rancho: mesas y sillas metálicas, barrita
      var metal = { metal: 0.6, rough: 0.35 };
      mobiliarioPalapa(e).forEach(function (m) {
        if (m.mesa) {
          caja(T, g, m.w, 0.04, m.d, m.x, 0.72, m.z, 0x9ca3af, metal);
          [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { caja(T, g, 0.04, 0.72, 0.04, m.x + p[0] * (m.w / 2 - 0.05), 0.12, m.z + p[1] * (m.d / 2 - 0.05), 0x4b5563, metal); });
        } else if (m.silla) {
          caja(T, g, m.w, 0.04, m.d, m.x, 0.45, m.z, 0x9ca3af, metal);
          caja(T, g, 0.04, 0.45, m.d, m.x - m.mira * (m.w / 2 - 0.02), 0.49, m.z, 0x9ca3af, metal);
          [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { caja(T, g, 0.03, 0.33, 0.03, m.x + p[0] * (m.w / 2 - 0.03), 0.12, m.z + p[1] * (m.d / 2 - 0.03), 0x4b5563, metal); });
        } else if (m.barra) {
          caja(T, g, m.w, 1.05, m.d, m.x, 0.12, m.z, 0x6b4423);
          caja(T, g, m.w + 0.1, 0.05, m.d + 0.15, m.x, 1.17, m.z, 0x3f2a17);
        }
      });
    },
    rancho_playground: function (T, g, e) {
      var w = e.w, d = e.h, x0 = -w / 2, z0 = -d / 2, metal = { metal: 0.5, rough: 0.4 };
      caja(T, g, w, 0.04, d, 0, 0, 0, 0xe7d3a8, { sinSombra: true }); // arena
      // Columpio: marco en A con travesaño y 2 asientos
      var cx = x0 + 2.75, cz = z0 + 1.8;
      [-1.6, 1.6].forEach(function (s) {
        [-0.5, 0.5].forEach(function (k) {
          var pata = caja(T, g, 0.08, 2.4, 0.08, cx + s, 0, cz + k * 0.6, 0xb91c1c, metal);
          pata.rotation.x = k * 0.4;
        });
      });
      var trav = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 3.4, 8), new T.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.5, roughness: 0.4 }));
      trav.rotation.z = Math.PI / 2; trav.position.set(cx, 2.2, cz); g.add(trav);
      [-0.8, 0.8].forEach(function (s) {
        [-0.22, 0.22].forEach(function (k) { caja(T, g, 0.02, 1.7, 0.02, cx + s + k, 0.5, cz, 0x6b7280); });
        caja(T, g, 0.55, 0.05, 0.25, cx + s, 0.45, cz, 0x1d4ed8);
      });
      // Resbaladilla: escalera, plataforma y rampa
      var rx = w / 2 - 1.7, rz = z0 + 1.5;
      caja(T, g, 0.9, 0.08, 0.9, rx, 1.5, rz, 0xfacc15);
      [-0.4, 0.4].forEach(function (k) { caja(T, g, 0.06, 1.5, 0.06, rx + k, 0, rz - 0.4, 0x6b7280, metal); caja(T, g, 0.06, 1.5, 0.06, rx + k, 0, rz + 0.4, 0x6b7280, metal); });
      for (var p = 1; p <= 4; p++) caja(T, g, 0.8, 0.04, 0.06, rx, p * 0.33, rz - 0.55, 0x6b7280, metal);
      var rampa = caja(T, g, 0.7, 0.06, 2.8, rx, 0.75, rz + 1.55, 0xfacc15);
      rampa.rotation.x = 0.5;
      // Sube y baja
      var sx = 0, sz = d / 2 - 1.6;
      caja(T, g, 0.25, 0.45, 0.25, sx, 0, sz, 0x15803d);
      var tabla = caja(T, g, 3.4, 0.07, 0.3, sx, 0.45, sz, 0x15803d);
      tabla.rotation.z = 0.15;
    },
    // Cascada horizontal: canal de agua plano entre el salón y la palapa (pasa por debajo del puente), con piedras en las orillas
    rancho_cascade: function (T, g, e) {
      var largo = Math.max(e.w, e.h), ancho = Math.min(e.w, e.h), alongX = e.w >= e.h;
      caja(T, g, e.w, 0.08, e.h, 0, 0, 0, 0x57534e, { sinSombra: true });
      var agua = caja(T, g, alongX ? largo : ancho * 0.7, 0.04, alongX ? ancho * 0.7 : largo, 0, 0.08, 0, 0x0ea5e9, { sinSombra: true, rough: 0.15 });
      agua.material.emissive = new T.Color(0x075985);
      agua.material.emissiveIntensity = 0.35;
      var nP = Math.max(4, Math.round(largo / 0.9));
      for (var i = 0; i < nP; i++) {
        var t = -largo / 2 + (i + 0.5) * largo / nP;
        [-1, 1].forEach(function (s) {
          var piedra = new T.Mesh(new T.SphereGeometry(0.22 + (i % 3) * 0.05, 7, 5), new T.MeshStandardMaterial({ color: 0x78716c, roughness: 0.95 }));
          piedra.scale.y = 0.6;
          var off = s * ancho * 0.42;
          piedra.position.set(alongX ? t : off, 0.1, alongX ? off : t);
          piedra.castShadow = true;
          g.add(piedra);
        });
      }
    },
    rancho_tree: function (T, g, e) {
      var r = e.w / 2;
      cilindro(T, g, r * 0.08, r * 0.12, r * 1.4, 0, 0, 0, 0x5b3d1e, 8);
      var copa = new T.Mesh(new T.SphereGeometry(r, 12, 10), new T.MeshStandardMaterial({ color: 0x2f6b35, roughness: 0.9 }));
      copa.position.y = r * 1.4 + r * 0.6;
      copa.scale.y = 0.8;
      copa.castShadow = true;
      g.add(copa);
    }
  };

  function tipo(type, name, icon, w, h, color, shape, extra) {
    window.ELEMENTS_CATALOG.push(Object.assign({
      type: type, name: name, category: 'estructuras', icon: icon, defaultW: w, defaultH: h,
      shape: shape || 'rect', color: color, defaultChairs: 0, description: name, layer: 'estructuras', planoOnly: false,
      dibujar2D: function (svgEl, g, e, o) { D2[type](svgEl, g, e, o); },
      construir3D: function (g, e) { D3[type](window.THREE, g, e); }
    }, extra || {}));
  }
  tipo('rancho_salon', 'Salón abierto con arcos', 'fa-archway', 28, 34, '#2a2420', 'rect', { techoDinamico: true });
  tipo('rancho_room', 'Construcción de una planta', 'fa-house', 10, 10, '#475569', 'rect', { techoDinamico: true });
  tipo('rancho_palapa', 'Palapa abierta con arcos', 'fa-archway', 8, 13, '#9c958a', 'rect', { techoDinamico: true });
  tipo('rancho_playground', 'Juegos infantiles', 'fa-child', 10, 9, '#e7d3a8', 'rect');
  tipo('rancho_path', 'Camino de terracería', 'fa-road', 5, 30, '#a8916b', 'rect', { sinEtiqueta: true });
  tipo('rancho_arena', 'Picadero', 'fa-horse', 25, 25, '#c2a878', 'circle');
  tipo('rancho_stables', 'Caballerizas', 'fa-horse-head', 24, 7, '#8b6b4a');
  tipo('rancho_bridge', 'Puente ondulado', 'fa-bridge', 3, 8, '#8b5a2b');
  tipo('rancho_roundabout', 'Rotonda con estatua', 'fa-circle-dot', 8, 8, '#a8916b', 'circle');
  tipo('rancho_cascade', 'Cascada', 'fa-water', 8, 3, '#1b6fa8', 'rect', { sinEtiqueta: true });
  tipo('rancho_tree', 'Árbol', 'fa-tree', 7, 7, '#1f5e2c', 'circle', { sinEtiqueta: true });

  // ── Plantilla: Rancho Los Potrillos ────────────────────────
  // Medidas tomadas de la vista satelital: pixel → metro (x0, y0 = esquina del terreno)
  var M = 0.3, X0 = 455, Y0 = 95;
  function px(x, y) { return { x: Math.round((x - X0) * M * 10) / 10, y: Math.round((y - Y0) * M * 10) / 10 }; }
  var _n = 0;
  function el(type, name, cx, cy, w, h, extra) {
    var cat = window.getCatalogEntry(type), p = px(cx, cy);
    return Object.assign({
      id: 'potrillos_' + (++_n), type: type, category: cat.category, name: name || cat.name,
      x: p.x, y: p.y, w: w, h: h, rotation: 0, color: cat.color, chairs: 0,
      editable: true, removable: true, layer: cat.layer || cat.category
    }, extra || {});
  }

  var elementos = [
    // Áreas verdes (van primero para quedar abajo)
    el('garden', 'Césped central', 734, 297, 74, 79),
    el('garden', 'Jardín de la alberca', 527, 380, 36, 40),
    el('garden', 'Jardín de habitaciones', 560, 500, 18, 22),
    // Camino de acceso que rodea el césped
    el('rancho_path', null, 606, 312, 5, 86),
    el('rancho_path', null, 718, 167, 90, 5),
    el('rancho_path', null, 864, 312, 5, 86),
    el('rancho_path', null, 732, 455, 84, 5),
    el('rancho_path', null, 645, 512, 5, 26),
    el('rancho_roundabout', 'Rotonda de los potrillos', 600, 178, 7, 7),
    el('rancho_roundabout', 'Rotonda de caballos (entrada)', 645, 472, 9, 9),
    // Construcciones
    el('rancho_salon', 'Salón', 545, 237, 28, 34, { accesoSur: 6.3, accesoAncho: 3, arcos: 4 }),
    el('rancho_room', 'Apartado techado', 540, 143, 10, 10, { color: '#1e3a5f', abierto: true }),
    el('rancho_room', 'Cocina', 590, 143, 11, 10, { color: '#7c2d12' }),
    el('rancho_room', 'Baños', 645, 143, 15, 10, { color: '#0e7490' }),
    el('pool', 'Alberca', 521, 344, 13, 14),
    el('rancho_palapa', 'Palapa', 568, 350, 8, 13, { mesasMetalicas: 2, sillasMesa: 10, barra: true }),
    el('rancho_cascade', null, 566, 312, 8, 3),
    el('rancho_bridge', 'Puente sobre la cascada', 566, 312, 3, 9),
    el('rancho_room', 'Habitaciones (novios / quinceañera)', 495, 480, 18, 18, { color: '#334155', puerta: 'norte' }),
    el('parking', 'Estacionamiento', 734, 497, 40, 21),
    el('rancho_stables', 'Caballerizas', 745, 540, 36, 7),
    el('rancho_arena', 'Picadero', 900, 143, 25, 25),
    // Calle y acceso
    el('street', 'Calle Francisco I. Madero', 710, 575, 153, 9),
    el('gate_large', 'Entrada principal', 645, 556, 6, 0.4)
  ];
  // Árboles alrededor del césped y en los jardines
  [[478, 300], [472, 405], [512, 420], [490, 360], [700, 128], [760, 124], [822, 130], [668, 128],
   [885, 240], [895, 330], [884, 420], [624, 230], [628, 395], [690, 425], [800, 425], [840, 300],
   [575, 470], [590, 530], [530, 540], [950, 260], [940, 380], [930, 470],
   [625, 175], [625, 202], [625, 255], [625, 282], [625, 308]].forEach(function (t) {
    elementos.push(el('rancho_tree', 'Árbol', t[0], t[1], 7, 7));
  });
  // Juegos infantiles en el jardín de habitaciones (al final para no mover los id de lo anterior)
  elementos.push(el('rancho_playground', 'Juegos infantiles', 555, 502, 10, 9));

  // Vistas de respaldo para encuadrar cada zona del rancho (en metros)
  var VISTAS_RANCHO = [
    // Solo el salón (28 × 34 m) con un margen chico: abajo termina antes del puente (y 60.6) para no mostrar puente ni cóctel
    { nombre: 'Salón', x: 27, y: 42.6, w: 31, h: 36 },
    // Puente, alberca, palapa y jardín de la alberca completos (y 60 a 106), sin salón ni estacionamiento
    { nombre: 'Cóctel', x: 22.5, y: 83, w: 42, h: 46 },
    // Césped central completo con su contorno (y 18 a 104), sin estacionamiento ni calle
    { nombre: 'Áreas verdes', x: 84, y: 61, w: 86, h: 86 }
  ];

  window.VENUE_TEMPLATES = window.VENUE_TEMPLATES || [];
  window.VENUE_TEMPLATES.push({
    id: 'rancho_los_potrillos',
    name: 'Rancho Los Potrillos',
    description: 'Rancho con salón, palapa, alberca, picadero y caballerizas · Francisco I. Madero 23, Tepetzingo (medidas aproximadas de la vista satelital)',
    layout: {
      terrain: { w: 153, h: 147 }, elements: elementos, flows: [], layers: {}, venueId: 'rancho_los_potrillos',
      // Vistas para encuadrar cada zona del rancho (en metros)
      vistas: VISTAS_RANCHO.map(function (v) { return Object.assign({}, v); })
    }
  });

  // ── Vistas del croquis compartidas (minuto a minuto en dj.js y ficha técnica en app.js) ──
  function sinAcento(t) {
    return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  function bboxElem(e) {
    var rot = Math.abs(((e.rotation || 0) % 180 + 180) % 180), gir = rot > 45 && rot < 135;
    var hw = ((gir ? e.h : e.w) || 1) / 2, hh = ((gir ? e.w : e.h) || 1) / 2;
    return { x0: e.x - hw, x1: e.x + hw, y0: e.y - hh, y1: e.y + hh };
  }
  // Reconoce Rancho Los Potrillos con los mismos criterios del plano/brief (sin campos nuevos)
  function esRancho(st, brief) {
    if (!st) return false;
    if (st.venueId === 'rancho_los_potrillos') return true;
    if (st.venueId) return false;
    if ((st.elements || []).some(function (e) {
      return e && (/^rancho_/.test(e.type || '') || /^potrillos_/.test(e.id || ''));
    })) return true;
    var b = brief || {};
    return /potrillos/i.test((b.venue_red || '') + ' ' + (b.venue_externo || '') + ' ' + (b.plano_base || ''));
  }
  // Encuadre automático a lo que hay en el plano (otros salones sin vista Salón)
  function encuadrePlano(st) {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    (st.elements || []).filter(function (e) {
      return e && !/^(parking|street|ramp|garden|lake|pool)$/.test(e.type) &&
        (!e.bg2d || /^(salon|salon_carpa|stage|bathroom|kitchen)$/.test(e.type));
    }).forEach(function (e) {
      var bb = bboxElem(e);
      x0 = Math.min(x0, bb.x0); x1 = Math.max(x1, bb.x1);
      y0 = Math.min(y0, bb.y0); y1 = Math.max(y1, bb.y1);
    });
    if (isFinite(x0)) return { nombre: '', x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0 + 2, h: y1 - y0 + 2 };
    var tw = (st.terrain && st.terrain.w) || 50, th = (st.terrain && st.terrain.h) || 40;
    return { nombre: '', x: tw / 2, y: th / 2, w: tw, h: th };
  }
  // Asegura que Cóctel y Áreas verdes abarquen completos los elementos de su zona, sin cortarlos ni incluir estacionamiento ni calle
  var IGNORAR_ZONA = /^(parking|street|ramp|gate_large|rancho_path|rancho_roundabout|rancho_salon|rancho_room|rancho_stables|rancho_arena|rancho_playground|rancho_tree)$/;
  function ajustarZonaRancho(v, st, zona) {
    var x0 = v.x - v.w / 2, x1 = v.x + v.w / 2;
    var y0 = v.y - v.h / 2, y1 = v.y + v.h / 2;
    var elems = st.elements || [];
    var salon = elems.find(function (e) { return e && e.type === 'rancho_salon'; });
    var salonBox = salon ? bboxElem(salon) : null;
    if (zona === 'coctel' && salonBox && v.y > salonBox.y1 && y0 < salonBox.y1) y0 = salonBox.y1;
    // Solo lo que tiene su centro dentro de la vista, completo y con margen (así Cóctel y Áreas verdes no se enciman)
    var bx0 = x0, by0 = y0, bx1 = x1, by1 = y1;
    elems.forEach(function (e) {
      if (!e || IGNORAR_ZONA.test(e.type || '') || (e.type === 'garden' && zona !== 'coctel')) return;
      if (e.x < bx0 || e.x > bx1 || e.y < by0 || e.y > by1) return;
      if (salonBox && e.x >= salonBox.x0 && e.x <= salonBox.x1 && e.y >= salonBox.y0 && e.y <= salonBox.y1) return;
      var bb = bboxElem(e), m = e.type === 'garden' ? 0.5 : 1.5;
      x0 = Math.min(x0, bb.x0 - m); x1 = Math.max(x1, bb.x1 + m);
      y0 = Math.min(y0, bb.y0 - m); y1 = Math.max(y1, bb.y1 + m);
    });
    // Nunca incluir estacionamiento ni calle
    elems.forEach(function (e) {
      if (!e || !/^(parking|street)$/.test(e.type || '')) return;
      var bb = bboxElem(e);
      if (bb.x1 <= x0 || bb.x0 >= x1) return;
      var cy = (y0 + y1) / 2;
      if (e.y > cy && y1 > bb.y0 - 0.5) y1 = Math.max(y0 + 5, bb.y0 - 0.5);
      else if (e.y < cy && y0 < bb.y1 + 0.5) y0 = Math.min(y1 - 5, bb.y1 + 0.5);
    });
    var tw = (st.terrain && st.terrain.w) || 153, th = (st.terrain && st.terrain.h) || 147;
    x0 = Math.max(0, x0); y0 = Math.max(0, y0);
    x1 = Math.min(tw, x1); y1 = Math.min(th, y1);
    return {
      nombre: v.nombre,
      x: Math.round(((x0 + x1) / 2) * 10) / 10,
      y: Math.round(((y0 + y1) / 2) * 10) / 10,
      w: Math.round((x1 - x0) * 10) / 10,
      h: Math.round((y1 - y0) * 10) / 10
    };
  }
  var ZONAS_RANCHO = [
    { nombre: 'Salón', clave: 'salon', re: /salon|recepcion/ },
    { nombre: 'Cóctel', clave: 'coctel', re: /coctel/ },
    { nombre: 'Áreas verdes', clave: 'verdes', re: /verde|jardin|ceremonia/ }
  ];
  window.vistasCroquis = function (st, brief, modo) {
    st = st || {};
    var b = brief || {};
    var vistasPlano = Array.isArray(st.vistas) ? st.vistas : [];
    var buscar = function (re) { return vistasPlano.find(function (v) { return v && re.test(sinAcento(v.nombre)); }); };
    if (esRancho(st, b)) {
      return ZONAS_RANCHO.map(function (z, i) {
        var base = buscar(z.re) || VISTAS_RANCHO[i];
        var copia = { nombre: z.nombre, x: base.x, y: base.y, w: base.w, h: base.h };
        return z.clave === 'salon' ? copia : ajustarZonaRancho(copia, st, z.clave);
      });
    }
    if (modo === 'ficha') {
      if (!vistasPlano.length) return [];
      var ceremoniaJardin = Object.keys(b.ceremonias || {}).some(function (k) {
        var it = (b.ceremonias || {})[k] || {};
        return /jardin|area(s)? verde|explanada|palapa/.test(sinAcento(it.lugar));
      });
      var res = [buscar(/salon|recepcion/), buscar(/coctel/)]
        .concat(ceremoniaJardin ? [buscar(/verde|jardin|ceremonia/)] : []).filter(Boolean);
      if (!res.length) res = vistasPlano.slice(0, 3);
      // Un salón apaisado (más ancho que alto) va a todo el ancho, abajo, para que se lean sus mesas
      if (res.length === 3 && res[0].w > res[0].h * 1.4) res.push(res.shift());
      return res;
    }
    // Minuto a minuto de otros salones: una vista (Salón/Recepción si existe; si no, encuadre a lo que hay en el plano)
    var v = buscar(/sal|recep/);
    return [v ? { nombre: v.nombre || '', x: v.x, y: v.y, w: v.w, h: v.h } : encuadrePlano(st)];
  };
})();

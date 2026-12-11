// ============================================================
// editor2d.js — Universal Venue Floor Plan Builder
// Primavera Events Group
// Standalone, no ES modules. All globals.
// ============================================================

window.Editor2D = (function () {
  'use strict';

  // ─── Constants ───────────────────────────────────────────
  var SCALE = 15;          // pixels per meter
  var GRID_M = 1;          // grid spacing in meters
  var SNAP_M = 0.1;        // snap resolution in meters
  var RULER_SIZE = 24;     // ruler thickness px
  var CHAIR_R_M = 0.18;    // chair radius in meters
  var MIN_ZOOM = 0.2;
  var MAX_ZOOM = 5;
  var LABEL_STROKE = 'rgba(0,0,0,0.55)';
  var LABEL_STROKE_W = 1.6;
  var BADGE_STROKE_W = 1.2;

  // ─── Internal state ───────────────────────────────────────
  var _svg = null;
  var _getElements = null;
  var _getState = null;
  var _callbacks = {};

  var _zoom = 1;
  var _panX = RULER_SIZE;
  var _panY = RULER_SIZE;

  var _isDraggingElem = false;
  var _dragMoved = false;
  var _dragStartX = 0;
  var _dragStartY = 0;
  var _suppressCanvasClick = false;
  var _isDraggingPan = false;
  var _panMoved = false;    // tracks if pan dragged > threshold (prevents click-deselect)
  var _dragId = null;
  var _dragOffX = 0;
  var _dragOffY = 0;
  var _panStartX = 0;
  var _panStartY = 0;
  var _panStartPX = 0;
  var _panStartPY = 0;

  var _selectedId = null;
  var _useGrid = true;
  var _terrain = { w: 50, h: 60 };

  // SVG groups
  var _gZoom = null;
  var _gGrid = null;
  var _gBorder = null;
  var _gRulerH = null;
  var _gRulerV = null;
  var _layerGroups = {};

  var _pendingContextId = null;
  var _ctxMenu = null;
  var _inlineEdit = null;
  var _etiquetas = [];

  // ─── Namespace helper ────────────────────────────────────
  var SVG_NS = 'http://www.w3.org/2000/svg';

  function svgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        el.setAttribute(k, attrs[k]);
      });
    }
    return el;
  }

  function setAttrs(el, attrs) {
    Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
  }

  // ─── Coordinate helpers ───────────────────────────────────
  function mToPx(m) { return m * SCALE; }
  function pxToM(px) { return px / SCALE; }
  // Tamaño en pantalla de las etiquetas 2D: chicas de lejos para no tapar el plano
  // y legibles al acercar (sin dispararse con el zoom), igual que en la vista 3D
  function _labelScreenPx(labelScale) {
    var narrow = _svg && _svg.clientWidth && _svg.clientWidth < 700;
    var minPx = narrow ? 4.5 : 5.5;
    var maxPx = narrow ? 9 : 11.5;
    var raw = mToPx(0.38) * _zoom;
    return Math.min(maxPx, Math.max(minPx, raw)) * (labelScale || 1);
  }
  function _smallElemFactor(isSmall) {
    if (!isSmall) return 1;
    var t = Math.max(0, Math.min(1, (_zoom - 0.5) / 1.1));
    return 0.68 + 0.32 * t;
  }
  function _calcLabelFontSize(labelScale, mult, isSmall) {
    return (_labelScreenPx(labelScale) / _zoom) * (mult || 1) * _smallElemFactor(isSmall);
  }
  // Regla CSS solo para el contenedor del editor en pantalla: los clones para
  // croquis o impresión quedan fuera de este contenedor y conservan todas las etiquetas
  function _inyectarEstilosEtiquetas() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById('editor2d-etq-style')) return;
    var contId = (_svg && _svg.parentNode && _svg.parentNode.id) ? _svg.parentNode.id : 'container-2d';
    var st = document.createElement('style');
    st.id = 'editor2d-etq-style';
    st.textContent = '#' + contId + ' .etq-oculta { display: none; }';
    document.head.appendChild(st);
  }
  function _setOculta(el, ocultar) {
    if (!el) return;
    if (ocultar) el.classList.add('etq-oculta');
    else el.classList.remove('etq-oculta');
  }
  // Prioridad de visibilidad: seleccionado > principales (mesa principal, DJ, pista, barras) > mesas numeradas > resto
  function _prioridadEtiqueta(elem, isSelected, esMesaNum) {
    if (isSelected) return 4;
    var t = (elem && elem.type) || '';
    if (/^table_honor/.test(t) || t === 'dj_booth' || /^dancefloor/.test(t) || /^bar_/.test(t)) return 3;
    if (esMesaNum) return 2;
    return 1;
  }
  // Estima ancho y alto de la etiqueta sin consultar getBBox()
  function _medirCajaTexto(texto, fs) {
    var len = texto ? texto.length : 0;
    if (!len || !fs) return { w: 0, h: 0 };
    return {
      w: len * fs * 0.62 + fs * 0.25,
      h: fs * 1.2
    };
  }
  // Caja de la etiqueta considerando el giro (rotate) del elemento alrededor de (px, py)
  function _cajaEtiqueta(px, py, lx, ly, w, h, rot) {
    var rad = (rot || 0) * Math.PI / 180;
    var cos = Math.cos(rad), sin = Math.sin(rad);
    var dx = lx - px, dy = ly - py;
    var cx = px + dx * cos - dy * sin;
    var cy = py + dx * sin + dy * cos;
    var ac = Math.abs(cos), as = Math.abs(sin);
    var hw = (w * ac + h * as) / 2;
    var hh = (w * as + h * ac) / 2;
    return {
      cx: cx, cy: cy, hx: w / 2, hy: h / 2, cos: cos, sin: sin,
      x1: cx - hw, y1: cy - hh, x2: cx + hw, y2: cy + hh
    };
  }
  // Detección de choque entre dos cajas (AABB rápido + SAT si hay giro oblicuo)
  function _chocanCajas(a, b) {
    if (a.x2 <= b.x1 || b.x2 <= a.x1 || a.y2 <= b.y1 || b.y2 <= a.y1) return false;
    var aRecta = Math.abs(a.sin) < 1e-6 || Math.abs(a.cos) < 1e-6;
    var bRecta = Math.abs(b.sin) < 1e-6 || Math.abs(b.cos) < 1e-6;
    if (aRecta && bRecta) return true;
    var dcx = b.cx - a.cx, dcy = b.cy - a.cy;
    var ejes = [
      [a.cos, a.sin], [-a.sin, a.cos],
      [b.cos, b.sin], [-b.sin, b.cos]
    ];
    for (var i = 0; i < 4; i++) {
      var ax = ejes[i][0], ay = ejes[i][1];
      var dist = Math.abs(dcx * ax + dcy * ay);
      var rA = a.hx * Math.abs(a.cos * ax + a.sin * ay) + a.hy * Math.abs(-a.sin * ax + a.cos * ay);
      var rB = b.hx * Math.abs(b.cos * ax + b.sin * ay) + b.hy * Math.abs(-b.sin * ax + b.cos * ay);
      if (dist >= rA + rB) return false;
    }
    return true;
  }
  function _cabeBadge(badgeTexto, fs, pw, ph) {
    if (!badgeTexto || !fs || !pw || !ph) return false;
    var bfs = fs * 0.78;
    var med = _medirCajaTexto(badgeTexto, bfs);
    return med.w <= pw && (fs * 1.2 + med.h / 2) <= ph / 2;
  }
  // Decide por prioridad y tamaño qué etiquetas quedan completas, cortas ("12") u ocultas, y si cabe su badge
  function _resolverEtiquetas(items) {
    var n = items ? items.length : 0;
    var res = new Array(n);
    if (!n) return res;

    var orden = new Array(n);
    for (var i = 0; i < n; i++) orden[i] = i;
    orden.sort(function (ia, ib) {
      var a = items[ia], b = items[ib];
      if (b.prioridad !== a.prioridad) return b.prioridad - a.prioridad;
      var aa = a.area || 0, ab = b.area || 0;
      if (ab !== aa) return ab - aa;
      return ia - ib;
    });

    var ocupadas = [];
    function chocaConAlguna(caja) {
      for (var k = 0; k < ocupadas.length; k++) {
        if (_chocanCajas(caja, ocupadas[k])) return true;
      }
      return false;
    }

    for (var idx = 0; idx < n; idx++) {
      var iOrig = orden[idx];
      var it = items[iOrig];
      var lx = (it.lx !== undefined) ? it.lx : it.px;
      var ly = (it.ly !== undefined) ? it.ly : it.py;
      var medFull = _medirCajaTexto(it.texto, it.fs);
      var cajaFull = _cajaEtiqueta(it.px, it.py, lx, ly, medFull.w, medFull.h, it.rot);

      var estado = 'oculta';
      var cabeFullEnElem = !(it.textoCorto && it.pw > 0 && medFull.w > it.pw * 1.15);

      if (cabeFullEnElem && !chocaConAlguna(cajaFull)) {
        estado = 'completa';
        ocupadas.push(cajaFull);
      } else if (it.textoCorto) {
        var medCorta = _medirCajaTexto(it.textoCorto, it.fs);
        var cajaCorta = _cajaEtiqueta(it.px, it.py, lx, ly, medCorta.w, medCorta.h, it.rot);
        if (!chocaConAlguna(cajaCorta)) {
          estado = 'corta';
          ocupadas.push(cajaCorta);
        }
      }

      var mostrarBadge = estado !== 'oculta' && _cabeBadge(it.badgeTexto, it.fs, it.pw, it.ph);
      res[iOrig] = { estado: estado, mostrarBadge: mostrarBadge };
    }
    return res;
  }
  function _actualizarEtiquetas() {
    if (!_etiquetas.length) return;
    var state = _getState ? _getState() : {};
    var lScale = state.labelScale || 1;
    var visibles = [];
    var items = [];
    for (var i = 0; i < _etiquetas.length; i++) {
      var e = _etiquetas[i];
      var grp = _layerGroups[e.layer];
      if (grp && grp.style.display === 'none') continue;
      var fs = _calcLabelFontSize(lScale, e.mult, e.isSmall);
      var ly = e.lyBase;
      if (e.yMode === 'arriba') ly = e.py - e.ph / 2 - fs;
      else if (e.yMode === 'door') ly = e.py - Math.max(e.ph, mToPx(0.35)) / 2 - fs * 1.2;
      visibles.push(e);
      items.push({
        px: e.px, py: e.py, lx: e.px, ly: ly,
        pw: e.pw, ph: e.ph, rot: e.rot, fs: fs,
        texto: e.texto, textoCorto: e.textoCorto, badgeTexto: e.badgeTexto,
        prioridad: e.prioridad, area: e.area
      });
    }
    var decisiones = _resolverEtiquetas(items);
    for (var j = 0; j < visibles.length; j++) {
      var etq = visibles[j];
      var dec = decisiones[j];
      _setOculta(etq.el, dec.estado === 'oculta');
      if (etq.prefijo) _setOculta(etq.prefijo, dec.estado === 'corta');
      if (etq.badge) _setOculta(etq.badge, !dec.mostrarBadge);
    }
  }
  function _rescaleLabels() {
    if (!_gZoom) return;
    var state = _getState ? _getState() : {};
    var lScale = state.labelScale || 1;
    var labels = _gZoom.querySelectorAll('.elem-label');
    for (var i = 0; i < labels.length; i++) {
      var l = labels[i];
      var isSmall = l.getAttribute('data-small') === '1';
      var mult = parseFloat(l.getAttribute('data-mult')) || 1;
      var fs = _calcLabelFontSize(lScale, mult, isSmall);
      l.setAttribute('font-size', fs);
      l.setAttribute('stroke', LABEL_STROKE);
      l.setAttribute('stroke-width', LABEL_STROKE_W);
      l.setAttribute('stroke-linejoin', 'round');
      var yMode = l.getAttribute('data-y-mode');
      if (yMode === 'arriba' || yMode === 'door') {
        var py = parseFloat(l.getAttribute('data-py')) || 0;
        var ph = parseFloat(l.getAttribute('data-ph')) || 0;
        if (yMode === 'arriba') l.setAttribute('y', py - ph / 2 - fs);
        else l.setAttribute('y', py - Math.max(ph, mToPx(0.35)) / 2 - fs * 1.2);
      }
    }
    var badges = _gZoom.querySelectorAll('.elem-badge');
    for (var j = 0; j < badges.length; j++) {
      var b = badges[j];
      var bSmall = b.getAttribute('data-small') === '1';
      var bfs = _calcLabelFontSize(lScale, 1, bSmall);
      b.setAttribute('font-size', bfs * 0.78);
      b.setAttribute('stroke', LABEL_STROKE);
      b.setAttribute('stroke-width', BADGE_STROKE_W);
      b.setAttribute('stroke-linejoin', 'round');
      var bpy = parseFloat(b.getAttribute('data-py'));
      if (!isNaN(bpy)) b.setAttribute('y', bpy + bfs * 1.2);
    }
    _actualizarEtiquetas();
  }

  function snapVal(v) {
    if (!_useGrid) return v;
    return Math.round(v / SNAP_M) * SNAP_M;
  }

  /** Convert SVG-viewport point to terrain meters */
  function svgToMeters(svgX, svgY) {
    var mx = (svgX - _panX) / (_zoom * SCALE);
    var my = (svgY - _panY) / (_zoom * SCALE);
    return { x: mx, y: my };
  }

  /** Get mouse position in SVG coordinate space */
  function getMouseSVG(evt) {
    var rect = _svg.getBoundingClientRect();
    return {
      x: evt.clientX - rect.left,
      y: evt.clientY - rect.top
    };
  }

  // ─── Color helpers ────────────────────────────────────────
  function lighten(hex, pct) {
    var r = parseInt(hex.slice(1, 3), 16);
    var g = parseInt(hex.slice(3, 5), 16);
    var b = parseInt(hex.slice(5, 7), 16);
    r = Math.min(255, Math.round(r + (255 - r) * pct));
    g = Math.min(255, Math.round(g + (255 - g) * pct));
    b = Math.min(255, Math.round(b + (255 - b) * pct));
    return '#' + [r, g, b].map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('');
  }

  function hexToRgba(hex, alpha) {
    var r = parseInt(hex.slice(1, 3), 16);
    var g = parseInt(hex.slice(3, 5), 16);
    var b = parseInt(hex.slice(5, 7), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  // ─── Build SVG structure ──────────────────────────────────
  function _buildSVG() {
    _svg.innerHTML = '';

    var defs = svgEl('defs');

    // Flecha al final de los flujos de circulación (toma el color del trazo)
    var arrow = svgEl('marker', {
      id: 'flow-arrow', viewBox: '0 0 10 10', refX: 6, refY: 5,
      markerWidth: 4, markerHeight: 4, orient: 'auto-start-reverse'
    });
    arrow.appendChild(svgEl('path', { d: 'M 0 0 L 10 5 L 0 10 z', fill: 'context-stroke' }));
    defs.appendChild(arrow);

    // Grid pattern
    var gridPat = svgEl('pattern', {
      id: 'grid-pattern',
      width: mToPx(GRID_M),
      height: mToPx(GRID_M),
      patternUnits: 'userSpaceOnUse'
    });
    var gridLine1 = svgEl('line', { x1: 0, y1: 0, x2: mToPx(GRID_M), y2: 0, stroke: 'rgba(201,169,110,0.10)', 'stroke-width': 0.5 });
    var gridLine2 = svgEl('line', { x1: 0, y1: 0, x2: 0, y2: mToPx(GRID_M), stroke: 'rgba(201,169,110,0.10)', 'stroke-width': 0.5 });
    gridPat.appendChild(gridLine1);
    gridPat.appendChild(gridLine2);
    defs.appendChild(gridPat);

    // Selection glow filter
    var filter = svgEl('filter', { id: 'sel-glow', x: '-20%', y: '-20%', width: '140%', height: '140%' });
    var feGlow = svgEl('feDropShadow', { dx: 0, dy: 0, stdDeviation: 4, 'flood-color': '#F65C7A', 'flood-opacity': 0.95 });
    filter.appendChild(feGlow);
    defs.appendChild(filter);

    _svg.appendChild(defs);

    // Background
    var bg = svgEl('rect', {
      id: 'svg-background',
      x: 0, y: 0,
      width: '100%', height: '100%',
      fill: '#171516'
    });
    _svg.appendChild(bg);

    // Zoom group
    _gZoom = svgEl('g', { id: 'svg-zoom-group' });

    // Terrain fill
    var terrainFill = svgEl('rect', {
      id: 'terrain-fill',
      x: 0, y: 0,
      width: mToPx(_terrain.w),
      height: mToPx(_terrain.h),
      fill: '#221f20',
      rx: 2,
      cursor: 'grab'
    });
    _gZoom.appendChild(terrainFill);

    // Grid overlay
    _gGrid = svgEl('g', { id: 'svg-grid-overlay' });
    var gridRect = svgEl('rect', {
      x: 0, y: 0,
      width: mToPx(_terrain.w),
      height: mToPx(_terrain.h),
      fill: 'url(#grid-pattern)'
    });
    _gGrid.appendChild(gridRect);
    _gZoom.appendChild(_gGrid);

    // Layer groups (including flow layers)
    var layers = [
      'bg', 'estructuras', 'accesos', 'mobiliario', 'entretenimiento', 'decoracion', 'proveedores',
      'flujo_invitados', 'flujo_proveedores', 'flujo_staff', 'flujo_emergencia'
    ];
    _layerGroups = {};
    layers.forEach(function (lyr) {
      var g = svgEl('g', { id: 'layer-' + lyr, 'data-layer': lyr });
      _layerGroups[lyr] = g;
      _gZoom.appendChild(g);
    });

    _svg.appendChild(_gZoom);

    // Terrain border (on top of zoom group)
    _gBorder = svgEl('g', { id: 'svg-terrain-border' });
    _svg.appendChild(_gBorder);

    // Ruler groups
    _gRulerH = svgEl('g', { id: 'svg-ruler-h' });
    _gRulerV = svgEl('g', { id: 'svg-ruler-v' });
    _svg.appendChild(_gRulerH);
    _svg.appendChild(_gRulerV);

    _applyZoomTransform();
    _drawBorder();
    _drawRulers();
  }

  function _applyZoomTransform() {
    if (!_gZoom) return;
    _gZoom.setAttribute('transform', 'translate(' + _panX + ',' + _panY + ') scale(' + _zoom + ')');
  }

  // ─── Border ───────────────────────────────────────────────
  function _drawBorder() {
    if (!_gBorder) return;
    _gBorder.innerHTML = '';
    var tw = mToPx(_terrain.w) * _zoom;
    var th = mToPx(_terrain.h) * _zoom;
    var bx = _panX;
    var by = _panY;
    var border = svgEl('rect', {
      x: bx, y: by,
      width: tw, height: th,
      fill: 'none',
      stroke: '#c9a96e',
      'stroke-width': 2,
      'stroke-dasharray': '8 4',
      rx: 2,
      'pointer-events': 'none'
    });
    _gBorder.appendChild(border);
  }

  // ─── Rulers ───────────────────────────────────────────────
  function _drawRulers() {
    if (!_gRulerH || !_gRulerV) return;
    _gRulerH.innerHTML = '';
    _gRulerV.innerHTML = '';

    var rulerBg = svgEl('rect', { x: 0, y: 0, width: '100%', height: RULER_SIZE, fill: '#1F1F1F' });
    _gRulerH.appendChild(rulerBg);
    var rulerBgV = svgEl('rect', { x: 0, y: 0, width: RULER_SIZE, height: '100%', fill: '#1F1F1F' });
    _gRulerV.appendChild(rulerBgV);

    // El paso de los números se adapta al zoom (que queden al menos ~44 px entre uno y otro);
    // entre número y número, rayitas sin número
    var pxPorM = SCALE * _zoom;
    var PASOS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500];
    var paso = PASOS.find(function (p) { return p * pxPorM >= 44; }) || 1000;
    var menor = PASOS.find(function (p) { return p * pxPorM >= 8 && paso % p === 0; }) || paso;
    for (var mm = 0; mm <= _terrain.w; mm += menor) {
      if (mm % paso === 0) continue;
      var pm = _panX + mm * pxPorM;
      _gRulerH.appendChild(svgEl('line', { x1: pm, y1: RULER_SIZE - 3, x2: pm, y2: RULER_SIZE, stroke: '#C9A96E', 'stroke-width': 1, opacity: 0.6 }));
    }
    for (var mn = 0; mn <= _terrain.h; mn += menor) {
      if (mn % paso === 0) continue;
      var pn = _panY + mn * pxPorM;
      _gRulerV.appendChild(svgEl('line', { x1: RULER_SIZE - 3, y1: pn, x2: RULER_SIZE, y2: pn, stroke: '#C9A96E', 'stroke-width': 1, opacity: 0.6 }));
    }

    for (var mx = 0; mx <= _terrain.w; mx += paso) {
      var px = _panX + mx * pxPorM;
      var tick = svgEl('line', { x1: px, y1: RULER_SIZE - 6, x2: px, y2: RULER_SIZE, stroke: '#C9A96E', 'stroke-width': 1 });
      _gRulerH.appendChild(tick);
      var lbl = svgEl('text', { x: px + 2, y: RULER_SIZE - 8, fill: '#C9A96E', 'font-size': 9, 'font-family': 'sans-serif' });
      lbl.textContent = mx + 'm';
      _gRulerH.appendChild(lbl);
    }

    for (var my = 0; my <= _terrain.h; my += paso) {
      var py = _panY + my * pxPorM;
      var tickV = svgEl('line', { x1: RULER_SIZE - 6, y1: py, x2: RULER_SIZE, y2: py, stroke: '#C9A96E', 'stroke-width': 1 });
      _gRulerV.appendChild(tickV);
      var lblV = svgEl('text', {
        x: -(py + 2),
        y: RULER_SIZE - 8,
        fill: '#C9A96E',
        'font-size': 9,
        'font-family': 'sans-serif',
        transform: 'rotate(-90)'
      });
      lblV.textContent = my + 'm';
      _gRulerV.appendChild(lblV);
    }
  }

  // ─── Render elements ──────────────────────────────────────
  function _renderElement(elem) {
    var state = _getState ? _getState() : {};
    var layers = state.layers || {};

    // Estructuras fijas de una plantilla: en 2D ya las dibuja el croquis de fondo
    if (elem.bg2d) return;

    // Layer visibility
    var layer = elem.layer || elem.category || 'mobiliario';
    if (layers[layer] === false) return;

    var group = _layerGroups[layer] || _layerGroups['mobiliario'];
    if (!group) return;

    var cat = window.getCatalogEntry ? window.getCatalogEntry(elem.type) : null;
    var shape = (cat && cat.shape) ? cat.shape : 'rect';
    var esBodega = !!(cat && cat.bodega);
    var dibujo = cat && cat.dibujar2D; // elementos con dibujo propio (rancho)

    // Modo bodega: se dibuja el piso activo; el de abajo queda tenue como guía
    var esGuia = false;
    if (state.mode === 'bodega') {
      var nivelElem = elem.nivel || 0, nivelActivo = state.nivel || 0;
      if (nivelElem === nivelActivo - 1) esGuia = true;
      else if (nivelElem !== nivelActivo) return;
    }

    var isSelected = (elem.id === _selectedId) && !esGuia;
    var color = elem.color || (cat ? cat.color : '#888888');
    var colorLight = lighten(color, 0.3);
    var px = mToPx(elem.x);
    var py = mToPx(elem.y);
    var pw = mToPx(elem.w || 1);
    var ph = mToPx(elem.h || 1);

    var g = svgEl('g', {
      'data-id': elem.id,
      'class': 'elem-group' + (isSelected ? ' selected' : ''),
      cursor: 'grab'
    });

    if (isSelected) {
      g.setAttribute('filter', 'url(#sel-glow)');
    }

    var rot = elem.rotation || 0;
    g.setAttribute('transform', 'rotate(' + rot + ',' + px + ',' + py + ')');

    // ── Shape rendering ───────────────────────────────────
    if (esBodega || dibujo) {
      (dibujo || window.BODEGA.dibujar2D)(svgEl, g, elem, {
        px: px, py: py, pw: pw, ph: ph, color: color, light: colorLight, selected: isSelected, mToPx: mToPx,
        font: _calcLabelFontSize(state.labelScale, 1, false)
      });
    } else if (shape === 'circle') {
      var r = pw / 2;
      // Periquera rectangular (forma: 'rectangular'): se dibuja como rectángulo de w × h
      var periRect = /^table_periquera/.test(elem.type) && (elem.forma === 'rectangular' || elem.forma === 'cuadrada');
      var circ = periRect ? svgEl('rect', {
        x: px - pw / 2, y: py - ph / 2, width: pw, height: ph, rx: mToPx(0.04),
        fill: color,
        stroke: isSelected ? '#F65C7A' : colorLight,
        'stroke-width': isSelected ? 2 : 1,
        opacity: 0.92
      }) : svgEl('circle', {
        cx: px, cy: py, r: r,
        fill: color,
        stroke: isSelected ? '#F65C7A' : colorLight,
        'stroke-width': isSelected ? 2 : 1,
        opacity: 0.92
      });
      g.appendChild(circ);

      // Chairs
      _appendChairs(g, elem, px, py, r, shape, isSelected);

      // Periquera con sombrilla: la lona se ve como un círculo punteado (≈ 2.2 m)
      if (elem.type === 'table_periquera_umbrella') {
        g.appendChild(svgEl('circle', {
          cx: px, cy: py, r: mToPx(1.1),
          fill: 'rgba(248,250,252,0.10)', stroke: 'rgba(248,250,252,0.75)',
          'stroke-width': 1, 'stroke-dasharray': '4 3', 'pointer-events': 'none'
        }));
        // Base de la sombrilla (≈ 0.5 m) con el poste al centro
        var bs = mToPx(0.5);
        g.appendChild(svgEl('rect', { x: px - bs / 2, y: py - bs / 2, width: bs, height: bs, fill: 'none', stroke: '#f8fafc', 'stroke-width': 1.2, 'pointer-events': 'none' }));
        g.appendChild(svgEl('circle', { cx: px, cy: py, r: mToPx(0.06), fill: '#f8fafc', 'pointer-events': 'none' }));
      }

    } else if (elem.type === 'lounge_set') {
      // Sala lounge: 4 bancas alrededor de una mesa de centro
      g.appendChild(svgEl('rect', {
        x: px - pw / 2, y: py - ph / 2, width: pw, height: ph,
        fill: 'rgba(255,255,255,0.02)', stroke: isSelected ? '#F65C7A' : 'transparent', 'stroke-width': isSelected ? 2 : 1
      }));
      // 4 bancas largas en molinete (cada una ocupa todo su lado) y una mesa de centro pequeña
      var banca = { fill: color, stroke: colorLight, 'stroke-width': 1, opacity: 0.95, rx: mToPx(0.06) };
      var fd = Math.min(mToPx(0.45), Math.min(pw, ph) * 0.2); // fondo de las bancas
      var x0 = px - pw / 2, y0 = py - ph / 2;
      g.appendChild(svgEl('rect', Object.assign({ x: x0, y: y0, width: pw - fd, height: fd }, banca)));                 // arriba
      g.appendChild(svgEl('rect', Object.assign({ x: x0 + pw - fd, y: y0, width: fd, height: ph - fd }, banca)));       // derecha
      g.appendChild(svgEl('rect', Object.assign({ x: x0 + fd, y: y0 + ph - fd, width: pw - fd, height: fd }, banca)));  // abajo
      g.appendChild(svgEl('rect', Object.assign({ x: x0, y: y0 + fd, width: fd, height: ph - fd }, banca)));            // izquierda
      var mcp = Math.min(mToPx(0.7), (Math.min(pw, ph) - 2 * fd) * 0.5);
      g.appendChild(svgEl('rect', {
        x: px - mcp / 2, y: py - mcp / 2, width: mcp, height: mcp,
        fill: '#78350f', stroke: 'rgba(255,255,255,0.35)', 'stroke-width': 1, rx: mToPx(0.04)
      }));

    } else if (shape === 'square') {
      var srect = svgEl('rect', {
        x: px - pw / 2, y: py - ph / 2,
        width: pw, height: ph,
        fill: color,
        stroke: isSelected ? '#F65C7A' : colorLight,
        'stroke-width': isSelected ? 2 : 1,
        opacity: 0.92
      });
      g.appendChild(srect);
      _appendChairs(g, elem, px, py, pw / 2, 'square', isSelected);

    } else if (shape === 'dancefloor') {
      var df = svgEl('rect', {
        x: px - pw / 2, y: py - ph / 2,
        width: pw, height: ph,
        fill: color,
        stroke: isSelected ? '#F65C7A' : colorLight,
        'stroke-width': isSelected ? 2 : 1,
        opacity: 0.88
      });
      g.appendChild(df);
      // Checkerboard pattern
      var tileSize = Math.max(6, Math.min(pw / 5, 20));
      var numX = Math.floor(pw / tileSize);
      var numY = Math.floor(ph / tileSize);
      for (var tx = 0; tx < numX; tx++) {
        for (var ty = 0; ty < numY; ty++) {
          if ((tx + ty) % 2 === 0) {
            var tile = svgEl('rect', {
              x: px - pw / 2 + tx * tileSize,
              y: py - ph / 2 + ty * tileSize,
              width: tileSize, height: tileSize,
              fill: 'rgba(255,255,255,0.08)',
              'pointer-events': 'none'
            });
            g.appendChild(tile);
          }
        }
      }

    } else if (shape === 'door') {
      var doorH = Math.max(ph, mToPx(0.35));
      // Thick colored bar (door body)
      var doorRect = svgEl('rect', {
        x: px - pw / 2, y: py - doorH / 2,
        width: pw, height: doorH,
        fill: color,
        stroke: isSelected ? '#F65C7A' : color,
        'stroke-width': isSelected ? 3 : 2.5,
        rx: mToPx(0.05)
      });
      g.appendChild(doorRect);
      // Diagonal hatch lines to visually distinguish from plain walls
      var hatchGroup = svgEl('g', { 'clip-path': 'none', 'pointer-events': 'none' });
      var hatchSpacing = Math.max(mToPx(0.15), 4);
      for (var hi = -pw; hi < pw + doorH; hi += hatchSpacing) {
        var hx1 = px - pw / 2 + hi;
        var hx2 = hx1 + doorH;
        var hl = svgEl('line', {
          x1: Math.max(px - pw / 2, hx1), y1: py - doorH / 2,
          x2: Math.min(px + pw / 2, hx2), y2: py + doorH / 2,
          stroke: 'rgba(255,255,255,0.25)', 'stroke-width': 1, 'pointer-events': 'none'
        });
        hatchGroup.appendChild(hl);
      }
      g.appendChild(hatchGroup);
      // Door swing arc
      var arcR = Math.min(pw * 0.5, mToPx(1.2));
      var arc = svgEl('path', {
        d: 'M ' + (px - pw / 2) + ' ' + (py + doorH / 2) + ' A ' + arcR + ' ' + arcR + ' 0 0 1 ' + (px - pw / 2 + arcR) + ' ' + (py + doorH / 2 - arcR),
        fill: 'none',
        stroke: colorLight,
        'stroke-width': 1.5,
        'stroke-dasharray': '4 3',
        'pointer-events': 'none'
      });
      g.appendChild(arc);
      // Direction arrow (pointing inward)
      var arrowSize = Math.min(pw * 0.15, mToPx(0.4));
      var ax = px, ay = py - doorH / 2 - arrowSize * 0.5;
      var arrowPath = 'M ' + ax + ' ' + (ay - arrowSize) +
        ' L ' + (ax - arrowSize * 0.6) + ' ' + ay +
        ' L ' + (ax + arrowSize * 0.6) + ' ' + ay + ' Z';
      var arrow = svgEl('path', {
        d: arrowPath, fill: colorLight,
        opacity: 0.85, 'pointer-events': 'none'
      });
      g.appendChild(arrow);

    } else if (shape === 'imperial') {
      var tablones = elem.tablones || 3;
      var impRect = svgEl('rect', {
        x: px - pw / 2, y: py - ph / 2,
        width: pw, height: ph,
        fill: color,
        stroke: isSelected ? '#F65C7A' : colorLight,
        'stroke-width': isSelected ? 2 : 1,
        opacity: 0.92
      });
      g.appendChild(impRect);
      // Tablon dividers
      var isAncho = elem.mesaConfig && elem.mesaConfig.ensambleTipo === 'ancho';
      if (isAncho) {
        var tabH = ph / tablones;
        for (var t = 1; t < tablones; t++) {
          var divLine = svgEl('line', {
            x1: px - pw / 2, y1: py - ph / 2 + t * tabH,
            x2: px + pw / 2, y2: py - ph / 2 + t * tabH,
            stroke: colorLight, 'stroke-width': 1, 'stroke-dasharray': '4 2',
            'pointer-events': 'none'
          });
          g.appendChild(divLine);
        }
      } else {
        var tabW = pw / tablones;
        for (var t = 1; t < tablones; t++) {
          var divLine = svgEl('line', {
            x1: px - pw / 2 + t * tabW, y1: py - ph / 2,
            x2: px - pw / 2 + t * tabW, y2: py + ph / 2,
            stroke: colorLight, 'stroke-width': 1, 'stroke-dasharray': '4 2',
            'pointer-events': 'none'
          });
          g.appendChild(divLine);
        }
      }
      // Chairs along long edges (minus 6 end chairs)
      var chairs = elem.chairs || 30;
      var chairsPerSide = Math.max(0, Math.floor((chairs - 6) / 2));
      
      if (chairsPerSide > 0) {
        var chairSpacePx = (pw - mToPx(1.0)) / chairsPerSide;
        for (var ci = 0; ci < chairsPerSide; ci++) {
          var chairX = px - pw / 2 + mToPx(0.5) + chairSpacePx * (ci + 0.5);
          // Top
          var cTop = svgEl('circle', {
            cx: chairX, cy: py - ph / 2 - mToPx(CHAIR_R_M) - 1,
            r: mToPx(CHAIR_R_M),
            fill: lighten(color, 0.5),
            stroke: 'rgba(255,255,255,0.3)',
            'stroke-width': 0.5,
            'pointer-events': 'none'
          });
          g.appendChild(cTop);
          // Bottom
          var cBot = svgEl('circle', {
            cx: chairX, cy: py + ph / 2 + mToPx(CHAIR_R_M) + 1,
            r: mToPx(CHAIR_R_M),
            fill: lighten(color, 0.5),
            stroke: 'rgba(255,255,255,0.3)',
            'stroke-width': 0.5,
            'pointer-events': 'none'
          });
          g.appendChild(cBot);
        }
      }

      // 3 Chairs on Left End (Cabecera Izquierda)
      var leftX = px - pw / 2 - mToPx(CHAIR_R_M) - 1;
      var endSpacePx = (ph - mToPx(0.4)) / 3;
      for (var ei = 0; ei < 3; ei++) {
        var chairY = py - ph / 2 + mToPx(0.2) + endSpacePx * (ei + 0.5);
        var cLeft = svgEl('circle', {
          cx: leftX, cy: chairY,
          r: mToPx(CHAIR_R_M),
          fill: lighten(color, 0.5),
          stroke: 'rgba(255,255,255,0.3)',
          'stroke-width': 0.5,
          'pointer-events': 'none'
        });
        g.appendChild(cLeft);
      }

      // 3 Chairs on Right End (Cabecera Derecha)
      var rightX = px + pw / 2 + mToPx(CHAIR_R_M) + 1;
      for (var ei = 0; ei < 3; ei++) {
        var chairY = py - ph / 2 + mToPx(0.2) + endSpacePx * (ei + 0.5);
        var cRight = svgEl('circle', {
          cx: rightX, cy: chairY,
          r: mToPx(CHAIR_R_M),
          fill: lighten(color, 0.5),
          stroke: 'rgba(255,255,255,0.3)',
          'stroke-width': 0.5,
          'pointer-events': 'none'
        });
        g.appendChild(cRight);
      }

    } else if (shape === 'trapezoid') {
      // DJ booth trapezoid
      var inset = pw * 0.15;
      // El lado ancho, con la franja rosa, es el frente: siempre hacia la pista
      var fr = elem.type === 'dj_booth' && window.cabinaDJVolteada(elem, state.elements) ? -1 : 1;
      var pts = [
        (px - pw / 2) + ',' + (py + fr * ph / 2),
        (px + pw / 2) + ',' + (py + fr * ph / 2),
        (px + pw / 2 - inset) + ',' + (py - fr * ph / 2),
        (px - pw / 2 + inset) + ',' + (py - fr * ph / 2)
      ].join(' ');
      var trap = svgEl('polygon', {
        points: pts,
        fill: color,
        stroke: isSelected ? '#F65C7A' : colorLight,
        'stroke-width': isSelected ? 2 : 1,
        opacity: 0.92
      });
      g.appendChild(trap);
      if (elem.type === 'dj_booth') g.appendChild(svgEl('line', {
        x1: px - pw / 2, y1: py + fr * ph / 2, x2: px + pw / 2, y2: py + fr * ph / 2,
        stroke: '#F65C7A', 'stroke-width': mToPx(0.18), 'pointer-events': 'none'
      }));

    } else if (shape === 'arch') {
      // Arco floral / globos
      var archW = pw;
      var archH = ph;
      var archPath = 'M ' + (px - archW / 2) + ' ' + (py + archH / 2) +
        ' Q ' + px + ' ' + (py - archH * 0.8) + ' ' + (px + archW / 2) + ' ' + (py + archH / 2);
      var archEl = svgEl('path', {
        d: archPath,
        fill: 'none',
        stroke: color,
        'stroke-width': Math.max(ph * 0.4, 6),
        'stroke-linecap': 'round',
        opacity: 0.85
      });
      g.appendChild(archEl);

    } else if (shape === 'flow') {
      // Flow paths are handled separately
      return;

    } else {
      // Default rect
      var rect = svgEl('rect', {
        x: px - pw / 2, y: py - ph / 2,
        width: pw, height: ph,
        fill: color,
        stroke: isSelected ? '#F65C7A' : colorLight,
        'stroke-width': isSelected ? 2 : 1,
        opacity: 0.88
      });
      g.appendChild(rect);

      // Special rect interiors
      if (elem.type === 'salon') {
        // Wall lines inside
        var wallInset = Math.min(pw, ph) * 0.06;
        var innerRect = svgEl('rect', {
          x: px - pw / 2 + wallInset, y: py - ph / 2 + wallInset,
          width: pw - wallInset * 2, height: ph - wallInset * 2,
          fill: 'none',
          stroke: 'rgba(255,255,255,0.1)',
          'stroke-width': 1,
          'pointer-events': 'none'
        });
        g.appendChild(innerRect);
      } else if (elem.type === 'parking') {
        // Parking lines
        var numSpots = Math.floor(pw / mToPx(2.5));
        for (var s = 1; s < numSpots; s++) {
          var sLine = svgEl('line', {
            x1: px - pw / 2 + (pw / numSpots) * s, y1: py - ph / 2,
            x2: px - pw / 2 + (pw / numSpots) * s, y2: py + ph / 2,
            stroke: 'rgba(255,255,255,0.15)',
            'stroke-width': 0.8,
            'pointer-events': 'none'
          });
          g.appendChild(sLine);
        }
      } else if (elem.type === 'street') {
        // Center yellow road lines
        var isHoriz = pw >= ph;
        var lineAttrs = {
          stroke: '#eab308',
          'stroke-width': 1.5,
          'stroke-dasharray': '6 4',
          'pointer-events': 'none'
        };
        if (isHoriz) {
          lineAttrs.x1 = px - pw / 2;
          lineAttrs.y1 = py;
          lineAttrs.x2 = px + pw / 2;
          lineAttrs.y2 = py;
        } else {
          lineAttrs.x1 = px;
          lineAttrs.y1 = py - ph / 2;
          lineAttrs.x2 = px;
          lineAttrs.y2 = py + ph / 2;
        }
        var roadLine = svgEl('line', lineAttrs);
        g.appendChild(roadLine);
      } else if (elem.type === 'dancefloor' || elem.type === 'dancefloor_pixel' || elem.type === 'dancefloor_marble') {
        // already handled above
      }
    }

    // Indicador visual 2D de centro de mesa alto (marco dorado + medallón) en mesas de banquete
    if (elem.mesaConfig && elem.mesaConfig.arregloFloralTipo === 'alto' &&
        elem.type.indexOf('table_') === 0 &&
        !/^(table_periquera|table_cake|table_gifts|table_candy|table_shots|table_buffet|table_umbrella)/.test(elem.type)) {
      if (shape === 'circle') {
        g.appendChild(svgEl('circle', {
          cx: px, cy: py, r: Math.max(2, pw / 2 - 3),
          fill: 'none', stroke: '#fbbf24', 'stroke-width': 1.8, 'pointer-events': 'none'
        }));
      } else {
        g.appendChild(svgEl('rect', {
          x: px - pw / 2 + 2.5, y: py - ph / 2 + 2.5,
          width: Math.max(2, pw - 5), height: Math.max(2, ph - 5),
          fill: 'none', stroke: '#fbbf24', 'stroke-width': 1.8, 'pointer-events': 'none'
        }));
      }
      var dotR = Math.max(3, Math.min(mToPx(0.14), Math.min(pw, ph) * 0.14));
      g.appendChild(svgEl('circle', {
        cx: px + pw / 2 - dotR - 4, cy: py - ph / 2 + dotR + 4, r: dotR,
        fill: '#f59e0b', stroke: '#fffbeb', 'stroke-width': 1, 'pointer-events': 'none'
      }));
    }

    // ── Label ─────────────────────────────────────────────
    var isSmallElem = Math.max(pw, ph) < mToPx(1.8);
    var labelFontSize = _calcLabelFontSize(state.labelScale, 1, isSmallElem);
    var labelY = py;
    var labelYMode = 'center';
    if (cat && cat.etiquetaArriba) {
      labelY = py - ph / 2 - labelFontSize;
      labelYMode = 'arriba';
    } else if (elem.type === 'dressing_room') {
      labelY = py - 18;
    } else if (elem.type === 'bathroom') {
      labelY = py + 18;
    }
    
    // For door shapes: shift label upward (outside the wall) so it's always readable
    if (shape === 'door') {
      labelY = py - Math.max(ph, mToPx(0.35)) / 2 - labelFontSize * 1.2;
      labelYMode = 'door';
    }
    var labelYFinal = labelY + (shape === 'arch' ? ph * 0.15 : 0);
    var labelEl = svgEl('text', {
      'class': 'elem-label',
      x: px,
      y: labelYFinal,
      'data-py': py,
      'data-ph': ph,
      'data-y-mode': labelYMode,
      'data-small': isSmallElem ? '1' : '0',
      'data-mult': '1',
      'text-anchor': 'middle',
      'dominant-baseline': 'middle',
      fill: '#ffffff',
      'font-size': labelFontSize,
      'font-family': 'sans-serif',
      'font-weight': '600',
      'pointer-events': 'none',
      'paint-order': 'stroke',
      'vector-effect': 'non-scaling-stroke',
      stroke: LABEL_STROKE,
      'stroke-width': LABEL_STROKE_W,
      'stroke-linejoin': 'round'
    });
    // Shorten long names
    var displayName = elem.name || (cat ? cat.name : elem.type);
    var isRealTable = elem.type.startsWith('table_') && elem.type !== 'table_periquera' && elem.type !== 'table_periquera_umbrella';
    var esMesaNum = !!(isRealTable && elem.mesaConfig && elem.mesaConfig.mesaNum);
    var textoCorto = '';
    var prefijoTspan = null;
    if (esMesaNum) {
      textoCorto = String(elem.mesaConfig.mesaNum);
      displayName = 'Mesa ' + textoCorto;
    }
    if (displayName.length > 18) displayName = displayName.slice(0, 16) + '…';
    labelEl.setAttribute('data-texto', displayName);
    if (esMesaNum && displayName === 'Mesa ' + textoCorto) {
      // Dos tspan: en pantalla se puede ocultar solo "Mesa " y en el clon queda "Mesa 12" completo
      prefijoTspan = svgEl('tspan', { 'class': 'elem-label-prefijo' });
      prefijoTspan.textContent = 'Mesa ';
      var numTspan = svgEl('tspan');
      numTspan.textContent = textoCorto;
      labelEl.appendChild(prefijoTspan);
      labelEl.appendChild(numTspan);
    } else {
      labelEl.textContent = displayName;
    }
    // Muros y columnas sin renombrar no llevan texto, para no saturar el plano
    var tieneEtiqueta = !(cat && cat.sinEtiqueta && elem.name === cat.name);
    if (tieneEtiqueta) g.appendChild(labelEl);

    // Chair / capacity badge
    var badgeEl = null;
    var badgeTexto = '';
    if (elem.chairs && elem.chairs > 0) {
      badgeTexto = elem.chairs + 'p';
      badgeEl = svgEl('text', {
        'class': 'elem-badge',
        x: px,
        y: py + labelFontSize * 1.2,
        'data-py': py,
        'data-small': isSmallElem ? '1' : '0',
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        fill: 'rgba(255,255,255,0.82)',
        'font-size': labelFontSize * 0.78,
        'font-family': 'sans-serif',
        'pointer-events': 'none',
        'paint-order': 'stroke',
        'vector-effect': 'non-scaling-stroke',
        stroke: LABEL_STROKE,
        'stroke-width': BADGE_STROKE_W,
        'stroke-linejoin': 'round'
      });
      badgeEl.textContent = badgeTexto;
      g.appendChild(badgeEl);
    }

    // ── Selection ring ────────────────────────────────────
    if (isSelected && (esBodega || dibujo)) {
      _appendResizeHandles(g, elem, px, py, pw, ph);
    } else if (isSelected) {
      var selR = Math.max(pw, ph) / 2 + 4;
      var selRing = svgEl('circle', {
        cx: px, cy: py, r: selR,
        fill: 'none',
        stroke: '#F65C7A',
        'stroke-width': 1.5,
        'stroke-dasharray': '6 3',
        'pointer-events': 'none',
        opacity: 0.8
      });
      g.appendChild(selRing);
    }

    // El piso de abajo solo es referencia: no se puede tocar
    if (esGuia) {
      g.setAttribute('class', 'elem-group ghost-nivel');
      g.setAttribute('opacity', 0.22);
      g.setAttribute('pointer-events', 'none');
      group.appendChild(g);
      return;
    }

    if (tieneEtiqueta) {
      _etiquetas.push({
        el: labelEl,
        prefijo: prefijoTspan,
        badge: badgeEl,
        layer: layer,
        px: px,
        py: py,
        pw: pw,
        ph: ph,
        rot: rot,
        yMode: labelYMode,
        lyBase: labelYFinal,
        isSmall: isSmallElem,
        mult: 1,
        texto: displayName,
        textoCorto: prefijoTspan ? textoCorto : '',
        badgeTexto: badgeTexto,
        prioridad: _prioridadEtiqueta(elem, isSelected, esMesaNum),
        area: pw * ph
      });
    }

    // ── Events ────────────────────────────────────────────
    g.addEventListener('mousedown', function (e) {
      if (e.button === 2) return;
      e.stopPropagation();
      _startDragElem(elem.id, e);
    });
    g.addEventListener('click', function (e) {
      e.stopPropagation();
      _selectElem(elem.id);
    });
    g.addEventListener('dblclick', function (e) {
      e.stopPropagation();
      _startInlineEdit(elem.id, px, py);
    });
    g.addEventListener('contextmenu', function (e) {
      e.preventDefault();
      e.stopPropagation();
      _showContextMenu(elem.id, e.clientX, e.clientY);
    });

    group.appendChild(g);
  }

  // ─── Jaladeras para cambiar el tamaño (modo bodega) ───────
  function _appendResizeHandles(g, elem, px, py, pw, ph) {
    var size = 9 / _zoom;
    g.appendChild(svgEl('rect', {
      'class': 'resize-handle',
      x: px - pw / 2, y: py - ph / 2, width: pw, height: ph,
      fill: 'none', stroke: '#F65C7A', 'stroke-width': 1.5 / _zoom, 'stroke-dasharray': (6 / _zoom) + ' ' + (3 / _zoom),
      'pointer-events': 'none'
    }));
    [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]].forEach(function (s) {
      var h = svgEl('rect', {
        'class': 'resize-handle',
        x: px + s[0] * pw / 2 - size / 2, y: py + s[1] * ph / 2 - size / 2,
        width: size, height: size,
        fill: '#fff', stroke: '#F65C7A', 'stroke-width': 1.5 / _zoom,
        cursor: (s[0] === 0 ? 'ns' : s[1] === 0 ? 'ew' : (s[0] === s[1] ? 'nwse' : 'nesw')) + '-resize'
      });
      h.addEventListener('mousedown', function (e) {
        if (e.button === 2) return;
        e.stopPropagation();
        e.preventDefault();
        _startResize(elem, s[0], s[1]);
      });
      h.addEventListener('click', function (e) { e.stopPropagation(); });
      g.appendChild(h);
    });
  }

  // El lado opuesto a la jaladera se queda fijo, aunque el elemento esté girado
  function _startResize(elem, sx, sy) {
    _suppressCanvasClick = true;
    var rad = (elem.rotation || 0) * Math.PI / 180;
    var cos = Math.cos(rad), sin = Math.sin(rad);
    var ax = -sx * elem.w / 2, ay = -sy * elem.h / 2;
    var anclaX = elem.x + ax * cos - ay * sin;
    var anclaY = elem.y + ax * sin + ay * cos;
    var w0 = elem.w, h0 = elem.h;
    if (_callbacks.onResizeStart) _callbacks.onResizeStart(elem.id);

    function mover(e) {
      var ms = getMouseSVG(e);
      var m = svgToMeters(ms.x, ms.y);
      var dx = m.x - anclaX, dy = m.y - anclaY;
      var lx = dx * cos + dy * sin, ly = -dx * sin + dy * cos;
      var w = sx ? Math.max(0.1, snapVal(lx * sx)) : w0;
      var h = sy ? Math.max(0.1, snapVal(ly * sy)) : h0;
      var cx = sx * w / 2, cy = sy * h / 2;
      if (_callbacks.onResize) {
        _callbacks.onResize(elem.id, {
          w: Math.round(w * 100) / 100,
          h: Math.round(h * 100) / 100,
          x: anclaX + cx * cos - cy * sin,
          y: anclaY + cx * sin + cy * cos
        });
      }
    }
    function soltar() {
      document.removeEventListener('mousemove', mover);
      document.removeEventListener('mouseup', soltar);
      setTimeout(function () { _suppressCanvasClick = false; }, 50);
    }
    document.addEventListener('mousemove', mover);
    document.addEventListener('mouseup', soltar);
  }

  function _appendChairs(g, elem, cx, cy, radius, shape, isSelected) {
    var chairs = elem.chairs || 0;
    if (chairs <= 0) return;
    var cat = window.getCatalogEntry ? window.getCatalogEntry(elem.type) : null;
    var color = elem.color || (cat ? cat.color : '#888');

    if (shape === 'square' && chairs === 10) {
      var pw = mToPx(elem.w);
      var ph = mToPx(elem.h);
      var chairR = mToPx(CHAIR_R_M);
      var offset = chairR + mToPx(0.08); // distancia al borde de la mesa

      function addChair2D(x, y) {
        var chair = svgEl('circle', {
          cx: x, cy: y, r: chairR,
          fill: lighten(color, 0.45),
          stroke: 'rgba(255,255,255,0.25)',
          'stroke-width': 0.5,
          'pointer-events': 'none'
        });
        g.appendChild(chair);
      }

      // 3 sillas lado izquierdo (X constante, Y variable)
      var stepY = (ph - chairR * 2) / 2;
      for (var i = 0; i < 3; i++) {
        addChair2D(cx - pw / 2 - offset, cy - ph / 2 + chairR + i * stepY);
      }

      // 3 sillas lado derecho
      for (var i = 0; i < 3; i++) {
        addChair2D(cx + pw / 2 + offset, cy - ph / 2 + chairR + i * stepY);
      }

      // 2 sillas cabecera superior (Y constante, X variable)
      var stepX = (pw - chairR * 2) / 3;
      addChair2D(cx - pw / 2 + chairR + stepX, cy - ph / 2 - offset);
      addChair2D(cx + pw / 2 - chairR - stepX, cy - ph / 2 - offset);

      // 2 sillas cabecera inferior
      addChair2D(cx - pw / 2 + chairR + stepX, cy + ph / 2 + offset);
      addChair2D(cx + pw / 2 - chairR - stepX, cy + ph / 2 + offset);

    } else {
      var tableR = radius;
      var chairGap = mToPx(0.08);
      var chairDist = tableR + chairGap + mToPx(CHAIR_R_M);

      for (var i = 0; i < chairs; i++) {
        var angle = (i / chairs) * 2 * Math.PI - Math.PI / 2;
        var cX = cx + Math.cos(angle) * chairDist;
        var cY = cy + Math.sin(angle) * chairDist;
        var chair = svgEl('circle', {
          cx: cX, cy: cY, r: mToPx(CHAIR_R_M),
          fill: lighten(color, 0.45),
          stroke: 'rgba(255,255,255,0.25)',
          'stroke-width': 0.5,
          'pointer-events': 'none'
        });
        g.appendChild(chair);
      }
    }
  }

  // ─── Public: update all ───────────────────────────────────
  function update(elements) {
    // Clear all layer groups
    Object.keys(_layerGroups).forEach(function (k) {
      _layerGroups[k].innerHTML = '';
    });
    _etiquetas = [];
    var state = _getState ? _getState() : {};
    _renderVenueBackground(state.venueId);
    _renderFlows(state.flows || [], state.layers || {});
    if (!elements) return;
    elements.forEach(function (elem) {
      _renderElement(elem);
    });
    _actualizarEtiquetas();
  }

  // ─── Croquis de fondo de la plantilla de salón ────────────
  function _renderVenueBackground(venueId) {
    if (!venueId || !window.VENUE_TEMPLATES || !window.VENUE_BACKGROUNDS) return;
    var tpl = window.VENUE_TEMPLATES.find(function (t) { return t.id === venueId; });
    var bg = tpl && tpl.bg ? window.VENUE_BACKGROUNDS[tpl.bg] : null;
    if (!bg) return;
    var g = svgEl('g', { transform: 'scale(' + mToPx(bg.scale) + ')', 'pointer-events': 'none' });
    g.innerHTML = bg.svg;
    _layerGroups['bg'].appendChild(g);
  }

  // ─── Flujos de circulación (polilíneas animadas) ──────────
  function _renderFlows(flows, layers) {
    flows.forEach(function (flow) {
      if (layers[flow.layer] === false) return;
      var group = _layerGroups[flow.layer];
      if (!group || !flow.points || flow.points.length < 2) return;
      var pts = flow.points.map(function (p) { return mToPx(p[0]) + ',' + mToPx(p[1]); }).join(' ');
      group.appendChild(svgEl('polyline', {
        points: pts,
        'class': 'flow-path',
        stroke: flow.color || '#3b82f6',
        'marker-end': 'url(#flow-arrow)',
        'pointer-events': 'none'
      }));
    });
  }

  // ─── Select / deselect ────────────────────────────────────
  function select(id) {
    _selectedId = id;
    var state = _getState ? _getState() : {};
    update(state.elements || []);
  }

  function deselect() {
    _selectedId = null;
    var state = _getState ? _getState() : {};
    update(state.elements || []);
  }

  function _selectElem(id) {
    _selectedId = id;
    var state = _getState ? _getState() : {};
    update(state.elements || []);
    if (_callbacks.onSelect) {
      var elem = (state.elements || []).find(function (e) { return e.id === id; });
      if (elem) _callbacks.onSelect(elem);
    }
  }

  // ─── Drag element ─────────────────────────────────────────
  function _startDragElem(id, e) {
    _isDraggingElem = true;
    _dragMoved = false;
    _dragStartX = e.clientX;
    _dragStartY = e.clientY;
    _suppressCanvasClick = true;
    _dragId = id;
    var ms = getMouseSVG(e);
    var m = svgToMeters(ms.x, ms.y);
    var state = _getState ? _getState() : {};
    var elem = (state.elements || []).find(function (el) { return el.id === id; });
    if (elem) {
      _dragOffX = m.x - elem.x;
      _dragOffY = m.y - elem.y;
    }
    if (_selectedId !== id) {
      _selectElem(id);
    } else if (_callbacks.onSelect && elem) {
      _callbacks.onSelect(elem);
    }
    document.addEventListener('mousemove', _onDragMove);
    document.addEventListener('mouseup', _onDragUp);
  }

  function _onDragMove(e) {
    if (!_isDraggingElem) return;
    if (!_dragMoved && Math.abs(e.clientX - _dragStartX) < 3 && Math.abs(e.clientY - _dragStartY) < 3) {
      return;
    }
    _dragMoved = true;
    var ms = getMouseSVG(e);
    var m = svgToMeters(ms.x, ms.y);
    var newX = snapVal(m.x - _dragOffX);
    var newY = snapVal(m.y - _dragOffY);
    if (_callbacks.onMove) {
      _callbacks.onMove(_dragId, newX, newY);
    }
  }

  function _onDragUp() {
    _isDraggingElem = false;
    _dragId = null;
    document.removeEventListener('mousemove', _onDragMove);
    document.removeEventListener('mouseup', _onDragUp);
    setTimeout(function () { _suppressCanvasClick = false; }, 50);
  }

  // ─── Pan ──────────────────────────────────────────────────
  function _startPan(e) {
    _isDraggingPan = true;
    _panMoved = false;
    _panStartX = e.clientX;
    _panStartY = e.clientY;
    _panStartPX = _panX;
    _panStartPY = _panY;
    _svg.style.cursor = 'grabbing';
    document.addEventListener('mousemove', _onPanMove);
    document.addEventListener('mouseup', _onPanUp);
  }

  function _onPanMove(e) {
    if (!_isDraggingPan) return;
    var dx = e.clientX - _panStartX;
    var dy = e.clientY - _panStartY;
    // Mark as moved if drag distance exceeds 3px threshold
    if (!_panMoved && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) {
      _panMoved = true;
    }
    _panX = _panStartPX + dx;
    _panY = _panStartPY + dy;
    _applyZoomTransform();
    _drawBorder();
    _drawRulers();
  }

  function _onPanUp() {
    _isDraggingPan = false;
    _svg.style.cursor = (_getState && _getState().pendingType) ? 'crosshair' : 'grab';
    document.removeEventListener('mousemove', _onPanMove);
    document.removeEventListener('mouseup', _onPanUp);
  }

  // ─── Zoom ─────────────────────────────────────────────────
  function _onWheel(e) {
    e.preventDefault();
    var delta = e.deltaY > 0 ? 0.9 : 1.1;
    var ms = getMouseSVG(e);
    _zoomAt(delta, ms.x, ms.y);
  }

  // Lo más que se puede alejar: la mitad del zoom en que cabe todo el terreno (en terrenos grandes,
  // como un rancho, el 0.2 fijo no alcanzaba para verlo completo)
  function _zoomMinimo() {
    var rect = _svg ? _svg.getBoundingClientRect() : null;
    if (!rect || !rect.width || !rect.height) return MIN_ZOOM;
    var cabe = Math.min((rect.width - RULER_SIZE) / mToPx(_terrain.w), (rect.height - RULER_SIZE) / mToPx(_terrain.h));
    return Math.max(0.01, Math.min(MIN_ZOOM, cabe * 0.5));
  }

  function _zoomAt(factor, cx, cy) {
    var newZoom = Math.min(MAX_ZOOM, Math.max(_zoomMinimo(), _zoom * factor));
    var scale = newZoom / _zoom;
    _panX = cx - (cx - _panX) * scale;
    _panY = cy - (cy - _panY) * scale;
    _zoom = newZoom;
    _applyZoomTransform();
    _drawBorder();
    _drawRulers();
    _rescaleLabels();
  }

  function zoomIn() {
    var rect = _svg.getBoundingClientRect();
    _zoomAt(1.2, rect.width / 2, rect.height / 2);
  }

  function zoomOut() {
    var rect = _svg.getBoundingClientRect();
    _zoomAt(0.8, rect.width / 2, rect.height / 2);
  }

  function resetZoom() {
    var rect = _svg.getBoundingClientRect();
    // Con el 2D oculto el lienzo mide 0: no encuadrar (app.js lo hace al mostrarlo)
    if (!rect.width || !rect.height) return;
    // Add 100px padding around terrain so elements can be placed outside the plan
    var OUTER_PAD = Math.min(100, rect.width * 0.05); // margen proporcional en pantallas chicas
    var fw = (rect.width - RULER_SIZE * 2 - OUTER_PAD * 2) / mToPx(_terrain.w);
    var fh = (rect.height - RULER_SIZE * 2 - OUTER_PAD * 2) / mToPx(_terrain.h);
    _zoom = Math.min(fw, fh, 1);
    _panX = RULER_SIZE + ((rect.width - RULER_SIZE) - mToPx(_terrain.w) * _zoom) / 2;
    _panY = RULER_SIZE + ((rect.height - RULER_SIZE) - mToPx(_terrain.h) * _zoom) / 2;
    _applyZoomTransform();
    _drawBorder();
    _drawRulers();
    _rescaleLabels();
  }

  // Encuadra una zona del plano (en metros): vistas como "Salón" o "Cóctel"
  function enfocar(x, y, w, h) {
    var rect = _svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    var pad = Math.min(60, rect.width * 0.05);
    var fw = (rect.width - RULER_SIZE * 2 - pad * 2) / mToPx(w);
    var fh = (rect.height - RULER_SIZE * 2 - pad * 2) / mToPx(h);
    _zoom = Math.min(fw, fh, 4);
    _panX = RULER_SIZE + (rect.width - RULER_SIZE) / 2 - mToPx(x) * _zoom;
    _panY = RULER_SIZE + (rect.height - RULER_SIZE) / 2 - mToPx(y) * _zoom;
    _applyZoomTransform();
    _drawBorder();
    _drawRulers();
    var state = _getState ? _getState() : {};
    update(state.elements || []);
  }

  // ─── Canvas click (placement) ─────────────────────────────
  function _onCanvasClick(e) {
    _hideContextMenu();
    // If pan moved significantly or user just clicked/dragged an element — ignore
    if (_panMoved) { _panMoved = false; return; }
    if (_suppressCanvasClick) { _suppressCanvasClick = false; return; }
    var state = _getState ? _getState() : {};
    if (state.pendingType) {
      var ms = getMouseSVG(e);
      var m = svgToMeters(ms.x, ms.y);
      var x = snapVal(m.x);
      var y = snapVal(m.y);
      if (_callbacks.onPlaceElement) {
        _callbacks.onPlaceElement(state.pendingType, x, y);
      }
      return;
    }
    // Solo lectura: los elementos no reciben clics (para no moverlos); avisar dónde se tocó
    // para que la app muestre, por ejemplo, la lista de invitados de la mesa
    if (document.body.classList.contains('peg-view-only')) {
      var mt = getMouseSVG(e), pt = svgToMeters(mt.x, mt.y);
      window.dispatchEvent(new CustomEvent('plano:tocar', { detail: { x: pt.x, y: pt.y } }));
    }
    // Deselect
    if (!_isDraggingElem) {
      _selectedId = null;
      update(state.elements || []);
      if (_callbacks.onDeselect) _callbacks.onDeselect();
    }
  }

  // ─── Context menu ─────────────────────────────────────────
  function _showContextMenu(id, clientX, clientY) {
    _hideContextMenu();
    _pendingContextId = id;

    var menu = document.createElement('div');
    menu.id = 'editor2d-ctx-menu';
    menu.style.cssText = [
      'position:fixed',
      'left:' + clientX + 'px',
      'top:' + clientY + 'px',
      'background:#1F1F1F',
      'border:1px solid rgba(201,169,110,0.35)',
      'border-radius:6px',
      'padding:4px 0',
      'z-index:9000',
      'box-shadow:0 8px 24px rgba(0,0,0,0.5)',
      'min-width:150px',
      'font-family:sans-serif',
      'font-size:13px'
    ].join(';');

    var items = [
      { label: '↻ Rotar 45°',    action: 'rotate' },
      { label: '⧉ Duplicar',     action: 'duplicate' },
      { label: '✕ Eliminar',     action: 'delete', danger: true }
    ];

    items.forEach(function (item) {
      var btn = document.createElement('div');
      btn.style.cssText = 'padding:7px 14px;cursor:pointer;color:' + (item.danger ? '#d94f6f' : '#F8F6F4') + ';transition:background 0.15s;';
      btn.textContent = item.label;
      btn.addEventListener('mouseenter', function () { btn.style.background = '#2a2728'; });
      btn.addEventListener('mouseleave', function () { btn.style.background = ''; });
      btn.addEventListener('click', function () {
        _hideContextMenu();
        if (_callbacks['onContext_' + item.action]) {
          _callbacks['onContext_' + item.action](_pendingContextId);
        }
      });
      menu.appendChild(btn);
    });

    document.body.appendChild(menu);
    _ctxMenu = menu;

    setTimeout(function () {
      document.addEventListener('click', _hideContextMenu, { once: true });
    }, 10);
  }

  function _hideContextMenu() {
    if (_ctxMenu && _ctxMenu.parentNode) {
      _ctxMenu.parentNode.removeChild(_ctxMenu);
    }
    _ctxMenu = null;
  }

  // ─── Inline edit ──────────────────────────────────────────
  function _startInlineEdit(id, svgX, svgY) {
    if (_inlineEdit && _inlineEdit.parentNode) {
      _inlineEdit.parentNode.removeChild(_inlineEdit);
    }
    var state = _getState ? _getState() : {};
    var elem = (state.elements || []).find(function (e) { return e.id === id; });
    if (!elem) return;

    var rect = _svg.getBoundingClientRect();
    var screenX = rect.left + _panX + svgX * _zoom;
    var screenY = rect.top + _panY + svgY * _zoom - 14;

    var inp = document.createElement('input');
    inp.value = elem.name || '';
    inp.style.cssText = [
      'position:fixed',
      'left:' + screenX + 'px',
      'top:' + screenY + 'px',
      'transform:translate(-50%,-100%)',
      'background:#1F1F1F',
      'color:#fff',
      'border:1px solid #c9a96e',
      'border-radius:4px',
      'padding:3px 6px',
      'font-size:12px',
      'z-index:8000',
      'min-width:100px'
    ].join(';');

    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        if (_callbacks.onRename) _callbacks.onRename(id, inp.value);
        inp.remove();
        _inlineEdit = null;
      } else if (e.key === 'Escape') {
        inp.remove();
        _inlineEdit = null;
      }
    });
    inp.addEventListener('blur', function () {
      if (_callbacks.onRename) _callbacks.onRename(id, inp.value);
      if (inp.parentNode) inp.remove();
      _inlineEdit = null;
    });

    document.body.appendChild(inp);
    inp.focus();
    inp.select();
    _inlineEdit = inp;
  }

  // ─── Layer visibility ─────────────────────────────────────
  function setLayerVisibility(layerName, visible) {
    if (_layerGroups[layerName]) {
      _layerGroups[layerName].style.display = visible ? '' : 'none';
      _actualizarEtiquetas();
    }
  }

  // ─── Terrain ──────────────────────────────────────────────
  function setTerrain(w, h) {
    _terrain = { w: w, h: h };
    _buildSVG();
    resetZoom();
    var state = _getState ? _getState() : {};
    update(state.elements || []);
  }

  // ─── Grid snap ────────────────────────────────────────────
  function setGridSnap(val) {
    _useGrid = !!val;
  }

  // ─── Flow paths (future: polyline drawing) ────────────────
  function addFlowPath(type) {
    // Stub: future implementation for polyline drawing
    console.log('[Editor2D] addFlowPath:', type);
  }

  // ─── Keyboard shortcuts ───────────────────────────────────
  function _onKeyDown(e) {
    var tag = (document.activeElement && document.activeElement.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (_selectedId && _callbacks.onContext_delete) {
        _callbacks.onContext_delete(_selectedId);
      }
    } else if (e.key === 'r' || e.key === 'R') {
      if (_selectedId && _callbacks.onContext_rotate) {
        _callbacks.onContext_rotate(_selectedId);
      }
    } else if (e.ctrlKey && (e.key === 'd' || e.key === 'D')) {
      e.preventDefault();
      if (_selectedId && _callbacks.onContext_duplicate) {
        _callbacks.onContext_duplicate(_selectedId);
      }
    } else if (e.ctrlKey && (e.key === 'z' || e.key === 'Z')) {
      e.preventDefault();
      if (_callbacks.onUndo) _callbacks.onUndo();
    } else if (e.ctrlKey && (e.key === 'y' || e.key === 'Y')) {
      e.preventDefault();
      if (_callbacks.onRedo) _callbacks.onRedo();
    } else if (e.key === 'Escape') {
      if (_callbacks.onDeselect) _callbacks.onDeselect();
      deselect();
    }
  }

  // ─── Init ─────────────────────────────────────────────────
  function init(svgElement, getElements, getState, callbacks) {
    _svg = svgElement;
    _getElements = getElements;
    _getState = getState;
    _callbacks = callbacks || {};

    var state = getState ? getState() : {};
    _terrain = state.terrain || { w: 50, h: 60 };
    _useGrid = (state.useGrid !== undefined) ? state.useGrid : true;

    _inyectarEstilosEtiquetas();
    _buildSVG();

    // SVG events
    _svg.addEventListener('wheel', _onWheel, { passive: false });
    _svg.addEventListener('click', _onCanvasClick);
    _svg.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    _svg.style.cursor = 'grab'; // default cursor on canvas background

    // Pan: right-click, middle-click, OR left-click on background
    // (element mousedown calls stopPropagation, so only background clicks reach here)
    _svg.addEventListener('mousedown', function (e) {
      if (e.button === 1 || e.button === 2) {
        e.preventDefault();
        _startPan(e);
      } else if (e.button === 0 && !(_getState && _getState().pendingType)) {
        // Left-click on background → pan (elements use stopPropagation so won't reach here)
        _startPan(e);
      }
    });

    document.addEventListener('keydown', _onKeyDown);

    resetZoom();
    update(getElements ? getElements() : []);

    console.log('[Editor2D] Initialized. Terrain:', _terrain.w + 'x' + _terrain.h + 'm');
  }

  function destroy() {
    document.removeEventListener('keydown', _onKeyDown);
    _hideContextMenu();
    _etiquetas = [];
    if (_inlineEdit && _inlineEdit.parentNode) _inlineEdit.remove();
    if (_svg) _svg.innerHTML = '';
    console.log('[Editor2D] Destroyed.');
  }

  // ─── Public API ───────────────────────────────────────────
  return {
    init: init,
    update: update,
    select: select,
    deselect: deselect,
    setGridSnap: setGridSnap,
    zoomIn: zoomIn,
    zoomOut: zoomOut,
    resetZoom: resetZoom,
    enfocar: enfocar,
    setLayerVisibility: setLayerVisibility,
    setTerrain: setTerrain,
    addFlowPath: addFlowPath,
    destroy: destroy,
    // Expose snap helper for app use
    snapToGrid: snapVal,
    _resolverEtiquetas: _resolverEtiquetas,
    _prioridadEtiqueta: _prioridadEtiqueta
  };
})();

console.log('[editor2d] Editor2D module loaded.');

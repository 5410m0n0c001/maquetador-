// ============================================================
// dj.js — Perfil DJ: solo lectura del plano y del minuto a minuto,
// e impresión de su hoja (croquis del salón con la cabina marcada + minuto a minuto).
// ============================================================
(function () {
  'use strict';

  function PE() { return window.PEGEventos; }
  function evento() { return PE() && PE().getEvent ? PE().getEvent() : null; }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function h12(h) {
    if (!h) return '';
    var p = String(h).split(':'), H = parseInt(p[0], 10), M = p[1] || '00';
    return ((H % 12) || 12) + ':' + M + (H < 12 ? ' am' : ' pm');
  }
  // Momentos en los que el DJ pone o acompaña la música
  function esDelDJ(r) {
    return /\bDJ\b/i.test((r.responsable || '') + ' ' + (r.actividad || '')) ||
      /vals|pista|robot|chinelo|entrada|brindis|coronaci|juguete|regalo|pastel|chispero/i.test(r.actividad || '');
  }
  // Término: el rango escrito en la actividad "(6:50 PM – 10:30 PM)"; si no hay, en blanco
  function filaMinuto(r) {
    var texto = r.actividad || '', termina = r.fin ? h12(r.fin) : '';
    var rango = /\s*\((\d{1,2}:\d{2}\s*[AP]M)\s*[–-]\s*([^)]*)\)/i.exec(texto);
    if (rango) {
      if (!termina) termina = rango[2].replace(/\s*\/\s*/g, ' o ').replace(/([AP])M/gi, function (m, a) { return a.toLowerCase() + 'm'; });
      texto = texto.replace(rango[0], '');
    }
    return { inicia: h12(r.hora), termina: termina, texto: texto, responsable: r.responsable || '', dj: esDelDJ(r) };
  }
  function minuto() {
    var ev = evento();
    return ((ev && ev.data.minuto) || []).filter(function (r) { return r.hora || r.actividad; }).map(filaMinuto);
  }
  function nombreDJ() {
    var ev = evento();
    var p = ((ev && ev.data.proveedores) || []).find(function (x) { return /(^|[^a-z])dj([^a-z]|$)/i.test((x.servicio || '') + ' ' + (x.servicioOtro || '')); });
    return p ? (p.nombre || '') : '';
  }

  // Croquis del salón (2D) como SVG, con la cabina del DJ marcada; ancho/alto de la caja donde se mostrará
  function croquisSVG(anchoPx, altoPx) {
    var st = window.App.getLayout();
    if (window.Editor2D) window.Editor2D.update(st.elements);
    var S = 15;
    // Encuadre: la vista "Salón" si el plano la tiene; si no, lo que hay en el plano (sin estacionamiento ni calle) con margen
    var v = (st.vistas || []).find(function (x) { return /sal/i.test(x.nombre); });
    if (!v) {
      var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      st.elements.filter(function (e) { return !/^(parking|street|ramp|garden|lake|pool)$/.test(e.type) && (!e.bg2d || /^(salon|salon_carpa|stage|bathroom|kitchen)$/.test(e.type)); }).forEach(function (e) {
        var rot = Math.abs(((e.rotation || 0) % 180 + 180) % 180), gir = rot > 45 && rot < 135;
        var hw = ((gir ? e.h : e.w) || 1) / 2, hh = ((gir ? e.w : e.h) || 1) / 2;
        x0 = Math.min(x0, e.x - hw); x1 = Math.max(x1, e.x + hw); y0 = Math.min(y0, e.y - hh); y1 = Math.max(y1, e.y + hh);
      });
      v = isFinite(x0) ? { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0 + 2, h: y1 - y0 + 2 } : { x: st.terrain.w / 2, y: st.terrain.h / 2, w: st.terrain.w, h: st.terrain.h };
    }
    var vbx = [(v.x - v.w / 2) * S, (v.y - v.h / 2) * S, v.w * S, v.h * S];
    // Si el plano es más alto que ancho se gira 90° para verlo en horizontal y a todo el ancho de la pantalla
    var girar = vbx[3] > vbx[2] * 1.05;
    var k = girar ? Math.min(anchoPx / vbx[3], altoPx / vbx[2]) : Math.min(anchoPx / vbx[2], altoPx / vbx[3]);
    var c = document.getElementById('svg-canvas').cloneNode(true);
    ['.active-selection', '#svg-ruler-h', '#svg-ruler-v', '#svg-terrain-border'].forEach(function (sel) { var n = c.querySelector(sel); if (n) n.remove(); });
    Array.prototype.forEach.call(c.querySelectorAll('.resize-handle'), function (h) { h.remove(); });
    var bg = c.querySelector('#svg-background'); if (bg) { bg.setAttribute('width', st.terrain.w * S); bg.setAttribute('height', st.terrain.h * S); }
    var zg = c.querySelector('#svg-zoom-group'); if (zg) zg.removeAttribute('transform');
    Array.prototype.forEach.call(c.querySelectorAll('.elem-label'), function (l) {
      var fs = 9 / k; l.setAttribute('font-size', fs); l.setAttribute('font-weight', '700');
      var bd = l.nextElementSibling;
      if (bd && bd.classList.contains('elem-badge')) { bd.setAttribute('font-size', 7 / k); bd.setAttribute('y', parseFloat(l.getAttribute('y')) + fs * 1.1); }
    });
    c.removeAttribute('id');
    c.setAttribute('viewBox', (girar ? [vbx[1], -(vbx[0] + vbx[2]), vbx[3], vbx[2]] : vbx).join(' '));
    c.setAttribute('width', '100%'); c.removeAttribute('height'); c.style.display = 'block';
    c.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    var dj = st.elements.find(function (e) { return e.type === 'dj_booth'; });
    if (dj) {
      var g = document.createElementNS('http://www.w3.org/2000/svg', 'g'), cx = dj.x * S, cy = dj.y * S, r = 2.6 * S;
      g.innerHTML = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="rgba(246,92,122,0.18)" stroke="#F65C7A" stroke-width="' + (3 / k) + '" stroke-dasharray="' + (8 / k) + ' ' + (5 / k) + '"/>' +
        '<rect x="' + (cx - 60 / k) + '" y="' + (cy - r - 30 / k) + '" width="' + (120 / k) + '" height="' + (22 / k) + '" rx="' + (11 / k) + '" fill="#F65C7A"/>' +
        '<text x="' + cx + '" y="' + (cy - r - 15 / k) + '" text-anchor="middle" font-family="Arial" font-weight="700" font-size="' + (12 / k) + '" fill="#fff">' + (_rol === 'dj' ? 'AQUÍ VA EL DJ' : 'DJ') + '</text>';
      (c.querySelector('#svg-zoom-group') || c).appendChild(g);
    }
    if (girar) {
      // Todo el dibujo gira -90°; cada texto se regresa +90° sobre su punto para que se lea derecho
      var zg2 = c.querySelector('#svg-zoom-group');
      if (zg2) zg2.setAttribute('transform', 'rotate(-90)');
      Array.prototype.forEach.call(c.querySelectorAll('text'), function (t) {
        var tx = parseFloat(t.getAttribute('x')) || 0, ty = parseFloat(t.getAttribute('y')) || 0;
        t.setAttribute('transform', 'rotate(90 ' + tx + ' ' + ty + ')' + (t.getAttribute('transform') ? ' ' + t.getAttribute('transform') : ''));
      });
    }
    return new XMLSerializer().serializeToString(c);
  }

  // Relación de invitados por mesa (para el perfil del cliente: por si no logra verlos tocando las mesas en 3D)
  // Lo que el anfitrión tiene que afinar: lugares del plano contra invitados confirmados (automático) y las notas
  // que el planner deja para él en data.pendientesAnfitrion
  function pendientesAnfitrionHtml() {
    var ev = evento();
    if (!ev) return '';
    var lista = [];
    var inv = parseInt((ev.data.brief || {}).invitados, 10) || 0;
    if (inv && window.PEGCalculo && window.App) {
      var L = window.PEGCalculo.lugares(window.App.getLayout().elements, inv);
      if (L.total !== inv) lista.push('El croquis tiene ' + L.total + ' lugares y son ' + inv + ' invitados confirmados: ' +
        (L.total > inv ? 'sobran ' + (L.total - inv) : 'faltan ' + (inv - L.total)) + ' lugar' + (Math.abs(L.total - inv) === 1 ? '' : 'es') + '.');
    }
    (ev.data.pendientesAnfitrion || []).forEach(function (p) { if (p) lista.push(p); });
    if (!lista.length) return '';
    return '<div class="dj-pendientes"><b><i class="fa-solid fa-circle-exclamation"></i> Falta definir</b><ul>' +
      lista.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul></div>';
  }
  // Meseros: montaje (cómo va cada mesa y la asignación especial del planner) y menú (tiempos, horas y fotos)
  var FOTOS_MENU = ['1er tiempo', '2do tiempo', 'Plato fuerte', 'Postre', 'Plato'];
  function fotosHtml(lista) {
    if (!lista.length) return '';
    return '<div class="dj-fotos">' + lista.map(function (f) {
      return '<figure><img src="' + esc(f.url) + '" alt="' + esc(f.etiqueta || 'Foto') + '" loading="lazy"><figcaption><b>' + esc(f.etiqueta || '') + '</b>' + (f.descripcion ? ' · ' + esc(f.descripcion) : '') + '</figcaption></figure>';
    }).join('') + '</div>';
  }
  function montajeMeserosHtml() {
    var ev = evento(); if (!ev) return '';
    var m = ev.data.montaje || {}, html = '';
    if (m.nombre) html += '<p><b>Montaje:</b> ' + esc(m.nombre) + '</p>';
    if (m.complementario) html += '<p><b>Montaje complementario:</b> ' + esc(m.complementario) + '</p>';
    ;[['cubierteria', 'Cubertería'], ['loza', 'Loza'], ['plato', 'Plato base / trinche'], ['cristaleria', 'Cristalería'], ['notas', 'Notas']].forEach(function (k) {
      if (m[k[0]]) html += '<p><b>' + k[1] + ':</b> ' + esc(m[k[0]]) + '</p>';
    });
    if (ev.data.asignacionEspecial) html += '<div class="dj-pendientes"><b><i class="fa-solid fa-clipboard-check"></i> Asignación especial del planner</b><p>' + esc(ev.data.asignacionEspecial).replace(/\n/g, '<br>') + '</p></div>';
    html += fotosHtml((m.fotos || []).filter(function (f) { return FOTOS_MENU.indexOf(f.etiqueta) < 0; }));
    return html ? '<h3 class="dj-subtitulo">Montaje</h3>' + html : '';
  }
  function menuMeserosHtml() {
    var ev = evento(); if (!ev) return '';
    var b = ev.data.brief || {}, tm = b.tiempos_menu || {}, html = '';
    var filas = Object.keys(tm).filter(function (k) { return tm[k] && (tm[k].platillo || tm[k].hora); });
    if (filas.length) html += '<table class="dj-tabla"><thead><tr><th>Tiempo</th><th>Hora</th><th>Platillo</th></tr></thead><tbody>' + filas.map(function (k) {
      var h = tm[k].hora && PE() && PE().hora12 ? PE().hora12(tm[k].hora) : (tm[k].hora || '');
      return '<tr><td><b>' + esc(k) + '</b></td><td>' + esc(h) + '</td><td>' + esc(tm[k].platillo || '') + '</td></tr>';
    }).join('') + '</tbody></table>';
    if (b.menu_notas) html += '<p><b>Notas del menú:</b> ' + esc(b.menu_notas) + '</p>';
    if (b.tipo_servicio) html += '<p><b>Servicio:</b> ' + esc(b.tipo_servicio) + '</p>';
    html += fotosHtml(((ev.data.montaje || {}).fotos || []).filter(function (f) { return FOTOS_MENU.indexOf(f.etiqueta) > -1; }));
    return html ? '<h3 class="dj-subtitulo">Menú</h3>' + html : '';
  }
  function invitadosHtml() {
    var st = window.App.getLayout();
    var mesas = st.elements.filter(function (e) { return e.mesaConfig && (e.mesaConfig.invitados || []).length; });
    if (!mesas.length) return '';
    var orden = function (e) { return /^table_honor/.test(e.type) ? -1 : (parseInt(e.mesaConfig.mesaNum, 10) || 999); };
    mesas.sort(function (a, b) { return orden(a) - orden(b); });
    return '<h3 class="dj-subtitulo">Invitados por mesa</h3><div class="dj-invitados">' + mesas.map(function (e) {
      var inv = e.mesaConfig.invitados, total = inv.reduce(function (s, g) { return s + (parseInt(g.pases, 10) || 1); }, 0);
      var nombre = /^table_honor/.test(e.type) ? 'Mesa principal' : 'Mesa ' + e.mesaConfig.mesaNum;
      return '<div class="dj-mesa"><b>' + esc(nombre) + '<span>' + total + ' personas</span></b>' +
        inv.map(function (g) { return '<div>' + esc(g.nombre) + ' <em>· ' + esc(g.pases || 1) + '</em></div>'; }).join('') + '</div>';
    }).join('') + '</div><h3 class="dj-subtitulo">Minuto a minuto</h3>';
  }

  // ── Ventana del minuto a minuto con el croquis (solo lectura) ──
  function verMinuto() {
    var filas = minuto();
    var m = document.createElement('div');
    m.className = 'venue-picker-overlay';
    m.innerHTML = '<div class="venue-picker dj-minuto">' +
      '<div class="venue-picker-head"><h2>' + (_rol === 'anfitrion' ? 'Croquis, invitados y minuto a minuto' : _rol === 'mesero' ? 'Mesas, montaje, menú y minuto a minuto' : 'Croquis y minuto a minuto') + '</h2><button class="venue-picker-close" title="Cerrar"><i class="fa-solid fa-xmark"></i></button></div>' +
      (_rol === 'anfitrion' ? pendientesAnfitrionHtml() : '') +
      '<div class="dj-croquis">' + croquisSVG(860, 620) + '</div>' +
      (_rol === 'anfitrion' ? invitadosHtml() : '') +
      (_rol === 'mesero' ? montajeMeserosHtml() + menuMeserosHtml() + invitadosHtml().replace('Invitados por mesa', 'Acomodo de las mesas') : '') +
      '<p>' + esc((evento() || {}).nombre || '') + '. En rosa, los momentos en que el DJ pone o acompaña la música.</p>' +
      '<table class="dj-tabla"><thead><tr><th>Inicia</th><th>Termina</th><th>Actividad</th><th>Responsable</th></tr></thead><tbody>' +
      filas.map(function (f) {
        return '<tr class="' + (f.dj ? 'dj' : '') + '"><td>' + esc(f.inicia) + '</td><td>' + esc(f.termina) + '</td><td>' + esc(f.texto) + '</td><td>' + esc(f.responsable) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    document.body.appendChild(m);
    var cerrar = function () { m.remove(); };
    m.querySelector('.venue-picker-close').onclick = cerrar;
    m.onclick = function (e) { if (e.target === m) cerrar(); };
  }

  // ── Hoja para imprimir: croquis del salón con la cabina marcada + minuto a minuto ──
  function imprimir() {
    var ev = evento();
    if (!ev || !window.App) return;
    var w = window.open('', '_blank');
    if (!w) { if (window.App.showToast) window.App.showToast('El navegador bloqueó la ventana: permite las ventanas emergentes.', 'error'); return; }
    var st = window.App.getLayout();
    if (window.Editor2D) window.Editor2D.update(st.elements);
    var S = 15;
    var v = (st.vistas || []).find(function (x) { return /sal/i.test(x.nombre); }) || { x: st.terrain.w / 2, y: st.terrain.h / 2, w: st.terrain.w, h: st.terrain.h };
    var vbx = [(v.x - v.w / 2) * S, (v.y - v.h / 2) * S, v.w * S, v.h * S];
    var k = Math.min(695 / vbx[2], 760 / vbx[3]);
    var c = document.getElementById('svg-canvas').cloneNode(true);
    ['.active-selection', '#svg-ruler-h', '#svg-ruler-v', '#svg-terrain-border'].forEach(function (sel) { var n = c.querySelector(sel); if (n) n.remove(); });
    Array.prototype.forEach.call(c.querySelectorAll('.resize-handle'), function (h) { h.remove(); });
    var bg = c.querySelector('#svg-background'); if (bg) { bg.setAttribute('width', st.terrain.w * S); bg.setAttribute('height', st.terrain.h * S); }
    var zg = c.querySelector('#svg-zoom-group'); if (zg) zg.removeAttribute('transform');
    Array.prototype.forEach.call(c.querySelectorAll('.elem-label'), function (l) {
      var fs = 9 / k; l.setAttribute('font-size', fs); l.setAttribute('font-weight', '700');
      var bd = l.nextElementSibling;
      if (bd && bd.classList.contains('elem-badge')) { bd.setAttribute('font-size', 7 / k); bd.setAttribute('y', parseFloat(l.getAttribute('y')) + fs * 1.1); }
    });
    c.setAttribute('viewBox', vbx.join(' '));
    c.setAttribute('width', '100%'); c.setAttribute('height', '100%');
    c.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    var dj = st.elements.find(function (e) { return e.type === 'dj_booth'; });
    if (dj) {
      var g = document.createElementNS('http://www.w3.org/2000/svg', 'g'), cx = dj.x * S, cy = dj.y * S, r = 2.6 * S;
      g.innerHTML = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="rgba(246,92,122,0.18)" stroke="#F65C7A" stroke-width="' + (3 / k) + '" stroke-dasharray="' + (8 / k) + ' ' + (5 / k) + '"/>' +
        '<rect x="' + (cx - 60 / k) + '" y="' + (cy - r - 30 / k) + '" width="' + (120 / k) + '" height="' + (22 / k) + '" rx="' + (11 / k) + '" fill="#F65C7A"/>' +
        '<text x="' + cx + '" y="' + (cy - r - 15 / k) + '" text-anchor="middle" font-family="Arial" font-weight="700" font-size="' + (12 / k) + '" fill="#fff">AQUÍ VA EL DJ</text>';
      (c.querySelector('#svg-zoom-group') || c).appendChild(g);
    }
    var svg = new XMLSerializer().serializeToString(c);
    var b = ev.data.brief || {};
    var fecha = b.fecha_evento ? new Date(b.fecha_evento + 'T12:00:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
    var tpl = (window.VENUE_TEMPLATES || []).find(function (t) { return t.id === st.venueId; });
    var venue = tpl ? tpl.name : (b.venue_red || b.venue_externo || '');
    var quien = nombreDJ();
    var cab = function (t) {
      return '<div class="cab"><div><h1>' + esc(t) + '</h1><div class="sub">' + esc(ev.nombre) + (venue ? ' · ' + esc(venue) : '') + (fecha ? ' · ' + esc(fecha) : '') +
        (b.hora_inicio ? ' · ' + h12(b.hora_inicio) + ' a ' + h12(b.hora_cierre) : '') + (quien ? ' · DJ: ' + esc(quien) : '') + '</div></div><div class="marca">PRIMAVERA<br>EVENTS GROUP</div></div>';
    };
    var pista = st.elements.find(function (e) { return e.type === 'dancefloor'; });
    var html = '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>DJ · ' + esc(ev.nombre) + '</title><style>' +
      '@page{size:letter portrait;margin:12mm}body{margin:0;font-family:Poppins,Arial,sans-serif;color:#1F1F1F}' +
      '.hoja{page-break-after:always}.hoja:last-child{page-break-after:auto}' +
      '.cab{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #F65C7A;padding-bottom:6px;margin-bottom:10px}' +
      '.cab h1{font-family:Georgia,serif;font-size:22px;margin:0}.sub{font-size:12px;color:#555;margin-top:2px}.marca{font-size:11px;color:#C9A96E;font-weight:700;text-align:right}' +
      '.plano{width:100%;height:760px;border:1px solid #ddd;border-radius:6px;overflow:hidden}' +
      '.datos{display:flex;gap:10px;margin-top:10px;font-size:12px}.datos div{flex:1;border:1px solid #eee;border-left:4px solid #F65C7A;border-radius:6px;padding:6px 10px}' +
      '.datos b{display:block;color:#F65C7A;font-size:11px;text-transform:uppercase}' +
      'table{width:100%;border-collapse:collapse;font-size:12.5px}th{background:#1F1F1F;color:#fff;text-align:left;padding:7px 8px;font-size:11.5px}' +
      'td{padding:6px 8px;border-bottom:1px solid #e5e5e5;vertical-align:top}td.h{white-space:nowrap;font-weight:700}' +
      'tr.dj td{background:#FFE3EA}tr.dj td:first-child{border-left:5px solid #F65C7A}' +
      '.etq{display:inline-block;font-size:10px;font-weight:700;color:#fff;background:#F65C7A;border-radius:10px;padding:1px 7px;margin-left:6px}' +
      '.nota{font-size:11px;color:#666;margin-top:8px}.ap div{border-bottom:1px solid #ccc;height:22px}' +
      '</style></head><body>' +
      '<section class="hoja">' + cab('DJ · Dónde se coloca') + '<div class="plano">' + svg + '</div><div class="datos">' +
      '<div><b>Cabina del DJ</b>' + (dj ? dj.w + ' × ' + dj.h + ' m' : 'Ver croquis') + (quien ? ' · ' + esc(quien) : '') + '</div>' +
      '<div><b>Pista de baile</b>' + (pista ? pista.w + ' × ' + pista.h + ' m' : '') + '</div>' +
      '<div><b>Mesa principal</b>Del otro lado de la pista</div></div></section>' +
      '<section class="hoja">' + cab('Minuto a minuto') + '<table><thead><tr><th>Inicia</th><th>Termina</th><th>Actividad</th><th>Responsable</th></tr></thead><tbody>' +
      minuto().map(function (f) {
        return '<tr class="' + (f.dj ? 'dj' : '') + '"><td class="h">' + esc(f.inicia) + '</td><td class="h">' + esc(f.termina) + '</td><td>' + esc(f.texto) +
          (f.dj ? '<span class="etq">DJ</span>' : '') + '</td><td>' + esc(f.responsable) + '</td></tr>';
      }).join('') + '</tbody></table><p class="nota">En rosa: momentos en los que el DJ pone o acompaña la música. Término en blanco: lo marca la coordinación en el momento.</p>' +
      '<div class="ap"><b>Apuntes</b><div></div><div></div><div></div></div></section>' +
      '<script>window.onload=function(){setTimeout(function(){window.print()},400)}<\/script></body></html>';
    w.document.open(); w.document.write(html); w.document.close();
  }

  // ── Plano en 3D en pantalla completa ──
  function verPlano3D() {
    var b3 = document.getElementById('btn-view-3d');
    if (b3) b3.click();
    var pc = document.getElementById('btn-pantalla-completa');
    var area = document.querySelector('.canvas-area');
    var yaCompleta = document.fullscreenElement || (area && area.classList.contains('pantalla-completa'));
    if (pc && !yaCompleta) setTimeout(function () { pc.click(); }, 50);
  }

  // ── Panel "Servicios y alimentos que traemos" (solo perfil anfitriones) ──
  var TIPOS_ALIMENTOS = [
    '',
    'Menú completo (tiempos)',
    'Platillos sueltos',
    'Buffet',
    'Taquiza',
    'Snacks / botanas',
    'Otro'
  ];
  var _aportaModal = null;
  var _aportaDraft = null;
  var _aportaSucio = false;
  var _aportaGuardando = false;

  function toast(m, t) { if (window.App && window.App.showToast) window.App.showToast(m, t); }

  function cargarBorradorAporta() {
    var ev = evento();
    var ap = (ev && ev.data && ev.data.aportaAnfitrion && typeof ev.data.aportaAnfitrion === 'object') ? ev.data.aportaAnfitrion : {};
    var al = ap.alimentos && typeof ap.alimentos === 'object' ? ap.alimentos : {};
    var beb = ap.bebidas && typeof ap.bebidas === 'object' ? ap.bebidas : {};
    _aportaDraft = {
      servicios: (Array.isArray(ap.servicios) ? ap.servicios : []).map(function (s) {
        s = s || {};
        return {
          servicio: String(s.servicio || ''),
          proveedor: String(s.proveedor || ''),
          telefono: String(s.telefono || ''),
          llegada: String(s.llegada || ''),
          hora: String(s.hora || ''),
          fin: String(s.fin || ''),
          notas: String(s.notas || '')
        };
      }),
      alimentos: {
        tipo: String(al.tipo || ''),
        descripcion: String(al.descripcion || ''),
        hora: String(al.hora || ''),
        fin: String(al.fin || ''),
        notas: String(al.notas || '')
      },
      bebidas: {
        descripcion: String(beb.descripcion || ''),
        notas: String(beb.notas || '')
      },
      insumos: (Array.isArray(ap.insumos) ? ap.insumos : []).map(function (it) {
        it = it || {};
        return {
          insumo: String(it.insumo || ''),
          cantidad: String(it.cantidad || ''),
          notas: String(it.notas || '')
        };
      }),
      actualizado: String(ap.actualizado || '')
    };
  }

  function resumenAportaHtml() {
    var d = _aportaDraft || { servicios: [], alimentos: {}, bebidas: {}, insumos: [] };
    var nServ = d.servicios.filter(function (s) { return String(s.servicio || s.proveedor || '').trim(); }).length;
    var nIns = d.insumos.filter(function (x) { return String(x.insumo || '').trim(); }).length;
    var hayAl = !!(String(d.alimentos.tipo || '').trim() || String(d.alimentos.descripcion || '').trim());
    var hayBeb = !!String(d.bebidas.descripcion || '').trim();
    var partes = [];
    if (nServ) partes.push('<b>' + nServ + '</b> servicio' + (nServ === 1 ? '' : 's'));
    if (hayAl) partes.push('<b>Alimentos</b>' + (d.alimentos.tipo ? ' (' + esc(d.alimentos.tipo) + ')' : ''));
    if (hayBeb) partes.push('<b>Bebidas</b>');
    if (nIns) partes.push('<b>' + nIns + '</b> insumo' + (nIns === 1 ? '' : 's'));
    var texto = partes.length ? partes.join(' · ') : 'Aún no hay servicios, alimentos ni insumos registrados.';
    if (d.actualizado) {
      try {
        var dt = new Date(d.actualizado);
        if (!isNaN(dt.getTime())) {
          texto += ' <span style="opacity:.75;font-size:12px">· Guardado ' +
            esc(dt.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }) + ' ' +
            dt.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })) + '</span>';
        }
      } catch (e) { /* noop */ }
    }
    return texto;
  }

  function actualizarEstadoAporta() {
    if (!_aportaModal || !_aportaModal.isConnected) return;
    var resEl = _aportaModal.querySelector('#aporta-resumen');
    if (resEl) resEl.innerHTML = resumenAportaHtml();
    var btn = _aportaModal.querySelector('#aporta-guardar');
    if (btn) {
      btn.disabled = _aportaGuardando;
      btn.innerHTML = _aportaGuardando
        ? '<i class="fa-solid fa-spinner fa-spin"></i> Guardando…'
        : '<i class="fa-solid fa-floppy-disk"></i> ' + (_aportaSucio ? 'Guardar cambios' : 'Guardar');
    }
    var badge = _aportaModal.querySelector('#aporta-estado-sucio');
    if (badge) badge.classList.toggle('hidden', !_aportaSucio || _aportaGuardando);
  }

  function filasServiciosAportaHtml() {
    var list = (_aportaDraft && _aportaDraft.servicios) || [];
    if (!list.length) {
      return '<p class="inv-vacia">Sin servicios o amenidades externas registradas todavía.</p>';
    }
    return list.map(function (s, idx) {
      return '<div class="aporta-item" data-serv-idx="' + idx + '">' +
        '<div class="aporta-item-head">' +
          '<span>Servicio ' + (idx + 1) + '</span>' +
          '<button type="button" class="btn-icon-sm anf-quitar aporta-del-serv" title="Quitar servicio" aria-label="Quitar servicio"><i class="fa-solid fa-xmark"></i></button>' +
        '</div>' +
        '<div class="aporta-grid">' +
          '<div class="aporta-campo"><label class="form-label">Servicio / amenidad</label>' +
            '<input type="text" class="form-input" data-sk="servicio" placeholder="Ej: Mariachi, mesa de dulces, fotógrafo…" value="' + esc(s.servicio) + '"></div>' +
          '<div class="aporta-campo"><label class="form-label">Proveedor</label>' +
            '<input type="text" class="form-input" data-sk="proveedor" placeholder="Nombre o empresa" value="' + esc(s.proveedor) + '"></div>' +
          '<div class="aporta-campo"><label class="form-label">Teléfono</label>' +
            '<input type="tel" class="form-input" data-sk="telefono" placeholder="WhatsApp o celular" value="' + esc(s.telefono) + '"></div>' +
          '<div class="aporta-campo"><label class="form-label">Llegada / instalación</label>' +
            '<input type="time" class="form-input" data-sk="llegada" value="' + esc(s.llegada) + '"></div>' +
          '<div class="aporta-campo"><label class="form-label">Hora de la actividad</label>' +
            '<input type="time" class="form-input" data-sk="hora" value="' + esc(s.hora) + '"></div>' +
          '<div class="aporta-campo"><label class="form-label">Termina</label>' +
            '<input type="time" class="form-input" data-sk="fin" value="' + esc(s.fin) + '"></div>' +
          '<div class="aporta-campo aporta-wide"><label class="form-label">Notas</label>' +
            '<input type="text" class="form-input" data-sk="notas" placeholder="Espacio, corriente, requerimientos o detalles…" value="' + esc(s.notas) + '"></div>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  function filasInsumosAportaHtml() {
    var list = (_aportaDraft && _aportaDraft.insumos) || [];
    if (!list.length) {
      return '<p class="inv-vacia">Sin insumos registrados todavía.</p>';
    }
    return '<div class="aporta-ins-head"><span>Insumo</span><span>Cantidad</span><span>Notas</span><span></span></div>' +
      list.map(function (it, idx) {
        return '<div class="aporta-ins-fila" data-ins-idx="' + idx + '">' +
          '<input type="text" class="form-input" data-ik="insumo" placeholder="Ej: Hielo, desechables, botellas…" value="' + esc(it.insumo) + '">' +
          '<input type="text" class="form-input" data-ik="cantidad" placeholder="Ej: 10 bolsas" value="' + esc(it.cantidad) + '">' +
          '<input type="text" class="form-input" data-ik="notas" placeholder="Notas o a quién se entrega" value="' + esc(it.notas) + '">' +
          '<button type="button" class="btn-icon-sm anf-quitar aporta-del-ins" title="Quitar insumo" aria-label="Quitar insumo"><i class="fa-solid fa-xmark"></i></button>' +
        '</div>';
      }).join('');
  }

  function enlazarServiciosAporta() {
    if (!_aportaModal) return;
    Array.prototype.forEach.call(_aportaModal.querySelectorAll('[data-serv-idx]'), function (card) {
      var idx = parseInt(card.getAttribute('data-serv-idx'), 10);
      var s = _aportaDraft.servicios[idx];
      if (!s) return;
      Array.prototype.forEach.call(card.querySelectorAll('[data-sk]'), function (inp) {
        var k = inp.getAttribute('data-sk');
        inp.oninput = inp.onchange = function () {
          s[k] = inp.value;
          _aportaSucio = true;
          actualizarEstadoAporta();
        };
      });
      var del = card.querySelector('.aporta-del-serv');
      if (del) {
        del.onclick = function () {
          var nombre = String(s.servicio || s.proveedor || '').trim();
          if (!confirm('¿Quitar ' + (nombre ? 'el servicio "' + nombre + '"' : 'este servicio') + '?')) return;
          _aportaDraft.servicios.splice(idx, 1);
          _aportaSucio = true;
          var wrap = _aportaModal.querySelector('#aporta-serv-lista');
          if (wrap) wrap.innerHTML = filasServiciosAportaHtml();
          enlazarServiciosAporta();
          actualizarEstadoAporta();
        };
      }
    });
  }

  function enlazarInsumosAporta() {
    if (!_aportaModal) return;
    Array.prototype.forEach.call(_aportaModal.querySelectorAll('[data-ins-idx]'), function (fila) {
      var idx = parseInt(fila.getAttribute('data-ins-idx'), 10);
      var it = _aportaDraft.insumos[idx];
      if (!it) return;
      Array.prototype.forEach.call(fila.querySelectorAll('[data-ik]'), function (inp) {
        var k = inp.getAttribute('data-ik');
        inp.oninput = inp.onchange = function () {
          it[k] = inp.value;
          _aportaSucio = true;
          actualizarEstadoAporta();
        };
      });
      var del = fila.querySelector('.aporta-del-ins');
      if (del) {
        del.onclick = function () {
          var nombre = String(it.insumo || '').trim();
          if (!confirm('¿Quitar ' + (nombre ? 'el insumo "' + nombre + '"' : 'este insumo') + '?')) return;
          _aportaDraft.insumos.splice(idx, 1);
          _aportaSucio = true;
          var wrap = _aportaModal.querySelector('#aporta-ins-lista');
          if (wrap) wrap.innerHTML = filasInsumosAportaHtml();
          enlazarInsumosAporta();
          actualizarEstadoAporta();
        };
      }
    });
  }

  function guardarAportaAnfitrionUI() {
    if (_aportaGuardando) return;
    if (!PE() || !PE().guardarAportaAnfitrion) {
      toast('No está disponible el guardado en este momento.', 'error');
      return;
    }
    _aportaGuardando = true;
    actualizarEstadoAporta();
    PE().guardarAportaAnfitrion(_aportaDraft).then(function (r) {
      _aportaGuardando = false;
      if (r === 'ok') {
        _aportaSucio = false;
        cargarBorradorAporta();
        pintarAportaAnfitrion();
        toast('Servicios y alimentos guardados.', 'success');
      } else if (r === 'error') {
        actualizarEstadoAporta();
        toast('No se pudo guardar (sin conexión). Intenta de nuevo.', 'error');
      } else {
        actualizarEstadoAporta();
      }
    });
  }

  function cerrarAportaAnfitrion() {
    if (_aportaGuardando) return;
    if (_aportaSucio && !confirm('Tienes cambios sin guardar. ¿Salir sin guardar?')) return;
    _aportaSucio = false;
    if (_aportaModal) _aportaModal.remove();
  }

  function pintarAportaAnfitrion() {
    if (!_aportaModal || !_aportaModal.isConnected) return;
    var scrollPos = _aportaModal.querySelector('.aporta-body') ? _aportaModal.querySelector('.aporta-body').scrollTop : 0;
    var ev = evento();
    var al = _aportaDraft.alimentos;
    var beb = _aportaDraft.bebidas;
    var optsTipo = TIPOS_ALIMENTOS.map(function (t) {
      return '<option value="' + esc(t) + '"' + (al.tipo === t ? ' selected' : '') + '>' + (t ? esc(t) : 'Selecciona una opción…') + '</option>';
    }).join('');

    _aportaModal.innerHTML = '<div class="venue-picker inv-modal anf-modal aporta-modal">' +
      '<div class="venue-picker-head">' +
        '<h2><i class="fa-solid fa-utensils"></i> Servicios y alimentos que traemos · ' + esc(ev ? ev.nombre : '') + '</h2>' +
        '<button type="button" class="venue-picker-close" title="Cerrar"><i class="fa-solid fa-xmark"></i></button>' +
      '</div>' +
      '<div class="anf-barra-top">' +
        '<div class="anf-resumen-wrap">' +
          '<div class="anf-resumen" id="aporta-resumen">' + resumenAportaHtml() + '</div>' +
          '<span class="anf-sucio' + (_aportaSucio ? '' : ' hidden') + '" id="aporta-estado-sucio">Cambios sin guardar</span>' +
        '</div>' +
        '<button type="button" class="event-btn active anf-btn-guardar" id="aporta-guardar"><i class="fa-solid fa-floppy-disk"></i> ' + (_aportaSucio ? 'Guardar cambios' : 'Guardar') + '</button>' +
      '</div>' +
      '<p class="staff-como anf-ayuda"><i class="fa-solid fa-circle-info"></i> Cuéntanos qué servicios, alimentos, bebidas o insumos contratas o traes por tu cuenta y a qué hora. Con eso el equipo de Primavera ajusta el minuto a minuto.</p>' +
      '<div class="aporta-body">' +
        '<section class="inv-mesa anf-mesa aporta-bloque">' +
          '<div class="inv-mesa-head"><h4><i class="fa-solid fa-star"></i> Servicios / amenidades externas</h4></div>' +
          '<div class="aporta-serv-lista" id="aporta-serv-lista">' + filasServiciosAportaHtml() + '</div>' +
          '<button type="button" class="event-btn anf-add-btn" id="aporta-add-serv"><i class="fa-solid fa-plus"></i> Agregar servicio</button>' +
        '</section>' +
        '<section class="inv-mesa anf-mesa aporta-bloque">' +
          '<div class="inv-mesa-head"><h4><i class="fa-solid fa-plate-wheat"></i> Alimentos y bebidas</h4></div>' +
          '<div class="aporta-subtitulo">Alimentos</div>' +
          '<div class="aporta-grid">' +
            '<div class="aporta-campo"><label class="form-label" for="aporta-al-tipo">Tipo de alimentos</label>' +
              '<select id="aporta-al-tipo" class="form-input" data-ak="tipo">' + optsTipo + '</select></div>' +
            '<div class="aporta-campo"><label class="form-label" for="aporta-al-hora">Hora inicio</label>' +
              '<input id="aporta-al-hora" type="time" class="form-input" data-ak="hora" value="' + esc(al.hora) + '"></div>' +
            '<div class="aporta-campo"><label class="form-label" for="aporta-al-fin">Hora fin</label>' +
              '<input id="aporta-al-fin" type="time" class="form-input" data-ak="fin" value="' + esc(al.fin) + '"></div>' +
            '<div class="aporta-campo aporta-wide"><label class="form-label" for="aporta-al-desc">Descripción</label>' +
              '<textarea id="aporta-al-desc" class="form-input form-textarea" rows="3" data-ak="descripcion" placeholder="Platillos, tiempos del menú, cuántas personas…">' + esc(al.descripcion) + '</textarea></div>' +
            '<div class="aporta-campo aporta-wide"><label class="form-label" for="aporta-al-notas">Notas de alimentos</label>' +
              '<input id="aporta-al-notas" type="text" class="form-input" data-ak="notas" placeholder="Menú infantil, alergias, quién calienta o sirve…" value="' + esc(al.notas) + '"></div>' +
          '</div>' +
          '<div class="aporta-subtitulo" style="margin-top:10px">Bebidas</div>' +
          '<div class="aporta-grid">' +
            '<div class="aporta-campo aporta-wide"><label class="form-label" for="aporta-beb-desc">Descripción</label>' +
              '<textarea id="aporta-beb-desc" class="form-input form-textarea" rows="2" data-bk="descripcion" placeholder="Cerveza, botellas, refrescos, aguas, mezcladores…">' + esc(beb.descripcion) + '</textarea></div>' +
            '<div class="aporta-campo aporta-wide"><label class="form-label" for="aporta-beb-notas">Notas de bebidas</label>' +
              '<input id="aporta-beb-notas" type="text" class="form-input" data-bk="notas" placeholder="Enfriamiento, horario de descorche, entrega…" value="' + esc(beb.notas) + '"></div>' +
          '</div>' +
        '</section>' +
        '<section class="inv-mesa anf-mesa aporta-bloque">' +
          '<div class="inv-mesa-head"><h4><i class="fa-solid fa-boxes-stacked"></i> Insumos que traen (hielo, desechables, alcohol, decoración…)</h4></div>' +
          '<div class="aporta-ins-lista" id="aporta-ins-lista">' + filasInsumosAportaHtml() + '</div>' +
          '<button type="button" class="event-btn anf-add-btn" id="aporta-add-ins"><i class="fa-solid fa-plus"></i> Agregar insumo</button>' +
        '</section>' +
      '</div>' +
    '</div>';

    var bodyEl = _aportaModal.querySelector('.aporta-body');
    if (bodyEl && scrollPos) bodyEl.scrollTop = scrollPos;
    _aportaModal.querySelector('.venue-picker-close').onclick = cerrarAportaAnfitrion;
    var btnG = _aportaModal.querySelector('#aporta-guardar');
    if (btnG) btnG.onclick = guardarAportaAnfitrionUI;

    enlazarServiciosAporta();
    enlazarInsumosAporta();

    var btnAddServ = _aportaModal.querySelector('#aporta-add-serv');
    if (btnAddServ) {
      btnAddServ.onclick = function () {
        _aportaDraft.servicios.push({ servicio: '', proveedor: '', telefono: '', llegada: '', hora: '', fin: '', notas: '' });
        _aportaSucio = true;
        var wrap = _aportaModal.querySelector('#aporta-serv-lista');
        if (wrap) wrap.innerHTML = filasServiciosAportaHtml();
        enlazarServiciosAporta();
        actualizarEstadoAporta();
        var nuevo = _aportaModal.querySelector('[data-serv-idx="' + (_aportaDraft.servicios.length - 1) + '"] [data-sk="servicio"]');
        if (nuevo) { nuevo.focus(); nuevo.scrollIntoView({ block: 'nearest' }); }
      };
    }

    var btnAddIns = _aportaModal.querySelector('#aporta-add-ins');
    if (btnAddIns) {
      btnAddIns.onclick = function () {
        _aportaDraft.insumos.push({ insumo: '', cantidad: '', notas: '' });
        _aportaSucio = true;
        var wrap = _aportaModal.querySelector('#aporta-ins-lista');
        if (wrap) wrap.innerHTML = filasInsumosAportaHtml();
        enlazarInsumosAporta();
        actualizarEstadoAporta();
        var nuevo = _aportaModal.querySelector('[data-ins-idx="' + (_aportaDraft.insumos.length - 1) + '"] [data-ik="insumo"]');
        if (nuevo) { nuevo.focus(); nuevo.scrollIntoView({ block: 'nearest' }); }
      };
    }

    Array.prototype.forEach.call(_aportaModal.querySelectorAll('[data-ak]'), function (inp) {
      var k = inp.getAttribute('data-ak');
      inp.oninput = inp.onchange = function () {
        _aportaDraft.alimentos[k] = inp.value;
        _aportaSucio = true;
        actualizarEstadoAporta();
      };
    });
    Array.prototype.forEach.call(_aportaModal.querySelectorAll('[data-bk]'), function (inp) {
      var k = inp.getAttribute('data-bk');
      inp.oninput = inp.onchange = function () {
        _aportaDraft.bebidas[k] = inp.value;
        _aportaSucio = true;
        actualizarEstadoAporta();
      };
    });
  }

  function abrirAportaAnfitrion() {
    if (!evento()) { toast('Abre un evento primero.', 'warning'); return; }
    if (_rol !== 'anfitrion' && !(PE() && PE().isPlanner && PE().isPlanner())) return;
    _aportaSucio = false;
    _aportaGuardando = false;
    cargarBorradorAporta();
    if (!_aportaModal) {
      _aportaModal = document.createElement('div');
      _aportaModal.className = 'venue-picker-overlay inv-overlay anf-overlay aporta-overlay';
      _aportaModal.addEventListener('click', function (e) { if (e.target === _aportaModal) cerrarAportaAnfitrion(); });
    }
    document.body.appendChild(_aportaModal);
    pintarAportaAnfitrion();
  }

  // ── Perfiles por acceso (DJ, meseros, invitados, anfitriones) ──
  var _rol = 'dj';
  function perfilContingencia() {
    if (_rol === 'anfitrion') return 'anfitriones';
    if (_rol === 'mesero') return 'meseros';
    if (_rol === 'dj') return 'dj';
    return 'invitados';
  }
  function avatarPerfil(cls) {
    var p = PE() && PE().perfil ? PE().perfil() : null;
    if (!p || !p.foto) return '';
    return '<img class="perfil-avatar' + (cls ? ' ' + cls : '') + '" src="' + esc(p.foto) + '" alt="' + esc(p.nombre || 'Perfil') + '">';
  }
  function elegir() {
    var ev = evento();
    if (!ev) return;
    var p = PE() && PE().perfil ? PE().perfil() : null;
    var sub = _rol === 'dj'
      ? (p && p.nombre ? esc(p.nombre) : 'Perfil DJ') + ' · solo ver. ¿Qué quieres ver?'
      : _rol === 'mesero' ? 'Perfil meseros · solo ver. ¿Qué quieres ver?'
      : _rol === 'anfitrion' ? (p && p.nombre ? esc(p.nombre) : 'Anfitriones') + ' · ¿Qué quieres hacer?'
      : 'Invitados · solo ver. ¿Qué quieres ver?';
    var m = document.createElement('div');
    m.className = 'venue-picker-overlay';
    m.innerHTML = '<div class="venue-picker" style="max-width:560px">' +
      '<div class="venue-picker-head"><div class="perfil-head">' + avatarPerfil('md') + '<h2>' + esc(ev.nombre) + '</h2></div></div>' +
      '<p>' + sub + '</p>' +
      '<div class="venue-grid">' +
        '<button class="venue-card" data-ver="plano"><i class="fa-solid fa-cube"></i><strong>Plano en 3D</strong><span>En pantalla completa. Gíralo y acércate con los dedos o el mouse.</span></button>' +
        '<button class="venue-card" data-ver="minuto"><i class="fa-solid fa-clock"></i><strong>Minuto a minuto</strong><span>' + (_rol === 'mesero' ? 'Mesas, montaje, menú y horarios del evento.' : _rol === 'anfitrion' ? 'Pendientes, croquis, invitados por mesa y horarios del evento.' : 'Croquis y horarios del evento.') + '</span></button>' +
        (_rol === 'anfitrion' ? '<button class="venue-card" data-ver="mesas"><i class="fa-solid fa-users"></i><strong>Asignar invitados</strong><span>Agrega o edita los invitados de cada mesa de tu evento.</span></button>' +
          '<button class="venue-card" data-ver="aporta"><i class="fa-solid fa-utensils"></i><strong>Servicios y alimentos que traemos</strong><span>Anota servicios externos, alimentos, bebidas e insumos que traes por tu cuenta y sus horarios.</span></button>' : '') +
        '<button class="venue-card" data-ver="contingencia"><i class="fa-solid fa-file-arrow-down"></i><strong>Descargar para consultar sin internet</strong><span>Archivo ligero para abrir sin conexión o consultar en cualquier IA.</span></button>' +
        '<button class="venue-card venue-card-empty" data-ver="inicio"><i class="fa-solid fa-house"></i><strong>Mis eventos</strong><span>Volver al inicio para cambiar de evento.</span></button>' +
      '</div></div>';
    document.body.appendChild(m);
    Array.prototype.forEach.call(m.querySelectorAll('[data-ver]'), function (b) {
      b.onclick = function () {
        var v = b.getAttribute('data-ver');
        if (v === 'contingencia') {
          if (window.PEGContingencia) window.PEGContingencia.descargar(perfilContingencia());
          return;
        }
        m.remove();
        if (v === 'inicio') { if (PE() && PE().irAlInicio) PE().irAlInicio(); return; }
        if (v === 'plano') verPlano3D();
        else if (v === 'mesas') { if (window.PEGInvitados && window.PEGInvitados.abrirAnfitrion) window.PEGInvitados.abrirAnfitrion(); }
        else if (v === 'aporta') abrirAportaAnfitrion();
        else verMinuto();
      };
    });
  }
  function activar(rol) {
    _rol = rol || 'dj';
    var p = PE() && PE().perfil ? PE().perfil() : null;
    var vieja = document.getElementById('dj-barra');
    if (vieja) vieja.remove();
    var icono = _rol === 'dj' ? 'fa-headphones' : _rol === 'mesero' ? 'fa-bell-concierge' : _rol === 'anfitrion' ? 'fa-champagne-glasses' : 'fa-eye';
    var titulo = _rol === 'dj' ? esc((p && p.nombre) || 'Perfil DJ') : _rol === 'mesero' ? 'Meseros · solo ver' : _rol === 'anfitrion' ? 'Anfitriones' : 'Invitados · solo ver';
    var barra = document.createElement('div');
    barra.id = 'dj-barra';
    barra.innerHTML =
      '<span class="dj-titulo">' + (avatarPerfil('sm') || '<i class="fa-solid ' + icono + '"></i>') + ' ' + titulo + '</span>' +
      '<button type="button" class="event-btn" id="dj-inicio"><i class="fa-solid fa-house"></i> Inicio</button>' +
      '<button type="button" class="event-btn" id="dj-plano"><i class="fa-solid fa-cube"></i> Plano en 3D</button>' +
      '<button type="button" class="event-btn" id="dj-minuto"><i class="fa-solid fa-clock"></i> Minuto a minuto</button>' +
      (_rol === 'anfitrion' ? '<button type="button" class="event-btn active" id="dj-mesas"><i class="fa-solid fa-users"></i> Asignar invitados</button>' +
        '<button type="button" class="event-btn" id="dj-aporta"><i class="fa-solid fa-utensils"></i> Servicios y alimentos que traemos</button>' : '') +
      '<button type="button" class="event-btn" id="dj-contingencia"><i class="fa-solid fa-file-arrow-down"></i> Descargar para consultar sin internet</button>';
    document.body.appendChild(barra);
    barra.querySelector('#dj-inicio').onclick = function () { if (PE() && PE().irAlInicio) PE().irAlInicio(); };
    barra.querySelector('#dj-plano').onclick = function () { if (evento()) verPlano3D(); };
    barra.querySelector('#dj-minuto').onclick = function () { if (evento()) verMinuto(); };
    var btnMesas = barra.querySelector('#dj-mesas');
    if (btnMesas) btnMesas.onclick = function () { if (evento() && window.PEGInvitados && window.PEGInvitados.abrirAnfitrion) window.PEGInvitados.abrirAnfitrion(); };
    var btnAporta = barra.querySelector('#dj-aporta');
    if (btnAporta) btnAporta.onclick = function () { if (evento()) abrirAportaAnfitrion(); };
    var btnCont = barra.querySelector('#dj-contingencia');
    if (btnCont) btnCont.onclick = function () { if (evento() && window.PEGContingencia) window.PEGContingencia.descargar(perfilContingencia()); };
  }

  window.PEGDJ = { activar: activar, elegir: elegir, verPlano3D: verPlano3D, verMinuto: verMinuto, imprimir: imprimir, nombreDJ: nombreDJ, abrirAportaAnfitrion: abrirAportaAnfitrion };
})();

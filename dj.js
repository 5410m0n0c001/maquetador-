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
    if (ev && PE() && PE().syncMinuto) PE().syncMinuto();
    return ((ev && ev.data.minuto) || []).filter(function (r) { return r.hora || r.actividad; }).map(filaMinuto);
  }
  function nombreDJ() {
    var ev = evento();
    var p = ((ev && ev.data.proveedores) || []).find(function (x) { return /(^|[^a-z])dj([^a-z]|$)/i.test((x.servicio || '') + ' ' + (x.servicioOtro || '')); });
    return p ? (p.nombre || '') : '';
  }

  // Vistas del croquis para minuto a minuto (pantalla e impresión), usando la regla compartida de rancho.js
  function vistasMinuto(st) {
    var ev = evento(), b = (ev && ev.data && ev.data.brief) || {};
    if (window.vistasCroquis) return window.vistasCroquis(st, b, 'minuto');
    return [{ nombre: '', x: st.terrain.w / 2, y: st.terrain.h / 2, w: st.terrain.w, h: st.terrain.h }];
  }

  // Croquis (2D) como SVG para la vista v; la marca del DJ solo se dibuja si la cabina cae dentro de esa vista
  function croquisSVG(anchoPx, altoPx, v, opts) {
    var st = window.App.getLayout();
    opts = opts || {};
    if (!opts.sinUpdate && window.Editor2D) window.Editor2D.update(st.elements);
    var S = 15;
    if (!v) v = vistasMinuto(st)[0];
    var vbx = [(v.x - v.w / 2) * S, (v.y - v.h / 2) * S, v.w * S, v.h * S];
    // Si el plano es más alto que ancho se gira 90° para verlo en horizontal y a todo el ancho de la pantalla
    var girar = opts.girar === false ? false : (vbx[3] > vbx[2] * 1.05);
    var k = girar ? Math.min(anchoPx / vbx[3], altoPx / vbx[2]) : Math.min(anchoPx / vbx[2], altoPx / vbx[3]);
    var c = document.getElementById('svg-canvas').cloneNode(true);
    ['.active-selection', '#svg-ruler-h', '#svg-ruler-v', '#svg-terrain-border'].forEach(function (sel) { var n = c.querySelector(sel); if (n) n.remove(); });
    Array.prototype.forEach.call(c.querySelectorAll('.resize-handle'), function (h) { h.remove(); });
    var bg = c.querySelector('#svg-background'); if (bg) { bg.setAttribute('width', st.terrain.w * S); bg.setAttribute('height', st.terrain.h * S); }
    var zg = c.querySelector('#svg-zoom-group'); if (zg) zg.removeAttribute('transform');
    Array.prototype.forEach.call(c.querySelectorAll('.elem-label'), function (l) {
      var fs = 9 / k; l.setAttribute('font-size', fs); l.setAttribute('stroke-width', 2.5); l.setAttribute('stroke-linejoin', 'round'); l.setAttribute('font-weight', '700');
      var bd = l.nextElementSibling;
      if (bd && bd.classList.contains('elem-badge')) { bd.setAttribute('font-size', 7 / k); bd.setAttribute('stroke-width', 2); bd.setAttribute('stroke-linejoin', 'round'); bd.setAttribute('y', parseFloat(l.getAttribute('y')) + fs * 1.1); }
    });
    c.removeAttribute('id');
    c.setAttribute('viewBox', (girar ? [vbx[1], -(vbx[0] + vbx[2]), vbx[3], vbx[2]] : vbx).join(' '));
    c.setAttribute('width', '100%');
    if (opts.altoLleno) c.setAttribute('height', '100%');
    else { c.removeAttribute('height'); c.style.display = 'block'; }
    c.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    var etiquetaDJ = opts.etiquetaDJ || (_rol === 'dj' ? 'AQUÍ VA EL DJ' : 'DJ');
    var vx0 = v.x - v.w / 2, vx1 = v.x + v.w / 2, vy0 = v.y - v.h / 2, vy1 = v.y + v.h / 2;
    (st.elements || []).forEach(function (dj) {
      if (!dj || dj.type !== 'dj_booth') return;
      if (dj.x < vx0 || dj.x > vx1 || dj.y < vy0 || dj.y > vy1) return;
      var g = document.createElementNS('http://www.w3.org/2000/svg', 'g'), cx = dj.x * S, cy = dj.y * S, r = 2.6 * S;
      g.innerHTML = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="rgba(246,92,122,0.18)" stroke="#F65C7A" stroke-width="' + (3 / k) + '" stroke-dasharray="' + (8 / k) + ' ' + (5 / k) + '"/>' +
        '<g' + (girar ? ' data-derecho="1" transform="rotate(90 ' + cx + ' ' + cy + ')"' : '') + '><rect x="' + (cx - 60 / k) + '" y="' + (cy - r - 30 / k) + '" width="' + (120 / k) + '" height="' + (22 / k) + '" rx="' + (11 / k) + '" fill="#F65C7A"/>' +
        '<text x="' + cx + '" y="' + (cy - r - 15 / k) + '" text-anchor="middle" font-family="Arial" font-weight="700" font-size="' + (12 / k) + '" fill="#fff">' + etiquetaDJ + '</text></g>';
      (c.querySelector('#svg-zoom-group') || c).appendChild(g);
    });
    if (girar) {
      // Todo el dibujo gira -90°; cada texto se regresa +90° sobre su punto para que se lea derecho
      var zg2 = c.querySelector('#svg-zoom-group');
      if (zg2) zg2.setAttribute('transform', 'rotate(-90)');
      Array.prototype.forEach.call(c.querySelectorAll('text'), function (t) {
        if (t.parentNode.getAttribute('data-derecho')) return; // el letrero del DJ ya gira completo
        // "11p" gira sobre el punto de su mesa, para quedar debajo del nombre y no encima
        var piv = t.classList.contains('elem-badge') && t.previousElementSibling && t.previousElementSibling.classList.contains('elem-label') ? t.previousElementSibling : t;
        var tx = parseFloat(piv.getAttribute('x')) || 0, ty = parseFloat(piv.getAttribute('y')) || 0;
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

  // Invitados: índice A–Z (nombre → mesa) con buscador, para que cada invitado encuentre su mesa
  function indiceInvitadosHtml() {
    var lista = [];
    window.App.getLayout().elements.forEach(function (e) {
      if (!e.mesaConfig || !(e.mesaConfig.invitados || []).length) return;
      var mesa = /^table_honor/.test(e.type) ? 'Mesa principal' : 'Mesa ' + e.mesaConfig.mesaNum;
      e.mesaConfig.invitados.forEach(function (g) { if (g && g.nombre) lista.push({ n: String(g.nombre), m: mesa }); });
    });
    if (!lista.length) return '';
    lista.sort(function (x, y) { return x.n.localeCompare(y.n, 'es', { sensitivity: 'base' }); });
    return '<h3 class="dj-subtitulo">Busca tu mesa</h3>' +
      '<input type="search" class="dj-buscar-mesa" placeholder="Escribe tu nombre o apellido" style="width:100%;padding:10px 12px;font-size:16px;border:1px solid #ccc;border-radius:8px;margin:4px 0 8px;color:#222;background:#fff">' +
      '<div class="dj-indice" style="columns:2 240px;column-gap:24px;font-size:14px">' + lista.map(function (x) {
        return '<div style="break-inside:avoid;padding:3px 0;border-bottom:1px solid #eee"><b>' + esc(x.n) + '</b> · ' + esc(x.m) + '</div>';
      }).join('') + '</div><h3 class="dj-subtitulo">Minuto a minuto</h3>';
  }

  // ── Ventana del minuto a minuto con el croquis (solo lectura) ──
  function avisoPeticionesHtml() {
    return '<div class="dj-pendientes"><b><i class="fa-solid fa-clipboard-list"></i> Peticiones durante el evento</b><p>' + esc(PE().avisoPeticiones) + '</p></div>';
  }
  function verMinuto() {
    var filas = minuto();
    var st = window.App.getLayout();
    if (window.Editor2D) window.Editor2D.update(st.elements);
    var vistas = vistasMinuto(st);
    var conTitulo = vistas.length > 1;
    var croquisHtml = vistas.map(function (v, i) {
      var svg = croquisSVG(860, 620, v, { sinUpdate: true });
      if (!conTitulo) return '<div class="dj-croquis">' + svg + '</div>';
      return '<div style="break-inside:avoid;page-break-inside:avoid">' +
        '<h3 class="dj-subtitulo"' + (i === 0 ? ' style="margin-top:4px"' : '') + '>' + esc(v.nombre) + '</h3>' +
        '<div class="dj-croquis">' + svg + '</div></div>';
    }).join('');
    var m = document.createElement('div');
    m.className = 'venue-picker-overlay';
    m.innerHTML = '<div class="venue-picker dj-minuto">' +
      '<div class="venue-picker-head"><h2>' + (_rol === 'anfitrion' ? 'Croquis, invitados y minuto a minuto' : _rol === 'cliente' ? 'Encuentra tu mesa y el programa' : _rol === 'mesero' ? 'Mesas, montaje, menú y minuto a minuto' : 'Croquis y minuto a minuto') + '</h2><button class="venue-picker-close" title="Cerrar"><i class="fa-solid fa-xmark"></i></button></div>' +
      (_rol === 'anfitrion' ? pendientesAnfitrionHtml() : '') +
      croquisHtml +
      (_rol === 'anfitrion' ? invitadosHtml() : '') +
      (_rol === 'cliente' ? indiceInvitadosHtml().replace('<h3 class="dj-subtitulo">Minuto a minuto</h3>', '') + invitadosHtml() : '') +
      (_rol === 'mesero' ? montajeMeserosHtml() + menuMeserosHtml() + invitadosHtml().replace('Invitados por mesa', 'Acomodo de las mesas') : '') +
      avisoPeticionesHtml() +
      '<p>' + esc((evento() || {}).nombre || '') + '. En rosa, los momentos en que el DJ pone o acompaña la música.</p>' +
      '<table class="dj-tabla"><thead><tr><th>Inicia</th><th>Termina</th><th>Actividad</th><th>Responsable</th></tr></thead><tbody>' +
      filas.map(function (f) {
        return '<tr class="' + (f.dj ? 'dj' : '') + '"><td>' + esc(f.inicia) + '</td><td>' + esc(f.termina) + '</td><td>' + esc(f.texto) + '</td><td>' + esc(f.responsable) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    document.body.appendChild(m);
    var cerrar = function () { m.remove(); };
    m.querySelector('.venue-picker-close').onclick = cerrar;
    m.onclick = function (e) { if (e.target === m) cerrar(); };
    var buscar = m.querySelector('.dj-buscar-mesa');
    if (buscar) buscar.oninput = function () {
      var q = buscar.value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
      m.querySelectorAll('.dj-indice > div').forEach(function (d) {
        d.style.display = !q || d.textContent.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().indexOf(q) > -1 ? '' : 'none';
      });
    };
  }

  // ── Hoja para imprimir: croquis del salón con la cabina marcada (+ otras zonas en hoja aparte) + minuto a minuto ──
  function imprimir() {
    var ev = evento();
    if (!ev || !window.App) return;
    var w = window.open('', '_blank');
    if (!w) { if (window.App.showToast) window.App.showToast('El navegador bloqueó la ventana: permite las ventanas emergentes.', 'error'); return; }
    var st = window.App.getLayout();
    if (window.Editor2D) window.Editor2D.update(st.elements);
    var vistas = vistasMinuto(st);
    var vPrincipal = vistas[0];
    var extras = vistas.slice(1);
    var svg = croquisSVG(695, extras.length ? 730 : 760, vPrincipal, { sinUpdate: true, girar: false, etiquetaDJ: 'AQUÍ VA EL DJ', altoLleno: true });
    var dj = st.elements.find(function (e) { return e.type === 'dj_booth'; });
    var b = ev.data.brief || {};
    var fecha = b.fecha_evento ? new Date(b.fecha_evento + 'T12:00:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
    var tpl = (window.VENUE_TEMPLATES || []).find(function (t) { return t.id === st.venueId; });
    var venue = tpl ? tpl.name : (b.venue_red || b.venue_externo || '');
    var quien = nombreDJ();
    var cab = function (t) {
      return '<div class="cab"><div><h1>' + esc(t) + '</h1><div class="sub">' + esc(ev.nombre) + (venue ? ' · ' + esc(venue) : '') + (fecha ? ' · ' + esc(fecha) : '') +
        (b.hora_inicio ? ' · ' + h12(b.hora_inicio) + ' a ' + h12(b.hora_cierre) : '') + (quien ? ' · DJ: ' + esc(quien) : '') + '</div></div><div class="marca">PRIMAVERA<br>EVENTS GROUP</div></div>';
    };
    var pista = st.elements.find(function (e) { return /^dancefloor/.test(e.type); });
    // Croquis adicionales (p. ej. Cóctel y Áreas verdes en Rancho Los Potrillos) en hoja aparte, sin partir ningún croquis
    var hojaExtras = extras.length ? ('<section class="hoja">' + cab('DJ · Otras áreas') + extras.map(function (v) {
      return '<div class="zona-bloque"><h2 class="zona-tit">' + esc(v.nombre) + '</h2><div class="plano plano-extra">' +
        croquisSVG(695, 400, v, { sinUpdate: true, girar: true, etiquetaDJ: 'AQUÍ VA EL DJ', altoLleno: true }) + '</div></div>';
    }).join('') + '</section>') : '';
    var html = '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>DJ · ' + esc(ev.nombre) + '</title><style>' +
      '@page{size:letter portrait;margin:12mm}body{margin:0;font-family:Poppins,Arial,sans-serif;color:#1F1F1F}' +
      '.hoja{page-break-after:always;break-after:page}.hoja:last-child{page-break-after:auto;break-after:auto}' +
      '.cab{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #F65C7A;padding-bottom:6px;margin-bottom:10px}' +
      '.cab h1{font-family:Georgia,serif;font-size:22px;margin:0}.sub{font-size:12px;color:#555;margin-top:2px}.marca{font-size:11px;color:#C9A96E;font-weight:700;text-align:right}' +
      '.zona-tit{font-family:Georgia,serif;font-size:15px;color:#F65C7A;margin:0 0 4px}' +
      '.zona-bloque{break-inside:avoid;page-break-inside:avoid;margin-bottom:10px}.zona-bloque:last-child{margin-bottom:0}' +
      '.plano{width:100%;height:760px;border:1px solid #ddd;border-radius:6px;overflow:hidden;break-inside:avoid;page-break-inside:avoid}' +
      '.plano-con-tit{height:730px}.plano-extra{height:105mm}' +
      '.datos{display:flex;gap:10px;margin-top:10px;font-size:12px}.datos div{flex:1;border:1px solid #eee;border-left:4px solid #F65C7A;border-radius:6px;padding:6px 10px}' +
      '.datos b{display:block;color:#F65C7A;font-size:11px;text-transform:uppercase}' +
      'table{width:100%;border-collapse:collapse;font-size:12.5px}th{background:#1F1F1F;color:#fff;text-align:left;padding:7px 8px;font-size:11.5px}' +
      'td{padding:6px 8px;border-bottom:1px solid #e5e5e5;vertical-align:top}td.h{white-space:nowrap;font-weight:700}' +
      'tr.dj td{background:#FFE3EA}tr.dj td:first-child{border-left:5px solid #F65C7A}' +
      '.etq{display:inline-block;font-size:10px;font-weight:700;color:#fff;background:#F65C7A;border-radius:10px;padding:1px 7px;margin-left:6px}' +
      '.nota{font-size:11px;color:#666;margin-top:8px}.ap div{border-bottom:1px solid #ccc;height:22px}' +
      '</style></head><body>' +
      '<section class="hoja">' + cab('DJ · Dónde se coloca') +
      (extras.length && vPrincipal.nombre ? '<h2 class="zona-tit">' + esc(vPrincipal.nombre) + '</h2>' : '') +
      '<div class="plano' + (extras.length ? ' plano-con-tit' : '') + '">' + svg + '</div><div class="datos">' +
      '<div><b>Cabina del DJ</b>' + (dj ? dj.w + ' × ' + dj.h + ' m' : 'Ver croquis') + (quien ? ' · ' + esc(quien) : '') + '</div>' +
      '<div><b>Pista de baile</b>' + (pista ? pista.w + ' × ' + pista.h + ' m' : '') + '</div>' +
      '<div><b>Mesa principal</b>Del otro lado de la pista</div></div></section>' +
      hojaExtras +
      '<section class="hoja">' + cab('Minuto a minuto') + '<table><thead><tr><th>Inicia</th><th>Termina</th><th>Actividad</th><th>Responsable</th></tr></thead><tbody>' +
      minuto().map(function (f) {
        return '<tr class="' + (f.dj ? 'dj' : '') + '"><td class="h">' + esc(f.inicia) + '</td><td class="h">' + esc(f.termina) + '</td><td>' + esc(f.texto) +
          (f.dj ? '<span class="etq">DJ</span>' : '') + '</td><td>' + esc(f.responsable) + '</td></tr>';
      }).join('') + '</tbody></table><p class="nota">En rosa: momentos en los que el DJ pone o acompaña la música. Término en blanco: lo marca la coordinación en el momento.</p>' +
      '<p class="nota"><b>Peticiones durante el evento:</b> ' + esc(PE().avisoPeticiones) + '</p>' +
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
  var _aportaSubiendo = false;
  var SERV_KEYS = ['servicio', 'proveedor', 'telefono', 'llegada', 'hora', 'fin', 'notas'];
  var AL_KEYS = ['tipo', 'descripcion', 'hora', 'fin', 'notas'];
  var BEB_KEYS = ['descripcion', 'notas'];
  var INS_KEYS = ['insumo', 'cantidad', 'notas'];

  function toast(m, t) { if (window.App && window.App.showToast) window.App.showToast(m, t); }

  function _esEditadoAporta(obj, keys) {
    if (!obj || !obj._orig) return true;
    return keys.some(function (k) {
      return String(obj[k] || '').trim() !== String(obj._orig[k] || '').trim();
    });
  }

  function _chipEstadoAporta(item, editado) {
    if (!item) return '';
    if (item.quitar) return '<span class="aporta-chip chip-quitar">Quitar · en revisión</span>';
    if (!editado && item.estado === 'aprobado') return '<span class="aporta-chip chip-ok">Aprobado ✓</span>';
    if (!editado && item.estado === 'rechazado') return '<span class="aporta-chip chip-no">No aprobado</span>';
    return '<span class="aporta-chip chip-pend">En revisión por Primavera</span>';
  }

  function _notaPlannerAporta(item, editado) {
    if (!item || editado || item.quitar || !item.nota) return '';
    return '<div class="aporta-nota-planner"><i class="fa-solid fa-comment-dots"></i> Primavera: ' + esc(item.nota) + '</div>';
  }

  function cargarBorradorAporta() {
    var ev = evento();
    var ap = (ev && ev.data && ev.data.aportaAnfitrion && typeof ev.data.aportaAnfitrion === 'object') ? ev.data.aportaAnfitrion : {};
    var al = ap.alimentos && typeof ap.alimentos === 'object' ? ap.alimentos : {};
    var beb = ap.bebidas && typeof ap.bebidas === 'object' ? ap.bebidas : {};
    var alObj = {
      tipo: String(al.tipo || ''),
      descripcion: String(al.descripcion || ''),
      hora: String(al.hora || ''),
      fin: String(al.fin || ''),
      notas: String(al.notas || ''),
      estado: String(al.estado || ''),
      nota: String(al.nota || ''),
      revisado: String(al.revisado || ''),
      quitar: !!al.quitar
    };
    alObj._orig = {
      tipo: alObj.tipo, descripcion: alObj.descripcion, hora: alObj.hora, fin: alObj.fin, notas: alObj.notas,
      estado: alObj.estado, quitar: alObj.quitar
    };
    var bebObj = {
      descripcion: String(beb.descripcion || ''),
      notas: String(beb.notas || ''),
      estado: String(beb.estado || ''),
      nota: String(beb.nota || ''),
      revisado: String(beb.revisado || ''),
      quitar: !!beb.quitar
    };
    bebObj._orig = {
      descripcion: bebObj.descripcion, notas: bebObj.notas, estado: bebObj.estado, quitar: bebObj.quitar
    };
    _aportaDraft = {
      servicios: (Array.isArray(ap.servicios) ? ap.servicios : []).map(function (s, idx) {
        s = s || {};
        var item = {
          _id: String(s._id || ''),
          _origIdx: idx,
          servicio: String(s.servicio || ''),
          proveedor: String(s.proveedor || ''),
          telefono: String(s.telefono || ''),
          llegada: String(s.llegada || ''),
          hora: String(s.hora || ''),
          fin: String(s.fin || ''),
          notas: String(s.notas || ''),
          estado: String(s.estado || ''),
          nota: String(s.nota || ''),
          revisado: String(s.revisado || ''),
          quitar: !!s.quitar
        };
        item._orig = {
          servicio: item.servicio, proveedor: item.proveedor, telefono: item.telefono,
          llegada: item.llegada, hora: item.hora, fin: item.fin, notas: item.notas,
          estado: item.estado, quitar: item.quitar
        };
        return item;
      }),
      alimentos: alObj,
      bebidas: bebObj,
      insumos: (Array.isArray(ap.insumos) ? ap.insumos : []).map(function (it, idx) {
        it = it || {};
        var item = {
          _id: String(it._id || ''),
          _origIdx: idx,
          insumo: String(it.insumo || ''),
          cantidad: String(it.cantidad || ''),
          notas: String(it.notas || ''),
          estado: String(it.estado || ''),
          nota: String(it.nota || ''),
          revisado: String(it.revisado || ''),
          quitar: !!it.quitar
        };
        item._orig = {
          insumo: item.insumo, cantidad: item.cantidad, notas: item.notas,
          estado: item.estado, quitar: item.quitar
        };
        return item;
      }),
      archivos: (Array.isArray(ap.archivos) ? ap.archivos : []).filter(function (f) { return f && f.url; }).map(function (f) {
        return {
          nombre: String(f.nombre || 'Archivo'),
          url: String(f.url || ''),
          path: String(f.path || ''),
          kb: parseInt(f.kb, 10) || 0,
          subido: String(f.subido || ''),
          revisado: String(f.revisado || '')
        };
      }),
      actualizado: String(ap.actualizado || '')
    };
  }

  function resumenAportaHtml() {
    var d = _aportaDraft || { servicios: [], alimentos: {}, bebidas: {}, insumos: [], archivos: [] };
    var nServ = d.servicios.filter(function (s) { return String(s.servicio || s.proveedor || '').trim() || s.quitar; }).length;
    var nIns = d.insumos.filter(function (x) { return String(x.insumo || '').trim() || x.quitar; }).length;
    var hayAl = !!(String(d.alimentos.tipo || '').trim() || String(d.alimentos.descripcion || '').trim() || d.alimentos.quitar);
    var hayBeb = !!(String(d.bebidas.descripcion || '').trim() || d.bebidas.quitar);
    var nArch = (d.archivos || []).filter(function (f) { return f && f.url; }).length;
    var partes = [];
    if (nServ) partes.push('<b>' + nServ + '</b> servicio' + (nServ === 1 ? '' : 's'));
    if (hayAl) partes.push('<b>Alimentos</b>' + (d.alimentos.tipo ? ' (' + esc(d.alimentos.tipo) + ')' : ''));
    if (hayBeb) partes.push('<b>Bebidas</b>');
    if (nIns) partes.push('<b>' + nIns + '</b> insumo' + (nIns === 1 ? '' : 's'));
    if (nArch) partes.push('<b>' + nArch + '</b> archivo' + (nArch === 1 ? '' : 's'));
    var texto = partes.length ? partes.join(' · ') : 'Aún no hay servicios, alimentos, insumos ni archivos registrados.';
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
      btn.disabled = _aportaGuardando || _aportaSubiendo;
      btn.innerHTML = _aportaGuardando
        ? '<i class="fa-solid fa-spinner fa-spin"></i> Guardando…'
        : '<i class="fa-solid fa-floppy-disk"></i> ' + (_aportaSucio ? 'Guardar cambios' : 'Guardar');
    }
    var badge = _aportaModal.querySelector('#aporta-estado-sucio');
    if (badge) badge.classList.toggle('hidden', !_aportaSucio || _aportaGuardando);
  }

  function _actualizarChipAlimentos() {
    if (!_aportaModal || !_aportaDraft) return;
    var al = _aportaDraft.alimentos;
    var hay = !!(String(al.tipo || '').trim() || String(al.descripcion || '').trim() || String(al.hora || '').trim() || String(al.fin || '').trim() || String(al.notas || '').trim() || al.quitar);
    var edit = _esEditadoAporta(al, AL_KEYS);
    var chipEl = _aportaModal.querySelector('#aporta-al-chip');
    if (chipEl) chipEl.innerHTML = hay ? _chipEstadoAporta(al, edit) : '';
    var notaEl = _aportaModal.querySelector('#aporta-al-nota');
    if (notaEl) notaEl.innerHTML = hay ? _notaPlannerAporta(al, edit) : '';
  }

  function _actualizarChipBebidas() {
    if (!_aportaModal || !_aportaDraft) return;
    var beb = _aportaDraft.bebidas;
    var hay = !!(String(beb.descripcion || '').trim() || String(beb.notas || '').trim() || beb.quitar);
    var edit = _esEditadoAporta(beb, BEB_KEYS);
    var chipEl = _aportaModal.querySelector('#aporta-beb-chip');
    if (chipEl) chipEl.innerHTML = hay ? _chipEstadoAporta(beb, edit) : '';
    var notaEl = _aportaModal.querySelector('#aporta-beb-nota');
    if (notaEl) notaEl.innerHTML = hay ? _notaPlannerAporta(beb, edit) : '';
  }

  function filasServiciosAportaHtml() {
    var list = (_aportaDraft && _aportaDraft.servicios) || [];
    if (!list.length) {
      return '<p class="inv-vacia">Sin servicios o amenidades externas registradas todavía.</p>';
    }
    return list.map(function (s, idx) {
      var edit = _esEditadoAporta(s, SERV_KEYS);
      var dis = s.quitar ? ' disabled' : '';
      var accionBtn = s.quitar
        ? (!(s._orig && s._orig.quitar) ? '<button type="button" class="event-btn aporta-undo-serv" style="padding:3px 9px;font-size:11.5px">Deshacer</button>' : '')
        : '<button type="button" class="btn-icon-sm anf-quitar aporta-del-serv" title="Quitar servicio" aria-label="Quitar servicio"><i class="fa-solid fa-xmark"></i></button>';
      return '<div class="aporta-item' + (s.quitar ? ' is-quitar' : '') + '" data-serv-idx="' + idx + '">' +
        '<div class="aporta-item-head">' +
          '<div class="aporta-item-head-l"><span>Servicio ' + (idx + 1) + '</span><span class="aporta-chip-slot">' + _chipEstadoAporta(s, edit) + '</span></div>' +
          accionBtn +
        '</div>' +
        '<div class="aporta-nota-slot">' + _notaPlannerAporta(s, edit) + '</div>' +
        '<div class="aporta-grid">' +
          '<div class="aporta-campo"><label class="form-label">Servicio / amenidad</label>' +
            '<input type="text" class="form-input" data-sk="servicio" placeholder="Ej: Mariachi, mesa de dulces, fotógrafo…" value="' + esc(s.servicio) + '"' + dis + '></div>' +
          '<div class="aporta-campo"><label class="form-label">Proveedor</label>' +
            '<input type="text" class="form-input" data-sk="proveedor" placeholder="Nombre o empresa" value="' + esc(s.proveedor) + '"' + dis + '></div>' +
          '<div class="aporta-campo"><label class="form-label">Teléfono</label>' +
            '<input type="tel" class="form-input" data-sk="telefono" placeholder="WhatsApp o celular" value="' + esc(s.telefono) + '"' + dis + '></div>' +
          '<div class="aporta-campo"><label class="form-label">Llegada / instalación</label>' +
            '<input type="time" class="form-input" data-sk="llegada" value="' + esc(s.llegada) + '"' + dis + '></div>' +
          '<div class="aporta-campo"><label class="form-label">Hora de la actividad</label>' +
            '<input type="time" class="form-input" data-sk="hora" value="' + esc(s.hora) + '"' + dis + '></div>' +
          '<div class="aporta-campo"><label class="form-label">Termina</label>' +
            '<input type="time" class="form-input" data-sk="fin" value="' + esc(s.fin) + '"' + dis + '></div>' +
          '<div class="aporta-campo aporta-wide"><label class="form-label">Notas</label>' +
            '<input type="text" class="form-input" data-sk="notas" placeholder="Espacio, corriente, requerimientos o detalles…" value="' + esc(s.notas) + '"' + dis + '></div>' +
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
        var edit = _esEditadoAporta(it, INS_KEYS);
        var dis = it.quitar ? ' disabled' : '';
        var accionBtn = it.quitar
          ? (!(it._orig && it._orig.quitar) ? '<button type="button" class="event-btn aporta-undo-ins" style="padding:3px 7px;font-size:11px">Deshacer</button>' : '<span></span>')
          : '<button type="button" class="btn-icon-sm anf-quitar aporta-del-ins" title="Quitar insumo" aria-label="Quitar insumo"><i class="fa-solid fa-xmark"></i></button>';
        return '<div class="aporta-ins-wrap' + (it.quitar ? ' is-quitar' : '') + '" data-ins-idx="' + idx + '">' +
          '<div class="aporta-ins-fila">' +
            '<input type="text" class="form-input" data-ik="insumo" placeholder="Ej: Hielo, desechables, botellas…" value="' + esc(it.insumo) + '"' + dis + '>' +
            '<input type="text" class="form-input" data-ik="cantidad" placeholder="Ej: 10 bolsas" value="' + esc(it.cantidad) + '"' + dis + '>' +
            '<input type="text" class="form-input" data-ik="notas" placeholder="Notas o a quién se entrega" value="' + esc(it.notas) + '"' + dis + '>' +
            accionBtn +
          '</div>' +
          '<div class="aporta-ins-meta"><span class="aporta-chip-slot">' + _chipEstadoAporta(it, edit) + '</span><span class="aporta-nota-slot">' + _notaPlannerAporta(it, edit) + '</span></div>' +
        '</div>';
      }).join('');
  }

  function filasArchivosAportaHtml() {
    var list = (_aportaDraft && _aportaDraft.archivos) || [];
    if (!list.length) {
      return '<p class="inv-vacia">Aún no has subido archivos.</p>';
    }
    return list.map(function (f, idx) {
      var tam = f.kb ? (f.kb >= 1024 ? (f.kb / 1024).toFixed(1) + ' MB' : f.kb + ' KB') : '';
      var chip = f.revisado
        ? '<span class="aporta-chip chip-ok">Revisado ✓</span>'
        : '<span class="aporta-chip chip-pend">En revisión por Primavera</span>';
      return '<div class="aporta-arch-item" data-arch-idx="' + idx + '">' +
        '<div class="aporta-arch-info">' +
          '<a href="' + esc(f.url) + '" target="_blank" rel="noopener"><i class="fa-solid fa-file-pdf"></i> ' + esc(f.nombre || 'Archivo') + '</a>' +
          (tam ? '<span class="aporta-arch-kb">' + esc(tam) + '</span>' : '') +
          chip +
        '</div>' +
        '<button type="button" class="btn-icon-sm anf-quitar aporta-del-arch" title="Quitar archivo" aria-label="Quitar archivo"><i class="fa-solid fa-xmark"></i></button>' +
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
          var edit = _esEditadoAporta(s, SERV_KEYS);
          var cs = card.querySelector('.aporta-chip-slot');
          if (cs) cs.innerHTML = _chipEstadoAporta(s, edit);
          var ns = card.querySelector('.aporta-nota-slot');
          if (ns) ns.innerHTML = _notaPlannerAporta(s, edit);
          actualizarEstadoAporta();
        };
      });
      var del = card.querySelector('.aporta-del-serv');
      if (del) {
        del.onclick = function () {
          var nombre = String(s.servicio || s.proveedor || '').trim();
          var eraAprobado = !!(s._orig && s._orig.estado === 'aprobado');
          if (eraAprobado) {
            if (!confirm((nombre ? '"' + nombre + '"' : 'Este servicio') + ' ya estaba aprobado por Primavera. ¿Enviar solicitud para quitarlo?')) return;
            SERV_KEYS.forEach(function (k) { s[k] = s._orig[k]; });
            s.quitar = true;
            s.estado = 'pendiente';
          } else {
            if (!confirm('¿Quitar ' + (nombre ? 'el servicio "' + nombre + '"' : 'este servicio') + '?')) return;
            _aportaDraft.servicios.splice(idx, 1);
          }
          _aportaSucio = true;
          var wrap = _aportaModal.querySelector('#aporta-serv-lista');
          if (wrap) wrap.innerHTML = filasServiciosAportaHtml();
          enlazarServiciosAporta();
          actualizarEstadoAporta();
        };
      }
      var undo = card.querySelector('.aporta-undo-serv');
      if (undo) {
        undo.onclick = function () {
          s.quitar = false;
          s.estado = (s._orig && s._orig.estado) || 'pendiente';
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
          var edit = _esEditadoAporta(it, INS_KEYS);
          var cs = fila.querySelector('.aporta-chip-slot');
          if (cs) cs.innerHTML = _chipEstadoAporta(it, edit);
          var ns = fila.querySelector('.aporta-nota-slot');
          if (ns) ns.innerHTML = _notaPlannerAporta(it, edit);
          actualizarEstadoAporta();
        };
      });
      var del = fila.querySelector('.aporta-del-ins');
      if (del) {
        del.onclick = function () {
          var nombre = String(it.insumo || '').trim();
          var eraAprobado = !!(it._orig && it._orig.estado === 'aprobado');
          if (eraAprobado) {
            if (!confirm((nombre ? '"' + nombre + '"' : 'Este insumo') + ' ya estaba aprobado por Primavera. ¿Enviar solicitud para quitarlo?')) return;
            INS_KEYS.forEach(function (k) { it[k] = it._orig[k]; });
            it.quitar = true;
            it.estado = 'pendiente';
          } else {
            if (!confirm('¿Quitar ' + (nombre ? 'el insumo "' + nombre + '"' : 'este insumo') + '?')) return;
            _aportaDraft.insumos.splice(idx, 1);
          }
          _aportaSucio = true;
          var wrap = _aportaModal.querySelector('#aporta-ins-lista');
          if (wrap) wrap.innerHTML = filasInsumosAportaHtml();
          enlazarInsumosAporta();
          actualizarEstadoAporta();
        };
      }
      var undo = fila.querySelector('.aporta-undo-ins');
      if (undo) {
        undo.onclick = function () {
          it.quitar = false;
          it.estado = (it._orig && it._orig.estado) || 'pendiente';
          var wrap = _aportaModal.querySelector('#aporta-ins-lista');
          if (wrap) wrap.innerHTML = filasInsumosAportaHtml();
          enlazarInsumosAporta();
          actualizarEstadoAporta();
        };
      }
    });
  }

  function enlazarArchivosAporta() {
    if (!_aportaModal) return;
    Array.prototype.forEach.call(_aportaModal.querySelectorAll('[data-arch-idx]'), function (row) {
      var idx = parseInt(row.getAttribute('data-arch-idx'), 10);
      var f = _aportaDraft.archivos[idx];
      if (!f) return;
      var del = row.querySelector('.aporta-del-arch');
      if (del) {
        del.onclick = function () {
          if (!confirm('¿Quitar el archivo "' + (f.nombre || 'archivo') + '" de la lista?')) return;
          _aportaDraft.archivos.splice(idx, 1);
          _aportaSucio = true;
          var wrap = _aportaModal.querySelector('#aporta-arch-lista');
          if (wrap) wrap.innerHTML = filasArchivosAportaHtml();
          enlazarArchivosAporta();
          actualizarEstadoAporta();
        };
      }
    });
  }

  function guardarAportaAnfitrionUI(msgOk) {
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
        toast(msgOk || 'Sugerencias guardadas y enviadas a Primavera para aprobación.', 'success');
      } else if (r === 'error') {
        actualizarEstadoAporta();
        toast('No se pudo guardar (sin conexión). Intenta de nuevo.', 'error');
      } else {
        actualizarEstadoAporta();
      }
    });
  }

  function cerrarAportaAnfitrion() {
    if (_aportaGuardando || _aportaSubiendo) return;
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
    var alHay = !!(String(al.tipo || '').trim() || String(al.descripcion || '').trim() || String(al.hora || '').trim() || String(al.fin || '').trim() || String(al.notas || '').trim() || al.quitar);
    var alEdit = _esEditadoAporta(al, AL_KEYS);
    var alDis = al.quitar ? ' disabled' : '';
    var bebHay = !!(String(beb.descripcion || '').trim() || String(beb.notas || '').trim() || beb.quitar);
    var bebEdit = _esEditadoAporta(beb, BEB_KEYS);
    var bebDis = beb.quitar ? ' disabled' : '';
    var optsTipo = TIPOS_ALIMENTOS.map(function (t) {
      return '<option value="' + esc(t) + '"' + (al.tipo === t ? ' selected' : '') + '>' + (t ? esc(t) : 'Selecciona una opción…') + '</option>';
    }).join('');
    var btnAlAcc = (al._orig && al._orig.estado === 'aprobado' && !al.quitar)
      ? '<button type="button" class="event-btn" id="aporta-del-al" style="padding:2px 8px;font-size:11px">Solicitar quitar</button>'
      : (al.quitar && !(al._orig && al._orig.quitar) ? '<button type="button" class="event-btn" id="aporta-undo-al" style="padding:2px 8px;font-size:11px">Deshacer</button>' : '');
    var btnBebAcc = (beb._orig && beb._orig.estado === 'aprobado' && !beb.quitar)
      ? '<button type="button" class="event-btn" id="aporta-del-beb" style="padding:2px 8px;font-size:11px">Solicitar quitar</button>'
      : (beb.quitar && !(beb._orig && beb._orig.quitar) ? '<button type="button" class="event-btn" id="aporta-undo-beb" style="padding:2px 8px;font-size:11px">Deshacer</button>' : '');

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
      '<p class="staff-como anf-ayuda"><i class="fa-solid fa-circle-info"></i> Cuéntanos qué servicios, alimentos, bebidas o insumos contratas o traes por tu cuenta y a qué hora. Lo que agregues o cambies llega al equipo de Primavera para aprobarlo; ya aprobado aparece en tu minuto a minuto y en el plano.</p>' +
      '<div class="aporta-body">' +
        '<section class="inv-mesa anf-mesa aporta-bloque">' +
          '<div class="inv-mesa-head"><h4><i class="fa-solid fa-star"></i> Servicios / amenidades externas</h4></div>' +
          '<div class="aporta-serv-lista" id="aporta-serv-lista">' + filasServiciosAportaHtml() + '</div>' +
          '<button type="button" class="event-btn anf-add-btn" id="aporta-add-serv"><i class="fa-solid fa-plus"></i> Agregar servicio</button>' +
        '</section>' +
        '<section class="inv-mesa anf-mesa aporta-bloque">' +
          '<div class="inv-mesa-head"><h4><i class="fa-solid fa-plate-wheat"></i> Alimentos y bebidas</h4></div>' +
          '<div class="aporta-subtitulo aporta-subtitulo-row"><div>Alimentos <span id="aporta-al-chip">' + (alHay ? _chipEstadoAporta(al, alEdit) : '') + '</span></div>' + btnAlAcc + '</div>' +
          '<div id="aporta-al-nota">' + (alHay ? _notaPlannerAporta(al, alEdit) : '') + '</div>' +
          '<div class="aporta-grid' + (al.quitar ? ' is-quitar' : '') + '">' +
            '<div class="aporta-campo"><label class="form-label" for="aporta-al-tipo">Tipo de alimentos</label>' +
              '<select id="aporta-al-tipo" class="form-input" data-ak="tipo"' + alDis + '>' + optsTipo + '</select></div>' +
            '<div class="aporta-campo"><label class="form-label" for="aporta-al-hora">Hora inicio</label>' +
              '<input id="aporta-al-hora" type="time" class="form-input" data-ak="hora" value="' + esc(al.hora) + '"' + alDis + '></div>' +
            '<div class="aporta-campo"><label class="form-label" for="aporta-al-fin">Hora fin</label>' +
              '<input id="aporta-al-fin" type="time" class="form-input" data-ak="fin" value="' + esc(al.fin) + '"' + alDis + '></div>' +
            '<div class="aporta-campo aporta-wide"><label class="form-label" for="aporta-al-desc">Descripción</label>' +
              '<textarea id="aporta-al-desc" class="form-input form-textarea" rows="3" data-ak="descripcion" placeholder="Platillos, tiempos del menú, cuántas personas…"' + alDis + '>' + esc(al.descripcion) + '</textarea></div>' +
            '<div class="aporta-campo aporta-wide"><label class="form-label" for="aporta-al-notas">Notas de alimentos</label>' +
              '<input id="aporta-al-notas" type="text" class="form-input" data-ak="notas" placeholder="Menú infantil, alergias, quién calienta o sirve…" value="' + esc(al.notas) + '"' + alDis + '></div>' +
          '</div>' +
          '<div class="aporta-subtitulo aporta-subtitulo-row" style="margin-top:10px"><div>Bebidas <span id="aporta-beb-chip">' + (bebHay ? _chipEstadoAporta(beb, bebEdit) : '') + '</span></div>' + btnBebAcc + '</div>' +
          '<div id="aporta-beb-nota">' + (bebHay ? _notaPlannerAporta(beb, bebEdit) : '') + '</div>' +
          '<div class="aporta-grid' + (beb.quitar ? ' is-quitar' : '') + '">' +
            '<div class="aporta-campo aporta-wide"><label class="form-label" for="aporta-beb-desc">Descripción</label>' +
              '<textarea id="aporta-beb-desc" class="form-input form-textarea" rows="2" data-bk="descripcion" placeholder="Cerveza, botellas, refrescos, aguas, mezcladores…"' + bebDis + '>' + esc(beb.descripcion) + '</textarea></div>' +
            '<div class="aporta-campo aporta-wide"><label class="form-label" for="aporta-beb-notas">Notas de bebidas</label>' +
              '<input id="aporta-beb-notas" type="text" class="form-input" data-bk="notas" placeholder="Enfriamiento, horario de descorche, entrega…" value="' + esc(beb.notas) + '"' + bebDis + '></div>' +
          '</div>' +
        '</section>' +
        '<section class="inv-mesa anf-mesa aporta-bloque">' +
          '<div class="inv-mesa-head"><h4><i class="fa-solid fa-boxes-stacked"></i> Insumos que traen (hielo, desechables, alcohol, decoración…)</h4></div>' +
          '<div class="aporta-ins-lista" id="aporta-ins-lista">' + filasInsumosAportaHtml() + '</div>' +
          '<button type="button" class="event-btn anf-add-btn" id="aporta-add-ins"><i class="fa-solid fa-plus"></i> Agregar insumo</button>' +
        '</section>' +
        '<section class="inv-mesa anf-mesa aporta-bloque">' +
          '<div class="inv-mesa-head"><h4><i class="fa-solid fa-file-pdf"></i> ¿Ya tienes tu programa o menú en PDF? Súbelo aquí</h4></div>' +
          '<p class="panel-hint" style="margin:0">Puedes subir tu programa, itinerario o menú en PDF o imagen (máx. 10 MB). El equipo de Primavera lo revisará y lo pasará al minuto a minuto.</p>' +
          '<div class="aporta-arch-ctrl">' +
            '<label class="event-btn active aporta-upload-lbl" id="aporta-upload-lbl">' +
              '<i class="fa-solid fa-cloud-arrow-up"></i> <span id="aporta-upload-txt">Subir PDF o imagen</span>' +
              '<input type="file" id="aporta-file-input" accept="application/pdf,image/*" hidden>' +
            '</label>' +
          '</div>' +
          '<div class="aporta-arch-lista" id="aporta-arch-lista">' + filasArchivosAportaHtml() + '</div>' +
        '</section>' +
      '</div>' +
    '</div>';

    var bodyEl = _aportaModal.querySelector('.aporta-body');
    if (bodyEl && scrollPos) bodyEl.scrollTop = scrollPos;
    _aportaModal.querySelector('.venue-picker-close').onclick = cerrarAportaAnfitrion;
    var btnG = _aportaModal.querySelector('#aporta-guardar');
    if (btnG) btnG.onclick = function () { guardarAportaAnfitrionUI(); };

    enlazarServiciosAporta();
    enlazarInsumosAporta();
    enlazarArchivosAporta();

    var btnAddServ = _aportaModal.querySelector('#aporta-add-serv');
    if (btnAddServ) {
      btnAddServ.onclick = function () {
        _aportaDraft.servicios.push({ _id: '', _origIdx: -1, servicio: '', proveedor: '', telefono: '', llegada: '', hora: '', fin: '', notas: '', estado: 'pendiente', nota: '', revisado: '', quitar: false, _orig: null });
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
        _aportaDraft.insumos.push({ _id: '', _origIdx: -1, insumo: '', cantidad: '', notas: '', estado: 'pendiente', nota: '', revisado: '', quitar: false, _orig: null });
        _aportaSucio = true;
        var wrap = _aportaModal.querySelector('#aporta-ins-lista');
        if (wrap) wrap.innerHTML = filasInsumosAportaHtml();
        enlazarInsumosAporta();
        actualizarEstadoAporta();
        var nuevo = _aportaModal.querySelector('[data-ins-idx="' + (_aportaDraft.insumos.length - 1) + '"] [data-ik="insumo"]');
        if (nuevo) { nuevo.focus(); nuevo.scrollIntoView({ block: 'nearest' }); }
      };
    }

    var btnDelAl = _aportaModal.querySelector('#aporta-del-al');
    if (btnDelAl) {
      btnDelAl.onclick = function () {
        if (!confirm('Los alimentos ya estaban aprobados por Primavera. ¿Enviar solicitud para quitarlos?')) return;
        AL_KEYS.forEach(function (k) { al[k] = al._orig[k]; });
        al.quitar = true;
        al.estado = 'pendiente';
        _aportaSucio = true;
        pintarAportaAnfitrion();
      };
    }
    var btnUndoAl = _aportaModal.querySelector('#aporta-undo-al');
    if (btnUndoAl) {
      btnUndoAl.onclick = function () {
        al.quitar = false;
        al.estado = (al._orig && al._orig.estado) || 'pendiente';
        pintarAportaAnfitrion();
      };
    }
    var btnDelBeb = _aportaModal.querySelector('#aporta-del-beb');
    if (btnDelBeb) {
      btnDelBeb.onclick = function () {
        if (!confirm('Las bebidas ya estaban aprobadas por Primavera. ¿Enviar solicitud para quitarlas?')) return;
        BEB_KEYS.forEach(function (k) { beb[k] = beb._orig[k]; });
        beb.quitar = true;
        beb.estado = 'pendiente';
        _aportaSucio = true;
        pintarAportaAnfitrion();
      };
    }
    var btnUndoBeb = _aportaModal.querySelector('#aporta-undo-beb');
    if (btnUndoBeb) {
      btnUndoBeb.onclick = function () {
        beb.quitar = false;
        beb.estado = (beb._orig && beb._orig.estado) || 'pendiente';
        pintarAportaAnfitrion();
      };
    }

    Array.prototype.forEach.call(_aportaModal.querySelectorAll('[data-ak]'), function (inp) {
      var k = inp.getAttribute('data-ak');
      inp.oninput = inp.onchange = function () {
        _aportaDraft.alimentos[k] = inp.value;
        _aportaSucio = true;
        _actualizarChipAlimentos();
        actualizarEstadoAporta();
      };
    });
    Array.prototype.forEach.call(_aportaModal.querySelectorAll('[data-bk]'), function (inp) {
      var k = inp.getAttribute('data-bk');
      inp.oninput = inp.onchange = function () {
        _aportaDraft.bebidas[k] = inp.value;
        _aportaSucio = true;
        _actualizarChipBebidas();
        actualizarEstadoAporta();
      };
    });

    var fileInp = _aportaModal.querySelector('#aporta-file-input');
    if (fileInp) {
      fileInp.onchange = function () {
        var file = fileInp.files && fileInp.files[0];
        fileInp.value = '';
        if (!file || _aportaSubiendo) return;
        if (file.size > 10 * 1024 * 1024) {
          toast('El archivo pesa más de 10 MB. Reduce su tamaño e intenta de nuevo.', 'error');
          return;
        }
        if (!PE() || !PE().subirArchivoAporta) {
          toast('No está disponible la carga de archivos en este momento.', 'error');
          return;
        }
        var estabaSucio = _aportaSucio;
        _aportaSubiendo = true;
        var txtEl = _aportaModal.querySelector('#aporta-upload-txt');
        if (txtEl) txtEl.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Subiendo…';
        actualizarEstadoAporta();
        toast('Subiendo archivo…', 'info');
        PE().subirArchivoAporta(file).then(function (meta) {
          _aportaSubiendo = false;
          _aportaDraft.archivos.push(meta);
          if (!estabaSucio) {
            guardarAportaAnfitrionUI('Archivo subido y enviado a Primavera para revisión.');
          } else {
            _aportaSucio = true;
            var wrap = _aportaModal.querySelector('#aporta-arch-lista');
            if (wrap) wrap.innerHTML = filasArchivosAportaHtml();
            enlazarArchivosAporta();
            var tEl = _aportaModal.querySelector('#aporta-upload-txt');
            if (tEl) tEl.textContent = 'Subir PDF o imagen';
            actualizarEstadoAporta();
            toast('Archivo subido. Pulsa "Guardar cambios" para enviarlo junto con tus cambios.', 'success');
          }
        }, function (err) {
          _aportaSubiendo = false;
          var tEl = _aportaModal.querySelector('#aporta-upload-txt');
          if (tEl) tEl.textContent = 'Subir PDF o imagen';
          actualizarEstadoAporta();
          toast('No se pudo subir el archivo: ' + (err && err.message ? err.message : err), 'error');
        });
      };
    }
  }

  function abrirAportaAnfitrion() {
    if (!evento()) { toast('Abre un evento primero.', 'warning'); return; }
    if (_rol !== 'anfitrion' && !(PE() && PE().isPlanner && PE().isPlanner())) return;
    _aportaSucio = false;
    _aportaGuardando = false;
    _aportaSubiendo = false;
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
        '<button class="venue-card" data-ver="minuto"><i class="fa-solid ' + (_rol === 'cliente' ? 'fa-magnifying-glass' : 'fa-clock') + '"></i><strong>' + (_rol === 'cliente' ? 'Encuentra tu mesa y el programa' : 'Minuto a minuto') + '</strong><span>' + (_rol === 'mesero' ? 'Mesas, montaje, menú y horarios del evento.' : _rol === 'anfitrion' ? 'Pendientes, croquis, invitados por mesa y horarios del evento.' : _rol === 'cliente' ? 'Busca tu nombre para saber en qué mesa estás y consulta el croquis y los horarios del evento.' : 'Croquis y horarios del evento.') + '</span></button>' +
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
      '<button type="button" class="event-btn" id="dj-minuto"><i class="fa-solid ' + (_rol === 'cliente' ? 'fa-magnifying-glass' : 'fa-clock') + '"></i> ' + (_rol === 'cliente' ? 'Tu mesa y programa' : 'Minuto a minuto') + '</button>' +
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

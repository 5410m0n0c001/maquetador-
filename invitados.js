// ============================================================
// invitados.js — Lista de invitados por mesa
// Permite a planner, capitán y coordinador ver, buscar, agregar,
// editar, mover entre mesas y eliminar invitados del plano.
// Trabaja directamente sobre layout.elements[i].mesaConfig.invitados
// = [{ nombre, pases }] y mantiene sincronizadas las sillas y contadores.
// ============================================================
(function () {
  'use strict';

  var MESAS_COCTEL = /^(table_periquera|lounge_set)/;
  var MESAS_PRINCIPALES = /^table_honor/;
  var MESAS_SIN_LUGARES = /^(table_cake|table_gifts|table_candy|table_shots|table_buffet|table_photographers)$/;
  var _modal = null;
  var _filtro = '';

  function PE() { return window.PEGEventos; }
  function evento() { return PE() && PE().getEvent ? PE().getEvent() : null; }
  function esPlanner() { return !!(PE() && PE().isPlanner && PE().isPlanner()); }
  function toast(m, t) { if (window.App && window.App.showToast) window.App.showToast(m, t); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  }

  function elementos() {
    if (window.App && window.App.getState) {
      var st = window.App.getState();
      if (st && Array.isArray(st.elements) && st.elements.length) return st.elements;
    }
    var ev = evento();
    return (ev && ev.data && ev.data.layout && Array.isArray(ev.data.layout.elements)) ? ev.data.layout.elements : [];
  }

  function esMesaBanquete(e) {
    if (!e || e.bg2d || !e.type) return false;
    if (MESAS_COCTEL.test(e.type) || MESAS_SIN_LUGARES.test(e.type)) return false;
    if (MESAS_PRINCIPALES.test(e.type)) return true;
    return e.type === 'table_imperial' || /^table_/.test(e.type);
  }

  function nombreMesa(e) {
    if (MESAS_PRINCIPALES.test(e.type || '') || (e.mesaConfig && parseInt(e.mesaConfig.mesaNum, 10) === 0)) {
      return 'Mesa principal';
    }
    var n = e.mesaConfig && parseInt(e.mesaConfig.mesaNum, 10);
    return n > 0 ? 'Mesa ' + n : (e.name || 'Mesa sin número');
  }

  function ordenMesa(e) {
    if (MESAS_PRINCIPALES.test(e.type || '') || (e.mesaConfig && parseInt(e.mesaConfig.mesaNum, 10) === 0)) return -1;
    var n = e.mesaConfig && parseInt(e.mesaConfig.mesaNum, 10);
    return n > 0 ? n : 9999;
  }

  function mesasBanquete() {
    return elementos().filter(esMesaBanquete).sort(function (a, b) {
      var oa = ordenMesa(a), ob = ordenMesa(b);
      if (oa !== ob) return oa - ob;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
  }

  function invitadosDe(e) {
    if (!e.mesaConfig) e.mesaConfig = {};
    if (!Array.isArray(e.mesaConfig.invitados)) e.mesaConfig.invitados = [];
    return e.mesaConfig.invitados;
  }

  function pasesDe(e) {
    return invitadosDe(e).reduce(function (s, g) { return s + (parseInt(g.pases, 10) || 1); }, 0);
  }

  function tieneInvitados() {
    return mesasBanquete().some(function (e) { return invitadosDe(e).length > 0; });
  }

  // Sincroniza sillas de la mesa con sus invitados, refresca 2D/3D/contadores y programa guardado
  function sincronizarMesa(el) {
    var inv = invitadosDe(el);
    if (inv.length) {
      el.chairs = inv.reduce(function (s, g) { return s + (parseInt(g.pases, 10) || 1); }, 0);
    }
  }

  function sincronizarYGuardar() {
    var ev = evento();
    if (window.App) {
      if (window.App.updateCounters) window.App.updateCounters();
      if (window.App.refresh) window.App.refresh();
      if (ev && window.App.getLayout) {
        ev.data.layout = JSON.parse(JSON.stringify(window.App.getLayout()));
      }
    }
    if (PE() && PE().scheduleSave) PE().scheduleSave();
  }

  // ── Ventana ────────────────────────────────────────────────
  function abrir() {
    if (!evento()) { toast('Abre un evento primero.', 'warning'); return; }
    _filtro = '';
    if (!_modal) {
      _modal = document.createElement('div');
      _modal.className = 'venue-picker-overlay inv-overlay';
      _modal.addEventListener('click', function (e) { if (e.target === _modal) cerrar(); });
    }
    document.body.appendChild(_modal);
    pintar();
  }

  function cerrar() {
    if (_modal) _modal.remove();
    if (PE() && PE().guardarPendiente) PE().guardarPendiente();
  }

  function pintar(enfocarSel) {
    if (!_modal || !_modal.isConnected) return;
    var scrollModal = _modal.querySelector('.inv-modal') ? _modal.querySelector('.inv-modal').scrollTop : 0;
    var scrollLista = _modal.querySelector('.inv-lista') ? _modal.querySelector('.inv-lista').scrollTop : 0;

    var ev = evento(), editar = esPlanner(), mesas = mesasBanquete();
    var totalPases = 0, totalRegistros = 0, mesasConInv = 0;
    mesas.forEach(function (m) {
      var inv = invitadosDe(m);
      if (inv.length) mesasConInv++;
      totalRegistros += inv.length;
      totalPases += pasesDe(m);
    });
    var invBrief = parseInt((ev.data.brief || {}).invitados, 10) || 0;
    var difHtml = '';
    if (invBrief && totalPases) {
      var dif = totalPases - invBrief;
      difHtml = dif === 0
        ? ' · <span class="inv-ok">Cuadra exacto con los ' + invBrief + ' del brief</span>'
        : ' · <span class="inv-aviso">' + (dif > 0 ? 'Sobran ' + dif : 'Faltan ' + (-dif)) + ' respecto a los ' + invBrief + ' del brief</span>';
    } else if (invBrief) {
      difHtml = ' · Brief: ' + invBrief + ' invitados';
    }

    var excelUrl = PE() && PE().excelInvitados ? PE().excelInvitados() : '';
    var q = norm(_filtro);

    var opcionesMesa = mesas.map(function (m) {
      return '<option value="' + esc(m.id) + '">' + esc(nombreMesa(m)) + '</option>';
    }).join('');

    var tarjetas = mesas.map(function (m) {
      var inv = invitadosDe(m);
      var nomM = nombreMesa(m);
      var coincideMesa = !q || norm(nomM).indexOf(q) > -1;
      var visibles = inv.map(function (g, idx) { return { g: g, idx: idx }; }).filter(function (item) {
        return coincideMesa || norm(item.g.nombre).indexOf(q) > -1;
      });
      if (q && !coincideMesa && !visibles.length) return '';

      var suma = pasesDe(m);
      var filasHtml = visibles.length ? visibles.map(function (item) {
        var g = item.g, idx = item.idx;
        if (!editar) {
          return '<div class="inv-fila-ro"><span>' + esc(g.nombre) + '</span><b>' + (parseInt(g.pases, 10) || 1) + '</b></div>';
        }
        var moverOpts = mesas.map(function (dest) {
          return '<option value="' + esc(dest.id) + '"' + (dest.id === m.id ? ' selected' : '') + '>' + esc(nombreMesa(dest)) + '</option>';
        }).join('');
        return '<div class="inv-fila" data-mesa="' + esc(m.id) + '" data-idx="' + idx + '">' +
          '<input class="form-input" data-k="nombre" placeholder="Nombre o familia" value="' + esc(g.nombre) + '">' +
          '<input class="form-input inv-pases" data-k="pases" type="number" min="1" max="50" title="Número de lugares / pases" value="' + (parseInt(g.pases, 10) || 1) + '">' +
          (mesas.length > 1 ? '<select class="form-input inv-mover" data-mover="1" title="Cambiar de mesa">' + moverOpts + '</select>' : '') +
          '<button type="button" class="btn-icon-sm inv-quitar" title="Quitar invitado"><i class="fa-solid fa-xmark"></i></button>' +
        '</div>';
      }).join('') : '<p class="inv-vacia">' + (q ? 'Sin coincidencias en esta mesa.' : 'Sin invitados asignados todavía.') + '</p>';

      return '<section class="inv-mesa" data-mesa-card="' + esc(m.id) + '">' +
        '<div class="inv-mesa-head">' +
          '<h4>' + esc(nomM) + ' <span>' + suma + (suma === 1 ? ' persona' : ' personas') + '</span></h4>' +
          (editar ? '<button type="button" class="event-btn inv-add-mesa" data-add-mesa="' + esc(m.id) + '"><i class="fa-solid fa-user-plus"></i> Agregar</button>' : '') +
        '</div>' +
        '<div class="inv-filas">' + filasHtml + '</div>' +
      '</section>';
    }).filter(Boolean).join('');

    _modal.innerHTML = '<div class="venue-picker inv-modal">' +
      '<div class="venue-picker-head"><h2>Invitados por mesa · ' + esc(ev.nombre) + '</h2>' +
        '<button class="venue-picker-close" title="Cerrar"><i class="fa-solid fa-xmark"></i></button></div>' +
      '<p class="vale-sub"><b>' + totalPases + (totalPases === 1 ? ' persona' : ' personas') + '</b> (' + totalRegistros + ' registro' + (totalRegistros === 1 ? '' : 's') + ') en ' + mesasConInv + ' de ' + mesas.length + ' mesas' + difHtml + '</p>' +
      (editar ? '<p class="staff-como"><i class="fa-solid fa-circle-info"></i> Agrega, edita, cambia pases o mueve invitados entre mesas. Las sillas de cada mesa en el plano (2D y 3D) se ajustan automáticamente.</p>' : '') +
      '<div class="vale-acciones">' +
        '<input class="form-input inv-buscar" id="inv-buscar" type="search" placeholder="Buscar por nombre o mesa…" value="' + esc(_filtro) + '">' +
        (editar && mesas.length ? '<button type="button" class="event-btn btn-guardar" data-guardar="1" title="Guarda los cambios en la base de datos"><i class="fa-solid fa-floppy-disk"></i> Guardar</button>' : '') +
        (excelUrl ? '<a class="event-btn" href="' + esc(excelUrl) + '" target="_blank" rel="noopener"><i class="fa-solid fa-file-excel"></i> Excel</a>' : '') +
        '<button type="button" class="event-btn active" id="inv-imprimir"><i class="fa-solid fa-print"></i> Imprimir lista</button>' +
      '</div>' +
      (editar && mesas.length ? '<div class="inv-rapido">' +
        '<select class="form-input" id="inv-nuevo-mesa">' + opcionesMesa + '</select>' +
        '<input class="form-input" id="inv-nuevo-nombre" placeholder="Nombre del invitado o familia">' +
        '<input class="form-input inv-pases" id="inv-nuevo-pases" type="number" min="1" max="50" value="1" title="Pases">' +
        '<button type="button" class="event-btn active" id="inv-nuevo-btn"><i class="fa-solid fa-plus"></i> Agregar</button>' +
      '</div>' : '') +
      (!mesas.length ? '<p class="vale-vacio">Este plano aún no tiene mesas de banquete. Agrega mesas en el plano para asignar invitados.</p>'
        : '<div class="inv-lista">' + (tarjetas || '<p class="vale-vacio">No se encontraron invitados con "' + esc(_filtro) + '".</p>') + '</div>') +
    '</div>';

    var mModal = _modal.querySelector('.inv-modal'), mLista = _modal.querySelector('.inv-lista');
    if (mModal && scrollModal) mModal.scrollTop = scrollModal;
    if (mLista && scrollLista) mLista.scrollTop = scrollLista;

    _modal.querySelector('.venue-picker-close').onclick = cerrar;
    _modal.querySelector('#inv-imprimir').onclick = imprimir;

    var buscar = _modal.querySelector('#inv-buscar');
    if (buscar) {
      buscar.oninput = function () {
        var pos = buscar.selectionStart;
        _filtro = buscar.value;
        pintar();
        var b2 = _modal.querySelector('#inv-buscar');
        if (b2) { b2.focus(); try { b2.setSelectionRange(pos, pos); } catch (e) { /* noop */ } }
      };
    }

    if (!editar) return;

    var btnG = _modal.querySelector('[data-guardar]');
    if (btnG) btnG.onclick = function () { if (PE() && PE().guardarAhora) PE().guardarAhora(); };

    // Alta rápida arriba
    var btnNuevo = _modal.querySelector('#inv-nuevo-btn');
    var inpNom = _modal.querySelector('#inv-nuevo-nombre');
    var inpPas = _modal.querySelector('#inv-nuevo-pases');
    var selMesa = _modal.querySelector('#inv-nuevo-mesa');
    var agregarRapido = function () {
      var m = mesas.find(function (x) { return x.id === (selMesa && selMesa.value); }) || mesas[0];
      if (!m) return;
      var nombre = inpNom ? inpNom.value.trim() : '';
      if (!nombre) { toast('Escribe el nombre del invitado o familia.', 'warning'); if (inpNom) inpNom.focus(); return; }
      var pases = parseInt(inpPas && inpPas.value, 10);
      if (isNaN(pases) || pases < 1) pases = 1;
      invitadosDe(m).push({ nombre: nombre, pases: pases });
      sincronizarMesa(m);
      sincronizarYGuardar();
      var mesaId = m.id;
      pintar();
      var s2 = _modal.querySelector('#inv-nuevo-mesa'), n2 = _modal.querySelector('#inv-nuevo-nombre');
      if (s2) s2.value = mesaId;
      if (n2) n2.focus();
    };
    if (btnNuevo) btnNuevo.onclick = agregarRapido;
    if (inpNom) inpNom.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); agregarRapido(); } };

    // Botón "+ Agregar" dentro de cada mesa
    Array.prototype.forEach.call(_modal.querySelectorAll('[data-add-mesa]'), function (btn) {
      btn.onclick = function () {
        var id = btn.getAttribute('data-add-mesa');
        var m = mesas.find(function (x) { return x.id === id; });
        if (!m) return;
        var inv = invitadosDe(m);
        inv.push({ nombre: '', pases: 1 });
        sincronizarMesa(m);
        sincronizarYGuardar();
        pintar('.inv-fila[data-mesa="' + id + '"][data-idx="' + (inv.length - 1) + '"] [data-k="nombre"]');
      };
    });

    // Edición por fila (nombre, pases, mover de mesa, quitar)
    Array.prototype.forEach.call(_modal.querySelectorAll('.inv-fila'), function (fila) {
      var id = fila.getAttribute('data-mesa');
      var idx = parseInt(fila.getAttribute('data-idx'), 10);
      var m = mesas.find(function (x) { return x.id === id; });
      if (!m) return;
      var inv = invitadosDe(m), g = inv[idx];
      if (!g) return;

      var nomEl = fila.querySelector('[data-k="nombre"]');
      if (nomEl) {
        nomEl.oninput = nomEl.onchange = function () {
          g.nombre = nomEl.value;
          sincronizarYGuardar();
        };
      }
      var pasEl = fila.querySelector('[data-k="pases"]');
      if (pasEl) {
        pasEl.onchange = function () {
          var v = parseInt(pasEl.value, 10);
          if (isNaN(v) || v < 1) v = 1;
          pasEl.value = v;
          g.pases = v;
          sincronizarMesa(m);
          sincronizarYGuardar();
          pintar();
        };
      }
      var movEl = fila.querySelector('[data-mover]');
      if (movEl) {
        movEl.onchange = function () {
          var dest = mesas.find(function (x) { return x.id === movEl.value; });
          if (!dest || dest === m) return;
          inv.splice(idx, 1);
          invitadosDe(dest).push(g);
          sincronizarMesa(m);
          sincronizarMesa(dest);
          sincronizarYGuardar();
          toast((g.nombre || 'Invitado') + ' movido a ' + nombreMesa(dest) + '.', 'success');
          pintar();
        };
      }
      var delEl = fila.querySelector('.inv-quitar');
      if (delEl) {
        delEl.onclick = function () {
          if (g.nombre && !confirm('¿Quitar a ' + g.nombre + ' de ' + nombreMesa(m) + '?')) return;
          inv.splice(idx, 1);
          sincronizarMesa(m);
          sincronizarYGuardar();
          pintar();
        };
      }
    });

    if (enfocarSel) {
      var target = _modal.querySelector(enfocarSel);
      if (target) { target.focus(); target.scrollIntoView({ block: 'center' }); }
    }
  }

  // ── Lista impresa ──────────────────────────────────────────
  function imprimir() {
    var ev = evento(), mesas = mesasBanquete().filter(function (m) { return invitadosDe(m).length > 0; });
    if (!mesas.length) { toast('Todavía no hay invitados registrados en las mesas.', 'warning'); return; }
    var w = window.open('', '_blank');
    if (!w) { toast('El navegador bloqueó la ventana emergente. Permite las ventanas emergentes en este sitio.', 'error'); return; }
    var b = ev.data.brief || {};
    var fecha = b.fecha_evento ? new Date(b.fecha_evento + 'T12:00:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
    var logo = new URL('assets/logo-primavera.png', location.href).href;
    var total = mesas.reduce(function (s, m) { return s + pasesDe(m); }, 0);
    var bloques = mesas.map(function (m) {
      var inv = invitadosDe(m), sum = pasesDe(m);
      return '<div class="mesa"><h3>' + esc(nombreMesa(m)) + ' <span>' + sum + (sum === 1 ? ' persona' : ' personas') + '</span></h3>' +
        '<ul>' + inv.map(function (g) {
          return '<li><span>' + esc(g.nombre) + '</span><b>' + (parseInt(g.pases, 10) || 1) + '</b></li>';
        }).join('') + '</ul></div>';
    }).join('');
    var html = '<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>Invitados · ' + esc(ev.nombre) + '</title>' +
      '<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600&family=Poppins:wght@400;500;600&display=swap" rel="stylesheet">' +
      '<style>:root{--pink:#F65C7A;--gold:#C9A96E;--ink:#1F1F1F;--gray:#6D6D6D;--line:#E2D9D0}' +
      '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      'html,body{background:#fff}body{font-family:Poppins,sans-serif;color:var(--ink);font-size:10.5px;margin:18px auto;max-width:820px;padding:0 14px}' +
      'h1{font-family:"Playfair Display",serif;margin:0;font-size:17px}' +
      '.toolbar{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;color:var(--gray)}.toolbar button{background:var(--pink);color:#fff;border:0;border-radius:6px;padding:8px 14px;cursor:pointer}' +
      '.head{display:flex;align-items:center;gap:12px;padding-bottom:8px;border-bottom:2px solid var(--gold)}.head img{width:44px;height:44px;border-radius:50%;object-fit:cover}' +
      '.marca{font-family:"Playfair Display",serif;font-size:15px;color:var(--pink)}.sub{font-size:8px;letter-spacing:.2em;text-transform:uppercase;color:var(--gold)}' +
      '.titulo{margin-left:auto;text-align:right}.titulo div{color:var(--gray)}' +
      '.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-top:12px}' +
      '.mesa{border:1px solid var(--line);border-top:3px solid var(--pink);border-radius:8px;padding:8px 10px;break-inside:avoid}' +
      '.mesa h3{margin:0 0 6px;font-size:12px;display:flex;justify-content:space-between;color:var(--ink)}.mesa h3 span{color:var(--pink);font-weight:600}' +
      '.mesa ul{list-style:none;margin:0;padding:0}.mesa li{display:flex;justify-content:space-between;padding:2px 0;border-bottom:1px dashed #eee}.mesa li:last-child{border:0}' +
      '.footer{margin-top:14px;padding-top:6px;border-top:1px solid var(--gold);font-size:8px;color:var(--gray);text-align:center}' +
      '@media print{.toolbar{display:none}body{margin:0;max-width:none}@page{size:letter;margin:1.2cm}}</style></head><body>' +
      '<div class="toolbar"><span>Vista previa · Lista de invitados por mesa</span><button onclick="window.print()">Imprimir / Guardar PDF</button></div>' +
      '<header class="head"><img src="' + esc(logo) + '" alt="Primavera Events Group"><div><div class="marca">Primavera Events Group®</div><div class="sub">Invitados por mesa</div></div>' +
        '<div class="titulo"><h1>' + esc(ev.nombre) + '</h1><div>' + (fecha ? esc(fecha) + ' · ' : '') + total + ' personas en ' + mesas.length + ' mesas</div></div></header>' +
      '<div class="grid">' + bloques + '</div>' +
      '<footer class="footer">Primavera Events Group® · Número = lugares asignados (invitado + acompañantes)</footer></body></html>';
    w.document.open();
    w.document.write(html);
    w.document.close();
  }

  document.addEventListener('DOMContentLoaded', function () {
    var btn = document.getElementById('btn-invitados');
    if (btn) btn.onclick = abrir;
  });

  window.PEGInvitados = { abrir: abrir, imprimir: imprimir, tieneInvitados: tieneInvitados };
})();

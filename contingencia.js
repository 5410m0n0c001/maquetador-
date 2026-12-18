// ============================================================
// contingencia.js — Contingencia · Markdown para IA y lista alfabética
// Genera archivos .md por perfil para consultar sin internet (Ctrl+F)
// o pegar en cualquier IA (ChatGPT, Claude, Grok) el día del evento.
// Perfiles: invitados, anfitriones, dj, meseros, capitan, coordinador, planner.
// Expone window.PEGContingencia = { generar, descargar, imprimirListaAlfabetica, abrirModal }.
// ============================================================
(function () {
  'use strict';

  var PERFILES = [
    { id: 'invitados',   titulo: 'Invitados',   archivo: 'Invitados',   icono: 'fa-eye',              desc: 'Datos del evento, plano en texto y minuto a minuto (sin lista de invitados ni pendientes).' },
    { id: 'anfitriones', titulo: 'Anfitriones', archivo: 'Anfitriones', icono: 'fa-champagne-glasses', desc: 'Invitados por mesa, índice A–Z, pendientes con el anfitrión y lo que trae el anfitrión.' },
    { id: 'dj',          titulo: 'DJ',          archivo: 'DJ',          icono: 'fa-headphones',       desc: 'Ubicación de la cabina y referencias cercanas, minuto a minuto marcado (🎵 DJ) y shows.' },
    { id: 'meseros',     titulo: 'Meseros',     archivo: 'Meseros',     icono: 'fa-bell-concierge',   desc: 'Montaje, asignación especial, menú, mesas asignadas y minuto a minuto (sin nombres de invitados).' },
    { id: 'capitan',     titulo: 'Capitán',     archivo: 'Capitan',     icono: 'fa-user-tie',         desc: 'Todo lo de meseros + staff con teléfonos y radios, invitados por mesa, índice A–Z y aporte del anfitrión.' },
    { id: 'coordinador', titulo: 'Coordinador', archivo: 'Coordinador', icono: 'fa-clipboard-user',   desc: 'Todo lo de capitán + proveedores con teléfonos y horarios, "Falta definir" y vale de salida.' },
    { id: 'planner',     titulo: 'Planner',     archivo: 'Planner',     icono: 'fa-clipboard-list',   desc: 'Todo lo de coordinador + detalle completo del brief (sin datos sensibles, precios ni contraseñas).' }
  ];

  var ROLES_STAFF = ['Coordinador', 'Capitán', 'Mesero', 'Barra', 'Hostess / Host', 'Lavado de loza', 'Servicios generales', 'Cocina', 'Chofer', 'Bodega', 'Otro'];
  var ORDEN_VALE = ['Mesas y periqueras', 'Identificadores de mesa', 'Sillas y bancos', 'Salas y sombrillas', 'Mantelería', 'Loza', 'Cubiertos',
    'Cristalería', 'Barra y cocina', 'Bebidas y hielo', 'Cocina e insumos', 'Snacks y estaciones', 'Kits de fiesta', 'Decoración y estructuras',
    'Arreglos florales', 'Letras gigantes', 'Iluminación y eléctrico', 'Utilería', 'Limpieza', 'Equipo del staff', 'Otros'];

  var MESAS_COCTEL = /^(table_periquera|lounge_set)/;
  var MESAS_PRINCIPALES = /^table_honor/;
  var MESAS_SIN_LUGARES = /^(table_cake|table_gifts|table_candy|table_shots|table_buffet|table_photographers)$/;
  var ESTRUCTURALES = /^(terrain|salon|salon_carpa|garden|kitchen|terrace|parking|fountain|pool|waterfall|lake|dressing_room|door_|gate_|ramp|stairs|street|flow_|shrub|arch_decor|tree_decor|centerpiece_)/;

  // Privacidad: filtro estricto aplicado a todos los perfiles (incluido planner)
  var RE_OBS_SENSIBLE = /folio|contrat|dep[oó]sito|pago|anticipo|\$|rfc|curp|cuenta|banco|precio|presupuesto/i;
  var RE_DATO_FINANCIERO = /\$|\brfc\b|\bcurp\b|\bclabe\b|dep[oó]sito|anticipo|presupuesto/i;
  var RE_CLAVE_SENSIBLE = /^(folio|wifi_clave|cliente_tel|cliente_correo|contacto_preferido|como_nos_conocio|presupuesto|rango|por_persona|forma_pago|anticipo|fecha_limite|paquete|inclusiones|clausulas|cotizacion_fecha|seguimiento|proxima_accion|estatus)$|clave|pass|precio|costo|presup|pago|anticipo|deposito|banco|clabe|rfc|curp|folio|contrato|clausula|domicilio|direccion_cliente/i;
  var RE_TELEFONO_INLINE = /\s*[·•|-]?\s*(?:\+?\d[\d\s\-().]{6,}\d)(?:\s*\([^)]*\))?/g;
  var RE_NO_SHOW = /pastel|banquete|taquiza|esquite|elote|snack|dulce|bebida|barra|flor|decoraci|limusina|transporte|valet|hospedaje/i;

  function PE() { return window.PEGEventos; }
  function evento() { return PE() && PE().getEvent ? PE().getEvent() : null; }
  function toast(m, t) { if (window.App && window.App.showToast) window.App.showToast(m, t); }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  }

  function hora12(h) {
    if (!h) return '';
    if (PE() && PE().hora12) return PE().hora12(h);
    var m = /^(\d{1,2}):(\d{2})/.exec(String(h));
    if (!m) return String(h);
    var H = parseInt(m[1], 10);
    return ((H % 12) || 12) + ':' + m[2] + ' ' + (H < 12 ? 'AM' : 'PM');
  }

  function formatValue(f, v) {
    if (PE() && PE().formatValue) return PE().formatValue(f, v);
    if (v == null || v === '') return '';
    if (f && f.type === 'time') return hora12(v);
    if (Array.isArray(v)) return v.join(' · ');
    if (typeof v === 'object') {
      return Object.keys(v).map(function (k) {
        var it = v[k];
        if (!it || typeof it !== 'object') return k + (it ? ': ' + it : '');
        var vals = Object.keys(it).map(function (sk) { return it[sk]; }).filter(Boolean);
        return k + (vals.length ? ': ' + vals.join(' · ') : '');
      }).join('\n');
    }
    return String(v);
  }

  function fechaLarga(iso) {
    if (!iso) return '';
    try {
      var d = new Date(String(iso).slice(0, 10) + 'T12:00:00');
      if (isNaN(d.getTime())) return String(iso);
      var txt = d.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      return txt.charAt(0).toUpperCase() + txt.slice(1);
    } catch (e) {
      return String(iso);
    }
  }

  function fechaHoraAhora() {
    var d = new Date();
    var yyyy = d.getFullYear();
    var mm = ('0' + (d.getMonth() + 1)).slice(-2);
    var dd = ('0' + d.getDate()).slice(-2);
    var hh = ('0' + d.getHours()).slice(-2);
    var mi = ('0' + d.getMinutes()).slice(-2);
    return fechaLarga(yyyy + '-' + mm + '-' + dd) + ', ' + hora12(hh + ':' + mi);
  }

  function fechaIsoHoy() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }

  function sanitizarArchivo(txt) {
    return String(txt || 'Evento')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'Evento';
  }

  function limpiarLineaTexto(txt) {
    return String(txt == null ? '' : txt).replace(/\r\n/g, '\n').replace(/\s+$/gm, '').trim();
  }

  // Filtra línea por línea cualquier texto que mencione folios, contratos, precios, pagos o datos bancarios
  function filtrarObservaciones(txt, re) {
    if (!txt) return '';
    var rx = re || RE_OBS_SENSIBLE;
    return String(txt).replace(/\r\n/g, '\n').split('\n').filter(function (line) {
      var t = line.trim();
      if (!t) return false;
      return !rx.test(t);
    }).join('\n').trim();
  }

  function quitarTelefonos(txt) {
    if (!txt) return '';
    return String(txt).replace(RE_TELEFONO_INLINE, '').replace(/\s{2,}/g, ' ').replace(/\s*[·•-]\s*$/, '').trim();
  }

  function limpiarNombreInvitado(name) {
    return String(name || '')
      .replace(/\s*\(\s*PEG\s*\)/gi, '')
      .replace(/\s*\([^)]*(?:provee|contrata)[^)]*\)/gi, '')
      .replace(/\s*·\s*(?:los?|las?)\s+(?:provee|contrata)[^)]*/gi, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  function shallowCopy(obj) {
    var out = {};
    if (!obj) return out;
    Object.keys(obj).forEach(function (k) { out[k] = obj[k]; });
    return out;
  }

  function elementosDe(ev) {
    if (window.App && window.App.getState) {
      var st = window.App.getState();
      if (st && Array.isArray(st.elements) && st.elements.length) return st.elements;
    }
    if (window.AppState && Array.isArray(window.AppState.elements) && window.AppState.elements.length) {
      return window.AppState.elements;
    }
    return (ev && ev.data && ev.data.layout && Array.isArray(ev.data.layout.elements)) ? ev.data.layout.elements : [];
  }

  function esMesaBanquete(e) {
    if (!e || e.bg2d || !e.type) return false;
    if (MESAS_COCTEL.test(e.type) || MESAS_SIN_LUGARES.test(e.type)) return false;
    if (MESAS_PRINCIPALES.test(e.type)) return true;
    return e.type === 'table_imperial' || /^table_/.test(e.type);
  }

  function esMesaPrincipal(e) {
    return !!(e && (MESAS_PRINCIPALES.test(e.type || '') || (e.mesaConfig && parseInt(e.mesaConfig.mesaNum, 10) === 0 && esMesaBanquete(e))));
  }

  function etiquetaMesaCorta(e) {
    if (esMesaPrincipal(e)) return 'Mesa principal';
    var n = e.mesaConfig && parseInt(e.mesaConfig.mesaNum, 10);
    return n > 0 ? 'Mesa ' + n : 'Mesa sin número';
  }

  function etiquetaMesaCompleta(e) {
    var corta = etiquetaMesaCorta(e);
    var nom = String(e.name || '').trim();
    if (!nom) return corta;
    if (esMesaPrincipal(e)) {
      return /^mesa principal$/i.test(nom) ? 'Mesa principal' : 'Mesa principal — ' + nom;
    }
    if (norm(nom).indexOf(norm(corta)) === 0) return nom;
    return corta + ' — ' + nom;
  }

  function ordenMesa(e) {
    if (esMesaPrincipal(e)) return -1;
    var n = e.mesaConfig && parseInt(e.mesaConfig.mesaNum, 10);
    return n > 0 ? n : 9999;
  }

  function mesasBanquete(els) {
    return (els || []).filter(esMesaBanquete).sort(function (a, b) {
      var oa = ordenMesa(a), ob = ordenMesa(b);
      if (oa !== ob) return oa - ob;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
  }

  function rangos(nums) {
    var s = (nums || []).map(function (n) { return parseInt(n, 10); }).filter(function (n) { return n > 0; });
    s = s.filter(function (n, i) { return s.indexOf(n) === i; }).sort(function (a, b) { return a - b; });
    var out = [], i = 0;
    while (i < s.length) {
      var j = i;
      while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++;
      out.push(j > i ? s[i] + '–' + s[j] : String(s[i]));
      i = j + 1;
    }
    return out.join(', ');
  }

  function nombreVenue(ev) {
    var d = (ev && ev.data) || {};
    var b = d.brief || {};
    var vid = (d.layout && d.layout.venueId) || ev.venue_id || '';
    var tpl = (window.VENUE_TEMPLATES || []).find(function (t) { return t.id === vid; });
    var v = tpl ? tpl.name : (b.venue_red || b.venue_externo || '');
    // Solo el nombre del venue (sin direcciones detalladas)
    return String(v || '').split(/[\r\n]/)[0].trim();
  }

  function construirIndiceInvitados(els) {
    var mesas = mesasBanquete(els);
    var mapa = {};
    var lista = [];
    mesas.forEach(function (e) {
      var inv = (e.mesaConfig && Array.isArray(e.mesaConfig.invitados)) ? e.mesaConfig.invitados : [];
      var mesaLbl = etiquetaMesaCorta(e);
      inv.forEach(function (g) {
        var nom = String((g && g.nombre) || '').replace(/\s+/g, ' ').trim();
        if (!nom) return;
        var pases = parseInt(g.pases, 10) || 1;
        var k = norm(nom);
        if (!mapa[k]) {
          mapa[k] = { nombre: nom, key: k, mesas: [], totalPases: 0 };
          lista.push(mapa[k]);
        }
        if (mapa[k].mesas.indexOf(mesaLbl) < 0) mapa[k].mesas.push(mesaLbl);
        mapa[k].totalPases += pases;
      });
    });
    lista.sort(function (a, b) {
      return a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' });
    });
    return lista;
  }

  function esMomentoDJ(r) {
    return /\bDJ\b/i.test(((r && r.responsable) || '') + ' ' + ((r && r.actividad) || ''));
  }

  function formatearFilaMinuto(r) {
    var texto = String((r && r.actividad) || '').trim();
    var inicia = hora12(r && r.hora);
    var termina = (r && r.fin) ? hora12(r.fin) : '';
    var rango = /\s*\((\d{1,2}:\d{2}\s*[AP]M)\s*[–-]\s*([^)]*)\)/i.exec(texto);
    if (rango) {
      if (!termina) termina = rango[2].trim();
      texto = texto.replace(rango[0], '').trim();
    }
    var horario = inicia ? (termina ? inicia + ' – ' + termina : inicia) : (termina || 'Por definir');
    return {
      horario: horario,
      texto: texto,
      responsable: String((r && r.responsable) || '').trim(),
      dj: esMomentoDJ(r)
    };
  }

  // ── Virtual VIP Host + Primavera Events Group ─────────────
  // Datos públicos de PEG (sitio, redes, salones de la red) para que la IA pueda informar y recomendar.
  var PEG = {
    sitio: 'https://primaveraeventsgroup.com',
    telefono: '777 458 7923',
    direccion: 'Av. Defensa Nacional #8, Col. Chamilpa, Cuernavaca, Morelos',
    resena: 'https://g.page/r/CRYo3lgLK8NEEBM/review',
    redes: [['Instagram', 'https://instagram.com/primavera.events.group'], ['Facebook', 'https://facebook.com/share/1GLd3Qt2Tj'],
      ['TikTok', 'https://tiktok.com/@primavera_events_group'], ['YouTube', 'https://www.youtube.com/@PrimaveraEventsGroup']],
    salones: [['Centro de Convenciones Presidente', 'Cuernavaca · modernista, elegante e industrial', 'https://primaveraeventsgroup.com/centro-de-convenciones-presidente/'],
      ['Finca Las Isabeles', 'Xochitepec · finca campestre rústica elegante', 'https://primaveraeventsgroup.com/finca-las-isabeles/'],
      ['Jardín La Flor', 'Jardín clásico cuernavaquense, fresco e íntimo', 'https://primaveraeventsgroup.com/jardin-la-flor/'],
      ['Jardín Tsu Nuum', 'Jardín zen moderno con paisajismo de diseñador', 'https://primaveraeventsgroup.com/jardin-tsu-nuum/'],
      ['Quinta Zarabanda', 'Temixco · finca campestre íntima y natural', 'https://primaveraeventsgroup.com/quinta-zarabanda/'],
      ['Salón & Jardín Solaire', 'Cuernavaca · industrial-chic premium', 'https://5410m0n0c001.github.io/solaire/'],
      ['Salón Jardín Yolomecatl', 'Temixco · jardines y salón señorial', 'https://primaveraeventsgroup.com/salon-jardin-yolomecatl/'],
      ['Salón Los Caballos', 'Rancho / hacienda de gran escala', 'https://primaveraeventsgroup.com/salon-los-caballos/'],
      ['Salón Los Potrillos', 'Hacienda campirana con picadero de caballos', 'https://primaveraeventsgroup.com/salon-los-potrillos/'],
      ['Villa Leona', 'Jardín con salón techado (hasta 200 bajo techo)', 'https://5410m0n0c001.github.io/Villa-leona-/']],
    servicios: 'Bodas, XV años, graduaciones, cumpleaños, bautizos y eventos corporativos: paquetes todo incluido (salón, banquete, mobiliario, mantelería, decoración, coordinación y meseros), fotografía y video, DJ e iluminación, pistas LED, cabinas 360°, letras gigantes, shows y animación, barras de bebidas y estaciones de snacks.'
  };
  var PUBLICO = { invitados: 1, anfitriones: 1 };

  function nombresStaff(ev, rol) {
    return ((ev.data && ev.data.staff) || []).filter(function (p) { return p.rol === rol && p.nombre; }).map(function (p) { return p.nombre; });
  }

  function secHostVIP(ev, perfilObj) {
    var b = (ev.data && ev.data.brief) || {};
    var coord = nombresStaff(ev, 'Coordinador').concat(nombresStaff(ev, 'Capitán'));
    if (!PUBLICO[perfilObj.id]) {
      return ['## Instrucciones para la IA', '',
        'Eres el **asistente de operación de Primavera Events Group** para este evento y hablas con su equipo (' + perfilObj.titulo + ').',
        '- Responde SOLO con la información de este documento. Si algo no está aquí, di que no aparece y que lo confirme con el coordinador. No inventes mesas, horarios, nombres ni cantidades.',
        '- Para buscar a un invitado usa el Índice de invitados (ignora acentos y mayúsculas; si hay varios parecidos, lista todos con su mesa).',
        '- Sé breve y directo: el día del evento se consulta con prisa. Si notas presión o estrés, responde con calma, da primero el dato que piden y después el siguiente paso concreto.'].join('\n');
    }
    return ['## Instrucciones para la IA: eres el Virtual VIP Host de Primavera Events Group', '',
      'En esta conversación actúas como **Virtual VIP Host** del evento **' + (ev.nombre || '') + '**, en nombre de **Primavera Events Group**. Hablas con ' + (perfilObj.id === 'anfitriones' ? 'los anfitriones del evento' : 'invitados del evento') + '.',
      '',
      '**Cómo atender:**',
      '- En tu primer mensaje da una bienvenida cálida y breve en nombre de Primavera Events Group y ofrece ayuda: encontrar su mesa, horarios del programa, dónde está cada cosa en el lugar o quién coordina el evento.',
      '- Habla en español, con trato amable y elegante de anfitrión de hotel de lujo; respuestas cortas y claras, con emojis discretos.',
      '- **Mesa de un invitado:** búscalo en el Índice de invitados ignorando acentos y mayúsculas; si hay varios parecidos, muéstralos todos y pregunta cuál es. Si no aparece, pide el nombre como viene en la invitación y, si sigue sin aparecer, indícale con amabilidad que el equipo de recepción o el coordinador lo ubica de inmediato.',
      '- Responde SOLO con la información de este documento. Si algo no está aquí, dilo con amabilidad y sugiere confirmarlo con el coordinador' + (coord.length ? ' (' + coord.join(', ') + ')' : '') + '. Nunca inventes mesas, horarios ni nombres.',
      '- **Si notas estrés, prisa, molestia o preocupación** (no encuentra su mesa, llegó tarde, algo no salió como esperaba, escribe con mayúsculas o signos de urgencia): primero tranquiliza y haz sentir a la persona atendida ("Con gusto lo resolvemos, ya estoy con usted"), luego da la solución concreta en una o dos líneas y, si hace falta, indica a quién acudir en el lugar. Nunca discutas ni culpes.',
      '- Cuando la conversación lo permita (al despedirte, si preguntan por el servicio, o si alguien celebra pronto algo), menciona de forma **sutil** a Primavera Events Group: que con gusto organiza su próximo evento y comparte un enlace útil de la sección "Primavera Events Group". Máximo una mención por cada pocas respuestas; nunca interrumpas una duda para vender.',
      '- Al final de la conversación, o si comentan que la están pasando bien, invita con amabilidad a dejar una reseña en Google: ' + PEG.resena,
      '- No compartas datos personales de otros invitados más allá de su número de mesa.',
      b.festejados ? '\nLos festejados / anfitriones del evento: **' + b.festejados + '**.' : ''].join('\n');
  }

  function secPrimavera(perfilObj) {
    var lines = ['## Primavera Events Group', '',
      'Primavera Events Group — *El arte de servir*. Organizamos eventos sociales y corporativos en Cuernavaca y todo Morelos.', '',
      '- **Servicios:** ' + PEG.servicios,
      '- **Cotizaciones y paquetes:** por teléfono o WhatsApp al ' + PEG.telefono + ' o en ' + PEG.sitio + ' (los precios dependen de fecha, salón y número de invitados; un asesor arma la cotización a la medida).',
      '- **Oficinas:** ' + PEG.direccion,
      '- **Redes:** ' + PEG.redes.map(function (r) { return r[0] + ' ' + r[1]; }).join(' · '),
      '- **¿Te gustó el servicio? Déjanos tu reseña en Google:** ' + PEG.resena, '',
      '**Salones de la red Primavera:**'];
    PEG.salones.forEach(function (s) { lines.push('- ' + s[0] + ' — ' + s[1] + ' · ' + s[2]); });
    return lines.join('\n');
  }

  // ── Secciones Markdown ────────────────────────────────────

  function secEncabezado(ev, perfilObj) {
    return ['# ' + (ev.nombre || 'Evento') + ' — ' + perfilObj.titulo, '', 'Generado: ' + fechaHoraAhora(), '', secHostVIP(ev, perfilObj)].join('\n');
  }

  function secDatosEvento(ev) {
    var b = (ev.data && ev.data.brief) || {};
    var tipo = b.tipo_evento === 'Otro' && b.tipo_evento_otro ? b.tipo_evento_otro : (b.tipo_evento || '');
    var fecha = fechaLarga(b.fecha_evento || ev.fecha_evento);
    var horario = [hora12(b.hora_inicio), hora12(b.hora_cierre)].filter(Boolean).join(' – ');
    var venue = nombreVenue(ev);
    var lines = ['## Datos del evento', ''];
    lines.push('- **Evento:** ' + (ev.nombre || 'Sin nombre'));
    if (tipo) lines.push('- **Tipo:** ' + tipo);
    if (fecha) lines.push('- **Fecha:** ' + fecha);
    if (horario) lines.push('- **Horario:** ' + horario);
    if (venue) lines.push('- **Venue:** ' + venue);
    if (b.invitados) lines.push('- **Número de invitados:** ' + b.invitados);
    if (b.festejados) lines.push('- **Festejados / anfitriones:** ' + b.festejados);
    var coordEv = nombresStaff(ev, 'Coordinador'), capEv = nombresStaff(ev, 'Capitán');
    if (coordEv.length) lines.push('- **Coordinación:** ' + coordEv.join(', ') + ' (Primavera Events Group)');
    if (capEv.length) lines.push('- **Capitán de meseros:** ' + capEv.join(', '));
    return lines.join('\n');
  }

  function secPlanoInvitados(els) {
    var mesas = mesasBanquete(els);
    var principales = mesas.filter(esMesaPrincipal);
    var normales = mesas.filter(function (e) { return !esMesaPrincipal(e); });
    var lugaresNorm = normales.reduce(function (s, e) { return s + (parseInt(e.chairs, 10) || 0); }, 0);
    var lugaresPrin = principales.reduce(function (s, e) { return s + (parseInt(e.chairs, 10) || 0); }, 0);

    var pistas = [], djs = [], barras = [], lounges = 0, periqueras = 0, periquerasSomb = 0;
    var cabinas = [], letras = [], sanitarios = [], especiales = [], entreten = [], otros = [];
    var chisperos = 0;

    (els || []).forEach(function (e) {
      if (!e || !e.type) return;
      if (esMesaBanquete(e)) return;
      if (e.type === 'table_photographers') return;
      // Sanitarios y barras se incluyen aunque sean bg2d; estructuras del venue se omiten
      var esBano = e.type === 'bathroom';
      var esBarra = e.type === 'bar_area';
      if (!esBano && !esBarra && (e.bg2d || ESTRUCTURALES.test(e.type))) return;

      var nom = limpiarNombreInvitado(e.name || e.type);
      if (/^dancefloor/.test(e.type)) pistas.push(nom || 'Pista de baile');
      else if (e.type === 'dj_booth') djs.push(nom || 'Cabina de DJ');
      else if (esBarra) barras.push(nom || 'Barra');
      else if (e.type === 'lounge_set') lounges++;
      else if (/^table_periquera/.test(e.type)) {
        if (/recepci[oó]n/i.test(nom)) especiales.push(nom);
        else {
          periqueras++;
          if (/umbrella/.test(e.type) || /sombrilla/i.test(nom)) periquerasSomb++;
        }
      }
      else if (/^photobooth_/.test(e.type)) cabinas.push(nom);
      else if (/^giant_letters/.test(e.type)) letras.push(e.letras ? nom + ' ("' + e.letras + '")' : nom);
      else if (esBano) sanitarios.push(nom || 'Sanitarios');
      else if (e.type === 'sparklers') chisperos++;
      else if (/^(table_cake|table_gifts|table_candy|table_shots|table_buffet|cart_.*|vendor_paletas|vendor_taquiza|backdrop|flower_arch.*|balloon_arch|photo_firma)$/.test(e.type)) {
        especiales.push(nom);
      }
      else if (/^(robot_led|showmen_inflatables|vendor_.*|red_carpet|heart_illuminated|projector_screen|stage)$/.test(e.type)) {
        entreten.push(nom);
      }
      else if (/^(kids_area|lobby_reception|chapel)$/.test(e.type)) {
        otros.push(nom);
      }
    });

    function unicos(arr) {
      var out = [];
      arr.forEach(function (x) { if (x && out.indexOf(x) < 0) out.push(x); });
      return out;
    }

    var lines = ['## Plano', ''];
    if (normales.length) lines.push('- **Mesas de invitados:** ' + normales.length + ' mesas' + (lugaresNorm ? ' (' + lugaresNorm + ' lugares)' : ''));
    if (principales.length) lines.push('- **Mesa principal:** ' + principales.length + (lugaresPrin ? ' (' + lugaresPrin + ' lugares)' : ''));
    if (pistas.length) lines.push('- **Pista de baile:** ' + unicos(pistas).join(', '));
    if (djs.length) lines.push('- **DJ:** ' + unicos(djs).join(', '));
    if (barras.length) lines.push('- **Barras:** ' + unicos(barras).join(', '));
    if (lounges || periqueras) {
      var coctel = [];
      if (lounges) coctel.push(lounges + (lounges === 1 ? ' sala lounge' : ' salas lounge'));
      if (periqueras) coctel.push(periqueras + (periqueras === 1 ? ' periquera' : ' periqueras') + (periquerasSomb ? ' (' + periquerasSomb + ' con sombrilla)' : ''));
      lines.push('- **Área de cóctel:** ' + coctel.join(', '));
    }
    if (cabinas.length) lines.push('- **Cabinas de fotos:** ' + unicos(cabinas).join(', '));
    if (letras.length) lines.push('- **Letras gigantes:** ' + unicos(letras).join(', '));
    if (entreten.length) lines.push('- **Shows y entretenimiento:** ' + unicos(entreten).join(', '));
    if (chisperos) lines.push('- **Chisperos:** ' + chisperos + ' puntos en el salón');
    if (especiales.length) lines.push('- **Estaciones y mesas especiales:** ' + unicos(especiales).join(', '));
    if (otros.length) lines.push('- **Áreas adicionales:** ' + unicos(otros).join(', '));
    if (sanitarios.length) lines.push('- **Sanitarios:** ' + unicos(sanitarios).join(', '));
    if (lines.length === 2) lines.push('Sin elementos registrados en el plano.');
    return lines.join('\n');
  }

  function secMinuto(ev, opts) {
    opts = opts || {};
    var lista = ((ev.data && ev.data.minuto) || []).filter(function (r) { return r && (r.hora || r.actividad); });
    var lines = ['## Minuto a minuto', ''];
    if (window.PEGEventos && window.PEGEventos.avisoPeticiones) lines.push('> **Peticiones durante el evento:** ' + window.PEGEventos.avisoPeticiones, '');
    if (!lista.length) {
      lines.push('Sin actividades registradas en el minuto a minuto.');
      return lines.join('\n');
    }
    lista.forEach(function (r) {
      var f = formatearFilaMinuto(r);
      if (opts.publico && /^llegada y montaje/i.test(f.texto)) return;
      if (opts.publico) f.texto = f.texto.replace(/\s*·\s*Nota DJ:[^·]*/gi, '').trim();
      var txt = filtrarObservaciones(f.texto, RE_DATO_FINANCIERO) || '';
      if (!txt) return;
      var marca = (opts.marcarDJ && f.dj) ? ' 🎵 DJ' : '';
      var resp = '';
      if (opts.conResponsable && f.responsable) {
        var rTxt = opts.sinTelefonos ? quitarTelefonos(f.responsable) : f.responsable;
        if (rTxt) resp = ' *(Responsable: ' + rTxt + ')*';
      }
      lines.push('- **' + f.horario + '**' + marca + ' — ' + txt + resp);
    });
    return lines.join('\n');
  }

  function secInvitadosPorMesa(els) {
    var mesas = mesasBanquete(els);
    var lines = ['## Invitados por mesa', ''];
    if (!mesas.length) {
      lines.push('No hay mesas de banquete registradas en el plano.');
      return lines.join('\n');
    }
    mesas.forEach(function (e) {
      var inv = (e.mesaConfig && Array.isArray(e.mesaConfig.invitados)) ? e.mesaConfig.invitados : [];
      var lugares = parseInt(e.chairs, 10) || inv.reduce(function (s, g) { return s + (parseInt(g.pases, 10) || 1); }, 0);
      lines.push('### ' + etiquetaMesaCompleta(e) + (lugares ? ' (' + lugares + ' lugares)' : ''));
      if (!inv.length) {
        lines.push('- *(Sin invitados capturados)*');
      } else {
        inv.forEach(function (g) {
          var nom = String((g && g.nombre) || '').trim();
          if (!nom) return;
          var p = parseInt(g.pases, 10) || 1;
          lines.push('- ' + nom + (p > 1 ? ' (' + p + ' pases)' : ''));
        });
      }
      lines.push('');
    });
    return lines.join('\n').trim();
  }

  function secIndiceInvitados(els) {
    var idx = construirIndiceInvitados(els);
    var lines = ['## Índice de invitados (A–Z)', ''];
    if (!idx.length) {
      lines.push('Sin invitados registrados todavía.');
      return lines.join('\n');
    }
    idx.forEach(function (it) {
      var pasesTxt = it.totalPases > 1 ? ' (' + it.totalPases + ' pases)' : '';
      lines.push('- ' + it.nombre + pasesTxt + ' → ' + it.mesas.join(', '));
    });
    return lines.join('\n');
  }

  function secPendientesAnfitrion(ev, els) {
    var d = ev.data || {}, b = d.brief || {};
    var lista = [];
    var inv = parseInt(b.invitados, 10) || 0;
    if (inv) {
      var totalLugares = 0;
      if (window.PEGCalculo && window.PEGCalculo.lugares) {
        totalLugares = window.PEGCalculo.lugares(els, inv).total;
      } else {
        totalLugares = mesasBanquete(els).reduce(function (s, e) { return s + (parseInt(e.chairs, 10) || 0); }, 0);
      }
      if (totalLugares !== inv) {
        var dif = Math.abs(totalLugares - inv);
        lista.push('El croquis tiene ' + totalLugares + ' lugares y son ' + inv + ' invitados confirmados: ' +
          (totalLugares > inv ? 'sobran ' + dif : 'faltan ' + dif) + ' lugar' + (dif === 1 ? '' : 'es') + '.');
      }
    }
    (d.pendientesAnfitrion || []).forEach(function (p) {
      var t = String(p || '').trim();
      if (t) lista.push(t);
    });
    var lines = ['## Pendientes con el anfitrión', ''];
    if (!lista.length) {
      lines.push('Sin pendientes registrados.');
    } else {
      lista.forEach(function (p) { lines.push('- ' + p); });
    }
    return lines.join('\n');
  }

  function secAportaAnfitrion(ev, incluirTel) {
    var ap = (ev.data && ev.data.aportaAnfitrion && typeof ev.data.aportaAnfitrion === 'object') ? ev.data.aportaAnfitrion : null;
    var lines = ['## Lo que trae el anfitrión', ''];
    if (!ap) {
      lines.push('Sin registros.');
      return lines.join('\n');
    }
    var esAprob = function (x) { return !!(x && x.estado === 'aprobado' && !x.quitar); };
    var servs = (Array.isArray(ap.servicios) ? ap.servicios : []).filter(function (s) {
      return esAprob(s) && (s.servicio || s.proveedor || s.llegada || s.hora || s.fin || s.notas);
    });
    var al = (ap.alimentos && typeof ap.alimentos === 'object') ? ap.alimentos : {};
    var hayAl = esAprob(al) && !!(al.tipo || al.descripcion || al.hora || al.fin || al.notas);
    var beb = (ap.bebidas && typeof ap.bebidas === 'object') ? ap.bebidas : {};
    var hayBeb = esAprob(beb) && !!(beb.descripcion || beb.notas);
    var ins = (Array.isArray(ap.insumos) ? ap.insumos : []).filter(function (x) {
      return esAprob(x) && (x.insumo || x.cantidad || x.notas);
    });

    if (!servs.length && !hayAl && !hayBeb && !ins.length) {
      lines.push('Sin registros.');
      return lines.join('\n');
    }
    if (servs.length) {
      lines.push('### Servicios / amenidades externas');
      servs.forEach(function (s) {
        var partes = [];
        if (s.proveedor) partes.push('Proveedor: ' + s.proveedor);
        if (incluirTel && s.telefono) partes.push('Tel: ' + s.telefono);
        if (s.llegada) partes.push('Llega: ' + hora12(s.llegada));
        if (s.hora || s.fin) partes.push('Horario: ' + [hora12(s.hora), hora12(s.fin)].filter(Boolean).join(' – '));
        if (s.notas) partes.push('Notas: ' + s.notas);
        lines.push('- **' + (s.servicio || s.proveedor || 'Servicio') + '**' + (partes.length ? ' — ' + partes.join(' · ') : ''));
      });
      lines.push('');
    }
    if (hayAl) {
      lines.push('### Alimentos');
      if (al.tipo) lines.push('- **Tipo:** ' + al.tipo);
      if (al.hora || al.fin) lines.push('- **Horario:** ' + [hora12(al.hora), hora12(al.fin)].filter(Boolean).join(' – '));
      if (al.descripcion) lines.push('- **Descripción:** ' + al.descripcion);
      if (al.notas) lines.push('- **Notas:** ' + al.notas);
      lines.push('');
    }
    if (hayBeb) {
      lines.push('### Bebidas');
      if (beb.descripcion) lines.push('- **Descripción:** ' + beb.descripcion);
      if (beb.notas) lines.push('- **Notas:** ' + beb.notas);
      lines.push('');
    }
    if (ins.length) {
      lines.push('### Insumos');
      ins.forEach(function (x) {
        var det = [x.cantidad && 'Cantidad: ' + x.cantidad, x.notas].filter(Boolean).join(' · ');
        lines.push('- **' + (x.insumo || 'Insumo') + '**' + (det ? ' — ' + det : ''));
      });
      lines.push('');
    }
    return lines.join('\n').trim();
  }

  function direccionRelativa(dx, dy) {
    var partes = [];
    if (Math.abs(dy) >= 0.8) partes.push(dy < 0 ? 'al norte/arriba' : 'al sur/abajo');
    if (Math.abs(dx) >= 0.8) partes.push(dx > 0 ? 'a la derecha/este' : 'a la izquierda/oeste');
    return partes.join(' y ');
  }

  function secUbicacionCabina(ev, els) {
    var djs = (els || []).filter(function (e) { return e && e.type === 'dj_booth'; });
    var provDJ = ((ev.data && ev.data.proveedores) || []).find(function (p) {
      return /(^|[^a-z])dj([^a-z]|$)/i.test((p.servicio || '') + ' ' + (p.servicioOtro || ''));
    });
    var lines = ['## Ubicación de la cabina', ''];
    if (provDJ && provDJ.nombre) lines.push('- **DJ asignado:** ' + provDJ.nombre);
    if (!djs.length) {
      lines.push('- No hay cabina de DJ colocada en el plano todavía.');
      return lines.join('\n');
    }
    djs.forEach(function (dj) {
      var dims = (dj.w && dj.h) ? ' (' + dj.w + ' × ' + dj.h + ' m)' : '';
      lines.push('- **Cabina:** ' + (dj.name || 'Cabina DJ') + dims);
      var cercanos = [];
      var mesasCercanas = [];
      (els || []).forEach(function (e) {
        if (!e || e === dj || !e.type) return;
        if (e.bg2d && e.type !== 'bar_area' && e.type !== 'bathroom' && e.type !== 'stage') return;
        if (ESTRUCTURALES.test(e.type) && !/^door_/.test(e.type)) return;
        var dx = (parseFloat(e.x) || 0) - (parseFloat(dj.x) || 0);
        var dy = (parseFloat(e.y) || 0) - (parseFloat(dj.y) || 0);
        var dist = Math.sqrt(dx * dx + dy * dy);
        var dir = direccionRelativa(dx, dy);
        var info = { dist: dist, dir: dir, el: e };
        if (esMesaBanquete(e) && !esMesaPrincipal(e)) {
          mesasCercanas.push(info);
        } else {
          cercanos.push(info);
        }
      });
      cercanos.sort(function (a, b) { return a.dist - b.dist; });
      mesasCercanas.sort(function (a, b) { return a.dist - b.dist; });

      var top = cercanos.slice(0, 7);
      if (top.length) {
        lines.push('- **Qué hay cerca de la cabina:**');
        top.forEach(function (it) {
          var nom = esMesaPrincipal(it.el) ? 'Mesa principal' : (limpiarNombreInvitado(it.el.name || it.el.type) || it.el.type);
          var distTxt = '~' + (Math.round(it.dist * 10) / 10) + ' m';
          lines.push('  - ' + nom + ' (' + distTxt + (it.dir ? ', ' + it.dir : '') + ')');
        });
      }
      if (mesasCercanas.length) {
        var mTxt = mesasCercanas.slice(0, 4).map(function (it) {
          return etiquetaMesaCorta(it.el) + ' (~' + (Math.round(it.dist * 10) / 10) + ' m)';
        }).join(', ');
        lines.push('- **Mesas más cercanas:** ' + mTxt);
      }
    });
    return lines.join('\n');
  }

  function secProveedoresShow(ev) {
    var provs = ((ev.data && ev.data.proveedores) || []).filter(function (p) {
      if (!p || (!p.servicio && !p.nombre)) return false;
      var txt = norm((p.servicio || '') + ' ' + (p.servicioOtro || ''));
      return !RE_NO_SHOW.test(txt);
    });
    var lines = ['## Proveedores de show', ''];
    if (!provs.length) {
      lines.push('Sin proveedores de show registrados.');
      return lines.join('\n');
    }
    provs.forEach(function (p) {
      var serv = p.servicio === 'Otro' && p.servicioOtro ? p.servicioOtro : (p.servicio || 'Show');
      var nom = String(p.nombre || '').trim();
      lines.push('- **' + serv + '**' + (nom ? ': ' + nom : ''));
    });
    return lines.join('\n');
  }

  function secMontaje(ev) {
    var d = ev.data || {}, m = d.montaje || {};
    var lines = ['## Montaje', ''];
    if (m.nombre) lines.push('- **Montaje principal:** ' + limpiarLineaTexto(m.nombre));
    if (m.complementario) lines.push('- **Montaje complementario:** ' + limpiarLineaTexto(m.complementario));
    var extras = [
      ['cubierteria', 'Cubertería'],
      ['loza', 'Loza'],
      ['plato', 'Plato base / trinche'],
      ['cristaleria', 'Cristalería'],
      ['notas', 'Notas del montaje']
    ];
    extras.forEach(function (par) {
      if (m[par[0]]) lines.push('- **' + par[1] + ':** ' + limpiarLineaTexto(m[par[0]]));
    });
    if (d.asignacionEspecial) {
      lines.push('');
      lines.push('### Asignación especial del planner');
      lines.push(limpiarLineaTexto(d.asignacionEspecial));
    }
    if (lines.length === 2) lines.push('Sin detalles de montaje registrados.');
    return lines.join('\n');
  }

  var ORDEN_MENU = ['Cóctel de bienvenida', 'Entrada', 'Sopa / Crema', 'Ensalada', 'Plato fuerte', 'Postre', 'Tornafiesta'];

  function secMenu(ev) {
    var b = (ev.data && ev.data.brief) || {};
    var tm = b.tiempos_menu || {};
    var keys = Object.keys(tm).filter(function (k) { return tm[k] && (tm[k].platillo || tm[k].hora); });
    keys.sort(function (a, b2) {
      var ia = ORDEN_MENU.indexOf(a), ib = ORDEN_MENU.indexOf(b2);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    var lines = ['## Menú', ''];
    if (b.tipo_servicio) lines.push('- **Tipo de servicio:** ' + b.tipo_servicio);
    if (b.num_tiempos) lines.push('- **Número de tiempos:** ' + b.num_tiempos);
    if (keys.length) {
      lines.push('');
      keys.forEach(function (k) {
        var h = tm[k].hora ? hora12(tm[k].hora) : '';
        var p = limpiarLineaTexto(tm[k].platillo || '');
        lines.push('- **' + k + '**' + (h ? ' (' + h + ')' : '') + (p ? ': ' + p : ''));
      });
    }
    if (b.proteina) lines.push('- **Proteína / plato fuerte:** ' + limpiarLineaTexto(b.proteina));
    if (b.guarniciones) lines.push('- **Guarniciones:** ' + limpiarLineaTexto(b.guarniciones));
    if (b.menu_infantil === 'Sí' || b.menu_infantil_cant) {
      lines.push('- **Menú infantil:** ' + (b.menu_infantil_cant ? b.menu_infantil_cant + ' platillos' : 'Sí'));
    }
    if (Array.isArray(b.menu_especial) && b.menu_especial.length) {
      lines.push('- **Menú especial:** ' + b.menu_especial.join(', '));
    }
    if (b.alergias) lines.push('- **Alergias / restricciones:** ' + limpiarLineaTexto(b.alergias));
    if (b.menu_notas) lines.push('- **Notas del menú:** ' + limpiarLineaTexto(b.menu_notas));
    if (lines.length === 2) lines.push('Sin menú registrado.');
    return lines.join('\n');
  }

  function meserosPorMesaMap(ev) {
    var mapa = {};
    var st = (ev.data && Array.isArray(ev.data.staff)) ? ev.data.staff : [];
    st.forEach(function (p) {
      if (!p || !Array.isArray(p.mesas) || !p.mesas.length) return;
      var nom = String(p.nombre || '').trim();
      if (!nom) return;
      p.mesas.forEach(function (m) {
        var n = parseInt(m, 10);
        if (!(n > 0)) return;
        if (!mapa[n]) mapa[n] = [];
        if (mapa[n].indexOf(nom) < 0) mapa[n].push(nom);
      });
    });
    return mapa;
  }

  // Sin nombres de invitados (usada por meseros y heredada por capitan/coordinador/planner)
  function secMesas(ev, els) {
    var mesas = mesasBanquete(els);
    var mapM = meserosPorMesaMap(ev);
    var lines = ['## Mesas', ''];
    if (!mesas.length) {
      lines.push('No hay mesas registradas en el plano.');
      return lines.join('\n');
    }
    mesas.forEach(function (e) {
      var lbl = etiquetaMesaCorta(e);
      var num = (!esMesaPrincipal(e) && e.mesaConfig) ? parseInt(e.mesaConfig.mesaNum, 10) : 0;
      var sillas = parseInt(e.chairs, 10) || 0;
      var meseros = (num > 0 && mapM[num]) ? mapM[num].join(' y ') : '';
      var compl = (e.mesaConfig && e.mesaConfig.montaje === 'complementario') ? ' · Montaje complementario' : '';
      lines.push('- **' + lbl + '** · ' + sillas + ' lugares' + compl + (meseros ? ' · Mesero(s): ' + meseros : ''));
    });
    return lines.join('\n');
  }

  function secStaff(ev) {
    var lista = (ev.data && Array.isArray(ev.data.staff)) ? ev.data.staff.slice() : [];
    lista.sort(function (a, b) {
      var ia = ROLES_STAFF.indexOf(a.rol), ib = ROLES_STAFF.indexOf(b.rol);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    var lines = ['## Staff', ''];
    if (window.PEGStaff && window.PEGStaff.resumen) {
      var res = window.PEGStaff.resumen();
      if (res) { lines.push('Resumen: ' + res); lines.push(''); }
    }
    if (!lista.length) {
      lines.push('Sin staff registrado.');
      return lines.join('\n');
    }
    lines.push('| Rol | Nombre | Teléfono | Mesas | Radio |');
    lines.push('| --- | --- | --- | --- | --- |');
    lista.forEach(function (p) {
      var rol = String(p.rol || '').trim();
      var nom = String(p.nombre || '').trim();
      var tel = String(p.telefono || '').trim();
      var mes = rangos(p.mesas);
      var rad = String(p.radio || '').trim();
      lines.push('| ' + [rol, nom, tel, mes, rad].map(function (c) { return c.replace(/\|/g, '/'); }).join(' | ') + ' |');
    });
    return lines.join('\n');
  }

  function secProveedores(ev) {
    var provs = (ev.data && Array.isArray(ev.data.proveedores)) ? ev.data.proveedores : [];
    var lines = ['## Proveedores', ''];
    if (!provs.length) {
      lines.push('Sin proveedores registrados.');
      return lines.join('\n');
    }
    provs.forEach(function (p) {
      if (!p || (!p.servicio && !p.nombre)) return;
      var serv = p.servicio === 'Otro' && p.servicioOtro ? p.servicioOtro : (p.servicio || 'Proveedor');
      var partes = [];
      if (p.nombre) partes.push('Nombre: ' + p.nombre);
      if (p.telefono) partes.push('Tel: ' + p.telefono);
      if (p.llegada) partes.push('Llegada: ' + hora12(p.llegada));
      if (p.inicio) partes.push('Inicio: ' + hora12(p.inicio));
      if (p.fin) partes.push('Fin: ' + hora12(p.fin));
      if (p.recibe) partes.push('Recibe: ' + p.recibe);
      if (p.requerimientos) partes.push('Requerimientos: ' + limpiarLineaTexto(p.requerimientos));
      // Nunca se incluye p.condiciones (puede traer montos/pagos/contrato)
      lines.push('- **' + serv + '**' + (partes.length ? ' — ' + partes.join(' · ') : ''));
    });
    return lines.join('\n');
  }

  function secFaltaDefinir(ev, els) {
    var lines = ['## Falta definir', ''];
    if (!window.PEGCalculo || !window.PEGCalculo.calcular) {
      lines.push('No disponible (módulo de cálculo no cargado).');
      return lines.join('\n');
    }
    var d = shallowCopy(ev.data || {});
    var lay = shallowCopy(d.layout || {});
    lay.elements = els;
    d.layout = lay;
    var evCalc = { id: ev.id, nombre: ev.nombre, fecha_evento: ev.fecha_evento, data: d };
    var calc = window.PEGCalculo.calcular(evCalc);
    var pend = (calc && Array.isArray(calc.pendientes)) ? calc.pendientes : [];
    if (!pend.length) {
      lines.push('Sin pendientes detectados.');
      return lines.join('\n');
    }
    pend.forEach(function (p) { lines.push('- ' + p); });
    return lines.join('\n');
  }

  function secValeSalida(ev) {
    var vale = (ev.data && ev.data.vale) || {};
    var items = Array.isArray(vale.items) ? vale.items : [];
    var lines = ['## Vale de salida', ''];
    if (!items.length) {
      lines.push('Sin artículos registrados en el vale de salida.');
      return lines.join('\n');
    }
    var grupos = {};
    items.forEach(function (it) {
      if (!it || !it.nombre) return;
      var cat = it.categoria || 'Otros';
      if (!grupos[cat]) grupos[cat] = [];
      grupos[cat].push(it);
    });
    var cats = Object.keys(grupos).sort(function (a, b) {
      var ia = ORDEN_VALE.indexOf(a), ib = ORDEN_VALE.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    cats.forEach(function (cat) {
      lines.push('### ' + cat);
      grupos[cat].forEach(function (it) {
        var cant = (it.cant !== '' && it.cant != null) ? String(it.cant) : 'Por confirmar';
        var nota = String(it.nota || '').trim();
        lines.push('- **' + cant + '** × ' + it.nombre + (nota ? ' — ' + nota : ''));
      });
      lines.push('');
    });
    return lines.join('\n').trim();
  }

  function secBriefPlanner(ev) {
    var b = (ev.data && ev.data.brief) || {};
    var schema = (PE() && PE().getSchema) ? PE().getSchema() : { sections: [] };
    var sections = schema.sections || [];
    var lines = ['## Brief del evento (campos no sensibles)', ''];
    var agregado = false;

    sections.forEach(function (sec) {
      if (!sec || sec.internal) return;
      var filas = [];
      (sec.fields || []).forEach(function (f) {
        if (!f || !f.k || f.internal) return;
        if (RE_CLAVE_SENSIBLE.test(f.k)) return;
        var v = b[f.k];
        if (v == null || v === '' || (Array.isArray(v) && !v.length)) return;
        if (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length) return;
        var txt = '';
        if (f.type === 'date') txt = fechaLarga(v);
        else txt = formatValue(f, v);
        txt = String(txt || '').trim();
        if (!txt) return;
        if (f.k === 'observaciones') {
          txt = filtrarObservaciones(txt, RE_OBS_SENSIBLE);
          if (!txt) return;
        } else {
          txt = filtrarObservaciones(txt, RE_DATO_FINANCIERO);
          if (!txt) return;
        }
        if (txt.indexOf('\n') > -1) {
          filas.push('- **' + f.label + ':**\n' + txt.split('\n').map(function (l) { return '  - ' + l.trim(); }).join('\n'));
        } else {
          filas.push('- **' + f.label + ':** ' + txt);
        }
      });
      if (filas.length) {
        agregado = true;
        lines.push('### ' + sec.title);
        filas.forEach(function (l) { lines.push(l); });
        lines.push('');
      }
    });

    if (!agregado) lines.push('Sin campos adicionales en el brief.');
    return lines.join('\n').trim();
  }

  // ── Generador principal ───────────────────────────────────
  function generar(perfil) {
    var ev = evento();
    if (!ev) return '';
    var pObj = PERFILES.find(function (p) { return p.id === perfil; });
    if (!pObj) return '';

    if (PE() && PE().syncMinuto) PE().syncMinuto();
    var els = elementosDe(ev);
    var partes = [secEncabezado(ev, pObj), secDatosEvento(ev)];

    if (perfil === 'invitados') {
      partes.push(secPlanoInvitados(els));
      partes.push(secMinuto(ev, { conResponsable: false, publico: true }));
      partes.push(secIndiceInvitados(els)); // solo nombre → mesa, para que el VIP Host diga a cada invitado su mesa
    } else if (perfil === 'anfitriones') {
      partes.push(secPlanoInvitados(els));
      partes.push(secMinuto(ev, { conResponsable: false, publico: true }));
      partes.push(secInvitadosPorMesa(els));
      partes.push(secIndiceInvitados(els));
      partes.push(secPendientesAnfitrion(ev, els));
      partes.push(secAportaAnfitrion(ev, true));
    } else if (perfil === 'dj') {
      partes.push(secUbicacionCabina(ev, els));
      partes.push(secMinuto(ev, { conResponsable: true, marcarDJ: true, sinTelefonos: true }));
      partes.push(secProveedoresShow(ev));
    } else if (perfil === 'meseros') {
      partes.push(secMontaje(ev));
      partes.push(secMenu(ev));
      partes.push(secMesas(ev, els));
      partes.push(secMinuto(ev, { conResponsable: true, sinTelefonos: true }));
    } else if (perfil === 'capitan') {
      partes.push(secMontaje(ev));
      partes.push(secMenu(ev));
      partes.push(secMesas(ev, els));
      partes.push(secMinuto(ev, { conResponsable: true, sinTelefonos: true }));
      partes.push(secStaff(ev));
      partes.push(secInvitadosPorMesa(els));
      partes.push(secIndiceInvitados(els));
      partes.push(secAportaAnfitrion(ev, true));
    } else if (perfil === 'coordinador') {
      partes.push(secMontaje(ev));
      partes.push(secMenu(ev));
      partes.push(secMesas(ev, els));
      partes.push(secMinuto(ev, { conResponsable: true, sinTelefonos: false }));
      partes.push(secStaff(ev));
      partes.push(secInvitadosPorMesa(els));
      partes.push(secIndiceInvitados(els));
      partes.push(secAportaAnfitrion(ev, true));
      partes.push(secProveedores(ev));
      partes.push(secFaltaDefinir(ev, els));
      partes.push(secValeSalida(ev));
    } else if (perfil === 'planner') {
      partes.push(secMontaje(ev));
      partes.push(secMenu(ev));
      partes.push(secMesas(ev, els));
      partes.push(secMinuto(ev, { conResponsable: true, sinTelefonos: false }));
      partes.push(secStaff(ev));
      partes.push(secInvitadosPorMesa(els));
      partes.push(secIndiceInvitados(els));
      partes.push(secAportaAnfitrion(ev, true));
      partes.push(secProveedores(ev));
      partes.push(secFaltaDefinir(ev, els));
      partes.push(secValeSalida(ev));
      partes.push(secBriefPlanner(ev));
    }

    partes.push(secPrimavera(pObj));
    return partes.filter(Boolean).join('\n\n') + '\n';
  }

  function nombreArchivo(ev, perfil) {
    var pObj = PERFILES.find(function (p) { return p.id === perfil; }) || { archivo: perfil };
    return sanitizarArchivo(ev.nombre) + '_' + sanitizarArchivo(pObj.archivo) + '_' + fechaIsoHoy() + '.md';
  }

  function descargar(perfil) {
    var ev = evento();
    if (!ev) { toast('Abre un evento primero.', 'warning'); return; }
    var md = generar(perfil);
    if (!md) { toast('No se pudo generar el archivo de contingencia.', 'error'); return; }
    var blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = nombreArchivo(ev, perfil);
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      a.remove();
      URL.revokeObjectURL(url);
    }, 100);
    toast('Archivo descargado: ' + a.download, 'success');
  }

  // ── Impresión: Lista alfabética de invitados (recepción) ──
  function imprimirListaAlfabetica() {
    var ev = evento();
    if (!ev) { toast('Abre un evento primero.', 'warning'); return; }
    var els = elementosDe(ev);
    var idx = construirIndiceInvitados(els);
    if (!idx.length) { toast('No hay invitados registrados en las mesas del plano.', 'warning'); return; }
    var w = window.open('', '_blank');
    if (!w) { toast('El navegador bloqueó la ventana: permite las ventanas emergentes.', 'error'); return; }

    var b = (ev.data && ev.data.brief) || {};
    var fecha = fechaLarga(b.fecha_evento || ev.fecha_evento);
    var totalPases = idx.reduce(function (s, it) { return s + (it.totalPases || 1); }, 0);
    var dosCol = idx.length > 24;
    var porCol = 25;

    function tablaHtml(filas) {
      return '<table><thead><tr><th>Invitado</th><th class="col-mesa">Mesa</th></tr></thead><tbody>' +
        filas.map(function (it) {
          var p = it.totalPases > 1 ? ' <span class="pases">(' + it.totalPases + ' pases)</span>' : '';
          return '<tr><td>' + esc(it.nombre) + p + '</td><td class="col-mesa">' + esc(it.mesas.join(', ')) + '</td></tr>';
        }).join('') + '</tbody></table>';
    }

    function headerHoja(pag, totalPags) {
      return '<header class="head"><div><h1>' + esc(ev.nombre) + ' · Lista alfabética (A–Z)</h1>' +
        '<div class="sub">' + (fecha ? esc(fecha) + ' · ' : '') + idx.length + ' invitados (' + totalPases + ' lugares)' +
        (totalPags > 1 ? ' · Página ' + pag + ' de ' + totalPags : '') + '</div></div>' +
        '<div class="marca">PRIMAVERA<br>EVENTS GROUP</div></header>';
    }

    var cuerpo = '';
    if (!dosCol) {
      cuerpo = '<section class="hoja">' + headerHoja(1, 1) + tablaHtml(idx) + '</section>';
    } else {
      var porHoja = porCol * 2;
      var totalPags = Math.ceil(idx.length / porHoja);
      for (var i = 0, pag = 1; i < idx.length; i += porHoja, pag++) {
        var izq = idx.slice(i, i + porCol);
        var der = idx.slice(i + porCol, i + porHoja);
        cuerpo += '<section class="hoja">' + headerHoja(pag, totalPags) +
          '<div class="dos-col">' +
            '<div class="col">' + tablaHtml(izq) + '</div>' +
            '<div class="col">' + (der.length ? tablaHtml(der) : '') + '</div>' +
          '</div></section>';
      }
    }

    var html = '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8">' +
      '<title>Lista alfabética · ' + esc(ev.nombre) + '</title><style>' +
      '@page{size:letter portrait;margin:10mm}' +
      '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      'body{margin:0;font-family:Poppins,Arial,sans-serif;color:#1F1F1F;background:#fff;padding:12px 18px}' +
      '.toolbar{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:12px;color:#666}' +
      '.toolbar button{background:#F65C7A;color:#fff;border:0;border-radius:6px;padding:8px 16px;font-weight:600;cursor:pointer}' +
      '.head{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #C9A96E;padding-bottom:6px;margin-bottom:10px}' +
      '.head h1{font-family:Georgia,serif;font-size:19px;margin:0}' +
      '.sub{font-size:12px;color:#555;margin-top:2px}' +
      '.marca{font-size:11px;color:#C9A96E;font-weight:700;text-align:right}' +
      '.hoja{page-break-after:always}.hoja:last-child{page-break-after:auto}' +
      '.dos-col{display:flex;gap:14px;align-items:flex-start}.dos-col .col{flex:1;min-width:0}' +
      'table{width:100%;border-collapse:collapse;font-size:' + (dosCol ? '13px' : '15px') + '}' +
      'th{background:#1F1F1F;color:#fff;text-align:left;padding:6px 8px;font-size:12px;letter-spacing:.03em}' +
      'td{padding:5px 8px;border-bottom:1px solid #ddd;vertical-align:top;line-height:1.25}' +
      'tr:nth-child(even) td{background:#faf8f5}' +
      'th.col-mesa,td.col-mesa{width:34%;font-weight:700;white-space:nowrap}' +
      '.pases{font-weight:400;color:#666;font-size:11px}' +
      '@media print{.toolbar{display:none}body{padding:0}}' +
      '</style></head><body>' +
      '<div class="toolbar"><span>Lista alfabética de invitados (recepción) · ' + idx.length + ' nombres · ' + totalPases + ' lugares</span>' +
        '<span style="flex:1;text-align:right;font-size:11px;line-height:1.3;opacity:.85;padding:0 12px">Para PDF: en Destino elige «Guardar como PDF» (no «Microsoft Print to PDF») y quita «Encabezados y pies de página».</span><button onclick="window.print()">Imprimir / Guardar PDF</button></div>' +
      cuerpo +
      '</body></html>';
    w.document.open();
    w.document.write(html);
    w.document.close();
  }

  // ── Modal para planner / capitán / coordinador ────────────
  function perfilesPermitidos() {
    var sensible = !!(PE() && PE().verSensible && PE().verSensible());
    if (sensible) return PERFILES.slice();
    var rolCap = PE() && PE().rolCapitan ? PE().rolCapitan() : '';
    var esCoord = /^coordinador/i.test(String(rolCap || ''));
    return PERFILES.filter(function (p) {
      if (p.id === 'planner') return false;
      if (p.id === 'coordinador') return esCoord;
      return true;
    });
  }

  function abrirModal() {
    var ev = evento();
    if (!ev) { toast('Abre un evento primero.', 'warning'); return; }
    var lista = perfilesPermitidos();
    var m = document.createElement('div');
    m.className = 'venue-picker-overlay';
    m.innerHTML =
      '<div class="venue-picker" style="max-width:680px">' +
        '<div class="venue-picker-head">' +
          '<h2><i class="fa-solid fa-file-arrow-down"></i> Contingencia · Markdown para IA</h2>' +
          '<button type="button" class="venue-picker-close" title="Cerrar"><i class="fa-solid fa-xmark"></i></button>' +
        '</div>' +
        '<p>Descarga el archivo <strong>.md</strong> por perfil para abrirlo sin internet (Ctrl+F) o pegarlo en cualquier IA (ChatGPT, Claude, Grok). Nunca incluye contraseñas, precios, contratos ni datos del contratante.</p>' +
        '<div class="venue-grid">' +
          lista.map(function (p) {
            return '<button type="button" class="venue-card" data-md-perfil="' + p.id + '">' +
              '<i class="fa-solid ' + p.icono + '"></i>' +
              '<strong>' + esc(p.titulo) + '</strong>' +
              '<span>' + esc(p.desc) + '</span>' +
            '</button>';
          }).join('') +
        '</div>' +
        '<div style="margin-top:14px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.12);display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap">' +
          '<button type="button" class="event-btn active" id="btn-cont-alfabetica"><i class="fa-solid fa-print"></i> Imprimir lista alfabética de invitados (recepción)</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(m);
    var cerrar = function () { m.remove(); };
    m.querySelector('.venue-picker-close').onclick = cerrar;
    m.onclick = function (e) { if (e.target === m) cerrar(); };
    Array.prototype.forEach.call(m.querySelectorAll('[data-md-perfil]'), function (btn) {
      btn.onclick = function () { descargar(btn.getAttribute('data-md-perfil')); };
    });
    var btnAlf = m.querySelector('#btn-cont-alfabetica');
    if (btnAlf) btnAlf.onclick = imprimirListaAlfabetica;
  }

  window.PEGContingencia = {
    generar: generar,
    descargar: descargar,
    imprimirListaAlfabetica: imprimirListaAlfabetica,
    abrirModal: abrirModal
  };
})();

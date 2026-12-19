// ============================================================
// calculo-requisicion.js — Requisición calculada desde el evento
// Lee el plano (mesas, sillas y montaje de cada mesa), el menú y las amenidades del brief
// y propone las cantidades de la requisición. Lo que no se puede saber queda como
// "Por confirmar" para que el planner, el capitán o el coordinador lo definan.
// Devuelve { items: [{ nombre, categoria, cant, nota }], pendientes: [texto], lugares: {...} }
// ============================================================
(function () {
  'use strict';

  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); }
  function cap(s) { s = String(s || '').replace(/_/g, ' '); return s.charAt(0).toUpperCase() + s.slice(1); }

  var MESAS_COCTEL = /^(table_periquera|lounge_set)/;
  var MESAS_PRINCIPALES = /^table_honor/;
  var MESAS_SIN_LUGARES = /^(table_cake|table_gifts|table_candy|table_shots|table_buffet|table_photographers)$/;

  // Mesas, mesa principal y mesas del cóctel del plano; lugares contra invitados
  function lugares(elements, invitados) {
    var banquete = [], principal = [], coctel = [], otras = [];
    (elements || []).forEach(function (e) {
      if (e.bg2d || !e.type) return;
      if (MESAS_COCTEL.test(e.type)) coctel.push(e);
      else if (MESAS_PRINCIPALES.test(e.type)) principal.push(e);
      else if (e.type === 'table_imperial' || (/^table_/.test(e.type) && !MESAS_SIN_LUGARES.test(e.type))) banquete.push(e);
      else if (MESAS_SIN_LUGARES.test(e.type)) otras.push(e);
    });
    var sum = function (l) { return l.reduce(function (s, e) { return s + (parseInt(e.chairs, 10) || 0); }, 0); };
    var lugBanquete = sum(banquete), lugPrincipal = sum(principal);
    var r = { banquete: banquete, principal: principal, coctel: coctel, otras: otras,
      lugaresBanquete: lugBanquete, lugaresPrincipal: lugPrincipal, total: lugBanquete + lugPrincipal, invitados: invitados };
    // Reparto sugerido: los invitados (menos la mesa principal) entre las mesas, de 8 a 12 por mesa
    if (invitados && banquete.length) {
      var porRepartir = invitados - lugPrincipal, n = banquete.length;
      var base = Math.floor(porRepartir / n), extra = porRepartir - base * n;
      r.sugerido = { base: base, extra: extra, mesas: n, porRepartir: porRepartir, valido: base >= 8 && (base + (extra ? 1 : 0)) <= 12 };
    }
    return r;
  }

  var PLATO_BASE = { vintage: 'Plato base vintage', romano: 'Plato base romano', plateado: 'Plato base plateado', gotico: 'Plato base gótico',
    chocolate: 'Plato base chocolate', concha_dorado: 'Plato base concha dorado', espiral: 'Plato base tipo espiral', cristal_aperlado: 'Plato base cristal aperlado',
    hacienda: 'Plato base hacienda' };
  var TRINCHE = { redondo_blanco: 'Plato trinche 27cm', entremes_blanco: 'Plato entremés blanco', negro: 'Plato sopero negro' };
  // Color de cubiertos como se llama en el inventario: [masculino, femenino] (cuchillo plateado, cucharita plateada)
  var CUBIERTO = { plateado: ['plateado', 'plateada'], dorado: ['dorado', 'dorada'], gold_rose: ['gold rose', 'gold rose'], negro: ['negro', 'negra'] };
  function copa(tipo, color) {
    color = norm(color || 'transparente');
    switch (tipo) {
      case 'romana': return 'Copa agua romana';
      case 'standard': return color === 'roja' ? 'Copa de agua roja' : 'Copa de agua transparente';
      case 'vino': return 'Copa de vino ' + (color === 'ambar' ? 'ámbar' : color);
      case 'flauta': return 'Copa flauta';
      case 'martinera': return 'Copa martinera';
      case 'cubero': return 'Vaso cubero';
      case 'old_fashion': return 'Vaso old fashion';
      case 'tequilero': return 'Tequilero';
    }
    return null;
  }
  var SILLA = { tiffany: 'Silla Tiffany blanca', crossback: 'Silla cross back (miel o nogal)', metalica: 'Silla metálica (Boss o Lotus)',
    princesa: 'Sillón principal (elegir color)', napoleon: 'Silla Napoleón', ghost: 'Silla ghost', banquete: 'Silla de banquete' };
  var MESA = { table_rectangular: 'Mesa rectangular de madera (miel o nogal)', table_marble_square: 'Mesa rectangular tipo marmol',
    table_marble_round: 'Mesa redonda tipo mármol', table_round: 'Mesa redonda', table_square: 'Mesa cuadrada — elegir modelo',
    table_campirana: 'Mesa rectangular de madera (miel o nogal)', table_kids: 'Mesa infantil', table_umbrella: 'Mesa con sombrilla' };
  // Artículos que hay que elegir entre varios del inventario: la cantidad sugerida va en cada opción ("elegir uno")
  var OPCIONES = {
    'Mesa rectangular de madera (miel o nogal)': ['Mesa rectangular de madera color miel', 'Mesa rectangular de madera color nogal clasico'],
    'Silla cross back (miel o nogal)': ['Silla cross back madera tono miel', 'Silla cross back madera tono nogal'],
    'Silla metálica (Boss o Lotus)': ['Silla metálica Boss', 'Silla metálica Lotus'],
    'Sillón principal (elegir color)': ['Sillón principal beige', 'Sillón principal gris Oxford', 'Sillón principal palo de rosa (alita)'],
    'Periquera (madera o metal)': ['Periquera alta madera', 'Periquera alta metal'],
    'Descanso (madera o metálico)': ['Descanso de madera', 'Descanso metálico'],
    'Vitrolero (cristal pequeño o plástico grande)': ['Vitrolero de cristal pequeño', 'Vitrolero de plástico grande'],
    'Portería metálica (dorada o negra)': ['Portería metálica dorada', 'Portería metálica negra'],
    'Banco alto (elegir modelo)': ['Banco madera alto', 'Banco metálico alto', 'Banco alto tejido plástico negro'],
    'Números de mesa (acrílico o madera)': ['Números de mesa acrilicos', 'Números para mesa en madera'],
    'Letra gigante XV (1.10 o 1.80 m)': ['Letra gigante XV 1.10 mt', 'Letra gigante XV 1.80 mt']
  };

  // Mesas físicas que forman una mesa del plano: tablón imperial = sus tablones; campirana cuadrada (≥1.5 m por lado) = 2 rectangulares de madera
  function piezasMesa(e) {
    if (e.type === 'table_imperial' || MESAS_PRINCIPALES.test(e.type)) return parseInt(e.tablones, 10) || 1;
    if (e.type === 'table_campirana') return parseInt(e.tablones, 10) || (Math.min(parseFloat(e.w) || 0, parseFloat(e.h) || 0) >= 1.5 ? 2 : 1);
    return 1;
  }
  function calcular(ev) {
    var d = ev.data || {}, b = d.brief || {};
    // Lo que provee alguien más (campo proveeOtro, p. ej. salas lounge del venue) está en el plano pero no en la requisición
    var elements = ((d.layout && d.layout.elements) || []).filter(function (e) { return !e.proveeOtro; });
    var invitados = parseInt(b.invitados, 10) || 0;
    var L = lugares(elements, invitados);
    var items = [], pendientes = [];
    function sumar(nombre, cant, categoria, nota, alt) {
      if (!nombre || cant === 0 || cant == null) return; // '' = por confirmar
      var ya = items.find(function (i) { return norm(i.nombre) === norm(nombre); });
      if (ya) { if (cant !== '') ya.cant = (parseInt(ya.cant, 10) || 0) + cant; if (nota && ya.nota.indexOf(nota) < 0) ya.nota = [ya.nota, nota].filter(Boolean).join(' · '); return; }
      items.push({ nombre: nombre, categoria: categoria || 'Otros', cant: cant, nota: nota || '', alt: alt || [], opciones: OPCIONES[nombre] || null });
    }
    // Lo que ya está en el vale de salida (contado físicamente) resuelve su pendiente: devuelve cuántas piezas hay
    var itemsVale = (d.vale && d.vale.items) || [];
    // Letras con focos: pregunta solo lo que el vale aún no trae (focos y/o extensiones)
    function pendienteLetras() {
      var faltan = [];
      if (!enVale(/foco/)) faltan.push('cuántos focos lleva cada letra');
      if (!enVale(/extension/)) faltan.push('cuántas extensiones se ocupan');
      if (faltan.length) pendientes.push('Letras gigantes: definir ' + faltan.join(' y ') + '.');
    }
    function enVale(re) {
      return itemsVale.filter(function (i) { return (parseInt(i.cant, 10) || 0) > 0 && re.test(norm(i.nombre)); })
        .reduce(function (s, i) { return s + (parseInt(i.cant, 10) || 0); }, 0);
    }

    // Menú: qué tiempos hay (define platos y cubiertos)
    var tm = b.tiempos_menu || {};
    var textoMenu = norm(JSON.stringify(tm) + ' ' + (b.menu_notas || '') + ' ' + (b.proteina || ''));
    var hay = function (k) { return !!(tm[k] && (tm[k].platillo || tm[k].hora)); };
    var hayFuerte = hay('Plato fuerte') || !!b.proteina;
    var haySopa = hay('Sopa / Crema') || /\b(sopa|crema de|consome|caldo)\b/.test(textoMenu);
    var hayEnsalada = hay('Ensalada') || hay('Entrada');
    // El pastel que se parte y se sirve en el minuto a minuto también es postre (plato y cucharita por invitado)
    var hayPastel = /pastel/.test(norm(JSON.stringify((d.minuto || []).map(function (r) { return r.actividad; }))));
    var hayPostre = hay('Postre') || hayPastel;
    if (!hayPostre && /postre/.test(norm((b.observaciones || '') + ' ' + (b.menu_notas || '')))) pendientes.push('Postre por confirmar: si se sirve, agregar plato de postre y cucharita por invitado.');
    var sinMenu = !Object.keys(tm).some(function (k) { return hay(k); }) && !b.proteina && !String(b.menu_notas || '').trim();
    if (sinMenu) pendientes.push('No hay menú registrado: falta definir entrada, sopa o crema, plato fuerte y postre (de ahí salen la loza y los cubiertos por invitado).');
    else if (!hayFuerte) pendientes.push('No hay plato fuerte en el menú: confirmar cuchillo y tenedor.');
    // Back detrás de la mesa principal: si el plano no tiene uno, se pregunta
    var hayPrincipal = elements.some(function (e) { return /^table_honor/.test(e.type); });
    var hayBack = elements.some(function (e) { return /backdrop|arch|back_/.test(e.type) || /\bback\b/i.test(e.name || ''); });
    if (hayPrincipal && !hayBack) pendientes.push('Falta definir si habrá back detrás de la mesa principal (si sí, agrégalo al plano).');

    // Todo lo escrito en el brief (para detectar lo que se va a ocupar aunque no esté en el plano)
    var textoBrief = norm(JSON.stringify(Object.assign({}, b, { pendientes_planner: '' }))); // los pendientes son preguntas, no piezas
    var principalMarmol = /mesa principal[^.]{0,40}marmol/.test(textoBrief);
    var sillonPrincesa = /sillon de princesa/.test(textoBrief);

    // Mesas del banquete y mesa principal: montaje por lugar
    var copasSinReparto = false;
    L.banquete.concat(L.principal).forEach(function (e) {
      var c = e.mesaConfig || {}, n = parseInt(e.chairs, 10) || 0;
      var principal = MESAS_PRINCIPALES.test(e.type);
      var inv = e.inventario || {};
      var mesa = inv.mesa ? inv.mesa : principal ? (principalMarmol ? 'Mesa rectangular tipo marmol' : 'Mesa principal — tipo por confirmar') : (e.type === 'table_imperial' ? 'Mesa tablón' : MESA[e.type] || ('Mesa — ' + (e.name || e.type)));
      sumar(mesa, piezasMesa(e), 'Mesas y periqueras', principal ? '1 es la mesa principal' : (e.type === 'table_campirana' && piezasMesa(e) > 1 ? 'cada mesa cuadrada son ' + piezasMesa(e) + ' rectangulares juntas' : ''));
      if (!n) return;
      if (principal && c.tipoSilla === 'princesa' && parseInt(c.sillonesPrincesa, 10) > 0) {
        // Sillones de princesa al centro y sillas normales a los lados (p. ej. para las mamás)
        var nSillones = Math.min(n, parseInt(c.sillonesPrincesa, 10));
        sumar(c.sillonPrincesaNombre || 'Sillón de princesa', nSillones, 'Sillas y bancos', 'mesa principal');
        if (n > nSillones) sumar(SILLA[c.sillaAcompanantes || 'tiffany'], n - nSillones, 'Sillas y bancos', 'mesa principal, a los lados de los sillones');
        if (n > nSillones && c.sillaCojin && c.sillaAcompanantes === 'crossback') sumar('Cojín para silla cross back', n - nSillones, 'Sillas y bancos', 'mesa principal');
      } else if (principal && sillonPrincesa) {
        // Mesa principal de XV: sillón de princesa para la festejada; los demás lugares (chambelanes) con otra silla
        sumar('Sillón de princesa', 1, 'Sillas y bancos', 'mesa principal');
        if (n > 1) sumar('Silla para la mesa principal — elegir modelo', n - 1, 'Sillas y bancos', 'chambelanes / acompañantes');
      } else if (inv.silla) sumar(inv.silla, n, 'Sillas y bancos');
      else if (c.tipoSilla) sumar(SILLA[c.tipoSilla] || ('Silla ' + cap(c.tipoSilla)), n, 'Sillas y bancos');
      // En la mesa principal el sillón de princesa no lleva funda (solo las sillas de los acompañantes)
      var nFunda = principal && c.tipoSilla === 'princesa' ? Math.max(0, n - (parseInt(c.sillonesPrincesa, 10) || 1)) : n;
      if (c.sillaFunda && c.sillaFunda !== 'ninguna') sumar('Funda completa para silla Tiffany color ' + norm(c.sillaFunda), nFunda, 'Sillas y bancos');
      // Cojín por silla (opción de la mesa): cross back, Tiffany, Boss o Lotus
      if (c.sillaCojin && !principal) {
        var COJIN = { crossback: 'Cojín para silla cross back', tiffany: 'Cojín para silla tiffany', metalica: 'Cojín para silla boss' };
        // Tiffany lleva 2 galletas por silla (asiento y respaldo); cross back y Boss, 1
        var porSilla = c.tipoSilla === 'tiffany' ? 2 : 1;
        if (COJIN[c.tipoSilla]) sumar(COJIN[c.tipoSilla], n * porSilla, 'Sillas y bancos', [porSilla > 1 ? porSilla + ' por silla (' + n + ' sillas)' : '', c.sillaCojin === true ? '' : 'color ' + c.sillaCojin].filter(Boolean).join(' · '));
      }
      // Plato base: uno, o dos alternados (la mitad de los lugares cada uno; el mismo reparto que las copas)
      if (c.platoBase && c.platoBase !== 'ninguno') {
        var pb1 = PLATO_BASE[c.platoBase] || ('Plato base ' + cap(c.platoBase));
        if (c.platoBase2 && c.platoBase2 !== 'ninguno' && c.platoBase2 !== c.platoBase) {
          var repPb = parseInt(c.copasReparto, 10);
          var nPb1 = isNaN(repPb) ? Math.ceil(n / 2) : Math.max(0, Math.min(n, repPb));
          if (nPb1) sumar(pb1, nPb1, 'Loza', 'alternado');
          if (n - nPb1) sumar(PLATO_BASE[c.platoBase2] || ('Plato base ' + cap(c.platoBase2)), n - nPb1, 'Loza', 'alternado');
        } else sumar(pb1, n, 'Loza');
      }
      if (hayFuerte && c.platoTrinche && c.platoTrinche !== 'ninguno') sumar(TRINCHE[c.platoTrinche] || ('Plato trinche ' + cap(c.platoTrinche)), n, 'Loza');
      if (haySopa) sumar('Plato sopero redondo blanco', n, 'Loza', 'Sopa / crema en el menú');
      if (hayPostre) sumar('Plato postre', n, 'Loza', hay('Postre') ? '' : 'para el pastel');
      var col = CUBIERTO[c.cubiertos] || CUBIERTO.plateado;
      if (hayFuerte) { sumar('Cuchillo ' + col[0], n, 'Cubiertos'); sumar('Tenedor ' + col[0] + ' carne', n, 'Cubiertos'); }
      if (hayEnsalada) sumar('Tenedor ' + col[0] + ' ensalada', n, 'Cubiertos', '1er / 2do tiempo');
      if (haySopa || hayFuerte) sumar('Cuchara sopera ' + col[1], n, 'Cubiertos', 'el servicio lleva cuchara, tenedor y cuchillo');
      if (hayPostre) sumar('Cucharita ' + col[1], n, 'Cubiertos', hay('Postre') ? 'postre' : 'postre (pastel)');
      var c1 = c.cristal && c.cristal !== 'ninguno' ? copa(c.cristal, c.copasColor) : null;
      var c2 = c.cristal2 && c.cristal2 !== 'ninguno' ? copa(c.cristal2, c.copasColor2) : null;
      // Una copa por lugar: con dos copas se reparten (copasReparto llevan la 1; si no se indica, mitad y mitad)
      if (c1 && c2) {
        var rep1 = parseInt(c.copasReparto, 10);
        var n1 = isNaN(rep1) ? Math.ceil(n / 2) : Math.max(0, Math.min(n, rep1));
        if (isNaN(rep1)) copasSinReparto = true;
        if (n1) sumar(c1, n1, 'Cristalería');
        if (n - n1) sumar(c2, n - n1, 'Cristalería');
      } else if (c1) sumar(c1, n, 'Cristalería');
      else if (c2) sumar(c2, n, 'Cristalería');
      // Servilletas: UNA por lugar. Con dos dobleces se reparten como las copas (copasReparto o mitad y mitad),
      // separadas por color
      var folds = Array.isArray(c.servilletaDoblez) ? c.servilletaDoblez : (c.servilletaDoblez ? [c.servilletaDoblez] : []);
      var repSv = parseInt(c.copasReparto, 10);
      var nSv1 = isNaN(repSv) ? Math.ceil(n / 2) : Math.max(0, Math.min(n, repSv));
      folds.forEach(function (f, i) {
        var piezas = folds.length === 1 ? n : folds.length === 2 ? (i === 0 ? nSv1 : n - nSv1)
          : Math.floor(n / folds.length) + (i < n % folds.length ? 1 : 0);
        if (!piezas) return;
        var color = c['servilletaColor_' + f] || (f === 'corazon' ? c.servilletaColorCorazon : f === 'corbata' ? c.servilletaColorCorbata : c.servilletaColorOtros) || 'blanco';
        // En el inventario: "Servilleta azul cielo", "Servilleta corrugada azul plumbago"… o la genérica "Servilleta de tela"
        var tono = norm(String(color).replace(/_/g, ' '));
        sumar('Servilleta ' + tono, piezas, 'Mantelería', 'doblez ' + f, ['Servilleta corrugada ' + tono]);
      });
      if (c.mantelColor && c.mantelColor !== 'sin_mantel') sumar('Mantel ' + cap(c.mantelColor).toLowerCase(), e.type === 'table_imperial' ? (e.tablones || 1) : 1, 'Mantelería', 'confirmar forma (redondo / cuadrado / tablón)');
      if (c.caminoColor && c.caminoColor !== 'ninguno') sumar('Camino ' + cap(c.caminoColor).toLowerCase(), piezasMesa(e), 'Mantelería', '1 por mesa (rectangular o tablón)');
      if (principal) sumar('Arreglo floral para mesa principal', 1, 'Arreglos florales');
      else if (c.arregloFloralTipo === 'alto') { sumar('Arreglo floral alto (redondo)', 1, 'Arreglos florales'); sumar('Base metálica alta (centro de mesa)', 1, 'Arreglos florales'); }
      else if (c.arregloFloralTipo === 'bajo') sumar('Arreglo floral bajo (largo, rectangular)', 1, 'Arreglos florales');
    });
    var altos = items.find(function (i) { return i.nombre === 'Base metálica alta (centro de mesa)'; });
    // Si el vale ya trae las bases contadas físicamente, alcanzan (hay existencia)
    if (altos && altos.cant > 4 && enVale(/base metalica alta/) < altos.cant) pendientes.push('Hay ' + altos.cant + ' arreglos altos y solo existen 4 bases metálicas altas.');
    var numeradas = L.banquete.filter(function (e) { return e.mesaConfig && parseInt(e.mesaConfig.mesaNum, 10) > 0; }).length;
    if (numeradas) {
      var numInv = L.banquete.map(function (e) { return e.inventario && e.inventario.numero; }).find(Boolean);
      sumar(numInv || 'Números de mesa (acrílico o madera)', numeradas, 'Identificadores de mesa');
      // Los números de madera se usan solos; la base metálica solo va con los acrílicos ya elegidos
      if (numInv && /acril/.test(norm(numInv))) sumar('Base metálica para numeración de mesas', numeradas, 'Identificadores de mesa');
    }
    if (/cojin/.test(norm(b.vajilla_color || '')) && L.banquete.some(function (e) { return e.mesaConfig && e.mesaConfig.tipoSilla === 'crossback'; })) {
      var cb = L.banquete.filter(function (e) { return e.mesaConfig && e.mesaConfig.tipoSilla === 'crossback'; }).reduce(function (s, e) { return s + (parseInt(e.chairs, 10) || 0); }, 0);
      sumar('Cojín para silla cross back', cb, 'Sillas y bancos', 'el brief dice "con cojín"');
    }

    // Cóctel: periqueras, sombrillas, bancos y salas lounge
    L.coctel.forEach(function (e) {
      if (e.type === 'lounge_set') { sumar('Sala lounge madera', 1, 'Salas y sombrillas'); return; }
      sumar((e.inventario && e.inventario.mesa) || 'Periquera (madera o metal)', 1, 'Mesas y periqueras');
      if (/umbrella/.test(e.type)) sumar('Sombrilla', 1, 'Salas y sombrillas');
      if (parseInt(e.chairs, 10)) sumar((e.inventario && e.inventario.silla) || 'Banco alto (elegir modelo)', parseInt(e.chairs, 10), 'Sillas y bancos');
    });
    L.otras.forEach(function (e) {
      if (/carrito/.test(norm(e.name))) sumar('Carrito de snacks', 1, 'Snacks y estaciones');
      else if (e.type === 'table_gifts') sumar('Mesa de regalos — elegir mesa', 1, 'Mesas y periqueras');
      else if (e.type === 'table_cake') sumar('Mesa de pastel — elegir mesa', 1, 'Mesas y periqueras');
      // table_photographers: la llevan los fotógrafos; solo se ubica en el croquis (no sale de bodega)
    });

    // Templete (por ejemplo, para dar altura a la mesa principal)
    // La mesa principal va sobre templete de madera (templetePiezas en la mesa principal; si no, queda pendiente)
    // sinTemplete en la mesa principal = va a nivel de piso (no se piden piezas ni queda pendiente)
    var sinTemplete = elements.some(function (e) { return MESAS_PRINCIPALES.test(e.type) && e.sinTemplete; });
    var princT = elements.filter(function (e) { return MESAS_PRINCIPALES.test(e.type) && !e.sinTemplete; });
    var piezasT = princT.reduce(function (s, e) { return s + (parseInt(e.templetePiezas, 10) || 0); }, 0);
    if (piezasT) sumar('Pieza de templete de madera', piezasT, 'Decoración y estructuras', 'templete de la mesa principal');
    else if (princT.length || (/templete/.test(textoBrief) && !sinTemplete)) {
      sumar('Pieza de templete de madera', '', 'Decoración y estructuras', 'POR CONFIRMAR: cuántas piezas' + (princT.length ? ' (mesa principal de ' + princT.map(function (e) { return e.w + ' × ' + e.h + ' m'; }).join(', ') + ')' : ''));
      pendientes.push('Templete: definir cuántas piezas de templete de madera se ocupan' + (princT.length ? ' para la mesa principal' : '') + '.');
    }
    // Aguas y bebidas que se sirven en vitrolero: uno por cada sabor
    var SABORES = [['agua fresca', /agua(s)? fresca/], ['margaritas', /margarita/], ['piñadas', /pinada/], ['limonada', /limonada/], ['naranjada', /naranjada/],
      ['jamaica', /jamaica/], ['horchata', /horchata/], ['tamarindo', /tamarindo/], ['agua de sabor', /agua(s)? de (sabor|frutas?)/]];
    var sabores = SABORES.filter(function (x) { return x[1].test(textoBrief); }).map(function (x) { return x[0]; });
    if (sabores.indexOf('agua fresca') > -1 && sabores.indexOf('agua de sabor') > -1) sabores.splice(sabores.indexOf('agua de sabor'), 1);
    var vitrVale = enVale(/vitrolero/) - enVale(/cuchara de vitrolero/);
    if (vitrVale > 0 && !(parseInt(b.vitroleros, 10) > 0)) {
      // Ya van en el vale: no se vuelve a pedir ni queda pendiente
    } else if (parseInt(b.vitroleros, 10) > 0) {
      sumar('Vitrolero (cristal pequeño o plástico grande)', parseInt(b.vitroleros, 10), 'Barra y cocina', sabores.length ? 'sabores: ' + sabores.join(', ') : '');
      if (!sabores.length) pendientes.push('Aguas: ' + b.vitroleros + ' vitroleros; definir de qué sabores.');
    } else if (sabores.length) {
      sumar('Vitrolero de cristal pequeño', sabores.length, 'Barra y cocina', 'uno por sabor: ' + sabores.join(', ') + ' (o vitrolero de plástico grande)');
      pendientes.push('Aguas: se sugiere 1 vitrolero por sabor (' + sabores.join(', ') + '). Si hay más sabores, uno más por cada sabor.');
    }
    // Café (p. ej. en la tornafiesta): cafeteras según brief.cafeteras; tazas y complementos quedan por definir
    // Lo que ya está en el vale (tazas, endulzante, cafeteras…) no se vuelve a preguntar
    if (/\bcafe\b/.test(textoBrief)) {
      var nCaf = parseInt(b.cafeteras, 10) || enVale(/cafetera/) || '';
      if (!enVale(/cafetera/)) sumar('Cafetera', nCaf, 'Barra y cocina', nCaf ? 'para el café' : 'POR CONFIRMAR: cuántas');
      var faltaCafe = [];
      if (!enVale(/taza|vaso.*desechable|desechable.*vaso|vasos desechables/)) faltaCafe.push('tazas (o vasos desechables)');
      if (!enVale(/azucar|endulzante|splenda|stevia/)) faltaCafe.push('azúcar');
      if (!enVale(/crema para cafe|sustituto de crema|coffee mate|crema de cafe/)) faltaCafe.push('crema');
      if (!enVale(/cucharita|cuchara cafetera|cuchara de cafe|agitador/)) faltaCafe.push('cucharitas');
      if (!nCaf) faltaCafe.push('cuántas cafeteras');
      if (faltaCafe.length) pendientes.push('Café: definir ' + faltaCafe.join(', ').replace(/, ([^,]*)$/, ' y $1') + '.');
    }
    // Hielo en barra que se menciona en el brief (extras, observaciones)
    // (si se menciona varias veces, manda la cantidad más alta, p. ej. "2 barras de hielo" en el campo hielo)
    var reHielo = /(\d+)?\s*barras? de hielo/g, mh, nHielo = 0;
    while ((mh = reHielo.exec(textoBrief))) nHielo = Math.max(nHielo, parseInt(mh[1], 10) || 1);
    if (nHielo) sumar('Hielo en barra', nHielo, 'Bebidas y hielo', 'mencionado en el brief');

    // Amenidades que salen de bodega
    var amen = (b.amenidades || []).map(norm);
    var ilumina = false;
    // Letras XV del plano que provee alguien más (proveeOtro) o que van sin focos: no se piden ni piden focos
    var letraXVPlano = ((d.layout && d.layout.elements) || []).find(function (e) { return e.type === 'giant_letters_xv'; });
    if (letraXVPlano && letraXVPlano.proveeOtro) {
      // la provee un proveedor externo: sale en el plano, no en la requisición
    } else if (amen.some(function (a) { return /letra gigante xv/.test(a); })) {
      var letraPlano = elements.find(function (e) { return e.type === 'giant_letters_xv' && e.inventario && e.inventario.articulo; });
      sumar(letraPlano ? letraPlano.inventario.articulo : 'Letra gigante XV (1.10 o 1.80 m)', 1, 'Letras gigantes');
      if (!(letraXVPlano && letraXVPlano.letrasSinFocos)) ilumina = true;
    }
    if (amen.some(function (a) { return /l-o-v-e|love/.test(a); })) {
      ['Letra gigante L', 'Letra gigante O', 'Letra gigante V', 'Letra gigante E'].forEach(function (l) { sumar(l, 1, 'Letras gigantes'); });
      ilumina = true;
    }
    if (amen.some(function (a) { return /corazon gigante/.test(a); })) { sumar('Corazon gigante', 1, 'Decoración y estructuras'); ilumina = true; }
    // Alfombra roja del brief: solo si no está ya en el plano (la del plano se cuenta abajo; no se duplica)
    if (amen.some(function (a) { return /alfombra roja/.test(a); }) && !elements.some(function (e) { return e.type === 'red_carpet'; })) sumar('Alfombra roja', 1, 'Decoración y estructuras');
    if (ilumina) {
      sumar('Focos para letras gigantes', '', 'Iluminación y eléctrico', 'POR CONFIRMAR: cuántos focos lleva cada letra');
      sumar('Extensión eléctrica', '', 'Iluminación y eléctrico', 'POR CONFIRMAR: cuántas');
      pendienteLetras();
    }

    // Barras: la barra fija es del venue (siempre está); las montables las lleva PEG.
    // En el plano, una barra es fija si su nombre dice "fija" o es parte de la plantilla del salón.
    var barras = elements.filter(function (e) { return e.type === 'bar_area'; });
    var fijas = barras.filter(function (e) { return e.bg2d || /fija/.test(norm(e.name)); }).length;
    var montables = barras.length - fijas;
    if (montables) {
      sumar('Barra montable', montables, 'Decoración y estructuras');
      sumar('Mesa tablón', montables, 'Mesas y periqueras', 'un tablón por barra montable');
      sumar('Bambalinas negras para tablon', montables, 'Mantelería', 'cubre el tablón de cada barra montable');
      if (enVale(/barra montable/) < montables) pendientes.push('Barras: ' + montables + ' montable' + (montables === 1 ? '' : 's') + ' (las lleva PEG)' + (fijas ? ' y ' + fijas + ' fija' + (fijas === 1 ? '' : 's') + ' del venue' : '') +
        '. Si una barra del plano es la fija del venue, ponle "fija" en el nombre para que no se cuente.');
    }
    var hayBarra = barras.length || (b.tipo_barra && b.tipo_barra.length) || /barra/.test(norm(b.esquema_bebidas || ''));
    if (hayBarra) {
      // Un kit por barra (fija o montable)
      var k = Math.max(1, barras.length);
      sumar('Tapete de bar cuadrado', k, 'Barra y cocina', '1 por barra');
      sumar('Tapete de bar largo', k, 'Barra y cocina', '1 por barra');
      ['Exprimidor de limon', 'Cuchillo de barra', 'Pica hielo', 'Pinzas para hielo', 'Tarja para hielo'].forEach(function (p) { sumar(p, k, 'Barra y cocina', k === 1 ? '1 kit de barra' : k + ' kits de barra (uno por barra)'); });
    }

    // ── Lo que se arma desde el plano ──
    var deTipo = function (re) { return elements.filter(function (e) { return re.test(e.type || ''); }); };
    // Back: su estructura es una portería
    var backs = elements.filter(function (e) { return /backdrop|back_/.test(e.type) || /\bback\b/i.test(e.name || ''); });
    backs.forEach(function (e) {
      var p = e.porteria === 'negra' ? 'Portería metálica negra' : e.porteria === 'dorada' ? 'Portería metálica dorada' : 'Portería metálica (dorada o negra)';
      sumar(p, 1, 'Decoración y estructuras', 'estructura del back');
    });
    // Alfombra roja colocada en el plano
    if (deTipo(/^red_carpet$/).length) sumar('Alfombra roja', deTipo(/^red_carpet$/).length, 'Decoración y estructuras');
    // Letras gigantes del plano con su texto (p. ej. "M & E"): las que hay en bodega se piden; las que no, quedan pendientes
    deTipo(/^giant_letters$/).forEach(function (e) {
      var letras = String(e.letras || '').toUpperCase().replace(/\s+/g, '').split('');
      if (!letras.length) { pendientes.push('Letras gigantes: indicar qué letras lleva "' + (e.name || 'Letras') + '".'); return; }
      var hay = { E: 1, L: 1, O: 1, V: 1 }, faltan = [];
      // letrasPorConfirmar: aún no se sabe si van; letrasSinFocos: van sin focos (no piden focos ni extensiones)
      var notaL = e.letras + (e.letrasPorConfirmar ? ' · POR CONFIRMAR si van' : '') + (e.letrasSinFocos ? ' · sin focos' : '');
      letras.forEach(function (l) { if (hay[l]) sumar('Letra gigante ' + l, 1, 'Letras gigantes', notaL); else faltan.push(l === '&' ? '"&"' : l); });
      if (e.letrasPorConfirmar) pendientes.push('Letras gigantes "' + e.letras + '": por confirmar si van' + (e.letrasSinFocos ? ' (si van, sin focos)' : '') + (faltan.length ? '; en bodega solo hay E, L, O, V y XV, falta quién consigue ' + faltan.join(', ') : '') + '.');
      else if (faltan.length) pendientes.push('Letras gigantes "' + e.letras + '": en bodega solo hay E, L, O, V y XV; confirmar si van y quién consigue ' + faltan.join(', ') + '.');
      if (!e.letrasSinFocos) ilumina = true;
    });
    if (ilumina && !items.some(function (i) { return i.nombre === 'Focos para letras gigantes'; })) {
      sumar('Focos para letras gigantes', '', 'Iluminación y eléctrico', 'POR CONFIRMAR: cuántos focos lleva cada letra');
      sumar('Extensión eléctrica', '', 'Iluminación y eléctrico', 'POR CONFIRMAR: cuántas');
      pendienteLetras();
    }
    if (!ilumina && !enVale(/extension/)) pendientes.push('Extensiones eléctricas: definir si se llevan y cuántas.');
    // Chisperos colocados en el plano
    var chisperos = deTipo(/^sparklers$/).length;
    var provChisp = (d.proveedores || []).find(function (p) { return /chispero/.test(norm((p.servicio || '') + ' ' + (p.servicioOtro || ''))); });
    var minutoChisp = norm((d.minuto || []).map(function (m) { return m.actividad + ' ' + (m.responsable || ''); }).join(' '));
    // Si el minuto ya dice quién los detona ("detona …"), no queda nada pendiente de los chisperos
    if (chisperos && !(/chispero/.test(minutoChisp) && /detona/.test(minutoChisp))) pendientes.push('Chisperos: ' + chisperos + ' en el plano; ' + (provChisp ? 'los proporciona ' + provChisp.nombre + '; confirmar' : 'confirmar proveedor,') + (/chispero/.test(norm((d.minuto || []).map(function (m) { return m.actividad; }).join(' '))) ? ' quién los detona (el momento ya está en el minuto a minuto).' : ' en qué momento se detonan y quién los detona.'));
    // Periqueras: llevan sombrilla solo las marcadas en el plano (periquera con sombrilla); cada sombrilla con su base
    var nPeri = L.coctel.filter(function (e) { return e.type !== 'lounge_set'; }).length;
    if (nPeri) {
      var conSombrilla = L.coctel.filter(function (e) { return /umbrella/.test(e.type); }).length;
      if (conSombrilla) sumar('Base para sombrilla', conSombrilla, 'Salas y sombrillas', 'una por sombrilla');
      var periSinModelo = L.coctel.filter(function (e) { return e.type !== 'lounge_set' && !(e.inventario && e.inventario.mesa); }).length;
      if (periSinModelo) pendientes.push('Periqueras: definir cuántas de las ' + nPeri + ' van de madera y cuántas de metal.');
    }

    // ── Por mesero: descanso, charola de bar y charola de grasa (1 de cada uno) ──
    var meseros = (d.staff || []).filter(function (p) { return /mesero/i.test(p.rol || ''); }).length;
    sumar('Descanso (madera o metálico)', meseros || '', 'Mesas y periqueras', '1 por mesero');
    sumar('Charola de bar', meseros || '', 'Barra y cocina', '1 por mesero');
    sumar('Charola de grasa', meseros || '', 'Barra y cocina', '1 por mesero');
    if (!meseros) pendientes.push('Meseros: faltan en el staff; con ellos se calculan descansos (de madera o metálicos), charolas de bar y de grasa (1 de cada uno por mesero).');
    // Jarras de plástico con tapa: una por mesa
    var nMesas = L.banquete.length + L.principal.length;
    if (nMesas && !enVale(/jarra/)) {
      var nJarras = parseInt(b.jarras, 10) || '';
      sumar('Jarra de plástico', nJarras, 'Barra y cocina', nJarras ? 'con tapa' : 'con tapa · POR CONFIRMAR cuántas (hay ' + nMesas + ' mesas)');
      if (!nJarras) pendientes.push('Jarras de plástico con tapa: definir cuántas se envían (hay ' + nMesas + ' mesas con la principal).');
    }
    // Limpieza
    var faltaLimpieza = [];
    if (!enVale(/bolsas? de basura/)) { sumar('Bolsas de basura', '', 'Limpieza', 'POR CONFIRMAR: cuántas'); faltaLimpieza.push('bolsas de basura'); }
    if (!enVale(/fibra|esponja/)) { sumar('Esponja / fibra para trastes', '', 'Limpieza', 'POR CONFIRMAR: cuántas'); faltaLimpieza.push('fibras para trastes'); }
    if (faltaLimpieza.length) pendientes.push('Limpieza: definir cuántas ' + faltaLimpieza.join(' y ') + '.');

    // ── Bebidas, hielo e insumos ── (lo contado en el vale o lo anotado en el brief ya no se pregunta)
    // brief.garrafones / brief.hielo / brief.fruta: texto del planner (p. ej. "llegan directo con proveedor externo", "no se manda")
    if (hayBarra || /cerveza|whisk|tequila|refresco|bebida/.test(textoBrief)) {
      if (!enVale(/agua mineral|coca|refresco|manzana|toronja|squirt|sprite|ginger|tonica/)) pendientes.push('Bebidas y mezcladores: definir cuántos de agua mineral, Coca-Cola, refresco de manzana y de toronja, jugo de limón y azúcar.');
      if (!String(b.garrafones || '').trim() && !enVale(/garrafon/)) pendientes.push('Garrafones: cuántos, si van llenos o vacíos y quién los surte.');
      var hieloTxt = String(b.hielo || '').trim();
      if (!hieloTxt && !enVale(/hielo en cubo|bolsas? de hielo/)) pendientes.push('Hielo: cuántas barras y cuántas bolsas de hielo en cubo, y quién las deja.');
      else if (hieloTxt && !/\d/.test(hieloTxt) && !enVale(/hielo en cubo|bolsas? de hielo/)) pendientes.push('Hielo: ' + hieloTxt.replace(/\.$/, '') + '; definir cuántas bolsas de hielo en cubo.');
      if (!String(b.fruta || '').trim() && !enVale(/fruta|limon(es)? (real|natural|entero)|naranja/)) pendientes.push('Fruta: si se manda, cuál y qué cantidad.');
    }
    // Copas: con vaso solamente, o con brindis en el minuto a minuto
    var hayCopa = L.banquete.concat(L.principal).some(function (e) {
      var c = e.mesaConfig || {};
      return [c.cristal, c.cristal2].some(function (x) { return x && x !== 'ninguno' && !/cubero|old|vaso/.test(x); });
    });
    var hayBrindis = (d.minuto || []).some(function (m) { return /brindis/i.test(m.actividad || ''); });
    if (!hayCopa) pendientes.push('Copas: falta definir qué copas llevan las mesas' + (hayBrindis ? ' (hay brindis en el minuto a minuto)' : '') + '.');
    // Pétalos y conos para una dinámica
    var textoMinuto = norm((d.minuto || []).map(function (m) { return m.actividad; }).join(' '));
    if (/petalo|conos?\b/.test(textoBrief + ' ' + textoMinuto)) pendientes.push('Pétalos y conos: definir quién los surte y quién los reparte a los invitados.');
    // Pastel: si hay pastel en el minuto o el brief, falta saber quién lo provee y a qué hora llega
    var provs = d.proveedores || [];
    var provPastel = provs.find(function (p) { return /pastel/.test(norm((p.servicio || '') + ' ' + (p.nombre || '') + ' ' + (p.servicioOtro || ''))); });
    if (/pastel/.test(textoMinuto + ' ' + textoBrief)) {
      var llega = provPastel && (provPastel.llegada || provPastel.llega || provPastel.hora);
      if (!provPastel) pendientes.push('Pastel: definir quién lo provee y a qué hora llega.');
      else if (!llega) pendientes.push('Pastel: definir a qué hora llega (lo provee ' + (provPastel.nombre || provPastel.servicio) + ').');
    }
    // Kit de fiesta
    if (/infantil|xv|cumple/.test(norm(b.tipo_evento || '')) && !/kit de fiesta/.test(textoBrief) && !enVale(/kit de fiesta/)) pendientes.push('Kit de fiesta (pulseras, gorros, globos): definir si habrá y cuántos.');
    // Montaje complementario (otra mesa, silla o plato base para algunas mesas): mientras ninguna mesa lo tenga
    // asignado (mesaConfig.montaje = 'complementario'), se pide qué mesas lo llevan y cuántas piezas de cada cosa
    var compl = String((d.montaje && d.montaje.complementario) || '').trim();
    if (compl && !L.banquete.some(function (e) { return e.mesaConfig && e.mesaConfig.montaje === 'complementario'; })) {
      pendientes.unshift('MONTAJE COMPLEMENTARIO (' + compl.replace(/\s+/g, ' ').replace(/\.$/, '') + '). Falta definir: ' +
        '1) qué mesas lo llevan (números de mesa); 2) cuántas piezas de cada cosa de ese montaje (mesas, sillas de cada modelo y platos base). ' +
        'Las demás mesas van con el montaje principal.');
    }
    // Fotos del montaje
    if (!((d.montaje && d.montaje.fotos) || []).length) pendientes.push('Faltan las fotos del montaje (álbum del brief).');

    // Lugares contra invitados
    if (invitados && L.total !== invitados) {
      pendientes.unshift('El plano tiene ' + L.total + ' lugares (mesas + principal) y son ' + invitados + ' invitados: usa "Cuadrar sillas con invitados" para ajustar las mesas en el plano. ' +
        'El plano refleja lo que debe haber: de ahí salen las cantidades por lugar.');
    }
    // Se maquetan y calculan los invitados contratados (brief), estén o no confirmados: la falta de lista no es pendiente
    // Lo que el anfitrión tiene que afinar (también lo ve en su minuto a minuto)
    (d.pendientesAnfitrion || []).forEach(function (p) { if (p) pendientes.push('Con el anfitrión: ' + p); });
    // Lo que anota el planner en el brief (un pendiente por renglón; solo lo ve el equipo)
    String(b.pendientes_planner || '').split('\n').forEach(function (p) { if (p.trim()) pendientes.push('Planner: ' + p.trim()); });
    // Lo que trae el anfitrión (data.aportaAnfitrion): sugerencias por aprobar, horarios faltantes de aprobados y revisión en el plano
    var aporta = d.aportaAnfitrion && typeof d.aportaAnfitrion === 'object' ? d.aportaAnfitrion : null;
    var aportaIdsActivos = {};
    var horaAporta = function (h) {
      var t = String(h || '').trim();
      if (!t) return '';
      return (window.PEGEventos && window.PEGEventos.hora12) ? window.PEGEventos.hora12(t) : t;
    };
    if (aporta) {
      (Array.isArray(aporta.servicios) ? aporta.servicios : []).forEach(function (s) {
        if (!s || typeof s !== 'object') return;
        var srvN = norm(s.servicio);
        var nom = String(s.servicio || s.proveedor || '').trim();
        if (!nom && !s.quitar) return;
        var est = s.estado || 'pendiente';
        if (est === 'aprobado' && !s.quitar) {
          if (srvN) aportaIdsActivos[srvN] = true;
          if (!String(s.hora || '').trim()) {
            pendientes.push('Del anfitrión: ' + nom + ' — falta la hora (y de llegada/instalación)');
          }
        } else if (s.quitar) {
          if (srvN) aportaIdsActivos[srvN] = true;
          pendientes.push('Aprobar sugerencia del anfitrión: quitar ' + (nom || 'servicio'));
        } else if (est === 'pendiente') {
          var hr = horaAporta(s.hora);
          pendientes.push('Aprobar sugerencia del anfitrión: ' + nom + (hr ? ' (' + hr + ')' : ''));
        }
      });
      var al = aporta.alimentos && typeof aporta.alimentos === 'object' ? aporta.alimentos : null;
      var hayAl = !!(al && (String(al.tipo || '').trim() || String(al.descripcion || '').trim() || String(al.hora || '').trim() || String(al.fin || '').trim() || String(al.notas || '').trim()));
      if (al && (hayAl || al.quitar)) {
        var estAl = al.estado || 'pendiente';
        if (estAl === 'aprobado' && !al.quitar) {
          if ((String(al.tipo || '').trim() || String(al.descripcion || '').trim()) && !String(al.hora || '').trim()) {
            pendientes.push('Del anfitrión: alimentos — falta horario');
          }
        } else if (al.quitar) {
          pendientes.push('Aprobar sugerencia del anfitrión: quitar Alimentos');
        } else if (estAl === 'pendiente') {
          var hrAl = horaAporta(al.hora);
          var lblAl = 'Alimentos' + (String(al.tipo || '').trim() ? ' — ' + String(al.tipo).trim() : '');
          pendientes.push('Aprobar sugerencia del anfitrión: ' + lblAl + (hrAl ? ' (' + hrAl + ')' : ''));
        }
      }
      var beb = aporta.bebidas && typeof aporta.bebidas === 'object' ? aporta.bebidas : null;
      var hayBeb = !!(beb && (String(beb.descripcion || '').trim() || String(beb.notas || '').trim()));
      if (beb && (hayBeb || beb.quitar)) {
        var estBeb = beb.estado || 'pendiente';
        if (beb.quitar) {
          pendientes.push('Aprobar sugerencia del anfitrión: quitar Bebidas');
        } else if (estBeb === 'pendiente') {
          pendientes.push('Aprobar sugerencia del anfitrión: Bebidas');
        }
      }
      (Array.isArray(aporta.insumos) ? aporta.insumos : []).forEach(function (it) {
        if (!it || typeof it !== 'object') return;
        var nomI = String(it.insumo || '').trim();
        if (!nomI && !it.quitar) return;
        var estI = it.estado || 'pendiente';
        if (it.quitar) {
          pendientes.push('Aprobar sugerencia del anfitrión: quitar ' + (nomI || 'insumo'));
        } else if (estI === 'pendiente') {
          pendientes.push('Aprobar sugerencia del anfitrión: ' + nomI + (it.cantidad ? ' (' + String(it.cantidad).trim() + ')' : ''));
        }
      });
      (Array.isArray(aporta.archivos) ? aporta.archivos : []).forEach(function (f) {
        if (f && f.url && !f.revisado) {
          pendientes.push('El anfitrión subió ' + (f.nombre || 'un archivo') + ': revisa y pásalo al minuto');
        }
      });
    }
    // Elementos del plano ligados al anfitrión (se revisan sobre todos los elementos, incluidos los proveeOtro)
    var allElements = (d.layout && d.layout.elements) || [];
    allElements.forEach(function (el) {
      if (!el || typeof el !== 'object') return;
      if (el.porRevisar) {
        pendientes.push('Revisar en el plano: ' + (el.name || el.type || 'Elemento') + ' — lo agregó el anfitrión; elige su lugar, modelo 3D y cómo se ve en el croquis');
      } else if (el.aportaId && !aportaIdsActivos[norm(el.aportaId)]) {
        var srvLabel = String(el.name || el.aportaId).replace(/\s*\(\d{1,2}:\d{2}\s*[AP]M\)\s*$/i, '').trim() || el.aportaId;
        pendientes.push('El anfitrión quitó «' + srvLabel + '»: revisa si se elimina del plano');
      }
    });
    if (copasSinReparto) pendientes.push('Copas: hay mesas con dos copas sin reparto definido; se calculó mitad y mitad (una copa por lugar). Indica en la mesa cuántos lugares llevan la copa 1.');
    return { items: items, pendientes: pendientes, lugares: L };
  }

  // Cambios de sillas para que los lugares (mesas + principal) sean exactamente los invitados.
  // Se quita (o agrega) una silla por mesa empezando por la mesa 1, sin bajar de 8 ni pasar de 12.
  // Devuelve { cambios: [{ id, mesa, antes, despues }], falta } (falta ≠ 0 si no alcanzó con 8–12 por mesa).
  function cuadrar(elements, invitados) {
    var L = lugares(elements, invitados);
    var dif = L.total - invitados, cambios = {};
    var mesas = L.banquete.slice().sort(function (a, b) {
      return ((a.mesaConfig && parseInt(a.mesaConfig.mesaNum, 10)) || 999) - ((b.mesaConfig && parseInt(b.mesaConfig.mesaNum, 10)) || 999);
    });
    var sillas = function (e) { return cambios[e.id] ? cambios[e.id].despues : (parseInt(e.chairs, 10) || 0); };
    var guard = 0;
    while (dif !== 0 && mesas.length && guard++ < 1000) {
      var movio = false;
      for (var i = 0; i < mesas.length && dif !== 0; i++) {
        var e = mesas[i], n = sillas(e);
        if (dif > 0 && n > 8) { n--; dif--; } else if (dif < 0 && n < 12) { n++; dif++; } else continue;
        cambios[e.id] = { id: e.id, mesa: e.mesaConfig && e.mesaConfig.mesaNum, antes: cambios[e.id] ? cambios[e.id].antes : (parseInt(e.chairs, 10) || 0), despues: n };
        movio = true;
      }
      if (!movio) break;
    }
    return { cambios: Object.keys(cambios).map(function (k) { return cambios[k]; }), falta: dif };
  }

  // Al elegir una opción en la requisición se guarda en estos elementos del plano (element.inventario[clave])
  var ELEGIR_EN_PLANO = {
    'Mesa rectangular de madera (miel o nogal)': { clave: 'mesa', filtro: function (e) { return e.type === 'table_rectangular' || e.type === 'table_campirana'; } },
    'Silla cross back (miel o nogal)': { clave: 'silla', filtro: function (e) { return e.mesaConfig && e.mesaConfig.tipoSilla === 'crossback'; } },
    'Silla metálica (Boss o Lotus)': { clave: 'silla', filtro: function (e) { return e.mesaConfig && e.mesaConfig.tipoSilla === 'metalica'; } },
    'Sillón principal (elegir color)': { clave: 'silla', filtro: function (e) { return e.mesaConfig && e.mesaConfig.tipoSilla === 'princesa'; } },
    'Periquera (madera o metal)': { clave: 'mesa', filtro: function (e) { return /^table_periquera/.test(e.type); } },
    'Banco alto (elegir modelo)': { clave: 'silla', filtro: function (e) { return /^table_periquera/.test(e.type); } },
    'Números de mesa (acrílico o madera)': { clave: 'numero', filtro: function (e) { return e.mesaConfig && parseInt(e.mesaConfig.mesaNum, 10) > 0; } },
    'Letra gigante XV (1.10 o 1.80 m)': { clave: 'articulo', filtro: function (e) { return e.type === 'giant_letters_xv'; } }
  };
  // Color de la madera en el croquis según el tono elegido
  function colorMadera(nombre) {
    var n = norm(nombre);
    return /miel/.test(n) ? '#B07A3B' : /nogal/.test(n) ? '#5C3A21' : null;
  }

  // Servicios que deben tener su lugar en el plano: [nombre, cómo se escribe, tipo de elemento]
  var SERVICIOS_PLANO = [
    ['DJ', /(^|[^a-z])dj([^a-z]|$)/, /^dj_booth$/, 'dj_booth'], ['Pista de baile', /pista/, /^dancefloor/, 'dancefloor'],
    ['Cabina inflable', /cabina inflable|inflable de fotos/, /^photobooth_inflatable$/, 'photobooth_inflatable'], ['Cabina 360°', /cabina 360|(^|[^/] )360( |°|$)/, /^photobooth_360$/, 'photobooth_360'],
    ['Espejo selfie', /espejo/, /^photobooth_mirror$/, 'photobooth_mirror'], ['Robot LED', /robot/, /^robot_led$/, 'robot_led'],
    ['Chisperos', /chispero/, /^sparklers$/, 'sparklers'], ['Grupo norteño', /norteno/, /^vendor_norteno$/, 'vendor_norteno'],
    ['Grupo versátil', /versatil/, /^vendor_versatil$/, 'vendor_versatil'], ['Banda', /(^|[^a-z])banda([^a-z]|$)/, /^vendor_banda$/, 'vendor_banda'],
    ['Mariachi', /mariachi/, /^vendor_mariachi$/, 'vendor_mariachi'], ['Chinelos', /chinelo/, /^vendor_chinelos$/, 'vendor_chinelos'],
    ['Saxofonista', /saxo/, /^vendor_saxo$/, 'vendor_saxo'], ['Show men (cabezones)', /cabezones|show ?men/, /^showmen/, 'showmen_inflatables'],
    ['Letras XV', /letras? (gigantes? )?xv/, /^giant_letters_xv$/, 'giant_letters_xv']
  ];
  // Lo que no cuadra entre el plano, el minuto a minuto y el brief.
  // Devuelve [{ texto, agregar: tipo de elemento que falta en el plano (opcional) }]
  function diferencias(ev, elements) {
    var d = ev.data || {}, b = d.brief || {}, out = [];
    var invitados = parseInt(b.invitados, 10) || 0;
    var L = lugares(elements, invitados);
    if (invitados && L.total !== invitados) out.push({ texto: 'Lugares: el plano tiene ' + L.total + ' (mesas + principal) y son ' + invitados + ' invitados.', cuadrar: true });
    var fuentes = [
      ['el minuto a minuto', (d.minuto || []).map(function (r) { return r.actividad; })],
      ['los proveedores', (d.proveedores || []).map(function (p) { return [p.servicio, p.nombre].join(' '); })],
      ['las amenidades del brief', b.amenidades || []]
    ];
    SERVICIOS_PLANO.forEach(function (sv) {
      if (elements.some(function (e) { return sv[2].test(e.type || ''); })) return;
      var donde = fuentes.filter(function (f) { return f[1].some(function (t) { return sv[1].test(norm(t)); }); }).map(function (f) { return f[0]; });
      if (donde.length) out.push({ texto: sv[0] + ': está en ' + donde.join(' y ') + ', pero no tiene lugar en el plano.', agregar: sv[3], nombre: sv[0] });
    });
    return out;
  }

  window.PEGCalculo = { calcular: calcular, lugares: lugares, cuadrar: cuadrar, diferencias: diferencias, ELEGIR_EN_PLANO: ELEGIR_EN_PLANO, colorMadera: colorMadera };
})();

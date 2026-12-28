/* Código que Jefatura pega en el Apps Script de la hoja de calibraciones */
window.ENLACE=(url,llave,clave,pag='https://francotoledo55.github.io/Traslados-de-Equipos/')=>`/**
 * ENLACE CON TRASLADO DE EQUIPOS
 * Envía el inventario, la calibración y la revisión F12 a la app de traslados, y anota aquí quién tiene cada equipo.
 * En Inventario de equipos solo escribe: Ubicación, Estado, Asignado a, Proyecto, Desde, Hoja F9, Actualizado por, Actualizado el.
 * En Equipos solo escribe: Ubicación, mientras el equipo está fuera; al volver repone el texto original.
 * El registro de salidas de esta app queda solo de consulta: se lleva en la app de traslados.
 * Ejecuta una vez la función activarEnlaceTraslados. Para detenerlo: detenerEnlaceTraslados.
 */
const TRASLADOS_URL = '${url}/rest/v1/rpc/enlace_calibraciones';
const TRASLADOS_LLAVE = '${llave}';
const TRASLADOS_CLAVE = '${clave}';
const TRASLADOS_PAGINA = '${pag}';

/* Un solo lugar para trasladar: estas acciones se registran en la app de traslados. */
['apiRegistrarSalida', 'apiTransferirEquipos', 'apiRegistrarRetorno', 'apiAnularSalida', 'apiCorregirHojaF9'].forEach(n => {
  if (typeof globalThis[n] !== 'function') return;
  globalThis[n] = () => { throw new Error('Los traslados se registran en la app Traslado de equipos: ' + TRASLADOS_PAGINA); };
  globalThis[n].enTraslados = true;
});
if (typeof globalThis.doGet === 'function') {
  const paginaCalibraciones = globalThis.doGet;
  globalThis.doGet = e => {
    const s = paginaCalibraciones(e);
    try {
      return s.setContent(s.getContent().replace('Selecciona equipos en la vista Equipos y pulsa «Registrar salida».', 'Las salidas se registran en la app Traslado de equipos, sección Formato F9.')
        + '<style>#iv-salida,#iv-d-sal,#iv-d-tra,#iv-d-ret,[data-ivret],[data-ivanu],[data-ivanuc],[data-ivcor],[data-ivtra],[data-ivgs]{display:none!important}</style>'
        + '<script>(function(){var b=document.getElementById("iv-salida");if(!b)return;var a=document.createElement("a");a.className="btn primary";a.id="iv-traslados";a.href="' + TRASLADOS_PAGINA + '";a.target="_blank";a.rel="noopener";a.style.textDecoration="none";a.textContent="Trasladar equipos";b.parentNode.insertBefore(a,b)})()</' + 'script>');
    } catch (x) { return s; }
  };
}

function activarEnlaceTraslados() {
  detenerEnlaceTraslados();
  enlazarTraslados();
  console.log(typeof apiRegistrarSalida === 'function' && apiRegistrarSalida.enTraslados ? 'Registro de salidas de esta app: solo consulta.' : 'ATENCIÓN: el registro de salidas de esta app sigue activo. Coloque este código al final del archivo principal.');
  ScriptApp.newTrigger('enlazarTraslados').timeBased().everyMinutes(15).create();
}

function detenerEnlaceTraslados() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'enlazarTraslados').forEach(t => ScriptApp.deleteTrigger(t));
}

function enlazarTraslados() {
  const candado = LockService.getScriptLock();
  if (!candado.tryLock(20000)) return;
  try {
    const ss = SpreadsheetApp.getActive(), zona = ss.getSpreadsheetTimeZone();
    const tabla = nombre => {
      const h = ss.getSheetByName(nombre);
      if (!h) throw new Error('No existe la pestaña ' + nombre);
      const v = h.getDataRange().getValues(), t = v[0].map(x => String(x).trim());
      const i = n => { const k = t.indexOf(n); if (k < 0) throw new Error('Falta la columna ' + n + ' en ' + nombre); return k; };
      return { h, v, i };
    };
    const txt = x => String(x === null || x === undefined ? '' : x).trim();
    const fecha = x => {
      if (x instanceof Date) return Utilities.formatDate(x, zona, 'yyyy-MM-dd');
      const m = /^(\\d{1,2})\\/(\\d{1,2})\\/(\\d{4})$/.exec(txt(x));
      return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : '';
    };
    const I = tabla('Inventario de equipos'), E = tabla('Equipos'), F = tabla('Familias de inventario'), P = tabla('Proyectos'), G = tabla('Personal de proyectos');
    /* pestañas y columnas que pueden faltar: se leen vacías */
    const filas = nombre => {
      const h = ss.getSheetByName(nombre);
      if (!h) return [];
      const v = h.getDataRange().getValues(), t = v[0].map(x => String(x).trim());
      return v.slice(1).map(f => n => t.indexOf(n) < 0 ? '' : f[t.indexOf(n)]);
    };
    const vence = {}, inter = {}, extra = {}, INT = 'Calibración intermedia';
    /* calibración realizada con certificado pendiente: la visita más reciente de cada programa */
    const hecha = {};
    filas('Visitas').forEach(g => {
      const k = txt(g('Código')) + '|' + (txt(g('Programa')) === INT ? 'i' : 'c'), d = fecha(g('Fecha real'));
      if (txt(g('Estado')) === 'Realizado, certificado pendiente' && d && d > (hecha[k] || '')) hecha[k] = d;
    });
    /* última revisión F12 confirmada de cada programa; los borradores no cuentan */
    const rev = {};
    filas('Verificaciones F12').forEach(g => {
      const dec = txt(g('Decisión'));
      if (!dec || /^borrador/i.test(dec)) return;
      const k = txt(g('Código')) + '|' + (txt(g('Programa')) === INT ? 'i' : 'c'), o = fecha(g('Fecha de calibración')) + fecha(g('Fecha de revisión'));
      if (!rev[k] || o >= rev[k].o) rev[k] = { o, mal: dec === 'No conforme' || dec === 'Rechazado' ? dec.toLowerCase() : txt(g('Equipo apto para uso')) === 'No' ? 'no apto' : '', cert: txt(g('Certificado')) };
    });
    filas('Equipos').forEach(g => {
      const c = txt(g('Código')), est = txt(g('Estado')), mal = [rev[c + '|c'], rev[c + '|i']].filter(r => r && r.mal)[0];
      const pend = (p, ultima) => { const d = hecha[c + '|' + p] || ''; return d > fecha(g(ultima)) ? d : ''; };
      const cert = (a, b) => txt(g(a)) ? [txt(g(a)), txt(g(b))] : [];
      extra[c] = {
        pc: pend('c', 'Última calibración'), pi: pend('i', 'Última calibración intermedia'),
        na: mal ? 'certificado ' + mal.cert + ' ' + mal.mal + ' en la revisión F12' : est === 'Fuera de servicio' ? 'fuera de servicio en el programa de calibración' : est === 'En calibración externa' ? 'en calibración externa' : '',
        ce: cert('Certificado', 'Enlace certificado'), cx: cert('Certificado intermedia', 'Enlace certificado intermedia')
      };
    });
    E.v.slice(1).forEach(f => {
      const c = txt(f[E.i('Código')]);
      vence[c] = fecha(f[E.i('Próxima calibración')]);
      inter[c] = txt(f[E.i('Requiere calibración intermedia')]) === 'Sí' ? fecha(f[E.i('Verificación intermedia')]) : '';
    });
    const nomFam = {};
    F.v.slice(1).forEach(f => { nomFam[txt(f[F.i('Familia')])] = txt(f[F.i('Descripción')]); });
    const datos = f => {
      const s = txt(f[I.i('Serie')]), d = txt(f[I.i('Descripción')]), fam = txt(f[I.i('Familia')]);
      return [d !== nomFam[fam] ? d : '', txt(f[I.i('Marca')]), txt(f[I.i('Modelo')]), s && s !== 'N/A' ? 'serie ' + s : ''].filter(x => x && x !== 'N/A').join(', ');
    };
    const cuerpo = {
      equipos: I.v.slice(1).filter(f => txt(f[I.i('Código')])).map(f => { const c = txt(f[I.i('Código')]); return [c, txt(f[I.i('Familia')]), datos(f), vence[c] || '', txt(f[I.i('Estado')]), txt(f[I.i('Proyecto')]), inter[c] || '', extra[c] || {}]; }),
      familias: Object.keys(nomFam).filter(k => k).map(k => [k, nomFam[k]]),
      proyectos: P.v.slice(1).map(f => [txt(f[P.i('Código')]), txt(f[P.i('Nombre')]), txt(f[P.i('Activo')])]),
      personal: G.v.slice(1).map(f => [txt(f[G.i('Nombre')]), txt(f[G.i('Cargo')]), txt(f[G.i('Activo')])])
    };
    const r = UrlFetchApp.fetch(TRASLADOS_URL, { method: 'post', contentType: 'application/json', headers: { apikey: TRASLADOS_LLAVE }, payload: JSON.stringify({ p_clave: TRASLADOS_CLAVE, p: cuerpo }), muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw new Error('Traslados respondió: ' + r.getContentText().slice(0, 300));
    const movidos = JSON.parse(r.getContentText()).movidos, fila = {};
    I.v.forEach((f, k) => { if (k) fila[txt(f[I.i('Código')])] = k; });
    let cambios = 0;
    const filaE = {}, memo = PropertiesService.getScriptProperties();
    E.v.forEach((f, k) => { if (k) filaE[txt(f[E.i('Código')])] = k; });
    movidos.forEach(([codigo, estado, lugar, persona, proyecto, desde, , hoja]) => {
      const q = filaE[codigo];
      if (q) {
        /* programa de calibración: dónde está el equipo mientras está fuera */
        const u = E.i('Ubicación'), hoy = txt(E.v[q][u]), llave = 'TRASLADOS_UBIC_' + codigo, antes = memo.getProperty(llave), pone = lugar || antes;
        if (lugar && antes === null) memo.setProperty(llave, hoy);
        if ((lugar || antes !== null) && pone !== hoy) {
          E.h.getRange(q + 1, u + 1).setValue(pone);
          if (typeof bitacora_ === 'function') bitacora_(ss, [['App Traslado de equipos', lugar ? 'Equipo fuera del laboratorio' : 'Equipo de regreso', codigo, 'Ubicación', hoy, pone]]);
        }
        if (!lugar && antes !== null) memo.deleteProperty(llave);
      }
      const k = fila[codigo];
      if (!k) return;
      const nuevo = { 'Ubicación': lugar || 'LAB-COLON', 'Estado': estado, 'Asignado a': persona, 'Proyecto': proyecto, 'Desde': desde };
      if (hoja !== undefined) nuevo['Hoja F9'] = hoja;
      let toco = false;
      Object.keys(nuevo).forEach(n => {
        const actual = n === 'Desde' ? fecha(I.v[k][I.i(n)]) : txt(I.v[k][I.i(n)]);
        if (actual === nuevo[n]) return;
        const p = nuevo[n].split('-');
        I.h.getRange(k + 1, I.i(n) + 1).setValue(n === 'Desde' && nuevo[n] ? new Date(+p[0], p[1] - 1, +p[2]) : nuevo[n]);
        toco = true;
      });
      if (toco) {
        I.h.getRange(k + 1, I.i('Actualizado por') + 1).setValue('App Traslado de equipos');
        I.h.getRange(k + 1, I.i('Actualizado el') + 1).setValue(new Date());
        cambios++;
      }
    });
    console.log('Inventario enviado: ' + cuerpo.equipos.length + '. Filas actualizadas: ' + cambios);
  } finally { candado.releaseLock(); }
}
`;

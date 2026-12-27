/* Código que Jefatura pega en el Apps Script de la hoja de calibraciones */
window.ENLACE=(url,llave,clave)=>`/**
 * ENLACE CON TRASLADO DE EQUIPOS
 * Envía el inventario a la app de traslados y anota aquí quién tiene cada equipo.
 * Solo escribe en: Ubicación, Estado, Asignado a, Proyecto, Desde, Actualizado por, Actualizado el.
 * Ejecuta una vez la función activarEnlaceTraslados. Para detenerlo: detenerEnlaceTraslados.
 */
const TRASLADOS_URL = '${url}/rest/v1/rpc/enlace_calibraciones';
const TRASLADOS_LLAVE = '${llave}';
const TRASLADOS_CLAVE = '${clave}';

function activarEnlaceTraslados() {
  detenerEnlaceTraslados();
  enlazarTraslados();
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
    const vence = {}, inter = {};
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
      equipos: I.v.slice(1).filter(f => txt(f[I.i('Código')])).map(f => { const c = txt(f[I.i('Código')]); return [c, txt(f[I.i('Familia')]), datos(f), vence[c] || '', txt(f[I.i('Estado')]), txt(f[I.i('Proyecto')]), inter[c] || '']; }),
      familias: Object.keys(nomFam).filter(k => k).map(k => [k, nomFam[k]]),
      proyectos: P.v.slice(1).map(f => [txt(f[P.i('Código')]), txt(f[P.i('Nombre')]), txt(f[P.i('Activo')])]),
      personal: G.v.slice(1).map(f => [txt(f[G.i('Nombre')]), txt(f[G.i('Cargo')]), txt(f[G.i('Activo')])])
    };
    const r = UrlFetchApp.fetch(TRASLADOS_URL, { method: 'post', contentType: 'application/json', headers: { apikey: TRASLADOS_LLAVE }, payload: JSON.stringify({ p_clave: TRASLADOS_CLAVE, p: cuerpo }), muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw new Error('Traslados respondió: ' + r.getContentText().slice(0, 300));
    const movidos = JSON.parse(r.getContentText()).movidos, fila = {};
    I.v.forEach((f, k) => { if (k) fila[txt(f[I.i('Código')])] = k; });
    let cambios = 0;
    movidos.forEach(([codigo, estado, lugar, persona, proyecto, desde]) => {
      const k = fila[codigo];
      if (!k) return;
      const nuevo = { 'Ubicación': lugar || 'LAB-COLON', 'Estado': estado, 'Asignado a': persona, 'Proyecto': proyecto, 'Desde': desde };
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

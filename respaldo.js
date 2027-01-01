/* Código que Jefatura pega en un proyecto nuevo de Apps Script: copia diaria a su Google Drive */
window.RESPALDO=(url,llave,clave)=>`/**
 * RESPALDO DIARIO DE TRASLADO DE EQUIPOS
 * Cada noche guarda en su Google Drive, carpeta "Respaldo Traslado de equipos":
 *   - una hoja legible con inventario, movimientos y constancias
 *   - una copia completa de los datos (se conservan 60 días y la primera de cada mes)
 *   - las firmas y fotografías nuevas
 * Solo lee la app; no modifica ningún registro.
 * Ejecute una vez la función activarRespaldo. Para detenerlo: detenerRespaldo.
 */
const RESPALDO_URL = '${url}/rest/v1/rpc/respaldo_traslados';
const RESPALDO_LLAVE = '${llave}';
const RESPALDO_CLAVE = '${clave}';
const CARPETA = 'Respaldo Traslado de equipos';
const ZONA = 'America/El_Salvador';

function activarRespaldo() {
  detenerRespaldo();
  respaldarTraslados();
  ScriptApp.newTrigger('respaldarTraslados').timeBased().atHour(20).everyDays(1).inTimezone(ZONA).create();
}

function detenerRespaldo() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'respaldarTraslados').forEach(t => ScriptApp.deleteTrigger(t));
}

function pedir_(p) {
  const r = UrlFetchApp.fetch(RESPALDO_URL, { method: 'post', contentType: 'application/json', headers: { apikey: RESPALDO_LLAVE }, payload: JSON.stringify({ p_clave: RESPALDO_CLAVE, p: p }), muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('Traslados respondió: ' + r.getContentText().slice(0, 300));
  return r.getContentText();
}

function carpeta_() {
  const props = PropertiesService.getScriptProperties(), id = props.getProperty('carpeta');
  if (id) { try { const c = DriveApp.getFolderById(id); if (!c.isTrashed()) return c; } catch (e) {} }
  const c = DriveApp.createFolder(CARPETA);
  props.setProperty('carpeta', c.getId());
  props.deleteProperty('hoja');
  props.deleteProperty('corte');
  return c;
}

function respaldarTraslados() {
  const candado = LockService.getScriptLock();
  if (!candado.tryLock(20000)) return;
  try {
    const inicio = Date.now(), props = PropertiesService.getScriptProperties(), carpeta = carpeta_(), hoy = Utilities.formatDate(new Date(), ZONA, 'yyyy-MM-dd');
    const texto = pedir_({ m: 'datos' }), datos = JSON.parse(texto).datos;
    if (!datos.equipos.length) throw new Error('La copia llegó sin equipos. No se guardó.');

    /* 1. copia completa del día */
    const nombre = 'Datos ' + hoy + '.json', previos = carpeta.getFilesByName(nombre), viejos = [];
    while (previos.hasNext()) viejos.push(previos.next());
    carpeta.createFile(nombre, texto, 'application/json');
    viejos.forEach(a => a.setTrashed(true));

    /* 2. firmas y fotografías nuevas */
    let corte = JSON.parse(props.getProperty('corte') || '{"t":"0","num":""}'), n = 0;
    while (Date.now() - inicio < 180000) {
      const r = JSON.parse(pedir_({ m: 'firmas', t: corte.t, num: corte.num }));
      if (!r.filas.length) break;
      const u = r.filas[r.filas.length - 1];
      carpeta.createFile('Firmas ' + hoy + ' ' + r.filas[0].num + ' a ' + u.num + '.json', JSON.stringify(r.filas), 'application/json');
      corte = { t: u.c, num: u.num };
      props.setProperty('corte', JSON.stringify(corte));
      n += r.filas.length;
      if (!r.mas) break;
    }

    /* 3. hoja legible, se reemplaza cada día */
    let libro = null;
    const id = props.getProperty('hoja');
    if (id) { try { if (!DriveApp.getFileById(id).isTrashed()) libro = SpreadsheetApp.openById(id); } catch (e) {} }
    if (!libro) {
      libro = SpreadsheetApp.create('Traslado de equipos, consulta');
      DriveApp.getFileById(libro.getId()).moveTo(carpeta);
      props.setProperty('hoja', libro.getId());
    }
    const T = tablas_(datos);
    Object.keys(T).forEach(p => {
      const h = libro.getSheetByName(p) || libro.insertSheet(p), v = T[p];
      h.clearContents();
      h.getRange(1, 1, v.length, v[0].length).setNumberFormat('@').setValues(v);
      h.setFrozenRows(1);
      h.getRange(1, 1, 1, v[0].length).setFontWeight('bold');
    });
    libro.getSheets().forEach(h => { if (!T[h.getName()] && h.getLastRow() === 0 && libro.getSheets().length > 1) libro.deleteSheet(h); });

    /* 4. se conservan 60 días y la primera copia de cada mes */
    const limite = Utilities.formatDate(new Date(Date.now() - 60 * 864e5), ZONA, 'yyyy-MM-dd'), dias = [], arch = carpeta.getFiles();
    while (arch.hasNext()) { const a = arch.next(), m = /^Datos (\\d{4}-\\d\\d-\\d\\d)\\.json$/.exec(a.getName()); if (m) dias.push([m[1], a]); }
    dias.sort((a, b) => a[0] < b[0] ? -1 : 1);
    const meses = {};
    dias.forEach(([d, a]) => { const mes = d.slice(0, 7), primera = !meses[mes]; meses[mes] = 1; if (d < limite && !primera) a.setTrashed(true); });

    pedir_({ m: 'fin' });
    console.log('Respaldo guardado. Equipos: ' + (T['Inventario'].length - 1) + '. Movimientos: ' + datos.movimientos.length + '. Constancias con firma nuevas: ' + n);
  } finally { candado.releaseLock(); }
}

function tablas_(d) {
  const txt = x => x === null || x === undefined ? '' : String(x), sin = c => /-S\\d{3}$/.test(c) ? 'Sin código visible' : 'CES-LAB-' + c;
  const f = x => x ? Utilities.formatDate(new Date(x), ZONA, 'dd/MM/yyyy HH:mm') : '', dia = x => x ? x.split('-').reverse().join('/') : '';
  const fam = {}, piezas = {}, conf = {};
  d.familias.forEach(x => { fam[x.codigo] = x.nombre; });
  d.movimiento_piezas.forEach(x => { (piezas[x.movimiento_id] = piezas[x.movimiento_id] || []).push(x.codigo); });
  d.despachos.forEach(x => { conf[x.num] = x.estado; });
  const E = { disp: 'Disponible', diario: 'Con el técnico', obra: 'Asignado', revision: 'En revisión', calib: 'En calibración', aclarar: 'No localizado', baja: 'Dado de baja' };
  const M = { salida: 'Salida', mover: 'Reubicación', entrada: 'Devolución', traspaso: 'Transferencia', falta: 'No localizado', hallado: 'Localizado', baja: 'Dado de baja', alta: 'Alta', visto: 'Verificación de ubicación', dano: 'Con daño', inicial: 'Carga inicial', cierre: 'Corrección de registro' };
  const lista = a => { const s = (a || []).filter(c => /-S\\d{3}$/.test(c)).length, c = (a || []).filter(c => !/-S\\d{3}$/.test(c)).sort().map(sin); return c.concat(s ? [s + ' sin código visible'] : []).join(', '); };
  const cs = d.actas.map(x => [x.num, x.t, x.de, x.a, x.lugar, x.bien, x.danadas, x.faltan, x.motivo]).concat(d.traspasos.filter(x => x.estado === 'confirmado' && !x.lab && x.num).map(x => [x.num, x.cerrado, x.de, x.a, x.lugar, x.bien, x.danadas, x.faltan, x.motivo]));
  return {
    'Inventario': [['Código', 'Equipo', 'Detalle', 'Estado', 'Responsable', 'Ubicación', 'Fecha de devolución', 'Próxima calibración']].concat(d.equipos.filter(x => x.sc ? x.estado !== 'disp' : x.en_inventario || x.estado !== 'disp').sort((a, b) => a.codigo.length - b.codigo.length || (a.codigo < b.codigo ? -1 : 1)).map(x => [sin(x.codigo), txt(fam[x.familia]), txt(x.detalle), txt(E[x.estado] || x.estado), txt(x.persona), txt(x.lugar), dia(x.limite), dia(x.cal_vence)])),
    'Movimientos': [['Fecha', 'Movimiento', 'Detalle', 'Constancia', 'Cantidad', 'Equipos']].concat(d.movimientos.slice().sort((a, b) => b.id - a.id).map(x => [f(x.t), txt(M[x.tipo] || x.tipo), txt(x.texto), txt(x.num), txt((piezas[x.id] || []).length), lista(piezas[x.id])])),
    'Constancias': [['Constancia', 'Fecha', 'Entrega', 'Recibe', 'Ubicación', 'Recibido', 'Con daño', 'No recibido', 'Causa', 'Confirmación']].concat(cs.sort((a, b) => a[1] < b[1] ? 1 : -1).map(x => [txt(x[0]), f(x[1]), txt(x[2]), txt(x[3]), txt(x[4]), lista(x[5]), (x[6] || []).map(z => sin(z[0]) + ': ' + txt(z[1])).join(', '), lista(x[7]), txt(x[8]), { pendiente: 'Pendiente', diferencia: 'En corrección', disputa: 'Objetada', confirmado: 'Confirmada' }[conf[x[0]]] || '']))
  };
}
`;

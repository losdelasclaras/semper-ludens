/* El acta en PDF, en un folio apaisado como la de la liga. Se carga solo cuando hace falta. */
import { jsPDF, autoTable } from './pdf-base.js';
const ROJO = [154, 24, 36], TINTA = [20, 16, 18];
// Las letras del PDF no traen todos los signos.
const t = s => String(s ?? '').replace(/[−‐‑]/g, '-').replace(/[´`‘’]/g, "'").replace(/[“”]/g, '"').replace(/★/g, '*').replace(/…/g, '...').replace(/[^\u0000-\u00ff–]/g, c => c.normalize('NFD').replace(/[^\u0000-\u00ff]/g, ''));
const logo = async u => { try { const b = await (await fetch(u)).blob(), g = await createImageBitmap(b), c = document.createElement('canvas'); c.width = c.height = 180; const x = c.getContext('2d'), k = Math.min(180 / g.width, 180 / g.height); x.fillStyle = '#fff'; x.fillRect(0, 0, 180, 180); x.drawImage(g, (180 - g.width * k) / 2, (180 - g.height * k) / 2, g.width * k, g.height * k); return c.toDataURL('image/jpeg', .9); } catch { return null; } };
/* h: {liga, jornada, notas, marcador:[a,b], heridas:[a,b], equipos:[{nombre, sub, logo, datos:[[t,v]], filas:[[…9]], textos:[[t,v]]}]} */
export async function hazPDF(h) {
  const d = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true }), M = 9, A = 297, H = 210, W = (A - 2 * M - 6) / 2;
  const logos = await Promise.all(h.equipos.map(e => e.logo ? logo(e.logo) : null));
  d.setProperties({ title: t(`${h.equipos[0].nombre} - ${h.equipos[1].nombre}`) });
  d.setFillColor(...TINTA).rect(0, 0, A, 31, 'F').setFillColor(...ROJO).rect(0, 31, A, 1.4, 'F');
  logos.forEach((l, i) => l && d.addImage(l, 'JPEG', i ? A - M - 21 : M, 5, 21, 21));
  d.setTextColor(255).setFont('helvetica', 'bold');
  h.equipos.forEach((e, i) => { let s = 17; d.setFontSize(s); while (d.getTextWidth(t(e.nombre)) > 84 && s > 9) d.setFontSize(--s); d.text(t(e.nombre), i ? A - M - 25 : M + 25, 15, { align: i ? 'right' : 'left' }); d.setFontSize(9).setFont('helvetica', 'normal').text(t(e.sub), i ? A - M - 25 : M + 25, 21, { align: i ? 'right' : 'left' }); d.setFont('helvetica', 'bold'); });
  d.setFontSize(30).text(`${h.marcador[0]} – ${h.marcador[1]}`, A / 2, 17.5, { align: 'center' });
  d.setFontSize(8.5).setFont('helvetica', 'normal').text(t(`${h.jornada}. Heridas ${h.heridas[0]} – ${h.heridas[1]}`), A / 2, 23.5, { align: 'center' }).text(t(h.liga), A / 2, 7, { align: 'center' });
  d.setTextColor(...TINTA).setFontSize(9); let y0 = 38; if (h.notas) { const l = d.splitTextToSize(t(h.notas), A - 2 * M); d.text(l, M, y0); y0 += l.length * 4 + 1; }
  const y = [y0, y0], pag = [1, 1];
  h.equipos.forEach((e, i) => {
    const x = M + i * (W + 6), base = { startY: y0, margin: { left: x, right: A - x - W, top: 12, bottom: 12 }, tableWidth: W, theme: 'grid', pageBreak: 'auto' };
    d.setPage(1);
    autoTable(d, { ...base, head: [e.datos.map(z => t(z[0]))], body: [e.datos.map(z => t(z[1]))], styles: { fontSize: 8, cellPadding: 1, halign: 'center', textColor: TINTA, lineColor: 170, lineWidth: .15 }, headStyles: { fillColor: [232, 228, 222], textColor: TINTA, fontSize: 7 } });
    const n = e.filas.length, f = n > 18 ? 6.8 : 8;
    autoTable(d, { ...base, startY: d.lastAutoTable.finalY + 2.5, head: [['Nº', 'Jugador', 'PAS', 'INT', 'TD', 'MVP', 'Heridas', 'Cal.', 'Subidas']], body: n ? e.filas.map(r => r.map(t)) : [[{ content: 'Sin nada apuntado', colSpan: 9 }]],
      styles: { fontSize: f, cellPadding: { horizontal: 1, vertical: .9 }, textColor: TINTA, lineColor: 170, lineWidth: .15, overflow: 'linebreak' }, headStyles: { fillColor: ROJO, textColor: 255, fontSize: 7 }, alternateRowStyles: { fillColor: [247, 245, 242] },
      columnStyles: { 0: { cellWidth: 8, halign: 'center' }, 1: { cellWidth: 36 }, 2: { cellWidth: 8.5, halign: 'center' }, 3: { cellWidth: 8, halign: 'center' }, 4: { cellWidth: 8, halign: 'center' }, 5: { cellWidth: 9, halign: 'center' }, 7: { cellWidth: 8, halign: 'center' } } });
    y[i] = d.lastAutoTable.finalY + 5; pag[i] = d.getCurrentPageInfo().pageNumber;
    d.setFontSize(8.5);
    for (const [k, v] of e.textos) { const l = d.splitTextToSize(t(`${k}: ${v}`), W); if (y[i] + l.length * 3.7 > H - 8) { if (pag[i] === d.getNumberOfPages()) d.addPage(); else d.setPage(pag[i] + 1); pag[i]++; y[i] = 14; } d.text(l, x, y[i]); y[i] += l.length * 3.7 + 1.5; }
  });
  return d.output('blob');
}

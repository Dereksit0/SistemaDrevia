import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import * as XLSX from 'xlsx'
import { formatCurrency, formatDate } from './format'
import { ESTADO_PAGO, ESTADO_PROYECTO, TIPO_PROYECTO } from './labels'

const AZUL = [30, 41, 59] // primary-800
const VERDE = [16, 185, 129]
const ROJO = [239, 68, 68]

function fechaHoy() {
  return new Date().toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' })
}

function encabezadoPDF(doc, titulo, subtitulo) {
  doc.setFillColor(...AZUL)
  doc.rect(0, 0, 210, 28, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(16)
  doc.setFont('helvetica', 'bold')
  doc.text('DREVIA', 14, 12)
  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.text('Sistema de gestión de proyectos', 14, 18)
  doc.setFontSize(12)
  doc.setFont('helvetica', 'bold')
  doc.text(titulo, 196, 12, { align: 'right' })
  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.text(subtitulo ?? `Generado el ${fechaHoy()}`, 196, 18, { align: 'right' })
  doc.setTextColor(0, 0, 0)
}

function piePDF(doc) {
  const pages = doc.getNumberOfPages()
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.setTextColor(120, 120, 120)
    doc.text(
      'DREVIA Solutions · dreviasolutions@gmail.com · Reporte generado automáticamente',
      105,
      290,
      { align: 'center' }
    )
    doc.text(`Página ${i} de ${pages}`, 196, 290, { align: 'right' })
  }
}

// ── A) REPORTE POR CLIENTE (PDF) ─────────────────────────────
export function exportarReporteClientePDF({ cliente, proyectos, resumen }) {
  const doc = new jsPDF()
  encabezadoPDF(doc, 'Reporte de cliente')

  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text(cliente.nombre, 14, 40)
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  const contacto = [cliente.empresa, cliente.email, cliente.telefono].filter(Boolean).join(' · ')
  if (contacto) doc.text(contacto, 14, 46)

  autoTable(doc, {
    startY: 54,
    head: [['Proyecto', 'Tipo', 'Estado', 'Presupuesto', 'Cobrado', 'Pendiente', 'Pago']],
    body: proyectos.map((p) => [
      p.nombre,
      TIPO_PROYECTO[p.tipo] ?? p.tipo,
      ESTADO_PROYECTO[p.estado]?.label ?? p.estado,
      formatCurrency(p.presupuesto_total),
      formatCurrency(p.pago?.monto_cobrado ?? 0),
      formatCurrency(p.pago?.monto_pendiente ?? 0),
      p.pago ? (ESTADO_PAGO[p.pago.estado]?.label ?? p.pago.estado) : '—',
    ]),
    headStyles: { fillColor: AZUL, fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  })

  const y = (doc.lastAutoTable?.finalY ?? 60) + 12
  doc.setFontSize(11)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(...VERDE)
  doc.text(`Total cobrado histórico: ${formatCurrency(resumen.cobrado)}`, 14, y)
  doc.setTextColor(...(resumen.pendiente > 0 ? ROJO : VERDE))
  doc.text(`Total pendiente: ${formatCurrency(resumen.pendiente)}`, 14, y + 7)
  doc.setTextColor(0, 0, 0)

  piePDF(doc)
  doc.save(`reporte-cliente-${cliente.nombre.replace(/\s+/g, '-').toLowerCase()}.pdf`)
}

// ── B) ESTADO DE PAGOS (Excel) ───────────────────────────────
export function exportarEstadoPagosExcel(pagos) {
  const filas = pagos.map((p) => ({
    Proyecto: p.proyecto?.nombre ?? '',
    Cliente: p.cliente?.nombre ?? '',
    Total: Number(p.monto_total),
    Cobrado: Number(p.monto_cobrado),
    Pendiente: Number(p.monto_pendiente),
    '% Pagado':
      Number(p.monto_total) > 0
        ? Math.round((Number(p.monto_cobrado) / Number(p.monto_total)) * 100) / 100
        : 0,
    'Próximo cobro': p.proxima_fecha_cobro ?? '',
    Estado: ESTADO_PAGO[p.estado]?.label ?? p.estado,
  }))

  const ws = XLSX.utils.json_to_sheet(filas)
  ws['!cols'] = [{ wch: 30 }, { wch: 24 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 14 }, { wch: 10 }]
  // Formatos numéricos nativos de Excel
  const range = XLSX.utils.decode_range(ws['!ref'])
  for (let r = 1; r <= range.e.r; r++) {
    for (const c of [2, 3, 4]) {
      const cell = ws[XLSX.utils.encode_cell({ r, c })]
      if (cell) cell.z = '$#,##0.00'
    }
    const pct = ws[XLSX.utils.encode_cell({ r, c: 5 })]
    if (pct) pct.z = '0%'
  }
  ws['!autofilter'] = { ref: ws['!ref'] }

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Estado de pagos')
  XLSX.writeFile(wb, 'estado-de-pagos.xlsx')
}

// ── C) RENTABILIDAD (Excel) ──────────────────────────────────
export function exportarRentabilidadExcel(filasRentabilidad) {
  const filas = filasRentabilidad.map((f) => ({
    Proyecto: f.nombre,
    Cliente: f.cliente ?? '',
    Ingresos: f.ingresos,
    Gastos: f.gastos,
    'Ganancia Neta': f.ganancia,
    '% Margen': f.margen !== null ? Math.round(f.margen) / 100 : '',
    Alerta: f.ganancia < 0 ? '⚠ MARGEN NEGATIVO' : '',
  }))

  const ws = XLSX.utils.json_to_sheet(filas)
  ws['!cols'] = [{ wch: 30 }, { wch: 24 }, { wch: 12 }, { wch: 12 }, { wch: 14 }, { wch: 10 }, { wch: 20 }]
  const range = XLSX.utils.decode_range(ws['!ref'])
  for (let r = 1; r <= range.e.r; r++) {
    for (const c of [2, 3, 4]) {
      const cell = ws[XLSX.utils.encode_cell({ r, c })]
      if (cell) cell.z = '$#,##0.00'
    }
    const pct = ws[XLSX.utils.encode_cell({ r, c: 5 })]
    if (pct && pct.v !== '') pct.z = '0%'
  }
  ws['!autofilter'] = { ref: ws['!ref'] }

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Rentabilidad')
  XLSX.writeFile(wb, 'rentabilidad-proyectos.xlsx')
}

// ── D) REPORTE MENSUAL (PDF con gráfico simple) ──────────────
export function exportarReporteMensualPDF({ mes, cobrado, gastos, completados, enProgreso }) {
  const doc = new jsPDF()
  const ganancia = cobrado - gastos
  encabezadoPDF(doc, 'Reporte mensual', mes)

  doc.setFontSize(13)
  doc.setFont('helvetica', 'bold')
  doc.text(`Resumen ejecutivo — ${mes}`, 14, 42)

  autoTable(doc, {
    startY: 50,
    head: [['Concepto', 'Monto']],
    body: [
      ['Total cobrado', formatCurrency(cobrado)],
      ['Total gastos', formatCurrency(gastos)],
      ['Ganancia neta', formatCurrency(ganancia)],
      ['Proyectos completados', String(completados)],
      ['Proyectos en progreso', String(enProgreso)],
    ],
    headStyles: { fillColor: AZUL },
    columnStyles: { 1: { halign: 'right', fontStyle: 'bold' } },
    didParseCell: (data) => {
      if (data.section === 'body' && data.row.index === 2 && data.column.index === 1) {
        data.cell.styles.textColor = ganancia >= 0 ? VERDE : ROJO
      }
    },
  })

  // Gráfico de barras simple dibujado directamente en el PDF
  const yBase = (doc.lastAutoTable?.finalY ?? 90) + 16
  doc.setFontSize(11)
  doc.setFont('helvetica', 'bold')
  doc.text('Cobrado vs Gastos', 14, yBase)

  const maxVal = Math.max(cobrado, gastos, 1)
  const anchoMax = 120
  const barras = [
    { label: 'Cobrado', valor: cobrado, color: VERDE },
    { label: 'Gastos', valor: gastos, color: ROJO },
  ]
  barras.forEach((b, i) => {
    const y = yBase + 8 + i * 14
    doc.setFontSize(9)
    doc.setFont('helvetica', 'normal')
    doc.text(b.label, 14, y + 6)
    doc.setFillColor(...b.color)
    doc.rect(38, y, Math.max((b.valor / maxVal) * anchoMax, 1), 8, 'F')
    doc.text(formatCurrency(b.valor), 42 + Math.max((b.valor / maxVal) * anchoMax, 1), y + 6)
  })

  piePDF(doc)
  doc.save(`reporte-mensual-${mes.replace(/\s+/g, '-').toLowerCase()}.pdf`)
}

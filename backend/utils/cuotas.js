// Utilidades para construir el cronograma a partir de cuotas persistidas en BD.

export function addMonths(dateStr, months) {
  const d = new Date(dateStr);
  const day = d.getUTCDate();
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return target.toISOString().slice(0, 10);
}

function daysBetween(a, b) {
  const da = new Date(a + 'T00:00:00Z').getTime();
  const db = new Date(b + 'T00:00:00Z').getTime();
  return Math.floor((db - da) / 86400000);
}

function toISO(d) {
  if (!d) return null;
  return d.toISOString ? d.toISOString().slice(0, 10) : String(d).slice(0, 10);
}

// Genera el array de cuotas iniciales para insertar en BD.
// Si numero_cuotas == 1 -> contado (una sola cuota en fecha_pago_base).
export function generateCuotas(client) {
  const numero = Number(client.numero_cuotas);
  const monto = Number(client.monto_total);
  const baseDate = toISO(client.fecha_pago_base);
  const cuotaMonto = Math.round((monto / numero) * 100) / 100;
  const out = [];
  let suma = 0;
  for (let i = 1; i <= numero; i++) {
    let m = cuotaMonto;
    // ajustar la ultima para cuadrar centavos
    if (i === numero) m = Math.round((monto - suma) * 100) / 100;
    suma += m;
    out.push({
      numero_cuota: i,
      monto: m,
      fecha_vencimiento: addMonths(baseDate, i - 1),
    });
  }
  return out;
}

// Tasa fija diaria de mora: 0.1% del monto por dia de atraso.
const TASA_DIARIA = 0.001;

export function calcularInteres(cuota) {
  if (!cuota || cuota.dias_atraso <= 0) return 0;
  return Math.round(Number(cuota.monto) * TASA_DIARIA * cuota.dias_atraso * 100) / 100;
}

// Construye el cronograma desde cuotas persistidas + pagos.
export function buildSchedule(client, cuotas = [], payments = []) {
  const today = new Date().toISOString().slice(0, 10);

  const payByNum = new Map(payments.map((p) => [Number(p.numero_cuota), p]));

  return cuotas
    .slice()
    .sort((a, b) => a.numero_cuota - b.numero_cuota)
    .map((c) => {
      const fechaVenc = toISO(c.fecha_vencimiento);
      const monto = Number(c.monto);
      const pago = payByNum.get(Number(c.numero_cuota));
      const diasAtraso = daysBetween(fechaVenc, today);

      let estado = 'pendiente';
      if (pago) estado = 'pagada';
      else if (diasAtraso > 0) estado = 'vencida';
      else if (diasAtraso >= -3 && diasAtraso <= 0) estado = 'por_vencer';

      const mora = estado === 'vencida' ? calcularInteres({ monto, dias_atraso: diasAtraso }) : 0;

      return {
        id: c.id,
        numero_cuota: c.numero_cuota,
        fecha_vencimiento: fechaVenc,
        monto,
        mora,
        total: Math.round((monto + mora) * 100) / 100,
        dias_atraso: diasAtraso,
        estado,
        pago: pago
          ? {
              id: pago.id,
              fecha_pago: toISO(pago.fecha_pago),
              monto: Number(pago.monto),
              metodo_pago: pago.metodo_pago,
              nota: pago.nota,
            }
          : null,
      };
    });
}

export function computeEstado(schedule) {
  const todasPagadas = schedule.every((c) => c.estado === 'pagada');
  if (todasPagadas) return 'finalizado';
  const vencidas = schedule.filter((c) => c.estado === 'vencida').length;
  if (vencidas === 0) return 'al_dia';
  if (vencidas <= 2) return 'atrasado';
  return 'incumplido';
}

export function summarize(schedule) {
  const pagadas = schedule.filter((c) => c.estado === 'pagada').length;
  const vencidas = schedule.filter((c) => c.estado === 'vencida').length;
  const pendientes = schedule.filter((c) => c.estado === 'pendiente').length;
  const totalPagado = schedule
    .filter((c) => c.estado === 'pagada')
    .reduce((acc, c) => acc + (c.pago?.monto ?? c.monto), 0);
  const totalDeuda = schedule
    .filter((c) => c.estado !== 'pagada')
    .reduce((acc, c) => acc + c.total, 0);
  const totalMora = schedule.reduce((acc, c) => acc + (c.mora || 0), 0);
  return {
    cuotas_pagadas: pagadas,
    cuotas_vencidas: vencidas,
    cuotas_pendientes: pendientes,
    total_pagado: Math.round(totalPagado * 100) / 100,
    total_deuda: Math.round(totalDeuda * 100) / 100,
    total_mora: Math.round(totalMora * 100) / 100,
  };
}

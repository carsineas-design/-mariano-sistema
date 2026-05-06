// Mensajes escalados de WhatsApp segun dias de atraso.
// Tono: cordial -> firme -> legal. Pensado para "presionar inteligentemente".

function fmtMoney(n) {
  // Guaranies: sin decimales, con separador de miles
  return 'Gs ' + new Intl.NumberFormat('es-PY', { maximumFractionDigits: 0 }).format(Number(n || 0));
}

function fmtDate(s) {
  const [y, m, d] = String(s).slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

// Niveles:
// T1: 3 a 1 dias antes del vencimiento  -> recordatorio amable
// T2: dia del vencimiento (0)            -> recordatorio urgente
// T3: 1 a 3 dias atrasado                -> firme + mora
// T4: 4 a 15 dias atrasado               -> muy firme + contrato + mora acumulada
// T5: 16+ dias atrasado                  -> aviso legal / quiebra de acreedores

export function pickTier(diasAtraso) {
  if (diasAtraso <= -1 && diasAtraso >= -3) return 'T1';
  if (diasAtraso === 0) return 'T2';
  if (diasAtraso >= 1 && diasAtraso <= 3) return 'T3';
  if (diasAtraso >= 4 && diasAtraso <= 15) return 'T4';
  if (diasAtraso >= 16) return 'T5';
  return null;
}

export function buildMessage(client, cuota) {
  const venc = fmtDate(cuota.fecha_vencimiento);
  const monto = fmtMoney(cuota.monto);
  return `Hola ${client.nombre_completo}, te recordamos que tu cuota N° ${cuota.numero_cuota} por ${monto} vence el ${venc}. Evita recargos pagando a tiempo.`;
}

export function waLink(telefono, mensaje) {
  // Limpia caracteres y arma url wa.me
  const num = String(telefono || '').replace(/[^\d]/g, '');
  return `https://wa.me/${num}?text=${encodeURIComponent(mensaje)}`;
}

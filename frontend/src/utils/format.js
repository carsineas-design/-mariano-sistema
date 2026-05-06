export function fmtMoney(n) {
  const num = Number(n || 0);
  return 'Gs ' + num.toLocaleString('es-PY', { maximumFractionDigits: 0 });
}

export function fmtDate(d) {
  if (!d) return '';
  const s = typeof d === 'string' ? d.slice(0, 10) : new Date(d).toISOString().slice(0, 10);
  const [y, m, day] = s.split('-');
  return `${day}/${m}/${y}`;
}

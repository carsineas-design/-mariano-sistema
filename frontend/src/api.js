const BASE = '/api';

async function handle(res) {
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Error desconocido' }));
    throw new Error(err.error || 'Error');
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  listClients: () => fetch(`${BASE}/clients`).then(handle),
  getClient: (id) => fetch(`${BASE}/clients/${id}`).then(handle),
  createClient: (data) =>
    fetch(`${BASE}/clients`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(handle),
  updateClient: (id, data) =>
    fetch(`${BASE}/clients/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(handle),
  deleteClient: (id) => fetch(`${BASE}/clients/${id}`, { method: 'DELETE' }).then(handle),
  registerPayment: (id, data) =>
    fetch(`${BASE}/clients/${id}/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(handle),
  deletePayment: (id, paymentId) =>
    fetch(`${BASE}/clients/${id}/payments/${paymentId}`, { method: 'DELETE' }).then(handle),
  whatsappCuota: (id, numero) =>
    fetch(`${BASE}/clients/${id}/whatsapp/${numero}`).then(handle),
  recordatorios: () => fetch(`${BASE}/clients/recordatorios/pendientes`).then(handle),
  firmarContrato: (id, fecha_contrato) =>
    fetch(`${BASE}/clients/${id}/contrato/firmar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fecha_contrato }),
    }).then(handle),
  getConfig: () => fetch(`${BASE}/clients/_config/planes`).then(handle),
  updateCuota: (id, cuotaId, data) =>
    fetch(`${BASE}/clients/${id}/cuotas/${cuotaId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(handle),
  regenerarCuotas: (id) =>
    fetch(`${BASE}/clients/${id}/cuotas/regenerar`, { method: 'POST' }).then(handle),
  reportCobranzas: (from, to) => {
    const qs = new URLSearchParams();
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    return fetch(`${BASE}/reports/cobranzas?${qs}`).then(handle);
  },
  reportImpagos: () => fetch(`${BASE}/reports/impagos`).then(handle),
  reportProyeccion: (dias = 30) => fetch(`${BASE}/reports/proyeccion?dias=${dias}`).then(handle),
  reportResumenHoy: () => fetch(`${BASE}/reports/resumen-hoy`).then(handle),
};

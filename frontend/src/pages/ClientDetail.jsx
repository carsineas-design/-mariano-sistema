import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import Badge from '../components/Badge.jsx';
import { fmtMoney, fmtDate } from '../utils/format.js';
import { Pencil, Trash2, Phone, MapPin, Calendar, CreditCard, MessageCircle, FileText } from 'lucide-react';

export default function ClientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [client, setClient] = useState(null);
  const [error, setError] = useState(null);
  const [paying, setPaying] = useState(null); // numero_cuota seleccionada

  const reload = () => api.getClient(id).then(setClient).catch((e) => setError(e.message));

  useEffect(() => { reload(); }, [id]);

  const onDelete = async () => {
    if (!confirm('Eliminar este cliente y todos sus pagos?')) return;
    await api.deleteClient(id);
    navigate('/clientes');
  };

  const onPay = async (cuota, fechaPago, metodoPago, nota) => {
    try {
      await api.registerPayment(id, {
        numero_cuota: cuota.numero_cuota,
        monto: cuota.monto,
        fecha_pago: fechaPago,
        metodo_pago: metodoPago,
        nota,
      });
      setPaying(null);
      reload();
    } catch (e) {
      alert(e.message);
    }
  };

  const onEditCuota = async (cuota) => {
    const nuevaFecha = prompt(`Nueva fecha de vencimiento (YYYY-MM-DD) para cuota ${cuota.numero_cuota}:`, cuota.fecha_vencimiento);
    if (!nuevaFecha) return;
    const nuevoMonto = prompt(`Nuevo monto (dejar vacio para mantener ${cuota.monto}):`, '');
    try {
      await api.updateCuota(id, cuota.id, {
        fecha_vencimiento: nuevaFecha,
        monto: nuevoMonto ? Number(nuevoMonto) : undefined,
      });
      reload();
    } catch (e) {
      alert(e.message);
    }
  };

  const onWhatsApp = async (numero) => {
    try {
      const data = await api.whatsappCuota(id, numero);
      window.open(data.url, '_blank');
    } catch (e) {
      alert(e.message);
    }
  };

  const onDeletePayment = async (paymentId) => {
    if (!confirm('Anular este pago?')) return;
    await api.deletePayment(id, paymentId);
    reload();
  };

  if (error) return <p className="text-red-600">{error}</p>;
  if (!client) return <p className="text-slate-500">Cargando...</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{client.nombre_completo}</h1>
            <Badge value={client.estado} />
          </div>
          <p className="text-sm text-slate-500">Cedula: {client.cedula}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link
            to={`/clientes/${id}/contrato`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-indigo-600 text-white text-sm hover:bg-indigo-700"
          >
            <FileText size={14} /> Contrato
          </Link>
          <Link
            to={`/clientes/${id}/editar`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-sm hover:bg-slate-50"
          >
            <Pencil size={14} /> Editar
          </Link>
          <button
            onClick={onDelete}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-red-200 text-red-600 text-sm hover:bg-red-50"
          >
            <Trash2 size={14} /> Eliminar
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Info icon={<Phone size={16} />} label="Telefono" value={client.telefono} />
        <Info icon={<MapPin size={16} />} label="Direccion" value={client.direccion || '-'} />
        <Info icon={<Calendar size={16} />} label="Inicio" value={fmtDate(client.fecha_inicio)} />
        <Info icon={<CreditCard size={16} />} label="Monto total" value={fmtMoney(client.monto_total)} />
        <Info icon={<CreditCard size={16} />} label="Cuotas" value={`${client.resumen.cuotas_pagadas}/${client.numero_cuotas}`} />
        <Info icon={<CreditCard size={16} />} label="Deuda + mora" value={fmtMoney(client.resumen.total_deuda)} />
        <Info icon={<CreditCard size={16} />} label="Mora acumulada" value={fmtMoney(client.resumen.total_mora)} />
        <Info icon={<CreditCard size={16} />} label="Tasa mora" value="0.1% diario" />
      </div>

      <section>
        <h2 className="text-lg font-semibold mb-2">Cronograma de cuotas</h2>
        <div className="bg-white border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-100 text-left">
              <tr>
                <th className="px-3 py-2">#</th>
                <th className="px-3 py-2">Vencimiento</th>
                <th className="px-3 py-2 text-right">Cuota</th>
                <th className="px-3 py-2 text-right">Mora</th>
                <th className="px-3 py-2 text-right">Total</th>
                <th className="px-3 py-2">Estado</th>
                <th className="px-3 py-2">Pagado</th>
                <th className="px-3 py-2 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {client.schedule.map((c) => (
                <tr key={c.numero_cuota} className="border-t">
                  <td className="px-3 py-2 font-medium">{c.numero_cuota}</td>
                  <td className="px-3 py-2">{fmtDate(c.fecha_vencimiento)}</td>
                  <td className="px-3 py-2 text-right">{fmtMoney(c.monto)}</td>
                  <td className="px-3 py-2 text-right text-red-600">{c.mora > 0 ? fmtMoney(c.mora) : '-'}</td>
                  <td className="px-3 py-2 text-right font-semibold">{fmtMoney(c.total)}</td>
                  <td className="px-3 py-2"><Badge value={c.estado} /></td>
                  <td className="px-3 py-2 text-slate-600">
                    {c.pago ? `${fmtDate(c.pago.fecha_pago)} - ${fmtMoney(c.pago.monto)}` : '-'}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <div className="flex justify-end gap-1">
                      {c.estado !== 'pagada' && (
                        <>
                          <button
                            onClick={() => onEditCuota(c)}
                            title="Editar fecha o monto de la cuota"
                            className="text-xs px-2 py-1 rounded border hover:bg-slate-50"
                          >
                            Editar
                          </button>
                          <button
                            onClick={() => onWhatsApp(c.numero_cuota)}
                            title="Enviar recordatorio por WhatsApp"
                            className="text-xs inline-flex items-center gap-1 px-2 py-1 rounded bg-green-600 text-white hover:bg-green-700"
                          >
                            <MessageCircle size={12} /> WA
                          </button>
                        </>
                      )}
                      {c.estado === 'pagada' ? (
                        <button
                          onClick={() => onDeletePayment(c.pago.id)}
                          className="text-xs text-red-600 hover:underline"
                        >
                          Anular
                        </button>
                      ) : (
                        <button
                          onClick={() => setPaying(c)}
                          className="text-xs px-2 py-1 rounded bg-emerald-600 text-white hover:bg-emerald-700"
                        >
                          Pago
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {paying && (
        <PaymentModal
          cuota={paying}
          onCancel={() => setPaying(null)}
          onConfirm={(fecha, metodo, nota) => onPay(paying, fecha, metodo, nota)}
        />
      )}
    </div>
  );
}

function Info({ icon, label, value }) {
  return (
    <div className="bg-white border rounded-lg p-3">
      <div className="text-xs text-slate-500 flex items-center gap-1.5 mb-1">{icon}{label}</div>
      <div className="font-medium">{value}</div>
    </div>
  );
}

const METODOS_PAGO = [
  { value: 'efectivo', label: 'Efectivo' },
  { value: 'transferencia', label: 'Transferencia bancaria' },
  { value: 'aqui_pago', label: 'Aqui Pago' },
  { value: 'descuento_automatico', label: 'Descuento automatico' },
  { value: 'tarjeta', label: 'Tarjeta' },
  { value: 'otro', label: 'Otro' },
];

function PaymentModal({ cuota, onCancel, onConfirm }) {
  const [fecha, setFecha] = useState(new Date().toISOString().slice(0, 10));
  const [metodo, setMetodo] = useState('efectivo');
  const [nota, setNota] = useState('');
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-md p-5">
        <h3 className="font-semibold text-lg mb-1">Registrar pago - Cuota {cuota.numero_cuota}</h3>
        <p className="text-sm text-slate-500 mb-4">
          Monto cuota: {fmtMoney(cuota.monto)}
          {cuota.mora > 0 && <> · Mora: {fmtMoney(cuota.mora)} · <b>Total: {fmtMoney(cuota.total)}</b></>}
        </p>
        <label className="block text-sm mb-3">
          <span className="text-slate-600">Fecha de pago</span>
          <input
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            className="mt-1 w-full border rounded-md px-3 py-2"
          />
        </label>
        <label className="block text-sm mb-3">
          <span className="text-slate-600">Metodo de pago</span>
          <select
            value={metodo}
            onChange={(e) => setMetodo(e.target.value)}
            className="mt-1 w-full border rounded-md px-3 py-2 bg-white"
          >
            {METODOS_PAGO.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm mb-4">
          <span className="text-slate-600">Nota (opcional)</span>
          <input
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            placeholder="Ej: comprobante N° 12345"
            className="mt-1 w-full border rounded-md px-3 py-2"
          />
        </label>
        <div className="flex justify-end gap-2">
          <button onClick={onCancel} className="px-4 py-2 rounded-md border text-sm">Cancelar</button>
          <button
            onClick={() => onConfirm(fecha, metodo, nota)}
            className="px-4 py-2 rounded-md bg-emerald-600 text-white text-sm hover:bg-emerald-700"
          >
            Confirmar pago
          </button>
        </div>
      </div>
    </div>
  );
}

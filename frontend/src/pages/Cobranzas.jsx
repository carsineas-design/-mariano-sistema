import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, TrendingUp, AlertTriangle, CalendarClock, MessageCircle } from 'lucide-react';
import { api } from '../api.js';
import { fmtMoney, fmtDate } from '../utils/format.js';

const METODO_LABEL = {
  efectivo: 'Efectivo',
  transferencia: 'Transferencia',
  aqui_pago: 'Aqui Pago',
  descuento_automatico: 'Descuento automatico',
  tarjeta: 'Tarjeta',
  otro: 'Otro',
};

const todayStr = () => new Date().toISOString().slice(0, 10);
const addDays = (iso, n) => {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

function downloadCSV(filename, rows) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => escape(r[h])).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Cobranzas() {
  const [tab, setTab] = useState('flujo');

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-bold">Cobranzas</h1>
          <p className="text-sm text-slate-600">Flujo de caja, cartera vencida y proyeccion de ingresos.</p>
        </div>
        <Link
          to="/recordatorios"
          className="inline-flex items-center gap-1.5 bg-green-600 text-white text-sm px-3 py-2 rounded-md hover:bg-green-700"
        >
          <MessageCircle size={16} /> Recordatorios WhatsApp
        </Link>
      </div>

      <div className="flex gap-1 border-b">
        <TabBtn active={tab === 'flujo'} onClick={() => setTab('flujo')} icon={<TrendingUp size={14} />}>Flujo de caja</TabBtn>
        <TabBtn active={tab === 'impagos'} onClick={() => setTab('impagos')} icon={<AlertTriangle size={14} />}>Cartera vencida</TabBtn>
        <TabBtn active={tab === 'proyeccion'} onClick={() => setTab('proyeccion')} icon={<CalendarClock size={14} />}>Proximos vencimientos</TabBtn>
      </div>

      {tab === 'flujo' && <FlujoCaja />}
      {tab === 'impagos' && <Impagos />}
      {tab === 'proyeccion' && <Proyeccion />}
    </div>
  );
}

function TabBtn({ active, onClick, icon, children }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm border-b-2 -mb-px transition-colors ${
        active ? 'border-slate-900 text-slate-900 font-medium' : 'border-transparent text-slate-500 hover:text-slate-800'
      }`}
    >
      {icon}{children}
    </button>
  );
}

// ===== Flujo de caja =====
function FlujoCaja() {
  const [from, setFrom] = useState(addDays(todayStr(), -30));
  const [to, setTo] = useState(todayStr());
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const load = () => {
    setData(null);
    api.reportCobranzas(from, to).then(setData).catch((e) => setError(e.message));
  };

  useEffect(() => { load(); }, []);

  const presets = [
    { label: 'Hoy', f: todayStr(), t: todayStr() },
    { label: 'Esta semana', f: addDays(todayStr(), -7), t: todayStr() },
    { label: 'Este mes', f: addDays(todayStr(), -30), t: todayStr() },
    { label: 'Ultimos 90 dias', f: addDays(todayStr(), -90), t: todayStr() },
  ];

  const exportar = () => {
    if (!data) return;
    const rows = data.payments.map((p) => ({
      fecha: p.fecha_pago,
      cliente: p.nombre_completo,
      cedula: p.cedula,
      cuota: p.numero_cuota,
      monto: p.monto,
      metodo: METODO_LABEL[p.metodo_pago] || p.metodo_pago,
      nota: p.nota || '',
    }));
    downloadCSV(`cobranzas_${from}_${to}.csv`, rows);
  };

  if (error) return <p className="text-red-600">{error}</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3 bg-white border rounded-lg p-3">
        <label className="text-sm flex flex-col gap-1">
          <span className="text-slate-600">Desde</span>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="border rounded-md px-2 py-1.5" />
        </label>
        <label className="text-sm flex flex-col gap-1">
          <span className="text-slate-600">Hasta</span>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="border rounded-md px-2 py-1.5" />
        </label>
        <button onClick={load} className="px-3 py-1.5 bg-slate-900 text-white rounded-md text-sm">Aplicar</button>
        <div className="flex gap-1 ml-auto flex-wrap">
          {presets.map((p) => (
            <button
              key={p.label}
              onClick={() => { setFrom(p.f); setTo(p.t); setTimeout(load, 0); }}
              className="px-2 py-1 text-xs border rounded hover:bg-slate-50"
            >
              {p.label}
            </button>
          ))}
        </div>
        <button onClick={exportar} disabled={!data?.payments.length} className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 text-white rounded-md text-sm hover:bg-emerald-700 disabled:opacity-40">
          <Download size={14} /> CSV
        </button>
      </div>

      {!data ? <p className="text-slate-500">Cargando...</p> : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Kpi label="Total cobrado" value={fmtMoney(data.total)} color="text-emerald-700" />
            <Kpi label="Cantidad de pagos" value={data.cantidad} />
            <Kpi label="Promedio por pago" value={data.cantidad ? fmtMoney(data.total / data.cantidad) : '-'} />
          </div>

          {data.por_metodo.length > 0 && (
            <section className="bg-white border rounded-lg p-4">
              <h3 className="font-semibold mb-2 text-sm">Por metodo de pago</h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {data.por_metodo.map((m) => (
                  <div key={m.metodo} className="flex justify-between bg-slate-50 rounded px-3 py-2 text-sm">
                    <span>{METODO_LABEL[m.metodo] || m.metodo}</span>
                    <span className="font-medium">{fmtMoney(m.monto)}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section>
            <h3 className="font-semibold mb-2 text-sm">Detalle de pagos ({data.payments.length})</h3>
            {data.payments.length === 0 ? (
              <p className="text-slate-500 bg-white border rounded-lg p-4 text-center text-sm">Sin pagos en el rango seleccionado.</p>
            ) : (
              <div className="bg-white border rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-slate-100 text-left">
                    <tr>
                      <th className="px-3 py-2">Fecha</th>
                      <th className="px-3 py-2">Cliente</th>
                      <th className="px-3 py-2">Cuota</th>
                      <th className="px-3 py-2">Metodo</th>
                      <th className="px-3 py-2 text-right">Monto</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {data.payments.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="px-3 py-2">{fmtDate(p.fecha_pago)}</td>
                        <td className="px-3 py-2">
                          <Link to={`/clientes/${p.client_id}`} className="text-slate-900 hover:underline">
                            {p.nombre_completo}
                          </Link>
                        </td>
                        <td className="px-3 py-2">#{p.numero_cuota}</td>
                        <td className="px-3 py-2 text-slate-600">{METODO_LABEL[p.metodo_pago] || p.metodo_pago}</td>
                        <td className="px-3 py-2 text-right font-medium">{fmtMoney(p.monto)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-slate-50 font-semibold">
                    <tr>
                      <td colSpan={4} className="px-3 py-2 text-right">Total</td>
                      <td className="px-3 py-2 text-right">{fmtMoney(data.total)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

// ===== Impagos =====
function Impagos() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.reportImpagos().then(setData).catch((e) => setError(e.message));
  }, []);

  const exportar = () => {
    if (!data) return;
    const rows = data.cuotas.map((c) => ({
      cliente: c.nombre,
      cedula: c.cedula,
      telefono: c.telefono,
      cuota: c.numero_cuota,
      fecha_vencimiento: c.fecha_vencimiento,
      dias_atraso: c.dias_atraso,
      monto: c.monto,
      mora: c.mora,
      total: c.total,
    }));
    downloadCSV(`cartera_vencida_${todayStr()}.csv`, rows);
  };

  if (error) return <p className="text-red-600">{error}</p>;
  if (!data) return <p className="text-slate-500">Cargando...</p>;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Kpi label="Cuotas vencidas" value={data.cantidad} color="text-red-700" />
        <Kpi label="Total adeudado" value={fmtMoney(data.total_deuda)} color="text-red-700" />
        <Kpi label="Mora acumulada" value={fmtMoney(data.total_mora)} color="text-orange-700" />
      </div>

      <div className="flex justify-end">
        <button onClick={exportar} disabled={!data.cuotas.length} className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 text-white rounded-md text-sm hover:bg-emerald-700 disabled:opacity-40">
          <Download size={14} /> CSV
        </button>
      </div>

      {data.cuotas.length === 0 ? (
        <p className="text-slate-500 bg-white border rounded-lg p-6 text-center">Sin cuotas vencidas. </p>
      ) : (
        <div className="bg-white border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-100 text-left">
              <tr>
                <th className="px-3 py-2">Cliente</th>
                <th className="px-3 py-2">Telefono</th>
                <th className="px-3 py-2">Cuota</th>
                <th className="px-3 py-2">Vencimiento</th>
                <th className="px-3 py-2 text-right">Atraso</th>
                <th className="px-3 py-2 text-right">Monto</th>
                <th className="px-3 py-2 text-right">Mora</th>
                <th className="px-3 py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.cuotas.map((c, i) => (
                <tr key={i} className={c.dias_atraso > 15 ? 'bg-red-50' : ''}>
                  <td className="px-3 py-2">
                    <Link to={`/clientes/${c.client_id}`} className="text-slate-900 hover:underline">
                      {c.nombre}
                    </Link>
                  </td>
                  <td className="px-3 py-2 text-slate-600">{c.telefono}</td>
                  <td className="px-3 py-2">#{c.numero_cuota}</td>
                  <td className="px-3 py-2">{fmtDate(c.fecha_vencimiento)}</td>
                  <td className="px-3 py-2 text-right">
                    <span className={`font-medium ${c.dias_atraso > 15 ? 'text-red-700' : 'text-orange-700'}`}>
                      {c.dias_atraso} dias
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right">{fmtMoney(c.monto)}</td>
                  <td className="px-3 py-2 text-right text-red-600">{fmtMoney(c.mora)}</td>
                  <td className="px-3 py-2 text-right font-semibold">{fmtMoney(c.total)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50 font-semibold">
              <tr>
                <td colSpan={7} className="px-3 py-2 text-right">Total adeudado</td>
                <td className="px-3 py-2 text-right">{fmtMoney(data.total_deuda)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}

// ===== Proyeccion =====
function Proyeccion() {
  const [dias, setDias] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const load = (d = dias) => {
    setData(null);
    api.reportProyeccion(d).then(setData).catch((e) => setError(e.message));
  };
  useEffect(() => { load(); }, []);

  if (error) return <p className="text-red-600">{error}</p>;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 bg-white border rounded-lg p-3">
        <span className="text-sm text-slate-600">Proximos</span>
        {[7, 15, 30, 60, 90].map((d) => (
          <button
            key={d}
            onClick={() => { setDias(d); load(d); }}
            className={`px-3 py-1 text-sm rounded-md border ${dias === d ? 'bg-slate-900 text-white border-slate-900' : 'hover:bg-slate-50'}`}
          >
            {d} dias
          </button>
        ))}
      </div>

      {!data ? <p className="text-slate-500">Cargando...</p> : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Kpi label="Cuotas por vencer" value={data.cantidad} />
            <Kpi label="Ingreso esperado" value={fmtMoney(data.total_esperado)} color="text-blue-700" />
          </div>

          {data.por_semana.length > 0 && (
            <section className="bg-white border rounded-lg p-4">
              <h3 className="font-semibold mb-2 text-sm">Proyeccion por semana</h3>
              <div className="space-y-2">
                {data.por_semana.map((s) => (
                  <div key={s.semana} className="flex justify-between bg-slate-50 rounded px-3 py-2 text-sm">
                    <span>Semana del {fmtDate(s.semana)}</span>
                    <span className="font-medium">{fmtMoney(s.monto)}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {data.cuotas.length === 0 ? (
            <p className="text-slate-500 bg-white border rounded-lg p-6 text-center">Sin cuotas por vencer en este rango.</p>
          ) : (
            <div className="bg-white border rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-slate-100 text-left">
                  <tr>
                    <th className="px-3 py-2">Cliente</th>
                    <th className="px-3 py-2">Telefono</th>
                    <th className="px-3 py-2">Cuota</th>
                    <th className="px-3 py-2">Vence</th>
                    <th className="px-3 py-2 text-right">Monto</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {data.cuotas.map((c, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="px-3 py-2">
                        <Link to={`/clientes/${c.client_id}`} className="text-slate-900 hover:underline">
                          {c.nombre}
                        </Link>
                      </td>
                      <td className="px-3 py-2 text-slate-600">{c.telefono}</td>
                      <td className="px-3 py-2">#{c.numero_cuota}</td>
                      <td className="px-3 py-2">{fmtDate(c.fecha_vencimiento)}</td>
                      <td className="px-3 py-2 text-right font-medium">{fmtMoney(c.monto)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Kpi({ label, value, color = '' }) {
  return (
    <div className="bg-white border rounded-lg p-4">
      <div className="text-xs text-slate-500 mb-1">{label}</div>
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
    </div>
  );
}

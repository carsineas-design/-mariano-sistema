import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { fmtMoney } from '../utils/format.js';
import { Users, AlertTriangle, CheckCircle2, Wallet, TrendingUp, TrendingDown } from 'lucide-react';

export default function Dashboard() {
  const [clients, setClients] = useState(null);
  const [resumen, setResumen] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.listClients().then(setClients).catch((e) => setError(e.message));
    api.reportResumenHoy().then(setResumen).catch(() => {});
  }, []);

  if (error) return <ErrorBox msg={error} />;
  if (!clients) return <p className="text-slate-500">Cargando...</p>;

  const total = clients.length;
  const atrasados = clients.filter((c) => c.estado === 'atrasado').length;
  const alDia = clients.filter((c) => c.estado === 'al_dia').length;
  const totalDeuda = clients.reduce((acc, c) => acc + (c.resumen?.total_deuda || 0), 0);
  const totalMora = clients.reduce((acc, c) => acc + (c.resumen?.total_mora || 0), 0);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={<Users />} label="Clientes" value={total} color="bg-blue-500" />
        <StatCard icon={<CheckCircle2 />} label="Al dia" value={alDia} color="bg-emerald-500" />
        <StatCard icon={<AlertTriangle />} label="Atrasados" value={atrasados} color="bg-red-500" />
        <StatCard icon={<Wallet />} label="Deuda + mora" value={fmtMoney(totalDeuda)} color="bg-amber-500" />
      </div>

      {totalMora > 0 && (
        <div className="bg-red-50 border border-red-200 text-red-800 text-sm rounded p-3">
          Mora acumulada en cartera: <b>{fmtMoney(totalMora)}</b>
        </div>
      )}

      {resumen && <CajaHoy resumen={resumen} />}

      <section>
        <h2 className="text-lg font-semibold mb-2">Clientes atrasados</h2>
        {atrasados === 0 ? (
          <p className="text-slate-500 text-sm">Ningun cliente atrasado. </p>
        ) : (
          <ul className="bg-white rounded-lg border divide-y">
            {clients
              .filter((c) => c.estado === 'atrasado')
              .map((c) => (
                <li key={c.id} className="px-4 py-3 flex items-center justify-between">
                  <div>
                    <Link to={`/clientes/${c.id}`} className="font-medium hover:underline">
                      {c.nombre_completo}
                    </Link>
                    <div className="text-xs text-slate-500">
                      Cedula: {c.cedula} - {c.resumen.cuotas_vencidas} cuotas vencidas
                    </div>
                  </div>
                  <div className="text-right text-sm">
                    <div className="font-semibold text-red-600">{fmtMoney(c.resumen.total_deuda)}</div>
                    <div className="text-xs text-slate-500">deuda</div>
                  </div>
                </li>
              ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function StatCard({ icon, label, value, color }) {
  return (
    <div className="bg-white rounded-lg border p-4 flex items-center gap-3">
      <div className={`${color} text-white p-2 rounded-md`}>{icon}</div>
      <div>
        <div className="text-xs text-slate-500 uppercase tracking-wide">{label}</div>
        <div className="text-xl font-bold">{value}</div>
      </div>
    </div>
  );
}

function ErrorBox({ msg }) {
  return <div className="bg-red-50 text-red-700 border border-red-200 rounded p-3">{msg}</div>;
}

function CajaHoy({ resumen }) {
  const diff = resumen.hoy.total - resumen.ayer.total;
  const pct = resumen.ayer.total > 0 ? (diff / resumen.ayer.total) * 100 : null;
  const up = diff >= 0;
  return (
    <section className="bg-gradient-to-r from-emerald-50 to-blue-50 border rounded-lg p-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <div className="text-xs text-slate-500 uppercase tracking-wide mb-1">Caja de hoy</div>
          <div className="text-3xl font-bold text-emerald-700">{fmtMoney(resumen.hoy.total)}</div>
          <div className="text-xs text-slate-600 mt-1">
            {resumen.hoy.cantidad} pago{resumen.hoy.cantidad !== 1 ? 's' : ''} registrado{resumen.hoy.cantidad !== 1 ? 's' : ''}
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-500">vs ayer ({fmtMoney(resumen.ayer.total)})</div>
          <div className={`inline-flex items-center gap-1 text-sm font-semibold ${up ? 'text-emerald-700' : 'text-red-700'}`}>
            {up ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
            {up ? '+' : ''}{fmtMoney(diff)}
            {pct !== null && <span className="text-xs text-slate-500 ml-1">({pct > 0 ? '+' : ''}{pct.toFixed(0)}%)</span>}
          </div>
          <Link to="/cobranzas" className="block text-xs text-blue-700 hover:underline mt-1">Ver flujo completo →</Link>
        </div>
      </div>
    </section>
  );
}

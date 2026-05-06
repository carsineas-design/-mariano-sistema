import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { fmtMoney, fmtDate } from '../utils/format.js';
import { MessageCircle } from 'lucide-react';

const TIER_INFO = {
  T1: { label: 'Recordatorio amable', desc: '3 a 1 dia antes del vencimiento', color: 'bg-blue-100 text-blue-700 border-blue-200' },
  T2: { label: 'Vence hoy', desc: 'Dia del vencimiento', color: 'bg-amber-100 text-amber-700 border-amber-200' },
  T3: { label: 'Atrasado leve', desc: '1 a 3 dias atrasado, mora aplicada', color: 'bg-orange-100 text-orange-700 border-orange-200' },
  T4: { label: 'Aviso firme', desc: '4 a 15 dias atrasado, contrato', color: 'bg-red-100 text-red-700 border-red-200' },
  T5: { label: 'Aviso legal', desc: '16+ dias - quiebra de acreedores', color: 'bg-rose-200 text-rose-900 border-rose-300' },
};

export default function Recordatorios() {
  const [items, setItems] = useState(null);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(null); // { index, total } | null

  useEffect(() => {
    api.recordatorios().then(setItems).catch((e) => setError(e.message));
  }, []);

  const filtered = useMemo(() => {
    if (!items) return [];
    if (filter === 'all') return items;
    return items.filter((i) => i.tier === filter);
  }, [items, filter]);

  const counts = useMemo(() => {
    const c = { T1: 0, T2: 0, T3: 0, T4: 0, T5: 0 };
    (items || []).forEach((i) => { c[i.tier] = (c[i.tier] || 0) + 1; });
    return c;
  }, [items]);

  const enviarMasivo = async () => {
    const lista = filtered;
    if (lista.length === 0) return;
    const ok = confirm(
      `Se abriran ${lista.length} ventanas de WhatsApp (una cada 3 segundos).\n\n` +
      `IMPORTANTE: Permiti los popups en el navegador. Podes cancelar cerrando esta pestana.\n\nContinuar?`
    );
    if (!ok) return;

    for (let i = 0; i < lista.length; i++) {
      setSending({ index: i + 1, total: lista.length, nombre: lista[i].nombre });
      window.open(lista[i].url, '_blank');
      if (i < lista.length - 1) await new Promise((r) => setTimeout(r, 3000));
    }
    setSending(null);
  };

  if (error) return <p className="text-red-600">{error}</p>;
  if (!items) return <p className="text-slate-500">Cargando...</p>;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Centro de cobranza WhatsApp</h1>
        <p className="text-sm text-slate-600">
          Cuotas que requieren contacto. Los mensajes escalan automaticamente segun los dias de atraso.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <FilterChip label="Todos" value="all" current={filter} setFilter={setFilter} count={items.length} />
          {['T1', 'T2', 'T3', 'T4', 'T5'].map((t) => (
            <FilterChip key={t} label={TIER_INFO[t].label} value={t} current={filter} setFilter={setFilter} count={counts[t]} />
          ))}
        </div>
        {filtered.length > 0 && (
          <button
            onClick={enviarMasivo}
            disabled={!!sending}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-green-600 text-white text-sm hover:bg-green-700 disabled:opacity-50"
          >
            <MessageCircle size={16} />
            {sending ? `Enviando ${sending.index}/${sending.total}...` : `Enviar todos (${filtered.length})`}
          </button>
        )}
      </div>

      {sending && (
        <div className="bg-blue-50 border border-blue-200 text-blue-900 text-sm rounded p-3">
          Abriendo WhatsApp para <b>{sending.nombre}</b> ({sending.index}/{sending.total}). Permiti los popups si el navegador los bloquea.
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="text-slate-500 bg-white border rounded-lg p-6 text-center">Sin recordatorios pendientes.</p>
      ) : (
        <div className="bg-white border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-100 text-left">
              <tr>
                <th className="px-3 py-2">Cliente</th>
                <th className="px-3 py-2">Cuota</th>
                <th className="px-3 py-2">Vence</th>
                <th className="px-3 py-2 text-right">Atraso</th>
                <th className="px-3 py-2 text-right">Total</th>
                <th className="px-3 py-2">Nivel</th>
                <th className="px-3 py-2 text-right">Accion</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => {
                const info = TIER_INFO[r.tier];
                return (
                  <tr key={`${r.client_id}-${r.numero_cuota}`} className="border-t">
                    <td className="px-3 py-2">
                      <Link to={`/clientes/${r.client_id}`} className="font-medium hover:underline">
                        {r.nombre}
                      </Link>
                      <div className="text-xs text-slate-500">{r.telefono}</div>
                    </td>
                    <td className="px-3 py-2">#{r.numero_cuota}</td>
                    <td className="px-3 py-2">{fmtDate(r.fecha_vencimiento)}</td>
                    <td className="px-3 py-2 text-right">
                      {r.dias_atraso > 0 ? `+${r.dias_atraso}d` : r.dias_atraso < 0 ? `${r.dias_atraso}d` : 'hoy'}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold">{fmtMoney(r.total)}</td>
                    <td className="px-3 py-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full border ${info.color}`} title={info.desc}>
                        {info.label}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right">
                      <a
                        href={r.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-green-600 text-white text-xs hover:bg-green-700"
                      >
                        <MessageCircle size={14} /> Enviar WhatsApp
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function FilterChip({ label, value, current, setFilter, count }) {
  const active = current === value;
  return (
    <button
      onClick={() => setFilter(value)}
      className={`text-xs px-3 py-1.5 rounded-full border ${active ? 'bg-slate-900 text-white border-slate-900' : 'bg-white hover:bg-slate-50'}`}
    >
      {label} <span className="opacity-70">({count})</span>
    </button>
  );
}

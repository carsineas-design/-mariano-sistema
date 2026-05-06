import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import Badge from '../components/Badge.jsx';
import { fmtMoney } from '../utils/format.js';
import { Search, Plus } from 'lucide-react';

export default function ClientsList() {
  const [clients, setClients] = useState(null);
  const [q, setQ] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    api.listClients().then(setClients).catch((e) => setError(e.message));
  }, []);

  const filtered = useMemo(() => {
    if (!clients) return [];
    const term = q.trim().toLowerCase();
    if (!term) return clients;
    return clients.filter(
      (c) =>
        c.nombre_completo.toLowerCase().includes(term) ||
        c.cedula.toLowerCase().includes(term) ||
        c.telefono.toLowerCase().includes(term)
    );
  }, [clients, q]);

  if (error) return <p className="text-red-600">{error}</p>;
  if (!clients) return <p className="text-slate-500">Cargando...</p>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Clientes</h1>
        <Link
          to="/clientes/nuevo"
          className="inline-flex items-center gap-1.5 bg-slate-900 text-white text-sm px-3 py-2 rounded-md hover:bg-slate-700"
        >
          <Plus size={16} /> Nuevo cliente
        </Link>
      </div>

      <div className="relative">
        <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por nombre, cedula o telefono..."
          className="w-full pl-9 pr-3 py-2 rounded-md border bg-white focus:outline-none focus:ring-2 focus:ring-slate-400"
        />
      </div>

      <div className="bg-white border rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-100 text-left">
            <tr>
              <th className="px-3 py-2">Nombre</th>
              <th className="px-3 py-2">Cedula</th>
              <th className="px-3 py-2">Telefono</th>
              <th className="px-3 py-2">Estado</th>
              <th className="px-3 py-2 text-right">Cuotas</th>
              <th className="px-3 py-2 text-right">Deuda</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan="6" className="px-3 py-6 text-center text-slate-500">
                  Sin resultados
                </td>
              </tr>
            )}
            {filtered.map((c) => (
              <tr key={c.id} className="border-t hover:bg-slate-50">
                <td className="px-3 py-2">
                  <Link to={`/clientes/${c.id}`} className="font-medium hover:underline">
                    {c.nombre_completo}
                  </Link>
                </td>
                <td className="px-3 py-2">{c.cedula}</td>
                <td className="px-3 py-2">{c.telefono}</td>
                <td className="px-3 py-2"><Badge value={c.estado} /></td>
                <td className="px-3 py-2 text-right">
                  {c.resumen.cuotas_pagadas}/{c.numero_cuotas}
                </td>
                <td className="px-3 py-2 text-right font-medium">{fmtMoney(c.resumen.total_deuda)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

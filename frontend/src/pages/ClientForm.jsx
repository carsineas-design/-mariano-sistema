import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';

const empty = {
  nombre_completo: '',
  cedula: '',
  direccion: '',
  telefono: '',
  fecha_inicio: '',
  monto_total: '',
  numero_cuotas: '24',
  fecha_pago_base: '',
};

export default function ClientForm({ editMode = false }) {
  const navigate = useNavigate();
  const { id } = useParams();
  const [data, setData] = useState(empty);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editMode && id) {
      api.getClient(id).then((c) => {
        setData({
          nombre_completo: c.nombre_completo,
          cedula: c.cedula,
          direccion: c.direccion || '',
          telefono: c.telefono,
          fecha_inicio: String(c.fecha_inicio).slice(0, 10),
          monto_total: c.monto_total,
          numero_cuotas: c.numero_cuotas,
          fecha_pago_base: String(c.fecha_pago_base).slice(0, 10),
        });
      }).catch((e) => setError(e.message));
    }
  }, [editMode, id]);

  const onChange = (e) => setData({ ...data, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        ...data,
        monto_total: Number(data.monto_total),
        numero_cuotas: Number(data.numero_cuotas),
      };
      if (editMode) {
        await api.updateClient(id, payload);
        navigate(`/clientes/${id}`);
      } else {
        const created = await api.createClient(payload);
        navigate(`/clientes/${created.id}`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold mb-4">{editMode ? 'Editar cliente' : 'Nuevo cliente'}</h1>
      {error && <div className="bg-red-50 text-red-700 border border-red-200 rounded p-3 mb-4">{error}</div>}
      <form onSubmit={onSubmit} className="bg-white border rounded-lg p-5 grid gap-4 sm:grid-cols-2">
        <Field label="Nombre completo" name="nombre_completo" value={data.nombre_completo} onChange={onChange} required full />
        <Field label="Cedula" name="cedula" value={data.cedula} onChange={onChange} required />
        <Field label="Telefono" name="telefono" value={data.telefono} onChange={onChange} required />
        <Field label="Direccion" name="direccion" value={data.direccion} onChange={onChange} full />
        <Field label="Fecha de inicio" type="date" name="fecha_inicio" value={data.fecha_inicio} onChange={onChange} required />
        <Field label="Fecha base de pago" type="date" name="fecha_pago_base" value={data.fecha_pago_base} onChange={onChange} required />
        <Field label="Monto total" type="number" step="0.01" name="monto_total" value={data.monto_total} onChange={onChange} required />
        <label className="text-sm flex flex-col gap-1">
          <span className="text-slate-600">Plan de cuotas *</span>
          <select
            name="numero_cuotas"
            value={data.numero_cuotas}
            onChange={onChange}
            required
            className="border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-400 bg-white"
          >
            <option value="1">Contado (1 pago)</option>
            <option value="6">6 cuotas</option>
            <option value="12">12 cuotas</option>
            <option value="20">20 cuotas</option>
            <option value="24">24 cuotas</option>
          </select>
        </label>

        <div className="sm:col-span-2 flex gap-2 justify-end pt-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-4 py-2 rounded-md border text-sm hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-md bg-slate-900 text-white text-sm hover:bg-slate-700 disabled:opacity-50"
          >
            {saving ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, full, ...props }) {
  return (
    <label className={`text-sm flex flex-col gap-1 ${full ? 'sm:col-span-2' : ''}`}>
      <span className="text-slate-600">{label}{props.required && ' *'}</span>
      <input
        {...props}
        className="border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-400"
      />
    </label>
  );
}

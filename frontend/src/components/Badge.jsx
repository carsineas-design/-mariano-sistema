const STYLES = {
  al_dia: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
  atrasado: 'bg-orange-100 text-orange-700 border border-orange-200',
  incumplido: 'bg-red-200 text-red-900 border border-red-300 font-semibold',
  finalizado: 'bg-slate-200 text-slate-700 border border-slate-300',
  pagada: 'bg-emerald-100 text-emerald-700',
  vencida: 'bg-red-100 text-red-700',
  por_vencer: 'bg-amber-100 text-amber-700',
  pendiente: 'bg-slate-100 text-slate-600',
};

const LABELS = {
  al_dia: 'Al dia',
  atrasado: 'Atrasado',
  incumplido: 'Incumplido',
  finalizado: 'Finalizado',
  pagada: 'Pagada',
  vencida: 'Vencida',
  por_vencer: 'Por vencer',
  pendiente: 'Pendiente',
};

export default function Badge({ value }) {
  return (
    <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full ${STYLES[value] || 'bg-slate-100 text-slate-700'}`}>
      {LABELS[value] || value}
    </span>
  );
}

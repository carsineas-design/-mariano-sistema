import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api.js';
import { fmtMoney, fmtDate } from '../utils/format.js';
import { Printer, CheckCircle2 } from 'lucide-react';

export default function Contrato() {
  const { id } = useParams();
  const [client, setClient] = useState(null);
  const [error, setError] = useState(null);

  const reload = () => api.getClient(id).then(setClient).catch((e) => setError(e.message));
  useEffect(() => { reload(); }, [id]);

  const firmar = async () => {
    if (!confirm('Confirmar que el cliente firmo el contrato hoy?')) return;
    await api.firmarContrato(id);
    reload();
  };

  if (error) return <p className="text-red-600">{error}</p>;
  if (!client) return <p className="text-slate-500">Cargando...</p>;

  const hoy = new Date().toISOString().slice(0, 10);
  const tasa = Number(client.tasa_mora_mensual).toFixed(2);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center print:hidden">
        <h1 className="text-2xl font-bold">Contrato de pago</h1>
        <div className="flex gap-2">
          {!client.contrato_firmado && (
            <button
              onClick={firmar}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-emerald-600 text-white text-sm hover:bg-emerald-700"
            >
              <CheckCircle2 size={16} /> Marcar como firmado
            </button>
          )}
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-slate-900 text-white text-sm hover:bg-slate-700"
          >
            <Printer size={16} /> Imprimir / PDF
          </button>
        </div>
      </div>

      {client.contrato_firmado && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm rounded p-3 print:hidden">
          Contrato firmado el {fmtDate(client.fecha_contrato)}
        </div>
      )}

      <article className="bg-white border rounded-lg p-8 print:border-0 print:shadow-none print:p-0 leading-relaxed">
        <h2 className="text-center text-xl font-bold uppercase">Contrato de Reconocimiento de Deuda y Plan de Pago</h2>
        <p className="text-center text-sm text-slate-500">Documento generado el {fmtDate(hoy)}</p>

        <p className="mt-6">
          Entre <b>MARIANO SISTEMA</b>, en adelante <i>"EL ACREEDOR"</i>, y el/la Sr./Sra.{' '}
          <b>{client.nombre_completo}</b>, titular de la cedula de identidad N°{' '}
          <b>{client.cedula}</b>, con domicilio en <b>{client.direccion || '—'}</b> y
          telefono <b>{client.telefono}</b>, en adelante <i>"EL DEUDOR"</i>, se celebra el
          presente contrato sujeto a las siguientes clausulas:
        </p>

        <h3 className="font-bold mt-5">PRIMERA. Objeto y monto.</h3>
        <p>
          EL DEUDOR reconoce adeudar a EL ACREEDOR la suma total de{' '}
          <b>{fmtMoney(client.monto_total)}</b>, comprometiendose a su pago integro segun el
          plan de cuotas detallado en la clausula tercera.
        </p>

        <h3 className="font-bold mt-5">SEGUNDA. Plan de pago obligatorio.</h3>
        <p>
          La deuda sera saldada mediante <b>{client.numero_cuotas} cuotas mensuales,
          consecutivas y obligatorias</b>, comenzando el {fmtDate(client.fecha_pago_base)}.
          Cada cuota debe abonarse en o antes de la fecha de vencimiento indicada.
        </p>

        <h3 className="font-bold mt-5">TERCERA. Cronograma de cuotas.</h3>
        <table className="w-full text-xs mt-2 border">
          <thead className="bg-slate-100">
            <tr>
              <th className="border px-2 py-1 text-left">Cuota</th>
              <th className="border px-2 py-1 text-left">Vencimiento</th>
              <th className="border px-2 py-1 text-right">Monto</th>
              <th className="border px-2 py-1 text-center">Firma de pago</th>
            </tr>
          </thead>
          <tbody>
            {client.schedule.map((c) => (
              <tr key={c.numero_cuota}>
                <td className="border px-2 py-1">{c.numero_cuota}</td>
                <td className="border px-2 py-1">{fmtDate(c.fecha_vencimiento)}</td>
                <td className="border px-2 py-1 text-right">{fmtMoney(c.monto)}</td>
                <td className="border px-2 py-1 h-7"></td>
              </tr>
            ))}
          </tbody>
        </table>

        <h3 className="font-bold mt-5">CUARTA. Mora e intereses.</h3>
        <p>
          La falta de pago en la fecha de vencimiento generara automaticamente un interes
          moratorio del <b>{tasa}% mensual</b> sobre el saldo de la cuota vencida,
          calculado dia a dia desde el vencimiento hasta su pago efectivo.
        </p>

        <h3 className="font-bold mt-5">QUINTA. Caducidad de plazos.</h3>
        <p>
          La falta de pago de <b>dos (2) cuotas consecutivas</b> producira la caducidad
          automatica de los plazos, deviniendo exigible la totalidad del saldo adeudado,
          mas intereses moratorios y costas, sin necesidad de notificacion previa.
        </p>

        <h3 className="font-bold mt-5">SEXTA. Comunicaciones.</h3>
        <p>
          EL DEUDOR autoriza expresamente a EL ACREEDOR a remitir avisos de cobro,
          recordatorios de vencimiento e intimaciones por la via de WhatsApp, llamada
          telefonica o correo electronico al numero {client.telefono}, declarando que las
          comunicaciones alli enviadas se reputan validamente notificadas.
        </p>

        <h3 className="font-bold mt-5">SEPTIMA. Procedimiento legal y quiebra del deudor.</h3>
        <p>
          En caso de incumplimiento que active la caducidad de plazos o ante mora superior
          a treinta (30) dias en cualquier cuota, EL ACREEDOR queda facultado para
          promover de inmediato:
        </p>
        <ul className="list-disc ml-6">
          <li>Demanda judicial de cobro ejecutivo por el saldo total.</li>
          <li>Embargo preventivo sobre bienes y cuentas de EL DEUDOR.</li>
          <li>
            <b>Solicitud de declaracion de quiebra</b> (concurso de acreedores) contra EL
            DEUDOR conforme la legislacion vigente.
          </li>
          <li>Reporte a centrales de informacion crediticia.</li>
        </ul>

        <h3 className="font-bold mt-5">OCTAVA. Costas y honorarios.</h3>
        <p>
          Todos los gastos, costas y honorarios derivados del cobro extrajudicial o
          judicial seran a exclusivo cargo de EL DEUDOR.
        </p>

        <h3 className="font-bold mt-5">NOVENA. Jurisdiccion.</h3>
        <p>
          Para todo conflicto derivado del presente contrato, las partes se someten a los
          tribunales ordinarios competentes del domicilio de EL ACREEDOR, renunciando a
          cualquier otro fuero.
        </p>

        <p className="mt-6">
          Leido y aceptado en todos sus terminos, se firman dos (2) ejemplares de un mismo
          tenor en {fmtDate(client.fecha_contrato || hoy)}.
        </p>

        <div className="grid grid-cols-2 gap-12 mt-16 text-center text-sm">
          <div>
            <div className="border-t border-slate-400 pt-1">EL DEUDOR</div>
            <div>{client.nombre_completo}</div>
            <div className="text-xs text-slate-500">Cedula: {client.cedula}</div>
          </div>
          <div>
            <div className="border-t border-slate-400 pt-1">EL ACREEDOR</div>
            <div>Mariano Sistema</div>
          </div>
        </div>
      </article>
    </div>
  );
}

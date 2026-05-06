import { Router } from 'express';
import { query } from '../db.js';
import { buildSchedule } from '../utils/cuotas.js';

const router = Router();

const today = () => new Date().toISOString().slice(0, 10);
const addDays = (iso, n) => {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

// GET /api/reports/cobranzas?from=YYYY-MM-DD&to=YYYY-MM-DD
// Pagos recibidos en el rango, con totales por dia y por metodo.
router.get('/cobranzas', async (req, res, next) => {
  try {
    const from = req.query.from || addDays(today(), -30);
    const to = req.query.to || today();
    const { rows } = await query(
      `SELECT p.id, p.client_id, p.numero_cuota, p.monto, p.fecha_pago, p.metodo_pago, p.nota,
              c.nombre_completo, c.cedula, c.telefono
       FROM payments p
       JOIN clients c ON c.id = p.client_id
       WHERE p.fecha_pago BETWEEN $1 AND $2
       ORDER BY p.fecha_pago DESC, p.id DESC`,
      [from, to]
    );

    const payments = rows.map((r) => ({
      ...r,
      monto: Number(r.monto),
      fecha_pago: r.fecha_pago.toISOString().slice(0, 10),
    }));

    // Totales
    const totalGeneral = payments.reduce((a, p) => a + p.monto, 0);

    const porDia = {};
    const porMetodo = {};
    for (const p of payments) {
      porDia[p.fecha_pago] = (porDia[p.fecha_pago] || 0) + p.monto;
      porMetodo[p.metodo_pago] = (porMetodo[p.metodo_pago] || 0) + p.monto;
    }

    res.json({
      from, to,
      total: totalGeneral,
      cantidad: payments.length,
      por_dia: Object.entries(porDia).sort((a, b) => b[0].localeCompare(a[0])).map(([fecha, monto]) => ({ fecha, monto })),
      por_metodo: Object.entries(porMetodo).map(([metodo, monto]) => ({ metodo, monto })),
      payments,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/reports/impagos
// Todas las cuotas vencidas de todos los clientes, ordenadas por dias de atraso.
router.get('/impagos', async (_req, res, next) => {
  try {
    const { rows: clients } = await query('SELECT * FROM clients');
    const out = [];
    for (const c of clients) {
      const { rows: cuotas } = await query(
        'SELECT * FROM cuotas WHERE client_id=$1 ORDER BY numero_cuota',
        [c.id]
      );
      const { rows: payments } = await query(
        'SELECT * FROM payments WHERE client_id=$1',
        [c.id]
      );
      const schedule = buildSchedule(c, cuotas, payments);
      for (const cuota of schedule) {
        if (cuota.estado !== 'vencida') continue;
        out.push({
          client_id: c.id,
          nombre: c.nombre_completo,
          cedula: c.cedula,
          telefono: c.telefono,
          numero_cuota: cuota.numero_cuota,
          fecha_vencimiento: cuota.fecha_vencimiento,
          dias_atraso: cuota.dias_atraso,
          monto: cuota.monto,
          mora: cuota.mora,
          total: cuota.total,
        });
      }
    }
    out.sort((a, b) => b.dias_atraso - a.dias_atraso);
    const totalDeuda = out.reduce((a, c) => a + c.total, 0);
    const totalMora = out.reduce((a, c) => a + c.mora, 0);
    res.json({
      cantidad: out.length,
      total_deuda: totalDeuda,
      total_mora: totalMora,
      cuotas: out,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/reports/proyeccion?dias=30
// Cuotas que van a vencer en los proximos N dias (no vencidas ni pagadas).
router.get('/proyeccion', async (req, res, next) => {
  try {
    const dias = Math.max(1, Math.min(365, Number(req.query.dias) || 30));
    const hoy = today();
    const limite = addDays(hoy, dias);
    const { rows: clients } = await query('SELECT * FROM clients');
    const out = [];
    for (const c of clients) {
      const { rows: cuotas } = await query(
        'SELECT * FROM cuotas WHERE client_id=$1 ORDER BY numero_cuota',
        [c.id]
      );
      const { rows: payments } = await query(
        'SELECT * FROM payments WHERE client_id=$1',
        [c.id]
      );
      const schedule = buildSchedule(c, cuotas, payments);
      for (const cuota of schedule) {
        if (cuota.estado === 'pagada' || cuota.estado === 'vencida') continue;
        if (cuota.fecha_vencimiento < hoy || cuota.fecha_vencimiento > limite) continue;
        out.push({
          client_id: c.id,
          nombre: c.nombre_completo,
          telefono: c.telefono,
          numero_cuota: cuota.numero_cuota,
          fecha_vencimiento: cuota.fecha_vencimiento,
          monto: cuota.monto,
        });
      }
    }
    out.sort((a, b) => a.fecha_vencimiento.localeCompare(b.fecha_vencimiento));

    // Agrupar por semana (lunes como inicio)
    const porSemana = {};
    for (const c of out) {
      const d = new Date(c.fecha_vencimiento + 'T00:00:00Z');
      const dow = d.getUTCDay(); // 0=dom
      const diff = dow === 0 ? -6 : 1 - dow;
      const lunes = new Date(d); lunes.setUTCDate(d.getUTCDate() + diff);
      const key = lunes.toISOString().slice(0, 10);
      porSemana[key] = (porSemana[key] || 0) + c.monto;
    }

    res.json({
      desde: hoy,
      hasta: limite,
      cantidad: out.length,
      total_esperado: out.reduce((a, c) => a + c.monto, 0),
      por_semana: Object.entries(porSemana).sort((a, b) => a[0].localeCompare(b[0])).map(([semana, monto]) => ({ semana, monto })),
      cuotas: out,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/reports/resumen-hoy - para widget del dashboard
router.get('/resumen-hoy', async (_req, res, next) => {
  try {
    const hoy = today();
    const ayer = addDays(hoy, -1);
    const { rows } = await query(
      `SELECT fecha_pago, COALESCE(SUM(monto),0)::float AS total, COUNT(*)::int AS cant
       FROM payments WHERE fecha_pago IN ($1, $2)
       GROUP BY fecha_pago`,
      [hoy, ayer]
    );
    const map = {};
    for (const r of rows) map[r.fecha_pago.toISOString().slice(0, 10)] = r;
    res.json({
      hoy: { total: map[hoy]?.total || 0, cantidad: map[hoy]?.cant || 0 },
      ayer: { total: map[ayer]?.total || 0, cantidad: map[ayer]?.cant || 0 },
    });
  } catch (err) {
    next(err);
  }
});

export default router;

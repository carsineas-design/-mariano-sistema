import { Router } from 'express';
import { query } from '../db.js';
import { buildSchedule, computeEstado, summarize, generateCuotas } from '../utils/cuotas.js';
import { buildMessage, waLink, pickTier } from '../utils/messages.js';

const router = Router();

// Planes de cuotas permitidos. Solo estos valores pueden cargarse al crear/editar un cliente.
// Si en el futuro se agrega auth admin, el admin podra editar esta lista.
const PLANES_CUOTAS = [1, 6, 12, 20, 24];

const METODOS_PAGO = ['efectivo', 'transferencia', 'aqui_pago', 'descuento_automatico', 'tarjeta', 'otro'];

async function loadCuotasAndPayments(clientId) {
  const { rows: cuotas } = await query(
    'SELECT * FROM cuotas WHERE client_id=$1 ORDER BY numero_cuota',
    [clientId]
  );
  const { rows: payments } = await query(
    'SELECT * FROM payments WHERE client_id=$1 ORDER BY numero_cuota',
    [clientId]
  );
  return { cuotas, payments };
}

async function insertCuotas(clientId, cuotasArr) {
  for (const c of cuotasArr) {
    await query(
      `INSERT INTO cuotas (client_id, numero_cuota, monto, fecha_vencimiento)
       VALUES ($1,$2,$3,$4)`,
      [clientId, c.numero_cuota, c.monto, c.fecha_vencimiento]
    );
  }
}

// ===== Config publico para el frontend =====
router.get('/_config/planes', (_req, res) => {
  res.json({ planes: PLANES_CUOTAS, metodos_pago: METODOS_PAGO });
});

// ===== Recordatorios (antes que /:id para que no matchee) =====
router.get('/recordatorios/pendientes', async (_req, res, next) => {
  try {
    const { rows: clients } = await query('SELECT * FROM clients');
    const out = [];
    for (const c of clients) {
      const { cuotas, payments } = await loadCuotasAndPayments(c.id);
      const schedule = buildSchedule(c, cuotas, payments);
      for (const cuota of schedule) {
        if (cuota.estado === 'pagada') continue;
        const tier = pickTier(cuota.dias_atraso);
        if (!tier) continue;
        const mensaje = buildMessage(c, cuota);
        out.push({
          client_id: c.id,
          nombre: c.nombre_completo,
          telefono: c.telefono,
          numero_cuota: cuota.numero_cuota,
          fecha_vencimiento: cuota.fecha_vencimiento,
          dias_atraso: cuota.dias_atraso,
          total: cuota.total,
          tier,
          url: waLink(c.telefono, mensaje),
        });
      }
    }
    out.sort((a, b) => b.dias_atraso - a.dias_atraso);
    res.json(out);
  } catch (err) {
    next(err);
  }
});

// ===== Clientes =====

router.get('/', async (_req, res, next) => {
  try {
    const { rows: clients } = await query('SELECT * FROM clients ORDER BY created_at DESC');
    const result = [];
    for (const c of clients) {
      const { cuotas, payments } = await loadCuotasAndPayments(c.id);
      const schedule = buildSchedule(c, cuotas, payments);
      const estado = computeEstado(schedule);
      const resumen = summarize(schedule);
      if (estado !== c.estado) {
        await query('UPDATE clients SET estado=$1 WHERE id=$2', [estado, c.id]);
      }
      result.push({ ...c, estado, resumen });
    }
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM clients WHERE id=$1', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Cliente no encontrado' });
    const client = rows[0];
    const { cuotas, payments } = await loadCuotasAndPayments(client.id);
    const schedule = buildSchedule(client, cuotas, payments);
    const estado = computeEstado(schedule);
    const resumen = summarize(schedule);
    if (estado !== client.estado) {
      await query('UPDATE clients SET estado=$1 WHERE id=$2', [estado, client.id]);
    }
    res.json({ ...client, estado, schedule, resumen });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const {
      nombre_completo, cedula, direccion, telefono, fecha_inicio,
      monto_total, numero_cuotas, fecha_pago_base,
      tasa_mora_mensual, dias_gracia,
    } = req.body;

    if (!nombre_completo || !cedula || !telefono || !fecha_inicio || !monto_total || !numero_cuotas || !fecha_pago_base) {
      return res.status(400).json({ error: 'Faltan campos obligatorios' });
    }
    if (!PLANES_CUOTAS.includes(Number(numero_cuotas))) {
      return res.status(400).json({ error: `Plan de cuotas invalido. Opciones: ${PLANES_CUOTAS.join(', ')}` });
    }

    const { rows } = await query(
      `INSERT INTO clients
        (nombre_completo, cedula, direccion, telefono, fecha_inicio,
         monto_total, numero_cuotas, fecha_pago_base, tasa_mora_mensual, dias_gracia)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [nombre_completo, cedula, direccion || null, telefono, fecha_inicio,
       monto_total, numero_cuotas, fecha_pago_base,
       tasa_mora_mensual ?? 5, dias_gracia ?? 0]
    );
    const created = rows[0];
    await insertCuotas(created.id, generateCuotas(created));
    res.status(201).json(created);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'La cedula ya existe' });
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const {
      nombre_completo, cedula, direccion, telefono, fecha_inicio,
      monto_total, numero_cuotas, fecha_pago_base,
      tasa_mora_mensual, dias_gracia,
    } = req.body;

    if (numero_cuotas !== undefined && !PLANES_CUOTAS.includes(Number(numero_cuotas))) {
      return res.status(400).json({ error: `Plan de cuotas invalido. Opciones: ${PLANES_CUOTAS.join(', ')}` });
    }

    const { rows } = await query(
      `UPDATE clients SET
        nombre_completo=$1, cedula=$2, direccion=$3, telefono=$4,
        fecha_inicio=$5, monto_total=$6, numero_cuotas=$7, fecha_pago_base=$8,
        tasa_mora_mensual=$9, dias_gracia=$10
       WHERE id=$11 RETURNING *`,
      [nombre_completo, cedula, direccion || null, telefono, fecha_inicio,
       monto_total, numero_cuotas, fecha_pago_base,
       tasa_mora_mensual ?? 5, dias_gracia ?? 0, req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Cliente no encontrado' });
    res.json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'La cedula ya existe' });
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const { rowCount } = await query('DELETE FROM clients WHERE id=$1', [req.params.id]);
    if (rowCount === 0) return res.status(404).json({ error: 'Cliente no encontrado' });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// ===== Cuotas (edicion individual) =====

router.put('/:id/cuotas/:cuotaId', async (req, res, next) => {
  try {
    const { fecha_vencimiento, monto } = req.body;
    const { rows } = await query(
      `UPDATE cuotas SET
         fecha_vencimiento = COALESCE($1, fecha_vencimiento),
         monto = COALESCE($2, monto)
       WHERE id=$3 AND client_id=$4 RETURNING *`,
      [fecha_vencimiento || null, monto ?? null, req.params.cuotaId, req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Cuota no encontrada' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// Regenera cuotas (borra y recrea segun el plan actual del cliente). Falla si hay pagos.
router.post('/:id/cuotas/regenerar', async (req, res, next) => {
  try {
    const { rows: pays } = await query('SELECT COUNT(*)::int AS n FROM payments WHERE client_id=$1', [req.params.id]);
    if (pays[0].n > 0) {
      return res.status(409).json({ error: 'No se puede regenerar: ya hay pagos registrados' });
    }
    const { rows: cli } = await query('SELECT * FROM clients WHERE id=$1', [req.params.id]);
    if (cli.length === 0) return res.status(404).json({ error: 'Cliente no encontrado' });
    await query('DELETE FROM cuotas WHERE client_id=$1', [req.params.id]);
    await insertCuotas(req.params.id, generateCuotas(cli[0]));
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// ===== Pagos =====

router.post('/:id/payments', async (req, res, next) => {
  try {
    const { numero_cuota, monto, fecha_pago, metodo_pago, nota } = req.body;
    if (!numero_cuota || !monto || !fecha_pago) {
      return res.status(400).json({ error: 'Faltan campos: numero_cuota, monto, fecha_pago' });
    }
    if (metodo_pago && !METODOS_PAGO.includes(metodo_pago)) {
      return res.status(400).json({ error: `Metodo de pago invalido. Opciones: ${METODOS_PAGO.join(', ')}` });
    }
    const { rows: cuotas } = await query(
      'SELECT id FROM cuotas WHERE client_id=$1 AND numero_cuota=$2',
      [req.params.id, numero_cuota]
    );
    const cuotaId = cuotas[0]?.id || null;
    const { rows } = await query(
      `INSERT INTO payments (client_id, cuota_id, numero_cuota, monto, fecha_pago, metodo_pago, nota)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [req.params.id, cuotaId, numero_cuota, monto, fecha_pago, metodo_pago || 'efectivo', nota || null]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Esa cuota ya fue pagada' });
    if (err.code === '23503') return res.status(404).json({ error: 'Cliente no encontrado' });
    next(err);
  }
});

router.delete('/:id/payments/:paymentId', async (req, res, next) => {
  try {
    const { rowCount } = await query(
      'DELETE FROM payments WHERE id=$1 AND client_id=$2',
      [req.params.paymentId, req.params.id]
    );
    if (rowCount === 0) return res.status(404).json({ error: 'Pago no encontrado' });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// ===== WhatsApp =====

router.get('/:id/whatsapp/:numero', async (req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM clients WHERE id=$1', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Cliente no encontrado' });
    const client = rows[0];
    const { cuotas, payments } = await loadCuotasAndPayments(client.id);
    const schedule = buildSchedule(client, cuotas, payments);
    const cuota = schedule.find((c) => c.numero_cuota === Number(req.params.numero));
    if (!cuota) return res.status(404).json({ error: 'Cuota no encontrada' });
    const mensaje = buildMessage(client, cuota);
    res.json({
      tier: pickTier(cuota.dias_atraso),
      mensaje,
      url: waLink(client.telefono, mensaje),
      cuota,
    });
  } catch (err) {
    next(err);
  }
});

// ===== Contrato =====

router.post('/:id/contrato/firmar', async (req, res, next) => {
  try {
    const fecha = req.body?.fecha_contrato || new Date().toISOString().slice(0, 10);
    const { rows } = await query(
      'UPDATE clients SET contrato_firmado=TRUE, fecha_contrato=$1 WHERE id=$2 RETURNING *',
      [fecha, req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Cliente no encontrado' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

export default router;

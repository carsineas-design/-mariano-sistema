CREATE TABLE IF NOT EXISTS clients (
  id SERIAL PRIMARY KEY,
  nombre_completo VARCHAR(255) NOT NULL,
  cedula VARCHAR(50) UNIQUE NOT NULL,
  direccion TEXT,
  telefono VARCHAR(20) NOT NULL,
  fecha_inicio DATE NOT NULL,
  estado VARCHAR(20) DEFAULT 'al_dia',

  monto_total DECIMAL(12,2) NOT NULL,
  numero_cuotas INT NOT NULL,
  fecha_pago_base DATE NOT NULL,

  tasa_mora_mensual DECIMAL(5,2) DEFAULT 5.00,
  dias_gracia INT DEFAULT 0,
  contrato_firmado BOOLEAN DEFAULT FALSE,
  fecha_contrato DATE,

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE clients ADD COLUMN IF NOT EXISTS tasa_mora_mensual DECIMAL(5,2) DEFAULT 5.00;
ALTER TABLE clients ADD COLUMN IF NOT EXISTS dias_gracia INT DEFAULT 0;
ALTER TABLE clients ADD COLUMN IF NOT EXISTS contrato_firmado BOOLEAN DEFAULT FALSE;
ALTER TABLE clients ADD COLUMN IF NOT EXISTS fecha_contrato DATE;

CREATE TABLE IF NOT EXISTS cuotas (
  id SERIAL PRIMARY KEY,
  client_id INT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  numero_cuota INT NOT NULL,
  monto DECIMAL(12,2) NOT NULL,
  fecha_vencimiento DATE NOT NULL,
  estado VARCHAR(20) DEFAULT 'pendiente',
  dias_atraso INT DEFAULT 0,
  interes_generado DECIMAL(12,2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (client_id, numero_cuota)
);

CREATE INDEX IF NOT EXISTS idx_cuotas_client ON cuotas(client_id);

CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  client_id INT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  cuota_id INT REFERENCES cuotas(id) ON DELETE SET NULL,
  numero_cuota INT NOT NULL,
  monto DECIMAL(12,2) NOT NULL,
  fecha_pago DATE NOT NULL,
  metodo_pago VARCHAR(30) DEFAULT 'efectivo',
  nota TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (client_id, numero_cuota)
);

ALTER TABLE payments ADD COLUMN IF NOT EXISTS cuota_id INT REFERENCES cuotas(id) ON DELETE SET NULL;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS metodo_pago VARCHAR(30) DEFAULT 'efectivo';

CREATE INDEX IF NOT EXISTS idx_payments_client ON payments(client_id);

-- ===== Usuarios del sistema =====
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  nombre VARCHAR(100) NOT NULL,
  rol VARCHAR(20) NOT NULL DEFAULT 'secretario',  -- admin | secretario
  activo BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ===== Columnas de auditoria =====
ALTER TABLE clients ADD COLUMN IF NOT EXISTS created_by INT REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE clients ADD COLUMN IF NOT EXISTS updated_by INT REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE clients ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP;

ALTER TABLE payments ADD COLUMN IF NOT EXISTS created_by INT REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE cuotas ADD COLUMN IF NOT EXISTS updated_by INT REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE cuotas ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP;

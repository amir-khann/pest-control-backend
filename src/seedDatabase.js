import 'dotenv/config'
import mysql from 'mysql2/promise'

const sslEnabled = String(process.env.DB_SSL || '').toLowerCase() === 'true'

if (!process.env.DB_USER) {
  throw new Error('DB_USER is missing. Add database credentials to backend/.env.')
}

const connection = await mysql.createConnection({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'pest_control',
  ssl: sslEnabled
    ? {
        minVersion: process.env.DB_SSL_MIN_VERSION || 'TLSv1.2',
        rejectUnauthorized: String(process.env.DB_SSL_REJECT_UNAUTHORIZED || 'true').toLowerCase() === 'true',
      }
    : undefined,
  allowPublicKeyRetrieval: true,
  multipleStatements: true,
})

const seedSql = `
INSERT INTO users (id, full_name, email, password_hash, role, account_status) VALUES
  ('admin-1', 'Nadia Torres', 'admin@rbs.com', 'admin123', 'admin', 'active'),
  ('tech-1', 'Ahmed Rahman', 'ahmed@rbs.com', 'tech123', 'technician', 'active'),
  ('tech-2', 'Ali Morgan', 'ali@rbs.com', 'tech123', 'technician', 'active'),
  ('client-admin-1', 'Morgan Lee', 'client@acme.com', 'client123', 'client_admin', 'active'),
  ('client-viewer-1', 'Taylor Smith', 'viewer@acme.com', 'viewer123', 'client_viewer', 'active')
ON DUPLICATE KEY UPDATE
  full_name = VALUES(full_name),
  email = VALUES(email),
  password_hash = VALUES(password_hash),
  role = VALUES(role),
  account_status = VALUES(account_status);

INSERT INTO clients (id, name, code, status) VALUES
  ('client-a', 'Acme Commercial Group', 'CL-001', 'active'),
  ('client-b', 'Harbor Properties', 'CL-002', 'active')
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  code = VALUES(code),
  status = VALUES(status);

INSERT INTO sites (id, client_id, name, code, status) VALUES
  ('site-a', 'client-a', 'Downtown Operations Site', 'SITE-001', 'active'),
  ('site-b', 'client-b', 'Harbor District Site', 'SITE-002', 'active')
ON DUPLICATE KEY UPDATE
  client_id = VALUES(client_id),
  name = VALUES(name),
  code = VALUES(code),
  status = VALUES(status);

INSERT INTO buildings (id, client_id, site_id, name, building_code, address, total_floors, status) VALUES
  ('building-a', 'client-a', 'site-a', 'Building A', 'BA-01', '125 Market Street, Suite 100, New York', 8, 'active'),
  ('building-b', 'client-b', 'site-b', 'Building B', 'BB-02', '88 Harbor Avenue, Boston', 6, 'active')
ON DUPLICATE KEY UPDATE
  client_id = VALUES(client_id),
  site_id = VALUES(site_id),
  name = VALUES(name),
  building_code = VALUES(building_code),
  address = VALUES(address),
  total_floors = VALUES(total_floors),
  status = VALUES(status);

INSERT INTO floors (id, building_id, floor_number, floor_name) VALUES
  ('floor-1', 'building-a', 1, 'Floor 1'),
  ('floor-2', 'building-a', 2, 'Floor 2'),
  ('floor-3', 'building-a', 3, 'Floor 3'),
  ('floor-4', 'building-a', 4, 'Floor 4'),
  ('floor-5', 'building-a', 5, 'Floor 5'),
  ('floor-6', 'building-a', 6, 'Floor 6'),
  ('floor-7', 'building-a', 7, 'Floor 7'),
  ('floor-8', 'building-a', 8, 'Floor 8'),
  ('floor-9', 'building-b', 1, 'Floor 1'),
  ('floor-10', 'building-b', 2, 'Floor 2'),
  ('floor-11', 'building-b', 3, 'Floor 3'),
  ('floor-12', 'building-b', 4, 'Floor 4'),
  ('floor-13', 'building-b', 5, 'Floor 5'),
  ('floor-14', 'building-b', 6, 'Floor 6')
ON DUPLICATE KEY UPDATE
  building_id = VALUES(building_id),
  floor_number = VALUES(floor_number),
  floor_name = VALUES(floor_name);

INSERT INTO traps (id, building_id, floor_id, rbs_code, type, purpose, target_pest, location, status, capture_result, installation_date) VALUES
  ('rbs-1', 'building-a', 'floor-1', 'RBS-01', 'Rodent Station', 'Monitor and control pest activity', 'Mice', 'Floor 1', 'active', 'No capture', '2024-01-15'),
  ('rbs-2', 'building-a', 'floor-1', 'RBS-02', 'Insect Monitor', 'Monitor and control pest activity', 'Rodents and insects', 'Floor 1', 'active', 'Captured', '2024-01-15'),
  ('rbs-3', 'building-a', 'floor-2', 'RBS-03', 'Insect Monitor', 'Monitor and control pest activity', 'Rodents and insects', 'Floor 2', 'active', 'No capture', '2024-01-15')
ON DUPLICATE KEY UPDATE
  building_id = VALUES(building_id),
  floor_id = VALUES(floor_id),
  type = VALUES(type),
  purpose = VALUES(purpose),
  target_pest = VALUES(target_pest),
  location = VALUES(location),
  status = VALUES(status),
  capture_result = VALUES(capture_result),
  installation_date = VALUES(installation_date);

INSERT INTO inspections (id, building_id, floor_id, trap_id, technician_id, inspection_date, inspection_time, poison_type, poison_brand, treatment_status, cleaning_status, bait_condition, rodent_activity, observations, next_inspection_date, status) VALUES
  ('insp-1', 'building-a', 'floor-1', 'rbs-1', 'tech-1', '2026-11-18', '09:00:00', 'Rodenticide A', 'BaitMax Pro', 'Completed', 'Cleaned', 'Good', 'No', 'No rodent traces observed.', '2026-12-18', 'Submitted'),
  ('insp-2', 'building-a', 'floor-1', 'rbs-2', 'tech-2', '2026-11-15', '10:15:00', 'Rodenticide B', 'Guardline Plus', 'Pending', 'Not Cleaned', 'Consumed', 'Yes', 'Bait consumed and follow-up required.', '2026-11-29', 'Submitted')
ON DUPLICATE KEY UPDATE
  building_id = VALUES(building_id),
  floor_id = VALUES(floor_id),
  trap_id = VALUES(trap_id),
  technician_id = VALUES(technician_id),
  inspection_date = VALUES(inspection_date),
  inspection_time = VALUES(inspection_time),
  poison_type = VALUES(poison_type),
  poison_brand = VALUES(poison_brand),
  treatment_status = VALUES(treatment_status),
  cleaning_status = VALUES(cleaning_status),
  bait_condition = VALUES(bait_condition),
  rodent_activity = VALUES(rodent_activity),
  observations = VALUES(observations),
  next_inspection_date = VALUES(next_inspection_date),
  status = VALUES(status);

INSERT INTO tasks (id, title, building_id, trap_id, technician_id, scheduled_date, status, notes) VALUES
  ('task-1', 'Monthly RBS inspection', 'building-a', 'rbs-1', 'tech-1', '2026-12-16', 'Planned', 'Routine monthly inspection.'),
  ('task-2', 'Replace consumed bait', 'building-a', 'rbs-2', 'tech-2', '2026-12-15', 'In Progress', 'Rodent activity reported.')
ON DUPLICATE KEY UPDATE
  title = VALUES(title),
  building_id = VALUES(building_id),
  trap_id = VALUES(trap_id),
  technician_id = VALUES(technician_id),
  scheduled_date = VALUES(scheduled_date),
  status = VALUES(status),
  notes = VALUES(notes);

INSERT IGNORE INTO user_building_assignments (user_id, building_id) VALUES
  ('admin-1', 'building-a'),
  ('admin-1', 'building-b'),
  ('tech-1', 'building-a'),
  ('tech-2', 'building-a'),
  ('tech-2', 'building-b'),
  ('client-admin-1', 'building-a'),
  ('client-viewer-1', 'building-a');

INSERT IGNORE INTO user_client_assignments (user_id, client_id) VALUES
  ('admin-1', 'client-a'),
  ('admin-1', 'client-b'),
  ('tech-1', 'client-a'),
  ('tech-2', 'client-a'),
  ('tech-2', 'client-b'),
  ('client-admin-1', 'client-a'),
  ('client-viewer-1', 'client-a');
`

try {
  await connection.query(seedSql)
  console.log('MySQL seed data inserted successfully.')
} finally {
  await connection.end()
}

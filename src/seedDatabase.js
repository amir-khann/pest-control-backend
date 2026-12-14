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
})

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const runWithRetry = async (sql, params = [], retries = 5) => {
  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      return await connection.query(sql, params)
    } catch (error) {
      const lockIssue = error?.code === 'ER_LOCK_WAIT_TIMEOUT' || error?.code === 'ER_LOCK_DEADLOCK'
      if (!lockIssue || attempt === retries) throw error
      await wait(300 * attempt)
    }
  }
  return null
}

const chunk = (arr, size) => {
  const out = []
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size))
  return out
}

const users = [
  ['admin-1', 'Nadia Torres', 'admin@halasco.com', 'admin123', 'admin', 'active'],
  ['tech-3', 'Muhammad Imran', 'muhammad.imran@halasco.com', 'tech123', 'technician', 'active'],
  ['tech-4', 'Nur Al Amin', 'nur.al.amin@halasco.com', 'tech123', 'technician', 'active'],
  ['client-admin-1', 'Morgan Lee', 'client@acme.com', 'client123', 'client_admin', 'active'],
  ['client-viewer-1', 'Taylor Smith', 'viewer@acme.com', 'viewer123', 'client_viewer', 'active'],
]

const clients = [['client-c', 'Digital City', 'CL-003', 'active']]
const sites = [['site-c', 'client-c', 'Digital City Main Site', 'SITE-003', 'active']]

const digitalCityRows = [
  { buildingCode: 'WH-01-04', floorName: 'GF' },
  { buildingCode: 'WH-01-04', floorName: 'B1' },
  { buildingCode: 'WH-01-04', floorName: 'B2' },
  { buildingCode: 'WH-01-04', floorName: 'B3' },
  { buildingCode: 'WH-01-04', floorName: 'B4' },
  { buildingCode: 'CU-01', floorName: 'GF' },
  { buildingCode: 'CU-01', floorName: 'B1' },
  { buildingCode: 'CU-01', floorName: 'B2' },
  { buildingCode: 'RD-01', floorName: 'GF' },
  { buildingCode: 'RD-01', floorName: 'B1' },
  { buildingCode: 'RD-01', floorName: 'B2' },
  { buildingCode: 'RD-02', floorName: 'GF' },
  { buildingCode: 'RD-02', floorName: 'B1' },
  { buildingCode: 'RD-02', floorName: 'B2' },
  { buildingCode: 'RD-03', floorName: 'GF' },
  { buildingCode: 'RD-03', floorName: 'B1' },
  { buildingCode: 'RD-03', floorName: 'B2' },
  { buildingCode: 'RD-03', floorName: 'B3' },
  { buildingCode: 'RD-03', floorName: 'B4' },
  { buildingCode: 'RD-04', floorName: 'GF' },
  { buildingCode: 'RD-04', floorName: 'B1' },
  { buildingCode: 'RD-04', floorName: 'B2' },
  { buildingCode: 'RD-04', floorName: 'B3' },
  { buildingCode: 'RD-04', floorName: 'B4' },
  { buildingCode: 'IT-01', floorName: 'GF' },
  { buildingCode: 'IT-01', floorName: 'B1' },
  { buildingCode: 'IT-01', floorName: 'B2' },
  { buildingCode: 'IT-01', floorName: 'B3' },
  { buildingCode: 'IT-02', floorName: 'GF' },
  { buildingCode: 'IT-02', floorName: 'B1' },
  { buildingCode: 'IT-02', floorName: 'B2' },
  { buildingCode: 'IT-02', floorName: 'B3' },
  { buildingCode: 'KB-04', floorName: 'B1' },
  { buildingCode: 'KB-05', floorName: 'B1' },
  { buildingCode: 'KB-06', floorName: 'B1' },
  { buildingCode: 'KB-06', floorName: 'B2' },
  { buildingCode: 'CS-01', floorName: 'GF' },
  { buildingCode: 'CS-01', floorName: 'B1' },
  { buildingCode: 'CS-01', floorName: 'B2' },
  { buildingCode: 'IN-01', floorName: 'GF' },
  { buildingCode: 'IN-01', floorName: 'B1' },
  { buildingCode: 'IN-01', floorName: 'B2' },
  { buildingCode: 'HC-01', floorName: 'GF' },
  { buildingCode: 'HC-01', floorName: 'B1' },
  { buildingCode: 'HC-01', floorName: 'B2' },
  { buildingCode: 'PK-01', floorName: 'GF' },
  { buildingCode: 'PK-01', floorName: 'B1' },
  { buildingCode: 'PK-01', floorName: 'B2' },
  { buildingCode: 'PK-01', floorName: 'B3' },
  { buildingCode: 'PK-01', floorName: 'F1' },
  { buildingCode: 'PK-01', floorName: 'F2' },
  { buildingCode: 'PK-01', floorName: 'F3' },
  { buildingCode: 'PK-01', floorName: 'F4' },
  { buildingCode: 'MU-01', floorName: 'GF' },
  { buildingCode: 'MU-01', floorName: 'B1' },
  { buildingCode: 'MU-01', floorName: 'B2' },
  { buildingCode: 'MU-01', floorName: 'B3' },
  { buildingCode: 'MU-01', floorName: 'B4' },
  { buildingCode: 'MU-01', floorName: 'B5' },
  { buildingCode: 'MU-02', floorName: 'GF' },
  { buildingCode: 'MU-02', floorName: 'B1' },
  { buildingCode: 'MU-02', floorName: 'B2' },
  { buildingCode: 'MU-02', floorName: 'B3' },
  { buildingCode: 'MU-02', floorName: 'B4' },
  { buildingCode: 'MU-02', floorName: 'B5' },
  { buildingCode: 'MU-03', floorName: 'GF' },
  { buildingCode: 'MU-03', floorName: 'B1' },
  { buildingCode: 'MU-03', floorName: 'B2' },
  { buildingCode: 'MU-03', floorName: 'B3' },
  { buildingCode: 'MU-03', floorName: 'B4' },
  { buildingCode: 'MU-03', floorName: 'B5' },
  { buildingCode: 'MU-04', floorName: 'GF' },
  { buildingCode: 'MU-04', floorName: 'B1' },
  { buildingCode: 'MU-04', floorName: 'B2' },
  { buildingCode: 'MU-04', floorName: 'B3' },
  { buildingCode: 'MU-04', floorName: 'B4' },
  { buildingCode: 'MU-04', floorName: 'B5' },
  { buildingCode: 'Gate-01', floorName: 'GF' },
  { buildingCode: 'Gate-02', floorName: 'GF' },
  { buildingCode: 'Gate-03', floorName: 'GF' },
  { buildingCode: 'Gate-04', floorName: 'GF' },
  { buildingCode: 'Gate-05', floorName: 'GF' },
  { buildingCode: 'Gate-06', floorName: 'GF' },
  { buildingCode: 'Gate-07', floorName: 'GF' },
  { buildingCode: 'ST-01/Envac', floorName: 'GF' },
  { buildingCode: 'MWCp', floorName: 'GF' },
  { buildingCode: 'SF-01', floorName: 'GF' },
  { buildingCode: 'M40-01', floorName: 'GF' },
  { buildingCode: 'RE-01', floorName: 'GF' },
  { buildingCode: 'RE-02', floorName: 'GF' },
  { buildingCode: 'SDWA LLC', floorName: 'GF' },
]

// Sheet totals from attachment.
const deviceTotals = {
  RBS: 754,
  MMU: 105,
  MMT: 6,
  CAT: 15,
  BIRD: 5,
  EFK: 11,
  SNAKE: 47,
}

const deviceCatalog = {
  RBS: {
    codePrefix: 'RBS',
    type: 'Rodent Station',
    purpose: 'Monitor and control pest activity',
    targetPest: 'Rodents',
  },
  MMU: {
    codePrefix: 'MMU',
    type: 'Mechanical Mouse Unit',
    purpose: 'Mechanical control point',
    targetPest: 'Mice',
  },
  MMT: {
    codePrefix: 'MMT',
    type: 'Mechanical Mouse Trap',
    purpose: 'Mechanical control point',
    targetPest: 'Mice',
  },
  CAT: {
    codePrefix: 'CAT',
    type: 'Cat Cage',
    purpose: 'Capture monitoring',
    targetPest: 'Rodents',
  },
  BIRD: {
    codePrefix: 'BIRD',
    type: 'Bird Cage',
    purpose: 'Bird control point',
    targetPest: 'Birds',
  },
  EFK: {
    codePrefix: 'EFK',
    type: 'EFK',
    purpose: 'Insect light trap',
    targetPest: 'Flying insects',
  },
  SNAKE: {
    codePrefix: 'SPP',
    type: 'Snake PVC Pipe',
    purpose: 'Snake movement monitoring',
    targetPest: 'Snakes',
  },
}

const slugify = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

const parseFloorNumber = (floorName) => {
  const upper = floorName.toUpperCase()
  if (upper === 'GF') return 0
  if (/^B\d+$/.test(upper)) return -Number(upper.slice(1))
  if (/^F\d+$/.test(upper)) return Number(upper.slice(1))
  return 0
}

const toRecordRows = (rows) => rows.map((row) => ({
  ...row,
  buildingSlug: slugify(row.buildingCode),
  floorSlug: slugify(row.floorName),
  counts: {
    RBS: 0,
    MMU: 0,
    MMT: 0,
    CAT: 0,
    BIRD: 0,
    EFK: 0,
    SNAKE: 0,
  },
}))

const distributeCounts = (records, key, total) => {
  for (let i = 0; i < total; i += 1) {
    const index = i % records.length
    records[index].counts[key] += 1
  }
}

const buildDigitalCitySeedData = () => {
  const records = toRecordRows(digitalCityRows)

  distributeCounts(records, 'RBS', deviceTotals.RBS)
  distributeCounts(records, 'MMU', deviceTotals.MMU)
  distributeCounts(records, 'MMT', deviceTotals.MMT)
  distributeCounts(records, 'CAT', deviceTotals.CAT)
  distributeCounts(records, 'BIRD', deviceTotals.BIRD)
  distributeCounts(records, 'EFK', deviceTotals.EFK)
  distributeCounts(records, 'SNAKE', deviceTotals.SNAKE)

  const buildingMap = new Map()
  const floorMap = new Map()

  for (const row of records) {
    const buildingId = `building-dc-${row.buildingSlug}`
    if (!buildingMap.has(buildingId)) {
      buildingMap.set(buildingId, {
        id: buildingId,
        clientId: 'client-c',
        siteId: 'site-c',
        name: row.buildingCode,
        buildingCode: row.buildingCode,
        address: 'Digital City',
        totalFloors: 0,
        status: 'active',
      })
    }

    const floorId = `floor-${row.buildingSlug}-${row.floorSlug}`
    if (!floorMap.has(floorId)) {
      floorMap.set(floorId, {
        id: floorId,
        buildingId,
        floorNumber: parseFloorNumber(row.floorName),
        floorName: row.floorName,
        counts: row.counts,
      })
      buildingMap.get(buildingId).totalFloors += 1
    }
  }

  const buildings = Array.from(buildingMap.values())
  const floors = Array.from(floorMap.values())

  const traps = []
  let trapIdCounter = 1
  const perTypeCodeCounter = {
    RBS: 1,
    MMU: 1,
    MMT: 1,
    CAT: 1,
    BIRD: 1,
    EFK: 1,
    SNAKE: 1,
  }

  for (const floor of floors) {
    for (const [deviceKey, count] of Object.entries(floor.counts)) {
      if (!count) continue
      const device = deviceCatalog[deviceKey]
      for (let i = 0; i < count; i += 1) {
        const codeNumber = String(perTypeCodeCounter[deviceKey]).padStart(4, '0')
        perTypeCodeCounter[deviceKey] += 1

        traps.push({
          id: `dc-trap-${String(trapIdCounter).padStart(5, '0')}`,
          buildingId: floor.buildingId,
          floorId: floor.id,
          rbsCode: `${device.codePrefix}-${codeNumber}`,
          type: device.type,
          purpose: device.purpose,
          targetPest: device.targetPest,
          location: floor.floorName,
          status: 'active',
          captureResult: 'No capture',
          installationDate: '2026-12-01',
        })

        trapIdCounter += 1
      }
    }
  }

  return { buildings, floors, traps }
}

try {
  console.log('Seeding: cleanup old records...')
  await runWithRetry('DELETE FROM tasks WHERE trap_id LIKE "rbs-%" OR trap_id LIKE "dc-trap-%"')
  await runWithRetry('DELETE FROM inspections WHERE trap_id LIKE "rbs-%" OR trap_id LIKE "dc-trap-%"')
  await runWithRetry('DELETE FROM user_building_assignments WHERE user_id IN ("tech-1", "tech-2")')
  await runWithRetry('DELETE FROM user_client_assignments WHERE user_id IN ("tech-1", "tech-2")')
  await runWithRetry('DELETE FROM traps WHERE id LIKE "rbs-%" OR id LIKE "dc-trap-%"')
  await runWithRetry('DELETE FROM floors WHERE building_id IN ("building-a", "building-b") OR building_id LIKE "building-dc-%"')
  await runWithRetry('DELETE FROM buildings WHERE id IN ("building-a", "building-b") OR id LIKE "building-dc-%"')
  await runWithRetry('DELETE FROM sites WHERE id IN ("site-a", "site-b")')
  await runWithRetry('DELETE FROM clients WHERE id IN ("client-a", "client-b")')
  await runWithRetry('DELETE FROM users WHERE id IN ("tech-1", "tech-2")')

  console.log('Seeding: users/clients/sites...')
  for (const user of users) {
    await runWithRetry(
      `INSERT INTO users (id, full_name, email, password_hash, role, account_status)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         full_name = VALUES(full_name),
         email = VALUES(email),
         password_hash = VALUES(password_hash),
         role = VALUES(role),
         account_status = VALUES(account_status)`,
      user,
    )
  }

  for (const client of clients) {
    await runWithRetry(
      `INSERT INTO clients (id, name, code, status)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         code = VALUES(code),
         status = VALUES(status)`,
      client,
    )
  }

  for (const site of sites) {
    await runWithRetry(
      `INSERT INTO sites (id, client_id, name, code, status)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         client_id = VALUES(client_id),
         name = VALUES(name),
         code = VALUES(code),
         status = VALUES(status)`,
      site,
    )
  }

  const { buildings, floors, traps } = buildDigitalCitySeedData()
  console.log(`Seeding: buildings=${buildings.length}, floors=${floors.length}, devices=${traps.length}`)

  for (const building of buildings) {
    await runWithRetry(
      `INSERT INTO buildings (id, client_id, site_id, name, building_code, address, total_floors, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         client_id = VALUES(client_id),
         site_id = VALUES(site_id),
         name = VALUES(name),
         building_code = VALUES(building_code),
         address = VALUES(address),
         total_floors = VALUES(total_floors),
         status = VALUES(status)`,
      [
        building.id,
        building.clientId,
        building.siteId,
        building.name,
        building.buildingCode,
        building.address,
        building.totalFloors,
        building.status,
      ],
    )
  }

  for (const floor of floors) {
    await runWithRetry(
      `INSERT INTO floors (id, building_id, floor_number, floor_name)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         building_id = VALUES(building_id),
         floor_number = VALUES(floor_number),
         floor_name = VALUES(floor_name)`,
      [floor.id, floor.buildingId, floor.floorNumber, floor.floorName],
    )
  }

  console.log('Seeding: inserting devices in batches...')
  for (const [batchIndex, trapBatch] of chunk(traps, 150).entries()) {
    const valuesSql = trapBatch.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').join(', ')
    const params = trapBatch.flatMap((trap) => [
      trap.id,
      trap.buildingId,
      trap.floorId,
      trap.rbsCode,
      trap.type,
      trap.purpose,
      trap.targetPest,
      trap.location,
      trap.status,
      trap.captureResult,
      trap.installationDate,
    ])

    await runWithRetry(
      `INSERT INTO traps
       (id, building_id, floor_id, rbs_code, type, purpose, target_pest, location, status, capture_result, installation_date)
       VALUES ${valuesSql}
       ON DUPLICATE KEY UPDATE
         building_id = VALUES(building_id),
         floor_id = VALUES(floor_id),
         rbs_code = VALUES(rbs_code),
         type = VALUES(type),
         purpose = VALUES(purpose),
         target_pest = VALUES(target_pest),
         location = VALUES(location),
         status = VALUES(status),
         capture_result = VALUES(capture_result),
         installation_date = VALUES(installation_date)`,
      params,
    )

    console.log(`Seeding: device batch ${batchIndex + 1}/${Math.ceil(traps.length / 150)} inserted`) 
  }

  console.log('Seeding: refreshing assignments...')
  await runWithRetry('DELETE FROM user_building_assignments')
  await runWithRetry('DELETE FROM user_client_assignments')

  await runWithRetry(
    `INSERT IGNORE INTO user_building_assignments (user_id, building_id)
     SELECT u.id, b.id
     FROM users u
     JOIN buildings b
     WHERE u.role IN ('technician', 'admin')`,
  )

  await runWithRetry(
    `INSERT IGNORE INTO user_building_assignments (user_id, building_id)
     SELECT u.id, b.id
     FROM users u
     JOIN buildings b ON b.client_id = 'client-c'
     WHERE u.role IN ('client_admin', 'client_viewer')`,
  )

  await runWithRetry(
    `INSERT IGNORE INTO user_client_assignments (user_id, client_id)
     SELECT u.id, c.id
     FROM users u
     JOIN clients c
     WHERE c.id = 'client-c' AND u.role IN ('technician', 'admin', 'client_admin', 'client_viewer')`,
  )

  console.log('MySQL seed data inserted successfully.')
  console.log(`Digital City seed summary -> Buildings: ${buildings.length}, Floors: ${floors.length}, Device points: ${traps.length}`)
} catch (error) {
  throw error
} finally {
  await connection.end()
}

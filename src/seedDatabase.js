import { randomUUID } from 'node:crypto'
import { database } from './config/database.js'
import { deviceTypes, inventory, workbookTotals } from './data/digitalCityInventory.js'

if (!process.argv.includes('--reset')) {
  console.error('This operation deletes all operational data and replaces it with the Digital City workbook inventory. Existing users are preserved. Run with --reset to confirm.')
  await database.end()
  process.exitCode = 1
} else {
  const slugify = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  const floorNumber = (name) => name === 'GF' ? 0 : Number(name.slice(1)) * (name.startsWith('B') ? -1 : 1)
  const buildingId = (name) => `building-dc-${slugify(name)}`
  const floorId = (row) => `floor-${slugify(row.building)}-${slugify(row.floor)}`
  const insertBatches = async (connection, table, columns, rows, batchSize = 100) => {
    for (let offset = 0; offset < rows.length; offset += batchSize) {
      const batch = rows.slice(offset, offset + batchSize)
      const values = batch.map(() => `(${columns.map(() => '?').join(', ')})`).join(', ')
      await connection.query(`INSERT INTO ${table} (${columns.join(', ')}) VALUES ${values}`, batch.flat())
    }
  }

  const buildingNames = [...new Set(inventory.map((row) => row.building))]
  const buildings = buildingNames.map((name) => [buildingId(name), 'client-c', 'site-c', name, name, 'Digital City', inventory.filter((row) => row.building === name).length, 'active'])
  const floors = inventory.map((row) => [floorId(row), buildingId(row.building), floorNumber(row.floor), row.floor])
  const counters = Object.fromEntries(deviceTypes.map(({ key }) => [key, 0]))
  const devices = []
  for (const row of inventory) {
    for (const [index, device] of deviceTypes.entries()) {
      for (let i = 0; i < row.counts[index]; i += 1) {
        const code = `${device.prefix}-${String(++counters[device.key]).padStart(4, '0')}`
        // New IDs prevent old QR codes from silently pointing to different devices after a reset.
        devices.push([`dc-${randomUUID()}`, buildingId(row.building), floorId(row), code, device.type, 'Pest control monitoring', device.targetPest, row.floor, 'active', 'No capture'])
      }
    }
  }
  if (devices.length !== workbookTotals.reduce((sum, total) => sum + total, 0)) throw new Error('Generated device count does not match the workbook.')

  let connection
  try {
    connection = await database.getConnection()
    await connection.beginTransaction()
    const [before] = await connection.query('SELECT COUNT(*) AS total FROM users')
    // Delete dependent operational data before replacing the location hierarchy.
    for (const table of ['floor_plan_markers', 'floor_plans', 'inspections', 'tasks', 'user_building_assignments', 'user_client_assignments', 'traps', 'floors', 'buildings', 'sites', 'clients']) {
      await connection.query(`DELETE FROM ${table}`)
    }
    await connection.query('INSERT INTO clients (id, name, code, status) VALUES (?, ?, ?, ?)', ['client-c', 'Digital City', 'CL-003', 'active'])
    await connection.query('INSERT INTO sites (id, client_id, name, code, status) VALUES (?, ?, ?, ?, ?)', ['site-c', 'client-c', 'Digital City Main Site', 'SITE-003', 'active'])
    await insertBatches(connection, 'buildings', ['id', 'client_id', 'site_id', 'name', 'building_code', 'address', 'total_floors', 'status'], buildings)
    await insertBatches(connection, 'floors', ['id', 'building_id', 'floor_number', 'floor_name'], floors)
    await insertBatches(connection, 'traps', ['id', 'building_id', 'floor_id', 'rbs_code', 'type', 'purpose', 'target_pest', 'location', 'status', 'capture_result'], devices)
    await connection.query("INSERT INTO user_building_assignments (user_id, building_id) SELECT u.id, b.id FROM users u CROSS JOIN buildings b WHERE u.role IN ('admin', 'technician', 'client_admin', 'client_viewer')")
    await connection.query("INSERT INTO user_client_assignments (user_id, client_id) SELECT id, 'client-c' FROM users WHERE role IN ('admin', 'technician', 'client_admin', 'client_viewer')")
    const [after] = await connection.query('SELECT COUNT(*) AS total FROM users')
    if (Number(before[0].total) !== Number(after[0].total)) throw new Error('User count changed unexpectedly; rolling back.')
    await connection.commit()
    console.log(`Reset complete: preserved ${after[0].total} users; ${buildings.length} buildings, ${floors.length} floors, ${devices.length} devices.`)
    console.log('Device totals:', deviceTypes.map(({ key }, i) => `${key}=${workbookTotals[i]}`).join(', '))
  } catch (error) {
    if (connection) await connection.rollback()
    console.error('Reset failed; transaction rolled back:', error.message)
    process.exitCode = 1
  } finally {
    if (connection) connection.release()
    await database.end()
  }
}
import assert from 'node:assert/strict'
import { once } from 'node:events'
import test from 'node:test'
import { app } from '../src/app.js'
import { database } from '../src/config/database.js'
import { signToken } from '../src/middleware/auth.js'

test('floor inspections persist a shared group and client records are scoped to submitted inspections', async () => {
  const originalQuery = database.query
  const originalGetConnection = database.getConnection
  const inserted = []
  let listQuery
  let committed = false
  const connection = {
    beginTransaction: async () => {},
    query: async (sql, params) => { if (sql.includes('INSERT INTO inspections')) inserted.push(params) },
    commit: async () => { committed = true },
    rollback: async () => {},
    release: () => {},
  }
  database.getConnection = async () => connection
  database.query = async (sql, params) => {
    if (sql.startsWith('SELECT id FROM floors')) return [[{ id: 'floor-1' }]]
    if (sql.startsWith('SELECT id FROM traps')) return [[{ id: 'device-1' }, { id: 'device-2' }]]
    if (sql.includes('WHERE i.id IN')) return [inserted.filter((row) => params.includes(row[0])).map((row) => ({ id: row[0], building_id: row[1], floor_id: row[2], trap_id: row[3], technician_id: row[4], technician_name: 'Technician', status: row[17] }))]
    if (sql.includes('FROM inspections i')) { listQuery = { sql, params }; return [[{ id: inserted[0][0], building_id: 'building-1', floor_id: 'floor-1', trap_id: 'device-1', status: 'Submitted' }]] }
    throw new Error(`Unexpected query: ${sql}`)
  }
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = `http://127.0.0.1:${server.address().port}/api`
  const technician = signToken({ id: 'tech-1', role: 'technician' })
  const client = signToken({ id: 'client-1', role: 'client_viewer', assignedBuildings: ['building-1'] })
  const result = { treatmentStatus: 'Completed', cleaningStatus: 'Cleaned', baitCondition: 'Good', rodentActivity: 'No' }
  const payload = { buildingId: 'building-1', floorId: 'floor-1', inspectionDate: '2026-12-15', poisonType: 'Rodenticide A', inspections: [{ rbsId: 'device-1', ...result }, { rbsId: 'device-2', ...result }] }
  const post = (body, token = technician) => fetch(`${base}/inspections/floor`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  try {
    const response = await post(payload)
    assert.equal(response.status, 201)
    const { inspections } = await response.json()
    assert.equal(inspections.length, 2)
    assert.ok(inspections[0].floorInspectionId)
    assert.equal(inspections[0].floorInspectionId, inspections[1].floorInspectionId)
    assert.notEqual(inspections[0].id, inspections[1].id)
    assert.ok(committed)

    const list = await fetch(`${base}/inspections`, { headers: { Authorization: `Bearer ${client}` } })
    assert.equal(list.status, 200)
    assert.equal((await list.json())[0].floorInspectionId, inspections[0].floorInspectionId)
    assert.match(listQuery.sql, /i\.status = 'Submitted'/)
    assert.match(listQuery.sql, /i\.building_id IN/)
    assert.deepEqual(listQuery.params, ['building-1'])

    const partialResponse = await post({ ...payload, inspections: payload.inspections.slice(0, 1) })
    assert.equal(partialResponse.status, 201)
    const partial = await partialResponse.json()
    assert.equal(partial.inspections.length, 1)

    assert.equal((await post({ ...payload, inspections: [{ rbsId: 'outside-device', ...result }] })).status, 400)
    assert.equal((await post(payload, client)).status, 403)
    assert.equal(inserted.length, 3)
  } finally {
    database.query = originalQuery
    database.getConnection = originalGetConnection
    server.close()
    await once(server, 'close')
  }
})
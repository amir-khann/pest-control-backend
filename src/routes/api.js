import express from 'express'
import { randomUUID } from 'node:crypto'
import QRCode from 'qrcode'
import { database } from '../config/database.js'
import { authenticate, authorize, signToken } from '../middleware/auth.js'

export const apiRouter = express.Router()

const isClientRole = (role) => role === 'client_admin' || role === 'client_viewer'
const placeholders = (values) => values.map(() => '?').join(', ')
const makeId = (prefix) => `${prefix}-${Date.now()}`

const mapClient = (row) => ({
  id: row.id,
  name: row.name,
  code: row.code,
  status: row.status,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
})

const mapSite = (row) => ({
  id: row.id,
  clientId: row.client_id,
  name: row.name,
  code: row.code,
  status: row.status,
  createdAt: row.created_at,
})

const mapBuilding = (row) => ({
  id: row.id,
  clientId: row.client_id,
  siteId: row.site_id,
  name: row.name,
  buildingCode: row.building_code,
  address: row.address,
  totalFloors: row.total_floors,
  status: row.status,
  createdAt: row.created_at,
})

const mapFloor = (row) => ({
  id: row.id,
  buildingId: row.building_id,
  floorNumber: row.floor_number,
  floorName: row.floor_name,
})

const mapTrap = (row) => ({
  id: row.id,
  buildingId: row.building_id,
  floorId: row.floor_id,
  rbsCode: row.rbs_code,
  assetId: row.rbs_code,
  type: row.type,
  purpose: row.purpose,
  targetPest: row.target_pest,
  location: row.location,
  status: row.status,
  captureResult: row.capture_result,
  installationDate: row.installation_date,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
})

const mapInspection = (row) => ({
  id: row.id,
  floorInspectionId: /^(floor-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})-\d+$/i.exec(row.id)?.[1] || null,
  buildingId: row.building_id,
  floorId: row.floor_id,
  rbsId: row.trap_id,
  technicianId: row.technician_id,
  technicianName: row.technician_name,
  inspectionDate: row.inspection_date,
  inspectionTime: row.inspection_time,
  poisonType: row.poison_type,
  poisonBrand: row.poison_brand,
  treatmentStatus: row.treatment_status,
  cleaningStatus: row.cleaning_status,
  baitCondition: row.bait_condition,
  rodentActivity: row.rodent_activity,
  observations: row.observations,
  nextInspectionDate: row.next_inspection_date,
  beforePhoto: row.before_photo,
  afterPhoto: row.after_photo,
  status: row.status,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
})

const mapTask = (row) => ({
  id: row.id,
  title: row.title,
  buildingId: row.building_id,
  rbsId: row.trap_id,
  technicianId: row.technician_id,
  technicianName: row.technician_name,
  scheduledDate: row.scheduled_date,
  status: row.status,
  notes: row.notes,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
})

const mapUser = (row, assignedBuildings = [], assignedClients = []) => ({
  id: row.id,
  fullName: row.full_name,
  email: row.email,
  role: row.role,
  assignedBuildings,
  assignedClients,
  accountStatus: row.account_status,
})

const getUserAssignments = async (userId) => {
  const [buildingRows, clientRows] = await Promise.all([
    database.query('SELECT building_id FROM user_building_assignments WHERE user_id = ?', [userId]),
    database.query('SELECT client_id FROM user_client_assignments WHERE user_id = ?', [userId]),
  ])

  const assignedBuildings = buildingRows[0].map((row) => row.building_id)
  const assignedClients = clientRows[0].map((row) => row.client_id)
  return { assignedBuildings, assignedClients }
}

const getUserByEmail = async (email) => {
  const [rows] = await database.query('SELECT * FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1', [email])
  if (!rows.length) return null
  const user = rows[0]
  const assignments = await getUserAssignments(user.id)
  return { ...user, ...assignments }
}

const getUserById = async (id) => {
  const [rows] = await database.query('SELECT * FROM users WHERE id = ? LIMIT 1', [id])
  if (!rows.length) return null
  const user = rows[0]
  const assignments = await getUserAssignments(user.id)
  return { ...user, ...assignments }
}

const buildClientBuildingCondition = (user, buildingColumn) => {
  if (!isClientRole(user.role)) return { condition: '', params: [] }

  const assignedBuildings = user.assignedBuildings || []
  const assignedClients = user.assignedClients || []

  if (!assignedBuildings.length && !assignedClients.length) {
    return { condition: '1=0', params: [] }
  }

  if (assignedBuildings.length && assignedClients.length) {
    return {
      condition: `(${buildingColumn} IN (${placeholders(assignedBuildings)}) OR ${buildingColumn} IN (SELECT id FROM buildings WHERE client_id IN (${placeholders(assignedClients)})))`,
      params: [...assignedBuildings, ...assignedClients],
    }
  }

  if (assignedBuildings.length) {
    return {
      condition: `${buildingColumn} IN (${placeholders(assignedBuildings)})`,
      params: assignedBuildings,
    }
  }

  return {
    condition: `${buildingColumn} IN (SELECT id FROM buildings WHERE client_id IN (${placeholders(assignedClients)}))`,
    params: assignedClients,
  }
}

const buildClientScopeClause = (user, buildingColumn) => {
  const scope = buildClientBuildingCondition(user, buildingColumn)
  if (!scope.condition) return { clause: '', params: [] }
  return { clause: ` WHERE ${scope.condition}`, params: scope.params }
}

apiRouter.post('/auth/login', async (req, res) => {
  const { email = '', password = '' } = req.body
  const user = await getUserByEmail(email)

  if (!user || user.password_hash !== password) {
    return res.status(401).json({ message: 'Invalid email or password.' })
  }

  if (user.account_status !== 'active') {
    return res.status(403).json({ message: 'This account is inactive.' })
  }

  const tokenPayload = {
    id: user.id,
    role: user.role,
    assignedBuildings: user.assignedBuildings,
    assignedClients: user.assignedClients,
  }

  res.json({
    token: signToken(tokenPayload),
    user: mapUser(user, user.assignedBuildings, user.assignedClients),
  })
})

apiRouter.get('/auth/me', authenticate, async (req, res) => {
  const user = await getUserById(req.user.id)
  if (!user) return res.status(404).json({ message: 'User not found.' })
  res.json(mapUser(user, user.assignedBuildings, user.assignedClients))
})

apiRouter.use(authenticate)

apiRouter.get('/dashboard', async (req, res) => {
  const { clause: buildingScope, params: scopeParams } = buildClientScopeClause(req.user, 'id')

  const [buildingsRows] = await database.query(`SELECT COUNT(*) AS total FROM buildings${buildingScope}`, scopeParams)
  const [floorsRows] = await database.query(
    `SELECT COUNT(*) AS total FROM floors WHERE building_id IN (SELECT id FROM buildings${buildingScope})`,
    scopeParams,
  )

  const trapScope = buildClientScopeClause(req.user, 'building_id')
  const [trapsRows] = await database.query(
    `SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active,
      SUM(CASE WHEN status = 'inactive' THEN 1 ELSE 0 END) AS inactive,
      SUM(CASE WHEN status = 'damaged' THEN 1 ELSE 0 END) AS damaged
    FROM traps${trapScope.clause}`,
    trapScope.params,
  )

  const inspectionScope = buildClientScopeClause(req.user, 'building_id')
  const [inspectionsRows] = await database.query(
    `SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN treatment_status = 'Completed' THEN 1 ELSE 0 END) AS completed,
      SUM(CASE WHEN treatment_status = 'Pending' THEN 1 ELSE 0 END) AS pending
    FROM inspections${inspectionScope.clause}`,
    inspectionScope.params,
  )

  const taskScope = buildClientScopeClause(req.user, 'building_id')
  const [tasksRows] = await database.query(
    `SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed,
      SUM(CASE WHEN status = 'Planned' THEN 1 ELSE 0 END) AS planned,
      SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) AS inProgress
    FROM tasks${taskScope.clause}`,
    taskScope.params,
  )

  const [techniciansRows] = await database.query("SELECT COUNT(*) AS total FROM users WHERE role = 'technician'")

  const traps = trapsRows[0] || {}
  const inspections = inspectionsRows[0] || {}
  const tasks = tasksRows[0] || {}

  res.json({
    buildings: { total: Number(buildingsRows[0]?.total || 0) },
    floors: { total: Number(floorsRows[0]?.total || 0) },
    traps: {
      total: Number(traps.total || 0),
      active: Number(traps.active || 0),
      inactive: Number(traps.inactive || 0),
      damaged: Number(traps.damaged || 0),
    },
    inspections: {
      total: Number(inspections.total || 0),
      completed: Number(inspections.completed || 0),
      pending: Number(inspections.pending || 0),
    },
    tasks: {
      total: Number(tasks.total || 0),
      completed: Number(tasks.completed || 0),
      planned: Number(tasks.planned || 0),
      inProgress: Number(tasks.inProgress || 0),
    },
    technicians: { total: Number(techniciansRows[0]?.total || 0) },
  })
})

apiRouter.get('/clients', authorize('admin'), async (req, res) => {
  const [rows] = await database.query('SELECT * FROM clients ORDER BY created_at DESC')
  res.json(rows.map(mapClient))
})

apiRouter.post('/clients', authorize('admin'), async (req, res) => {
  const payload = {
    id: makeId('client'),
    name: req.body.name,
    code: req.body.code,
    status: req.body.status || 'active',
  }

  await database.query(
    'INSERT INTO clients (id, name, code, status) VALUES (?, ?, ?, ?)',
    [payload.id, payload.name, payload.code, payload.status],
  )

  const [rows] = await database.query('SELECT * FROM clients WHERE id = ?', [payload.id])
  res.status(201).json(mapClient(rows[0]))
})

apiRouter.patch('/clients/:id', authorize('admin'), async (req, res) => {
  const updates = []
  const params = []

  if (req.body.name !== undefined) {
    updates.push('name = ?')
    params.push(req.body.name)
  }
  if (req.body.code !== undefined) {
    updates.push('code = ?')
    params.push(req.body.code)
  }
  if (req.body.status !== undefined) {
    updates.push('status = ?')
    params.push(req.body.status)
  }

  if (!updates.length) return res.status(400).json({ message: 'No valid updates provided.' })

  params.push(req.params.id)
  const [result] = await database.query(`UPDATE clients SET ${updates.join(', ')} WHERE id = ?`, params)
  if (result.affectedRows === 0) return res.status(404).json({ message: 'Client not found.' })

  const [rows] = await database.query('SELECT * FROM clients WHERE id = ?', [req.params.id])
  res.json(mapClient(rows[0]))
})

apiRouter.delete('/clients/:id', authorize('admin'), async (req, res) => {
  const [result] = await database.query('DELETE FROM clients WHERE id = ?', [req.params.id])
  if (result.affectedRows === 0) return res.status(404).json({ message: 'Client not found.' })
  res.status(204).end()
})

apiRouter.get('/sites', async (req, res) => {
  const [rows] = await database.query('SELECT * FROM sites ORDER BY created_at DESC')
  res.json(rows.map(mapSite))
})

apiRouter.post('/sites', authorize('admin'), async (req, res) => {
  const payload = {
    id: makeId('site'),
    clientId: req.body.clientId,
    name: req.body.name,
    code: req.body.code,
    status: req.body.status || 'active',
  }

  await database.query(
    'INSERT INTO sites (id, client_id, name, code, status) VALUES (?, ?, ?, ?, ?)',
    [payload.id, payload.clientId, payload.name, payload.code, payload.status],
  )

  const [rows] = await database.query('SELECT * FROM sites WHERE id = ?', [payload.id])
  res.status(201).json(mapSite(rows[0]))
})

apiRouter.patch('/sites/:id', authorize('admin'), async (req, res) => {
  const updates = []
  const params = []

  if (req.body.clientId !== undefined) {
    updates.push('client_id = ?')
    params.push(req.body.clientId)
  }
  if (req.body.name !== undefined) {
    updates.push('name = ?')
    params.push(req.body.name)
  }
  if (req.body.code !== undefined) {
    updates.push('code = ?')
    params.push(req.body.code)
  }
  if (req.body.status !== undefined) {
    updates.push('status = ?')
    params.push(req.body.status)
  }

  if (!updates.length) return res.status(400).json({ message: 'No valid updates provided.' })

  params.push(req.params.id)
  const [result] = await database.query(`UPDATE sites SET ${updates.join(', ')} WHERE id = ?`, params)
  if (result.affectedRows === 0) return res.status(404).json({ message: 'Site not found.' })

  const [rows] = await database.query('SELECT * FROM sites WHERE id = ?', [req.params.id])
  res.json(mapSite(rows[0]))
})

apiRouter.get('/buildings', async (req, res) => {
  const scope = buildClientScopeClause(req.user, 'id')
  const [rows] = await database.query(`SELECT * FROM buildings${scope.clause} ORDER BY created_at DESC`, scope.params)
  res.json(rows.map(mapBuilding))
})

apiRouter.post('/buildings', authorize('admin'), async (req, res) => {
  const payload = {
    id: makeId('building'),
    clientId: req.body.clientId,
    siteId: req.body.siteId,
    name: req.body.name,
    buildingCode: req.body.buildingCode,
    address: req.body.address || null,
    totalFloors: Number(req.body.totalFloors || 0),
    status: req.body.status || 'active',
  }

  const connection = await database.getConnection()
  try {
    await connection.beginTransaction()

    await connection.query(
      `INSERT INTO buildings
      (id, client_id, site_id, name, building_code, address, total_floors, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        payload.id,
        payload.clientId,
        payload.siteId,
        payload.name,
        payload.buildingCode,
        payload.address,
        payload.totalFloors,
        payload.status,
      ],
    )

    const generatedFloors = Array.from({ length: payload.totalFloors }, (_, index) => ({
      id: `${payload.id}-floor-${index + 1}`,
      buildingId: payload.id,
      floorNumber: index + 1,
      floorName: `Floor ${index + 1}`,
    }))

    for (const floor of generatedFloors) {
      await connection.query(
        'INSERT INTO floors (id, building_id, floor_number, floor_name) VALUES (?, ?, ?, ?)',
        [floor.id, floor.buildingId, floor.floorNumber, floor.floorName],
      )
    }

    await connection.commit()
    res.status(201).json({ building: payload, floors: generatedFloors })
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
})

apiRouter.patch('/buildings/:id', authorize('admin'), async (req, res) => {
  const updates = []
  const params = []

  if (req.body.clientId !== undefined) {
    updates.push('client_id = ?')
    params.push(req.body.clientId)
  }
  if (req.body.siteId !== undefined) {
    updates.push('site_id = ?')
    params.push(req.body.siteId)
  }
  if (req.body.name !== undefined) {
    updates.push('name = ?')
    params.push(req.body.name)
  }
  if (req.body.buildingCode !== undefined) {
    updates.push('building_code = ?')
    params.push(req.body.buildingCode)
  }
  if (req.body.address !== undefined) {
    updates.push('address = ?')
    params.push(req.body.address)
  }
  if (req.body.totalFloors !== undefined) {
    updates.push('total_floors = ?')
    params.push(Number(req.body.totalFloors))
  }
  if (req.body.status !== undefined) {
    updates.push('status = ?')
    params.push(req.body.status)
  }

  if (!updates.length) return res.status(400).json({ message: 'No valid updates provided.' })

  params.push(req.params.id)
  const [result] = await database.query(`UPDATE buildings SET ${updates.join(', ')} WHERE id = ?`, params)
  if (result.affectedRows === 0) return res.status(404).json({ message: 'Building not found.' })

  const [rows] = await database.query('SELECT * FROM buildings WHERE id = ?', [req.params.id])
  res.json(mapBuilding(rows[0]))
})

apiRouter.get('/floors', async (req, res) => {
  const { buildingId } = req.query
  const conditions = []
  const params = []

  if (buildingId) {
    conditions.push('building_id = ?')
    params.push(buildingId)
  }

  const clientScope = buildClientBuildingCondition(req.user, 'building_id')
  if (clientScope.condition) {
    conditions.push(clientScope.condition)
    params.push(...clientScope.params)
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const [rows] = await database.query(`SELECT * FROM floors ${where} ORDER BY building_id, floor_number`, params)
  res.json(rows.map(mapFloor))
})

apiRouter.get('/traps', async (req, res) => {
  const { buildingId, floorId, status, search } = req.query
  const conditions = []
  const params = []

  if (buildingId) {
    conditions.push('building_id = ?')
    params.push(buildingId)
  }
  if (floorId) {
    conditions.push('floor_id = ?')
    params.push(floorId)
  }
  if (status) {
    conditions.push('status = ?')
    params.push(status)
  }
  if (search) {
    conditions.push('(LOWER(rbs_code) LIKE ? OR LOWER(COALESCE(location, "")) LIKE ?)')
    const term = `%${String(search).toLowerCase()}%`
    params.push(term, term)
  }

  const clientScope = buildClientBuildingCondition(req.user, 'building_id')
  if (clientScope.condition) {
    conditions.push(clientScope.condition)
    params.push(...clientScope.params)
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const [rows] = await database.query(`SELECT * FROM traps ${where} ORDER BY created_at DESC`, params)
  res.json(rows.map(mapTrap))
})

apiRouter.get('/traps/:id', async (req, res) => {
  const [trapRows] = await database.query('SELECT * FROM traps WHERE id = ? LIMIT 1', [req.params.id])
  if (!trapRows.length) return res.status(404).json({ message: 'Trap not found.' })

  const [inspectionRows] = await database.query(
    `SELECT i.*, u.full_name AS technician_name
     FROM inspections i
     LEFT JOIN users u ON u.id = i.technician_id
     WHERE i.trap_id = ?
     ORDER BY i.inspection_date DESC`,
    [req.params.id],
  )

  res.json({
    ...mapTrap(trapRows[0]),
    inspections: inspectionRows.map(mapInspection),
  })
})

apiRouter.post('/traps', authorize('admin', 'technician'), async (req, res) => {
  const payload = {
    id: makeId('rbs'),
    buildingId: req.body.buildingId,
    floorId: req.body.floorId,
    rbsCode: req.body.rbsCode,
    type: req.body.type || 'Rodent Station',
    purpose: req.body.purpose || 'Monitor and control pest activity',
    targetPest: req.body.targetPest || 'Rodents',
    location: req.body.location || null,
    status: req.body.status || 'active',
    captureResult: req.body.captureResult || 'No capture',
    installationDate: req.body.installationDate || null,
  }

  await database.query(
    `INSERT INTO traps
    (id, building_id, floor_id, rbs_code, type, purpose, target_pest, location, status, capture_result, installation_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      payload.id,
      payload.buildingId,
      payload.floorId,
      payload.rbsCode,
      payload.type,
      payload.purpose,
      payload.targetPest,
      payload.location,
      payload.status,
      payload.captureResult,
      payload.installationDate,
    ],
  )

  const [rows] = await database.query('SELECT * FROM traps WHERE id = ?', [payload.id])
  res.status(201).json(mapTrap(rows[0]))
})

apiRouter.patch('/traps/:id', authorize('admin', 'technician'), async (req, res) => {
  const updates = []
  const params = []

  const mapField = {
    buildingId: 'building_id',
    floorId: 'floor_id',
    rbsCode: 'rbs_code',
    type: 'type',
    purpose: 'purpose',
    targetPest: 'target_pest',
    location: 'location',
    status: 'status',
    captureResult: 'capture_result',
    installationDate: 'installation_date',
  }

  for (const [inputField, dbField] of Object.entries(mapField)) {
    if (req.body[inputField] !== undefined) {
      updates.push(`${dbField} = ?`)
      params.push(req.body[inputField])
    }
  }

  if (!updates.length) return res.status(400).json({ message: 'No valid updates provided.' })

  params.push(req.params.id)
  const [result] = await database.query(`UPDATE traps SET ${updates.join(', ')} WHERE id = ?`, params)
  if (result.affectedRows === 0) return res.status(404).json({ message: 'Trap not found.' })

  const [rows] = await database.query('SELECT * FROM traps WHERE id = ?', [req.params.id])
  res.json(mapTrap(rows[0]))
})

apiRouter.delete('/traps/:id', authorize('admin'), async (req, res) => {
  const [result] = await database.query('DELETE FROM traps WHERE id = ?', [req.params.id])
  if (result.affectedRows === 0) return res.status(404).json({ message: 'Trap not found.' })
  res.status(204).end()
})

apiRouter.post('/traps/:id/qr', async (req, res, next) => {
  try {
    const [rows] = await database.query('SELECT id, rbs_code FROM traps WHERE id = ? LIMIT 1', [req.params.id])
    if (!rows.length) return res.status(404).json({ message: 'Trap not found.' })

    const trap = rows[0]
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173'
    const dataUrl = await QRCode.toDataURL(`${frontendUrl}/new-inspection?rbsId=${encodeURIComponent(trap.id)}`, { width: 320, margin: 2 })

    res.json({ trapId: trap.id, rbsCode: trap.rbs_code, qrCode: dataUrl })
  } catch (error) {
    next(error)
  }
})

apiRouter.get('/inspections', async (req, res) => {
  const { buildingId, rbsId, technicianId, status } = req.query
  const conditions = []
  const params = []

  if (isClientRole(req.user.role)) conditions.push("i.status = 'Submitted'")

  if (buildingId) {
    conditions.push('i.building_id = ?')
    params.push(buildingId)
  }
  if (rbsId) {
    conditions.push('i.trap_id = ?')
    params.push(rbsId)
  }
  if (technicianId) {
    conditions.push('i.technician_id = ?')
    params.push(technicianId)
  }
  if (status) {
    conditions.push('i.status = ?')
    params.push(status)
  }

  const clientScope = buildClientBuildingCondition(req.user, 'i.building_id')
  if (clientScope.condition) {
    conditions.push(clientScope.condition)
    params.push(...clientScope.params)
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const [rows] = await database.query(
    `SELECT i.*, u.full_name AS technician_name
     FROM inspections i
     LEFT JOIN users u ON u.id = i.technician_id
     ${where}
     ORDER BY i.inspection_date DESC, i.created_at DESC`,
    params,
  )

  res.json(rows.map(mapInspection))
})

apiRouter.post('/inspections', authorize('admin', 'technician'), async (req, res) => {
  const inspectionId = makeId('insp')
  const technicianId = req.body.technicianId || req.user.id

  await database.query(
    `INSERT INTO inspections
    (id, building_id, floor_id, trap_id, technician_id, inspection_date, inspection_time, poison_type, poison_brand, treatment_status, cleaning_status, bait_condition, rodent_activity, observations, next_inspection_date, before_photo, after_photo, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      inspectionId,
      req.body.buildingId,
      req.body.floorId,
      req.body.rbsId,
      technicianId,
      req.body.inspectionDate,
      req.body.inspectionTime || null,
      req.body.poisonType || null,
      req.body.poisonBrand || null,
      req.body.treatmentStatus || 'Pending',
      req.body.cleaningStatus,
      req.body.baitCondition,
      req.body.rodentActivity,
      req.body.observations || null,
      req.body.nextInspectionDate || null,
      req.body.beforePhoto || null,
      req.body.afterPhoto || null,
      req.body.status || 'Submitted',
    ],
  )

  const [rows] = await database.query(
    `SELECT i.*, u.full_name AS technician_name
     FROM inspections i
     LEFT JOIN users u ON u.id = i.technician_id
     WHERE i.id = ?`,
    [inspectionId],
  )

  res.status(201).json(mapInspection(rows[0]))
})

apiRouter.post('/inspections/floor', authorize('admin', 'technician'), async (req, res) => {
  const { buildingId, floorId, inspectionDate, inspectionTime, poisonType, poisonBrand, nextInspectionDate, beforePhoto, afterPhoto, status = 'Submitted', inspections } = req.body
  const treatmentStatuses = ['Completed', 'Pending', 'Not Required']
  const cleaningStatuses = ['Cleaned', 'Not Cleaned']
  const baitConditions = ['Good', 'Consumed', 'Damaged', 'Expired']
  const activityLevels = ['Yes', 'No', 'Low', 'Moderate', 'High']

  if (!buildingId || !floorId || !inspectionDate || !Array.isArray(inspections) || !inspections.length) {
    return res.status(400).json({ message: 'Building, floor, inspection date, and device results are required.' })
  }
  if (inspections.length > 500) return res.status(400).json({ message: 'A floor inspection cannot include more than 500 devices.' })
  if (!['Draft', 'Submitted'].includes(status)) return res.status(400).json({ message: 'Invalid inspection status.' })

  const [floorRows] = await database.query('SELECT id FROM floors WHERE id = ? AND building_id = ? LIMIT 1', [floorId, buildingId])
  if (!floorRows.length) return res.status(400).json({ message: 'The selected floor does not belong to this building.' })

  const [deviceRows] = await database.query('SELECT id FROM traps WHERE building_id = ? AND floor_id = ? ORDER BY id', [buildingId, floorId])
  const expectedDeviceIds = new Set(deviceRows.map((row) => row.id))
  const submittedDeviceIds = inspections.map((item) => item?.rbsId)
  if (!expectedDeviceIds.size) return res.status(400).json({ message: 'No installed devices were found on this floor.' })
  if (submittedDeviceIds.some((id) => !id) || new Set(submittedDeviceIds).size !== submittedDeviceIds.length) {
    return res.status(400).json({ message: 'Each device must have exactly one inspection result.' })
  }
  if (submittedDeviceIds.length !== expectedDeviceIds.size || submittedDeviceIds.some((id) => !expectedDeviceIds.has(id))) {
    return res.status(400).json({ message: 'Floor inspection must include every installed device on the selected floor.' })
  }

  for (const item of inspections) {
    if (!treatmentStatuses.includes(item.treatmentStatus) || !cleaningStatuses.includes(item.cleaningStatus) || !baitConditions.includes(item.baitCondition) || !activityLevels.includes(item.rodentActivity)) {
      return res.status(400).json({ message: `Inspection details are incomplete or invalid for device ${item.rbsId}.` })
    }
    if (['Completed', 'Pending'].includes(item.treatmentStatus) && !poisonType) {
      return res.status(400).json({ message: 'Poison type is required when treatment is performed.' })
    }
  }

  const technicianId = req.user.id
  const connection = await database.getConnection()
  const createdIds = []
  const floorInspectionId = `floor-${randomUUID()}`
  try {
    await connection.beginTransaction()
    for (const item of inspections) {
      const inspectionId = `${floorInspectionId}-${createdIds.length + 1}`
      await connection.query(
        `INSERT INTO inspections
        (id, building_id, floor_id, trap_id, technician_id, inspection_date, inspection_time, poison_type, poison_brand, treatment_status, cleaning_status, bait_condition, rodent_activity, observations, next_inspection_date, before_photo, after_photo, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          inspectionId,
          buildingId,
          floorId,
          item.rbsId,
          technicianId,
          inspectionDate,
          inspectionTime || null,
          poisonType || null,
          poisonBrand || null,
          item.treatmentStatus,
          item.cleaningStatus,
          item.baitCondition,
          item.rodentActivity,
          item.observations || null,
          nextInspectionDate || null,
          item.beforePhoto || beforePhoto || null,
          item.afterPhoto || afterPhoto || null,
          status,
        ],
      )
      createdIds.push(inspectionId)
    }
    await connection.commit()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }

  const [rows] = await database.query(
    `SELECT i.*, u.full_name AS technician_name
     FROM inspections i
     LEFT JOIN users u ON u.id = i.technician_id
     WHERE i.id IN (${placeholders(createdIds)})
     ORDER BY i.created_at DESC`,
    createdIds,
  )
  res.status(201).json({ inspections: rows.map(mapInspection) })
})

apiRouter.patch('/inspections/:id', authorize('admin', 'technician'), async (req, res) => {
  const updates = []
  const params = []

  const mapField = {
    buildingId: 'building_id',
    floorId: 'floor_id',
    rbsId: 'trap_id',
    technicianId: 'technician_id',
    inspectionDate: 'inspection_date',
    inspectionTime: 'inspection_time',
    poisonType: 'poison_type',
    poisonBrand: 'poison_brand',
    treatmentStatus: 'treatment_status',
    cleaningStatus: 'cleaning_status',
    baitCondition: 'bait_condition',
    rodentActivity: 'rodent_activity',
    observations: 'observations',
    nextInspectionDate: 'next_inspection_date',
    beforePhoto: 'before_photo',
    afterPhoto: 'after_photo',
    status: 'status',
  }

  for (const [inputField, dbField] of Object.entries(mapField)) {
    if (req.body[inputField] !== undefined) {
      updates.push(`${dbField} = ?`)
      params.push(req.body[inputField])
    }
  }

  if (!updates.length) return res.status(400).json({ message: 'No valid updates provided.' })

  params.push(req.params.id)
  const [result] = await database.query(`UPDATE inspections SET ${updates.join(', ')} WHERE id = ?`, params)
  if (result.affectedRows === 0) return res.status(404).json({ message: 'Inspection not found.' })

  const [rows] = await database.query(
    `SELECT i.*, u.full_name AS technician_name
     FROM inspections i
     LEFT JOIN users u ON u.id = i.technician_id
     WHERE i.id = ?`,
    [req.params.id],
  )

  res.json(mapInspection(rows[0]))
})

apiRouter.get('/tasks', async (req, res) => {
  const conditions = []
  const params = []

  const clientScope = buildClientBuildingCondition(req.user, 't.building_id')
  if (clientScope.condition) {
    conditions.push(clientScope.condition)
    params.push(...clientScope.params)
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const [rows] = await database.query(
    `SELECT t.*, u.full_name AS technician_name
     FROM tasks t
     LEFT JOIN users u ON u.id = t.technician_id
     ${where}
     ORDER BY t.created_at DESC`,
    params,
  )

  res.json(rows.map(mapTask))
})

apiRouter.post('/tasks', authorize('admin', 'technician'), async (req, res) => {
  const taskId = makeId('task')

  await database.query(
    `INSERT INTO tasks
    (id, title, building_id, trap_id, technician_id, scheduled_date, status, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      taskId,
      req.body.title,
      req.body.buildingId,
      req.body.rbsId || null,
      req.body.technicianId || null,
      req.body.scheduledDate || null,
      req.body.status || 'Planned',
      req.body.notes || null,
    ],
  )

  const [rows] = await database.query(
    `SELECT t.*, u.full_name AS technician_name
     FROM tasks t
     LEFT JOIN users u ON u.id = t.technician_id
     WHERE t.id = ?`,
    [taskId],
  )

  res.status(201).json(mapTask(rows[0]))
})

apiRouter.patch('/tasks/:id', authorize('admin', 'technician'), async (req, res) => {
  const updates = []
  const params = []

  const mapField = {
    title: 'title',
    buildingId: 'building_id',
    rbsId: 'trap_id',
    technicianId: 'technician_id',
    scheduledDate: 'scheduled_date',
    status: 'status',
    notes: 'notes',
  }

  for (const [inputField, dbField] of Object.entries(mapField)) {
    if (req.body[inputField] !== undefined) {
      updates.push(`${dbField} = ?`)
      params.push(req.body[inputField])
    }
  }

  if (!updates.length) return res.status(400).json({ message: 'No valid updates provided.' })

  params.push(req.params.id)
  const [result] = await database.query(`UPDATE tasks SET ${updates.join(', ')} WHERE id = ?`, params)
  if (result.affectedRows === 0) return res.status(404).json({ message: 'Task not found.' })

  const [rows] = await database.query(
    `SELECT t.*, u.full_name AS technician_name
     FROM tasks t
     LEFT JOIN users u ON u.id = t.technician_id
     WHERE t.id = ?`,
    [req.params.id],
  )

  res.json(mapTask(rows[0]))
})

apiRouter.get('/floor-plans', async (req, res) => {
  const { floorId, buildingId } = req.query
  const conditions = []
  const params = []

  if (floorId) {
    conditions.push('fp.floor_id = ?')
    params.push(floorId)
  }
  if (buildingId) {
    conditions.push('fp.building_id = ?')
    params.push(buildingId)
  }

  const clientScope = buildClientBuildingCondition(req.user, 'fp.building_id')
  if (clientScope.condition) {
    conditions.push(clientScope.condition)
    params.push(...clientScope.params)
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const [planRows] = await database.query(
    `SELECT fp.*
     FROM floor_plans fp
     ${where}
     ORDER BY fp.updated_at DESC`,
    params,
  )

  if (!planRows.length) return res.json([])

  const planIds = planRows.map((row) => row.id)
  const [markerRows] = await database.query(
    `SELECT floor_plan_id, trap_id, x_percent, y_percent
     FROM floor_plan_markers
     WHERE floor_plan_id IN (${placeholders(planIds)})`,
    planIds,
  )

  const markersByPlan = markerRows.reduce((acc, marker) => {
    if (!acc[marker.floor_plan_id]) acc[marker.floor_plan_id] = []
    acc[marker.floor_plan_id].push({
      rbsId: marker.trap_id,
      x: Number(marker.x_percent),
      y: Number(marker.y_percent),
    })
    return acc
  }, {})

  res.json(
    planRows.map((row) => ({
      id: row.id,
      buildingId: row.building_id,
      floorId: row.floor_id,
      name: row.name,
      image: row.image,
      markers: markersByPlan[row.id] || [],
    })),
  )
})

apiRouter.put('/floor-plans/:floorId', authorize('admin', 'technician'), async (req, res) => {
  const connection = await database.getConnection()

  try {
    await connection.beginTransaction()

    const floorId = req.params.floorId
    const planId = req.body.id || `plan-${floorId}`
    const markers = Array.isArray(req.body.markers) ? req.body.markers : []

    await connection.query(
      `INSERT INTO floor_plans (id, building_id, floor_id, name, image)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         building_id = VALUES(building_id),
         name = VALUES(name),
         image = VALUES(image)`,
      [planId, req.body.buildingId, floorId, req.body.name || null, req.body.image || null],
    )

    await connection.query('DELETE FROM floor_plan_markers WHERE floor_plan_id = ?', [planId])

    for (let index = 0; index < markers.length; index += 1) {
      const marker = markers[index]
      await connection.query(
        `INSERT INTO floor_plan_markers (id, floor_plan_id, trap_id, x_percent, y_percent)
         VALUES (?, ?, ?, ?, ?)`,
        [`marker-${Date.now()}-${index}`, planId, marker.rbsId, marker.x, marker.y],
      )
    }

    await connection.commit()

    res.json({
      id: planId,
      buildingId: req.body.buildingId,
      floorId,
      name: req.body.name || null,
      image: req.body.image || null,
      markers,
    })
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
})

apiRouter.get('/users', authorize('admin'), async (req, res) => {
  const [rows] = await database.query('SELECT * FROM users ORDER BY created_at DESC')
  if (!rows.length) return res.json([])

  const userIds = rows.map((row) => row.id)
  const [buildingAssignments] = await database.query(
    `SELECT user_id, building_id FROM user_building_assignments WHERE user_id IN (${placeholders(userIds)})`,
    userIds,
  )
  const [clientAssignments] = await database.query(
    `SELECT user_id, client_id FROM user_client_assignments WHERE user_id IN (${placeholders(userIds)})`,
    userIds,
  )

  const buildingsByUser = buildingAssignments.reduce((acc, row) => {
    if (!acc[row.user_id]) acc[row.user_id] = []
    acc[row.user_id].push(row.building_id)
    return acc
  }, {})

  const clientsByUser = clientAssignments.reduce((acc, row) => {
    if (!acc[row.user_id]) acc[row.user_id] = []
    acc[row.user_id].push(row.client_id)
    return acc
  }, {})

  res.json(
    rows.map((row) => mapUser(row, buildingsByUser[row.id] || [], clientsByUser[row.id] || [])),
  )
})

apiRouter.post('/users', authorize('admin'), async (req, res) => {
  const email = req.body.email || ''
  const [existsRows] = await database.query('SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1', [email])
  if (existsRows.length) {
    return res.status(409).json({ message: 'A user with this email already exists.' })
  }

  const payload = {
    id: makeId('user'),
    fullName: req.body.fullName,
    email,
    password: req.body.password || 'tech123',
    role: req.body.role || 'technician',
    accountStatus: req.body.accountStatus || 'active',
    assignedBuildings: req.body.assignedBuildings || [],
    assignedClients: req.body.assignedClients || [],
  }

  const connection = await database.getConnection()
  try {
    await connection.beginTransaction()

    await connection.query(
      'INSERT INTO users (id, full_name, email, password_hash, role, account_status) VALUES (?, ?, ?, ?, ?, ?)',
      [payload.id, payload.fullName, payload.email, payload.password, payload.role, payload.accountStatus],
    )

    for (const buildingId of payload.assignedBuildings) {
      await connection.query(
        'INSERT INTO user_building_assignments (user_id, building_id) VALUES (?, ?)',
        [payload.id, buildingId],
      )
    }

    for (const clientId of payload.assignedClients) {
      await connection.query(
        'INSERT INTO user_client_assignments (user_id, client_id) VALUES (?, ?)',
        [payload.id, clientId],
      )
    }

    await connection.commit()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }

  res.status(201).json(mapUser({
    id: payload.id,
    full_name: payload.fullName,
    email: payload.email,
    role: payload.role,
    account_status: payload.accountStatus,
  }, payload.assignedBuildings, payload.assignedClients))
})

apiRouter.patch('/users/:id', authorize('admin'), async (req, res) => {
  const connection = await database.getConnection()
  try {
    await connection.beginTransaction()

    const updates = []
    const params = []
    const mapField = {
      fullName: 'full_name',
      email: 'email',
      password: 'password_hash',
      role: 'role',
      accountStatus: 'account_status',
    }

    for (const [inputField, dbField] of Object.entries(mapField)) {
      if (req.body[inputField] !== undefined) {
        updates.push(`${dbField} = ?`)
        params.push(req.body[inputField])
      }
    }

    if (updates.length) {
      params.push(req.params.id)
      const [result] = await connection.query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params)
      if (result.affectedRows === 0) {
        await connection.rollback()
        return res.status(404).json({ message: 'User not found.' })
      }
    }

    if (req.body.assignedBuildings !== undefined) {
      await connection.query('DELETE FROM user_building_assignments WHERE user_id = ?', [req.params.id])
      for (const buildingId of req.body.assignedBuildings) {
        await connection.query('INSERT INTO user_building_assignments (user_id, building_id) VALUES (?, ?)', [req.params.id, buildingId])
      }
    }

    if (req.body.assignedClients !== undefined) {
      await connection.query('DELETE FROM user_client_assignments WHERE user_id = ?', [req.params.id])
      for (const clientId of req.body.assignedClients) {
        await connection.query('INSERT INTO user_client_assignments (user_id, client_id) VALUES (?, ?)', [req.params.id, clientId])
      }
    }

    await connection.commit()

    const [rows] = await database.query('SELECT * FROM users WHERE id = ? LIMIT 1', [req.params.id])
    if (!rows.length) return res.status(404).json({ message: 'User not found.' })
    const [buildingAssignments] = await database.query('SELECT building_id FROM user_building_assignments WHERE user_id = ?', [req.params.id])
    const [clientAssignments] = await database.query('SELECT client_id FROM user_client_assignments WHERE user_id = ?', [req.params.id])
    res.json(mapUser(rows[0], buildingAssignments.map((row) => row.building_id), clientAssignments.map((row) => row.client_id)))
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
})

apiRouter.delete('/users/:id', authorize('admin'), async (req, res) => {
  const [result] = await database.query('DELETE FROM users WHERE id = ?', [req.params.id])
  if (result.affectedRows === 0) return res.status(404).json({ message: 'User not found.' })
  res.status(204).end()
})

apiRouter.get('/reports/summary', async (req, res) => {
  const [inspectionRows, trapRows, taskRows, buildingRows] = await Promise.all([
    database.query(
      `SELECT i.*, u.full_name AS technician_name
       FROM inspections i
       LEFT JOIN users u ON u.id = i.technician_id`,
    ),
    database.query('SELECT * FROM traps'),
    database.query(
      `SELECT t.*, u.full_name AS technician_name
       FROM tasks t
       LEFT JOIN users u ON u.id = t.technician_id`,
    ),
    database.query('SELECT * FROM buildings'),
  ])

  res.json({
    inspections: inspectionRows[0].map(mapInspection),
    traps: trapRows[0].map(mapTrap),
    tasks: taskRows[0].map(mapTask),
    buildings: buildingRows[0].map(mapBuilding),
  })
})

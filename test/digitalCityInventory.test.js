import assert from 'node:assert/strict'
import test from 'node:test'
import { deviceTypes, inventory, workbookTotals } from '../src/data/digitalCityInventory.js'

test('workbook inventory has 88 unique floors and the seven correct totals', () => {
  assert.equal(inventory.length, 88)
  assert.equal(new Set(inventory.map((row) => row.building)).size, 33)
  assert.equal(new Set(inventory.map((row) => `${row.building}:${row.floor}`)).size, 88)
  assert.deepEqual(deviceTypes.map((_, i) => inventory.reduce((sum, row) => sum + row.counts[i], 0)), workbookTotals)
})

test('SF-01 ground floor matches the supplied workbook', () => {
  assert.deepEqual(inventory.find((row) => row.building === 'SF-01' && row.floor === 'GF')?.counts, [7, 5, 0, 1, 1, 5, 0])
})

test('only floors and building names listed in the workbook are included', () => {
  assert.equal(inventory.some((row) => row.building === 'CU-01' && row.floor === 'GF'), false)
  assert.equal(inventory.some((row) => row.building === 'MQ-01' && row.floor === 'GF'), true)
  assert.equal(inventory.some((row) => row.building === 'SDAIA LL' && row.floor === 'GF'), true)
  assert.equal(inventory.some((row) => row.building === 'ST-01/Enova' && row.floor === 'GF'), true)
})
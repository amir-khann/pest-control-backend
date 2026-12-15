// Source: Bait Station Summary - Digital City.xlsx, Sheet1, rows 4–91.
// Columns: building, floor, RBS, MMU, mechanical mouse trap, cat cage,
// bird cage, EFK, snake PVC pipe.
const source = `
WH-01-04,GF,4,9,0,1,1,0,4
WH-01-04,B1,29,0,0,0,0,0,1
WH-01-04,B2,26,2,0,0,0,0,1
WH-01-04,B3,20,0,0,0,0,0,2
WH-01-04,B4,22,0,0,0,0,0,2
CU-01,B1,5,0,0,0,0,0,1
CU-01,B2,5,0,0,0,0,0,0
RD-01,GF,5,10,0,0,2,0,1
RD-01,B1,11,2,0,0,0,0,0
RD-01,B2,6,2,1,0,0,0,0
RD-02,GF,4,1,0,0,0,0,0
RD-02,B1,9,2,1,0,0,0,0
RD-02,B2,6,0,0,0,0,0,0
RD-03,B1,10,0,0,0,0,0,1
RD-03,B2,10,0,0,0,0,0,0
RD-03,B3,10,0,0,0,0,0,0
RD-03,B4,11,0,0,0,0,0,0
RD-04,GF,0,4,0,0,0,0,1
RD-04,B1,13,2,0,0,0,0,0
RD-04,B2,11,0,0,0,0,0,0
RD-04,B3,10,0,0,0,0,0,0
RD-04,B4,10,0,0,0,0,0,0
IT-01,GF,0,2,0,0,0,0,2
IT-01,B1,8,2,1,0,0,0,0
IT-01,B2,6,2,0,0,0,0,0
IT-01,B3,6,2,0,0,0,0,0
IT-02,GF,0,0,0,0,0,0,1
IT-02,B1,14,0,0,0,0,0,0
IT-02,B2,8,0,0,0,0,0,0
IT-02,B3,11,0,0,0,0,0,0
KB-04,B1,20,0,1,0,0,0,1
KB-05,B1,18,0,0,0,0,0,1
KB-06,B1,13,0,0,0,0,0,1
KB-06,B2,7,0,0,0,0,0,0
CS-01,GF,0,4,0,0,0,0,1
CS-01,B1,12,4,1,0,0,0,0
CS-01,B2,9,4,0,0,0,0,0
IN-01,GF,0,4,0,0,0,0,1
IN-01,B1,11,0,1,0,1,0,0
IN-01,B2,12,2,0,0,0,0,0
HC-01,B1,18,0,0,1,0,0,2
HC-01,B2,14,0,0,0,0,0,0
PK-01,GF,5,4,0,0,0,0,1
PK-01,B1,10,0,0,0,0,0,0
PK-01,B2,8,0,0,0,0,0,0
PK-01,B3,8,0,0,0,0,0,0
PK-01,F1,8,0,0,0,0,0,0
PK-01,F2,8,0,0,0,0,0,0
PK-01,F3,8,0,0,0,0,0,0
PK-01,F4,8,0,0,0,0,0,0
MU-01,GF,0,0,0,0,0,0,1
MU-01,B1,12,0,0,0,0,0,0
MU-01,B2,12,0,0,0,0,0,0
MU-01,B3,12,0,0,0,0,0,0
MU-01,B4,12,0,0,0,0,0,0
MU-01,B5,11,0,0,0,0,0,0
MU-02,GF,2,12,0,1,0,0,4
MU-02,B1,10,1,0,0,0,0,0
MU-02,B2,8,1,0,0,0,0,0
MU-02,B3,8,0,0,0,0,0,0
MU-02,B4,8,0,0,0,0,0,0
MU-02,B5,7,0,0,0,0,0,0
MU-03,GF,2,11,0,1,0,0,4
MU-03,B1,11,2,0,0,0,0,0
MU-03,B2,8,1,0,0,0,0,0
MU-03,B3,8,0,0,0,0,0,0
MU-03,B4,8,0,0,0,0,0,0
MU-03,B5,7,0,0,0,0,0,0
MU-04,GF,2,0,0,0,0,0,2
MU-04,B1,12,0,0,0,0,0,0
MU-04,B2,12,0,0,0,0,0,0
MU-04,B3,12,0,0,0,0,0,0
MU-04,B4,10,0,0,0,0,0,0
MU-04,B5,10,0,0,0,0,0,0
Gate-01,GF,2,0,0,1,0,0,1
Gate-02,GF,2,0,0,1,0,0,1
Gate-03,GF,2,0,0,1,0,0,1
Gate-04,GF,2,0,0,1,0,0,1
Gate-05,GF,2,0,0,1,0,0,1
Gate-06,GF,2,0,0,1,0,0,1
Gate-07,GF,2,0,0,1,0,0,1
ST-01/Enova,GF,17,2,0,0,0,4,0
MWCP,GF,17,0,0,1,0,2,1
SF-01,GF,7,5,0,1,1,5,0
MQ-01,GF,0,6,0,0,0,0,0
RE-01,GF,0,0,0,1,0,0,2
RE-02,GF,0,0,0,1,0,0,1
SDAIA LL,GF,8,0,0,0,0,0,0
`

export const deviceTypes = [
  { key: 'RBS', prefix: 'RBS', type: 'Rodent Station', targetPest: 'Rodents' },
  { key: 'MMU', prefix: 'MMU', type: 'Mechanical Mouse Unit', targetPest: 'Mice' },
  { key: 'MMT', prefix: 'MMT', type: 'Mechanical Mouse Trap', targetPest: 'Mice' },
  { key: 'CAT', prefix: 'CAT', type: 'Cat Cage', targetPest: 'Cats' },
  { key: 'BIRD', prefix: 'BIRD', type: 'Bird Cage', targetPest: 'Birds' },
  { key: 'EFK', prefix: 'EFK', type: 'EFK', targetPest: 'Flying insects' },
  { key: 'SNAKE', prefix: 'SPP', type: 'Snake PVC Pipe', targetPest: 'Snakes' },
]

export const workbookTotals = [754, 105, 6, 15, 5, 11, 47]

export const inventory = source.trim().split('\n').map((line) => {
  const [building, floor, ...values] = line.split(',')
  if (!building || !/^(GF|B\d+|F\d+)$/.test(floor) || values.length !== deviceTypes.length || values.some((value) => !/^\d+$/.test(value))) {
    throw new Error(`Invalid inventory row: ${line}`)
  }
  return { building, floor, counts: values.map(Number) }
})

const uniqueFloors = new Set(inventory.map((row) => `${row.building}:${row.floor}`))
const totals = deviceTypes.map((_, index) => inventory.reduce((sum, row) => sum + row.counts[index], 0))
if (inventory.length !== 88 || uniqueFloors.size !== inventory.length || totals.some((total, index) => total !== workbookTotals[index])) {
  throw new Error(`Inventory does not match the workbook: ${inventory.length} rows, totals ${totals.join(', ')}`)
}
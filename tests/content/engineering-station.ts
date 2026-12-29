/**
 * The one pumped-storage station that every engineering course and the capstone work on (#642).
 * `chosen` holds the design decisions. Everything else follows from them, so no two courses can disagree.
 * docs/content/engineering-convergence.md explains the numbers, and a test compares both.
 */
export const chosen = {
  gravity: 9.81, // m/s²
  waterDensity: 1000, // kg/m³
  homes: 25_000,
  eveningPowerPerHome: 2, // kW
  storageHours: 6,

  grossHead: 200, // m, mean of the reservoir's working range
  reservoirArea: 81_000, // m²
  generatingFlow: 30, // m³/s
  pumpingFlow: 24, // m³/s

  pipeDiameter: 3, // m
  pipeLength: 800, // m
  pipeWall: 0.032, // m
  frictionFactor: 0.01, // Darcy
  fittingsLoss: 0.6, // sum of loss coefficients
  steelModulus: 200e9, // Pa
  pipeSteelYield: 350e6, // Pa
  waterBulkModulus: 2.2e9, // Pa
  gateClosing: 10, // s, full stroke
  pipeBend: 45, // degrees, at the powerhouse

  settingBelowTailwater: 30, // m
  thoma: 0.17, // cavitation number the machine needs, from its model test
  airPressureHead: 10, // m
  vaporHead: 0.2, // m

  turbineEfficiency: 0.9,
  pumpEfficiency: 0.9,
  generatorEfficiency: 0.98, // also as a motor
  transformerEfficiency: 0.995,

  poles: 20,
  gridFrequency: 60, // Hz
  shaftDiameter: 0.6, // m
  sealDiameter: 2, // m
  sealGap: 0.0015, // m, on the radius
  sealCoefficient: 0.6,
  sealHeadShare: 0.6,
  rotorMass: 110_000, // kg
  balanceGrade: 6.3, // mm/s

  ratedPower: 60e6, // VA
  overspeedLimit: 1.7, // times the normal speed
  rotorStress: 80e6, // Pa, the highest one at normal speed
  rotorYield: 350e6, // Pa
  shaftStressAllowed: 35e6, // Pa
  tooFast: 1.2, // times the normal speed, where a sensor asks for a trip
  relayTrip: 1.5, // times the current in normal work
  inertiaConstant: 4, // s, stored energy over rated power
  powerFactor: 0.9,
  machineVoltage: 13_800, // V
  gridVoltage: 138_000, // V
  currentTransformer: 3000 / 5,

  coolingRise: 10, // K
  waterHeatCapacity: 4186, // J/(kg K)

  craneSpan: 14, // m
  craneDynamicFactor: 1.25,

  damHeight: 30, // m
  damCrestWidth: 8, // m
  damCrestLength: 300, // m
  upstreamSlope: 3, // horizontal to 1 vertical
  downstreamSlope: 2.5,
  waterDepth: 27, // m, reservoir full
  soilWeight: 20_000, // N/m³
  frictionAngle: 32, // degrees
  coreWidth: 10, // m
  corePermeability: 1e-7, // m/s
  seepageAlarmFactor: 2,

  catchment: 250_000, // m²
  stormRain: 100, // mm/h
  runoffShare: 0.9,
  spillwayLength: 10, // m
  spillwayCoefficient: 1.7,

  windSpeed: 40, // m/s
  airDensity: 1.225, // kg/m³
  wireDiameter: 0.028, // m
  wireSpan: 300, // m
  wireDrag: 1,

  levelRun: 1.6, // km, one way
  levelTolerance: 12, // mm for the square root of 1 km

  speedWheelTeeth: 60,
  pressureRange: 400, // m, of the 4 to 20 mA sensor
  signalResistor: 250, // ohm
  converterBits: 12,
} as const

const c = chosen
const area = (Math.PI / 4) * c.pipeDiameter ** 2
const omega = (2 * Math.PI * ((120 * c.gridFrequency) / c.poles)) / 60
const radians = (degrees: number) => (degrees * Math.PI) / 180

/** Head lost in the pipe at a flow, in m. */
export function pipeLoss(flow: number): number {
  const speed = flow / area
  const k = (c.frictionFactor * c.pipeLength) / c.pipeDiameter + c.fittingsLoss
  return (k * speed ** 2) / (2 * c.gravity)
}

const waterPower = (flow: number, head: number) => c.waterDensity * c.gravity * flow * head

// Fluids
export const volume = c.generatingFlow * c.storageHours * 3600
export const levelChange = volume / c.reservoirArea
export const generatingSpeed = c.generatingFlow / area
export const netHead = c.grossHead - pipeLoss(c.generatingFlow)
export const pumpHead = c.grossHead + pipeLoss(c.pumpingFlow)
export const waterPowerGenerating = waterPower(c.generatingFlow, netHead)
export const waterPowerPumping = waterPower(c.pumpingFlow, pumpHead)
export const waveSpeed =
  Math.sqrt(c.waterBulkModulus / c.waterDensity) /
  Math.sqrt(1 + (c.waterBulkModulus / c.steelModulus) * (c.pipeDiameter / c.pipeWall))
export const waveReturn = (2 * c.pipeLength) / waveSpeed
export const hammerIfSudden = (waveSpeed * generatingSpeed) / c.gravity
export const hammer = (2 * c.pipeLength * generatingSpeed) / (c.gravity * c.gateClosing)
export const staticHeadAtMachine = c.grossHead + c.settingBelowTailwater
/** Upper reservoir full, and the gates closing. */
export const highestHead = staticHeadAtMachine + levelChange / 2 + hammer
export const highestPressure = c.waterDensity * c.gravity * highestHead
export const waterStart = (c.pipeLength * generatingSpeed) / (c.gravity * netHead)
export const suctionHeadAvailable = c.airPressureHead - c.vaporHead + c.settingBelowTailwater
export const suctionHeadNeeded = c.thoma * pumpHead

// Mechanical
export const rpm = (120 * c.gridFrequency) / c.poles
export const shaftPowerGenerating = waterPowerGenerating * c.turbineEfficiency
export const shaftPowerPumping = waterPowerPumping / c.pumpEfficiency
export const torque = shaftPowerPumping / omega
export const shaftStress = (16 * torque) / (Math.PI * c.shaftDiameter ** 3)
export const specificSpeed = (rpm * Math.sqrt(c.pumpingFlow)) / pumpHead ** 0.75
export const hoopStress = (highestPressure * c.pipeDiameter) / (2 * c.pipeWall)
export const pipeSafety = c.pipeSteelYield / hoopStress
export const sealLeak =
  Math.PI *
  c.sealDiameter *
  c.sealGap *
  c.sealCoefficient *
  Math.sqrt(2 * c.gravity * c.sealHeadShare * c.grossHead)
export const balanceOffset = c.balanceGrade / 1000 / omega // m
export const balanceForce = c.rotorMass * balanceOffset * omega ** 2
export const turnsPerSecond = rpm / 60

// Electrical
export const generatorOutput = shaftPowerGenerating * c.generatorEfficiency
export const gridOutput = generatorOutput * c.transformerEfficiency
export const motorInput = shaftPowerPumping / c.generatorEfficiency
export const gridInput = motorInput / c.transformerEfficiency
export const machineCurrent = generatorOutput / (Math.sqrt(3) * c.machineVoltage * c.powerFactor)
export const gridCurrent = gridOutput / (Math.sqrt(3) * c.gridVoltage * c.powerFactor)
export const pumpingCurrent = motorInput / (Math.sqrt(3) * c.machineVoltage * c.powerFactor)
export const relayCurrent = machineCurrent / c.currentTransformer
export const relayCurrentPumping = pumpingCurrent / c.currentTransformer
export const relayTripsAt = c.relayTrip * relayCurrentPumping
export const machineHeat = motorInput - shaftPowerPumping
export const coolingFlow = machineHeat / (c.waterHeatCapacity * c.coolingRise) // kg/s
export const storedSpin = c.ratedPower * c.inertiaConstant
export const inertia = (2 * storedSpin) / omega ** 2
export const machineStart = (inertia * omega ** 2) / shaftPowerGenerating
const speedAfterLoss = (power: number) => Math.sqrt((storedSpin + (power * c.gateClosing) / 2) / storedSpin)
/** Speed after the grid is lost while the gates close, if the power falls in a straight line. */
export const overspeed = speedAfterLoss(shaftPowerGenerating)
/** The same with the extra head of the closing gates for the whole time, which is more than really happens. */
export const overspeedAtMost = speedAfterLoss(shaftPowerGenerating * ((netHead + hammer) / netHead) ** 1.5)

// Storage
export const refillHours = volume / c.pumpingFlow / 3600
export const energyOut = gridOutput * c.storageHours // Wh
export const energyIn = gridInput * refillHours // Wh
export const roundTrip = energyOut / energyIn

// Civil, for 1 m of dam where nothing else is said
export const damBase = c.damCrestWidth + c.damHeight * (c.upstreamSlope + c.downstreamSlope)
export const damWeight = ((c.damCrestWidth + damBase) / 2) * c.damHeight * c.soilWeight
export const waterPush = (c.waterDensity * c.gravity * c.waterDepth ** 2) / 2
export const waterPushHeight = c.waterDepth / 3
export const uplift = (c.waterDensity * c.gravity * c.waterDepth * damBase) / 2
export const slideSafety = ((damWeight - uplift) * Math.tan(radians(c.frictionAngle))) / waterPush
export const slopeSafety = Math.tan(radians(c.frictionAngle)) * c.downstreamSlope
/** Through the whole dam, in m³/s. */
export const seepage = ((c.corePermeability * c.waterDepth ** 2) / (2 * c.coreWidth)) * c.damCrestLength
export const seepageAlarm = c.seepageAlarmFactor * seepage
export const freeboard = c.damHeight - c.waterDepth
export const stormFlow = (c.runoffShare * c.stormRain * c.catchment) / 3.6e6
export const spillwayDepth = (stormFlow / (c.spillwayCoefficient * c.spillwayLength)) ** (2 / 3)
export const bendForce =
  2 *
  (highestPressure * area + c.waterDensity * c.generatingFlow * generatingSpeed) *
  Math.sin(radians(c.pipeBend / 2))
export const craneMoment = (c.rotorMass * c.gravity * c.craneDynamicFactor * c.craneSpan) / 4 / 2 // each of two girders
export const windPressure = (c.airDensity * c.windSpeed ** 2) / 2
export const wireWind = windPressure * c.wireDrag * c.wireDiameter * c.wireSpan
export const levelError = c.levelTolerance * Math.sqrt(c.levelRun) // mm

// Computer
export const toothRate = turnsPerSecond * c.speedWheelTeeth // Hz
export const signalAt = (head: number) => 0.004 + (0.016 * head) / c.pressureRange // A
/** The converter covers 0 to 5 V, so that a broken wire reads 0. The sensor gives 1 to 5 V. */
export const smallestStep = (c.pressureRange / 4) * (5 / 2 ** c.converterBits) // m

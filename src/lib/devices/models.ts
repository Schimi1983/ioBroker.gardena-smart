/**
 * Known GARDENA smart device models of the local API.
 * The model number is reported by the device in `device/0/model_number`.
 */

/** Device families the adapter handles with own, user friendly states. */
export type DeviceKind =
	| 'waterControl1'
	| 'irrigationControl1'
	| 'sensor1'
	| 'sensor2'
	| 'powerAdapter'
	| 'pump'
	| 'mower1'
	| 'waterControl2'
	| 'irrigationControl2'
	| 'mower2'
	| 'unknown';

/** Model number -> device family */
export const MODEL_KINDS: Record<string, DeviceKind> = {
	// Gen1 (Lemonbeat)
	18869: 'waterControl1',
	31653: 'irrigationControl1',
	18845: 'sensor1',
	19040: 'sensor2',
	35279: 'powerAdapter',
	22538: 'pump',
	6146: 'mower1',
	29694: 'mower1',
	53988: 'mower1',
	// Gen2 (LwM2M)
	2812: 'waterControl2',
	2814: 'waterControl2',
	2826: 'waterControl2',
	469: 'irrigationControl2',
	488: 'mower2',
};

/** Gen1 commands, written to `lemonbeat/0/command`. */
export const GEN1_COMMAND = {
	measureSoilMoisture: 2,
	measureSoilTemperature: 3,
	measureLight: 4,
	measureAmbientTemperature: 5,
	measureBattery: 6,
	measureRfLink: 7,
	closeAllValves: 22,
	resetWaterCounter: 27,
	resetValveErrors: 36,
	identify: 37,
} as const;

/**
 * Plain-text meaning of the Gen1 `valve_error_N` codes, per device kind.
 * Source: GARDENA's own library https://github.com/cloudless-garden/gardena-smart-local-api
 * (PumpError in irrigation.py, valve error tables of PR #94). Unknown codes stay visible as a number.
 */
export const GEN1_VALVE_ERRORS: Partial<Record<DeviceKind, Record<number, string>>> = {
	waterControl1: {
		0: 'no error',
		1: 'valve broken',
		2: 'frost prevents starting',
		3: 'low battery prevents starting',
		4: 'valve power supply failed',
	},
	irrigationControl1: {
		0: 'no error',
		1: 'too many valves open at once',
		2: 'valve not connected',
		3: 'valve current too high',
		4: 'total current too high',
		5: 'master valve error',
		6: 'watering duration too short',
	},
	pump: {
		0: 'no error',
		1: 'pump not filled with water',
		2: 'clean the gasket',
		3: 'clean the fine filter',
		4: 'small leakage',
	},
};

/**
 * Plain-text meaning of the Gen2 `actuator/N/error` codes (source: ActuatorError of PR #119 in
 * https://github.com/cloudless-garden/gardena-smart-local-api). Unknown codes stay visible as a number.
 */
export const GEN2_VALVE_ERRORS: Record<number, string> = {
	0: 'no error',
	1: 'too many valves open at once',
	2: 'valve not connected',
	3: 'valve current too high',
	4: 'total current too high',
	5: 'master valve error',
	6: 'watering duration too short',
	7: 'short circuit',
	8: 'valve switching took too long',
	9: 'power supply too weak',
	10: 'temperature too low',
};

/**
 * Plain-text meaning of the mower error codes, Gen1 `last_error_code` and Gen2 `mower_app/0/error`
 * (source: MowerError of PR #120 in https://github.com/cloudless-garden/gardena-smart-local-api).
 */
export const MOWER_ERRORS: Record<number, string> = {
	0: 'no error',
	1: 'outside',
	2: 'no loop signal',
	3: 'wrong loop signal',
	4: 'front loop sensor',
	5: 'rear loop sensor',
	6: 'left loop sensor',
	7: 'right loop sensor',
	8: 'wrong PIN code',
	9: 'trapped',
	10: 'upside down',
	11: 'battery low',
	12: 'battery empty',
	13: 'no drive',
	14: 'temporary lift',
	15: 'lift',
	16: 'stuck in charging station',
	17: 'docking failure',
	18: 'rear collision sensor',
	19: 'front collision sensor',
	20: 'right wheel blocked',
	21: 'left wheel blocked',
	22: 'right wheel drive',
	23: 'left wheel drive',
	24: 'cutting drive',
	25: 'cutting blocked',
	26: 'invalid mower',
	27: 'configuration restored',
	28: 'NVRAM defect',
	29: 'steep slope',
	30: 'battery fail',
	31: 'stop button fail',
	32: 'tilt sensor',
	33: 'max angle',
	34: 'angle cutting means off',
	35: 'right wheel overload',
	36: 'left wheel overload',
	37: 'charger defect',
	38: 'secondary controller lost',
	39: 'cutting overload',
	40: 'cutting height range',
	41: 'cutting height drift',
	42: 'cutting height limited',
	43: 'cutting height drive',
	44: 'cutting height current',
	45: 'cutting height direction',
	46: 'cutting height blocked',
	47: 'cutting height problem',
	48: 'mower to charging station communication',
	49: 'ultrasonic error',
	50: 'guide1 not present',
	51: 'guide2 not present',
	52: 'guide3 not present',
	53: 'GPS error',
	54: 'weak GPS signal',
	55: 'follow boundary around',
	56: 'guide calibration ok',
	57: 'guide calibration failed',
	58: 'battery type sensor failed A',
	59: 'battery type sensor failed B',
	60: 'battery temperature sensor failed A',
	61: 'battery temperature sensor failed B',
	62: 'battery A temperature too high or low',
	63: 'battery B temperature too high or low',
	64: 'battery A voltage too low',
	65: 'battery B voltage too low',
	66: 'no valid battery',
	67: 'too many batteries',
	68: 'few batteries',
	69: 'alarm main switch',
	70: 'alarm stop button',
	71: 'alarm lifted',
	72: 'alarm upside down',
	73: 'alarm motion',
	74: 'alarm geofence',
	75: 'charging station communication ok',
	76: 'charging station communication failed',
	77: 'com board not available',
	78: 'slipped',
	79: 'invalid battery combination',
	80: 'imbalanced cutting disk',
	81: 'safety function faulty',
	82: 'rear right wheel blocked',
	83: 'rear left wheel blocked',
	84: 'rear right wheel drive',
	85: 'rear left wheel drive',
	86: 'rear right wheel overloaded',
	87: 'rear left wheel overloaded',
	88: 'angular sensor defect',
	89: 'invalid system configuration',
	90: 'no power in charging station',
	91: 'switch cord sensor defect',
	92: 'map not valid',
	93: 'no position',
	94: 'no reference station communication',
	95: 'folding sensor activated',
	96: 'right brush motor overloaded',
	97: 'left brush motor overloaded',
	98: 'ultrasonic sensor 1 defect',
	99: 'ultrasonic sensor 2 defect',
	100: 'ultrasonic sensor 3 defect',
	101: 'ultrasonic sensor 4 defect',
	102: 'cutting drive motor 1 defect',
	103: 'cutting drive motor 2 defect',
	104: 'cutting drive motor 3 defect',
	105: 'lift sensor defect',
	106: 'collision sensor defect',
	107: 'docking sensor defect',
	108: 'folding cutting deck sensor defect',
	109: 'loop sensor defect',
	110: 'collision sensor error',
	111: 'no confirmed position',
	112: 'major cutting disk imbalance',
	113: 'complex working area',
	114: 'too high discharge current',
	115: 'too high internal current',
	116: 'high charging power loss',
	117: 'high internal power loss',
	118: 'charging system defect',
	119: 'mobile loop defect',
	120: 'internal voltage error',
	121: 'high internal temperature',
	123: 'destination not reachable',
	124: 'destination not reachable warning',
	125: 'battery needs replacement warning',
	126: 'battery near end of life',
	127: 'battery FET error',
	128: 'multiple reference stations',
	129: 'edge motor blocked',
	130: 'edge motor imbalanced',
	131: 'lifted in link arm',
	132: 'EPOS accessory missing',
	133: 'bluetooth com with cs failed',
	134: 'invalid software configuration',
	135: 'radar error',
	136: 'work area tampered',
	141: 'lost wheel brush',
	143: 'accessory power anomaly',
	144: 'loop wire broken',
	145: 'no correction data',
	146: 'no active subscription',
	148: 'chassis collision',
	161: 'no charging station signal',
};

/** Plain-text meaning of `firmware_update/0/state` (source: FirmwareUpdateState of the GARDENA library). */
export const FIRMWARE_UPDATE_STATE: Record<number, string> = {
	0: 'idle',
	1: 'downloading',
	2: 'downloaded',
	3: 'updating',
};

/** Plain-text meaning of `firmware_update/0/update_result` (source: FirmwareUpdateResult of the GARDENA library). */
export const FIRMWARE_UPDATE_RESULT: Record<number, string> = {
	0: 'no update yet',
	1: 'success',
	2: 'not enough flash memory',
	3: 'out of RAM',
	4: 'connection lost',
	5: 'integrity check failed',
	6: 'unsupported package type',
	7: 'invalid download address',
	8: 'update failed',
	9: 'unsupported protocol',
};

/** Source id the gateway uses for actions started via the local WebSocket API (Gen2 `execute` arguments). */
export const GEN2_COMMAND_SOURCE = '18';

/** Gen2 actuator (valve) states */
export const GEN2_ACTUATOR_STATES: Record<number, string> = {
	0: 'inactive',
	1: 'starting',
	2: 'active',
	3: 'stopping',
};

/** Gen1 mower status values */
export const GEN1_MOWER_STATUS: Record<number, string> = {
	0: 'PAUSED',
	1: 'OK_CUTTING_AUTO',
	2: 'OK_SEARCHING_CS',
	3: 'OK_CHARGING',
	4: 'OK_LEAVING_CS',
	5: 'WAIT_SOFTWARE_DOWNLOAD',
	6: 'WAIT_POWER_UP',
	7: 'PARKED_WEEK_TIMER',
	8: 'PARKED_BY_USER',
	9: 'OFF_MAIN_SWITCH',
	10: 'WAIT_STOP_PRESSED',
	11: 'UNKNOWN',
	12: 'ERROR',
	13: 'ERROR_POWER_UP',
	14: 'WAIT',
	15: 'OK_CUTTING_MANUAL',
	16: 'PARKED_AUTOTIMER',
	17: 'PARKED_DAY_LIMIT',
	18: 'PARKED_FROST',
};

/** Gen2 mower activity values (`mower_app/0/activity`) */
export const GEN2_MOWER_ACTIVITY: Record<number, string> = {
	0: 'NONE',
	1: 'CHARGING',
	2: 'GOING_OUT',
	3: 'MOWING',
	4: 'GOING_HOME',
	5: 'PARKED',
	6: 'STOPPED_IN_GARDEN',
};

/** Gen2 link quality levels -> percent, as shown in the GARDENA app */
export const GEN2_LINK_QUALITY_PERCENT: Record<number, number> = { 0: 20, 1: 50, 2: 90 };

/** Below this temperature (°C) the GARDENA app shows a frost warning for Gen2 devices. */
export const GEN2_FROST_TEMPERATURE = 5;

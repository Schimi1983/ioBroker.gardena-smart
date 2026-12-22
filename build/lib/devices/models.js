"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var models_exports = {};
__export(models_exports, {
  FIRMWARE_UPDATE_RESULT: () => FIRMWARE_UPDATE_RESULT,
  FIRMWARE_UPDATE_STATE: () => FIRMWARE_UPDATE_STATE,
  GEN1_COMMAND: () => GEN1_COMMAND,
  GEN1_MOWER_STATUS: () => GEN1_MOWER_STATUS,
  GEN1_VALVE_ERRORS: () => GEN1_VALVE_ERRORS,
  GEN2_ACTUATOR_STATES: () => GEN2_ACTUATOR_STATES,
  GEN2_COMMAND_SOURCE: () => GEN2_COMMAND_SOURCE,
  GEN2_FROST_TEMPERATURE: () => GEN2_FROST_TEMPERATURE,
  GEN2_LINK_QUALITY_PERCENT: () => GEN2_LINK_QUALITY_PERCENT,
  GEN2_MOWER_ACTIVITY: () => GEN2_MOWER_ACTIVITY,
  GEN2_VALVE_ERRORS: () => GEN2_VALVE_ERRORS,
  MODEL_KINDS: () => MODEL_KINDS,
  MOWER_ERRORS: () => MOWER_ERRORS
});
module.exports = __toCommonJS(models_exports);
const MODEL_KINDS = {
  // Gen1 (Lemonbeat)
  18869: "waterControl1",
  31653: "irrigationControl1",
  18845: "sensor1",
  19040: "sensor2",
  35279: "powerAdapter",
  22538: "pump",
  6146: "mower1",
  29694: "mower1",
  53988: "mower1",
  // Gen2 (LwM2M)
  2812: "waterControl2",
  2814: "waterControl2",
  2826: "waterControl2",
  469: "irrigationControl2",
  488: "mower2"
};
const GEN1_COMMAND = {
  measureSoilMoisture: 2,
  measureSoilTemperature: 3,
  measureLight: 4,
  measureAmbientTemperature: 5,
  measureBattery: 6,
  measureRfLink: 7,
  closeAllValves: 22,
  resetWaterCounter: 27,
  resetValveErrors: 36,
  identify: 37
};
const GEN1_VALVE_ERRORS = {
  waterControl1: {
    0: "no error",
    1: "valve broken",
    2: "frost prevents starting",
    3: "low battery prevents starting",
    4: "valve power supply failed"
  },
  irrigationControl1: {
    0: "no error",
    1: "too many valves open at once",
    2: "valve not connected",
    3: "valve current too high",
    4: "total current too high",
    5: "master valve error",
    6: "watering duration too short"
  },
  pump: {
    0: "no error",
    1: "pump not filled with water",
    2: "clean the gasket",
    3: "clean the fine filter",
    4: "small leakage"
  }
};
const GEN2_VALVE_ERRORS = {
  0: "no error",
  1: "too many valves open at once",
  2: "valve not connected",
  3: "valve current too high",
  4: "total current too high",
  5: "master valve error",
  6: "watering duration too short",
  7: "short circuit",
  8: "valve switching took too long",
  9: "power supply too weak",
  10: "temperature too low"
};
const MOWER_ERRORS = {
  0: "no error",
  1: "outside",
  2: "no loop signal",
  3: "wrong loop signal",
  4: "front loop sensor",
  5: "rear loop sensor",
  6: "left loop sensor",
  7: "right loop sensor",
  8: "wrong PIN code",
  9: "trapped",
  10: "upside down",
  11: "battery low",
  12: "battery empty",
  13: "no drive",
  14: "temporary lift",
  15: "lift",
  16: "stuck in charging station",
  17: "docking failure",
  18: "rear collision sensor",
  19: "front collision sensor",
  20: "right wheel blocked",
  21: "left wheel blocked",
  22: "right wheel drive",
  23: "left wheel drive",
  24: "cutting drive",
  25: "cutting blocked",
  26: "invalid mower",
  27: "configuration restored",
  28: "NVRAM defect",
  29: "steep slope",
  30: "battery fail",
  31: "stop button fail",
  32: "tilt sensor",
  33: "max angle",
  34: "angle cutting means off",
  35: "right wheel overload",
  36: "left wheel overload",
  37: "charger defect",
  38: "secondary controller lost",
  39: "cutting overload",
  40: "cutting height range",
  41: "cutting height drift",
  42: "cutting height limited",
  43: "cutting height drive",
  44: "cutting height current",
  45: "cutting height direction",
  46: "cutting height blocked",
  47: "cutting height problem",
  48: "mower to charging station communication",
  49: "ultrasonic error",
  50: "guide1 not present",
  51: "guide2 not present",
  52: "guide3 not present",
  53: "GPS error",
  54: "weak GPS signal",
  55: "follow boundary around",
  56: "guide calibration ok",
  57: "guide calibration failed",
  58: "battery type sensor failed A",
  59: "battery type sensor failed B",
  60: "battery temperature sensor failed A",
  61: "battery temperature sensor failed B",
  62: "battery A temperature too high or low",
  63: "battery B temperature too high or low",
  64: "battery A voltage too low",
  65: "battery B voltage too low",
  66: "no valid battery",
  67: "too many batteries",
  68: "few batteries",
  69: "alarm main switch",
  70: "alarm stop button",
  71: "alarm lifted",
  72: "alarm upside down",
  73: "alarm motion",
  74: "alarm geofence",
  75: "charging station communication ok",
  76: "charging station communication failed",
  77: "com board not available",
  78: "slipped",
  79: "invalid battery combination",
  80: "imbalanced cutting disk",
  81: "safety function faulty",
  82: "rear right wheel blocked",
  83: "rear left wheel blocked",
  84: "rear right wheel drive",
  85: "rear left wheel drive",
  86: "rear right wheel overloaded",
  87: "rear left wheel overloaded",
  88: "angular sensor defect",
  89: "invalid system configuration",
  90: "no power in charging station",
  91: "switch cord sensor defect",
  92: "map not valid",
  93: "no position",
  94: "no reference station communication",
  95: "folding sensor activated",
  96: "right brush motor overloaded",
  97: "left brush motor overloaded",
  98: "ultrasonic sensor 1 defect",
  99: "ultrasonic sensor 2 defect",
  100: "ultrasonic sensor 3 defect",
  101: "ultrasonic sensor 4 defect",
  102: "cutting drive motor 1 defect",
  103: "cutting drive motor 2 defect",
  104: "cutting drive motor 3 defect",
  105: "lift sensor defect",
  106: "collision sensor defect",
  107: "docking sensor defect",
  108: "folding cutting deck sensor defect",
  109: "loop sensor defect",
  110: "collision sensor error",
  111: "no confirmed position",
  112: "major cutting disk imbalance",
  113: "complex working area",
  114: "too high discharge current",
  115: "too high internal current",
  116: "high charging power loss",
  117: "high internal power loss",
  118: "charging system defect",
  119: "mobile loop defect",
  120: "internal voltage error",
  121: "high internal temperature",
  123: "destination not reachable",
  124: "destination not reachable warning",
  125: "battery needs replacement warning",
  126: "battery near end of life",
  127: "battery FET error",
  128: "multiple reference stations",
  129: "edge motor blocked",
  130: "edge motor imbalanced",
  131: "lifted in link arm",
  132: "EPOS accessory missing",
  133: "bluetooth com with cs failed",
  134: "invalid software configuration",
  135: "radar error",
  136: "work area tampered",
  141: "lost wheel brush",
  143: "accessory power anomaly",
  144: "loop wire broken",
  145: "no correction data",
  146: "no active subscription",
  148: "chassis collision",
  161: "no charging station signal"
};
const FIRMWARE_UPDATE_STATE = {
  0: "idle",
  1: "downloading",
  2: "downloaded",
  3: "updating"
};
const FIRMWARE_UPDATE_RESULT = {
  0: "no update yet",
  1: "success",
  2: "not enough flash memory",
  3: "out of RAM",
  4: "connection lost",
  5: "integrity check failed",
  6: "unsupported package type",
  7: "invalid download address",
  8: "update failed",
  9: "unsupported protocol"
};
const GEN2_COMMAND_SOURCE = "18";
const GEN2_ACTUATOR_STATES = {
  0: "inactive",
  1: "starting",
  2: "active",
  3: "stopping"
};
const GEN1_MOWER_STATUS = {
  0: "PAUSED",
  1: "OK_CUTTING_AUTO",
  2: "OK_SEARCHING_CS",
  3: "OK_CHARGING",
  4: "OK_LEAVING_CS",
  5: "WAIT_SOFTWARE_DOWNLOAD",
  6: "WAIT_POWER_UP",
  7: "PARKED_WEEK_TIMER",
  8: "PARKED_BY_USER",
  9: "OFF_MAIN_SWITCH",
  10: "WAIT_STOP_PRESSED",
  11: "UNKNOWN",
  12: "ERROR",
  13: "ERROR_POWER_UP",
  14: "WAIT",
  15: "OK_CUTTING_MANUAL",
  16: "PARKED_AUTOTIMER",
  17: "PARKED_DAY_LIMIT",
  18: "PARKED_FROST"
};
const GEN2_MOWER_ACTIVITY = {
  0: "NONE",
  1: "CHARGING",
  2: "GOING_OUT",
  3: "MOWING",
  4: "GOING_HOME",
  5: "PARKED",
  6: "STOPPED_IN_GARDEN"
};
const GEN2_LINK_QUALITY_PERCENT = { 0: 20, 1: 50, 2: 90 };
const GEN2_FROST_TEMPERATURE = 5;
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  FIRMWARE_UPDATE_RESULT,
  FIRMWARE_UPDATE_STATE,
  GEN1_COMMAND,
  GEN1_MOWER_STATUS,
  GEN1_VALVE_ERRORS,
  GEN2_ACTUATOR_STATES,
  GEN2_COMMAND_SOURCE,
  GEN2_FROST_TEMPERATURE,
  GEN2_LINK_QUALITY_PERCENT,
  GEN2_MOWER_ACTIVITY,
  GEN2_VALVE_ERRORS,
  MODEL_KINDS,
  MOWER_ERRORS
});
//# sourceMappingURL=models.js.map

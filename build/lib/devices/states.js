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
var states_exports = {};
__export(states_exports, {
  DEVICE_COMMANDS: () => DEVICE_COMMANDS,
  buildDevice: () => buildDevice,
  buildRawStates: () => buildRawStates,
  deviceName: () => deviceName,
  firmwareVersion: () => firmwareVersion,
  mowerState: () => mowerState,
  wateringEnd: () => wateringEnd
});
module.exports = __toCommonJS(states_exports);
var import_schedule = require("./schedule");
var import_protocol = require("../local/protocol");
var import_names = require("./names");
var import_models = require("./models");
function v(tree, object, instance, resource) {
  const field = (0, import_protocol.getField)(tree, object, instance, resource);
  return { value: (0, import_protocol.fieldValue)(field), ts: (field == null ? void 0 : field.ts) ? field.ts * 1e3 : void 0 };
}
function num(value) {
  return typeof value === "number" ? value : null;
}
function deviceName(dev) {
  const userName = v(dev.tree, "sg_common", "0", "name").value;
  if (typeof userName === "string" && userName.trim()) {
    return userName.trim();
  }
  const type = v(dev.tree, "device", "0", "device_type").value;
  const serial = v(dev.tree, "device", "0", "serial_number").value;
  return [type || "GARDENA device", serial].filter(Boolean).join(" ");
}
const DEVICE_COMMANDS = [
  "open",
  "duration",
  "buttonTime",
  "identify",
  "resetErrors",
  "closeAll",
  "measure",
  "on",
  "start",
  "parkUntilNextTask",
  "parkUntilFurtherNotice",
  "pause",
  "operatingMode",
  "turnOnPressure",
  "drippingAlert",
  "resetWaterCounter"
];
function buildDevice(dev) {
  var _a, _b, _c;
  const channels = [{ id: "info", name: (0, import_names.translatedName)("Device information") }];
  const states = [];
  const t = dev.tree;
  const gen1 = dev.service === "lemonbeatd";
  const online = v(t, "connection_status", "0", "online");
  states.push({
    id: "info.unreach",
    common: {
      name: (0, import_names.translatedName)("Not reachable"),
      type: "boolean",
      role: "indicator.maintenance.unreach",
      read: true,
      write: false
    },
    value: typeof online.value === "boolean" ? !online.value : null,
    ts: online.ts
  });
  for (const [res, id, name] of [
    ["device_type", "model", (0, import_names.translatedName)("Model")],
    ["serial_number", "serial", (0, import_names.translatedName)("Serial number")],
    ["software_version", "firmware", (0, import_names.translatedName)("Firmware version")]
  ]) {
    states.push({
      id: `info.${id}`,
      common: { name, type: "string", role: "text", read: true, write: false },
      value: (_b = (_a = v(t, "device", "0", res).value) == null ? void 0 : _a.toString()) != null ? _b : null
    });
  }
  const battery = gen1 ? v(t, "lemonbeat", "0", "battery_level") : v(t, "device", "0", "battery_level");
  if (battery.value !== null) {
    states.push({
      id: "info.battery",
      common: {
        name: (0, import_names.translatedName)("Battery"),
        type: "number",
        role: "value.battery",
        unit: "%",
        min: 0,
        max: 100,
        read: true,
        write: false
      },
      value: num(battery.value),
      ts: battery.ts
    });
  }
  if (gen1) {
    const rf = v(t, "lemonbeat", "0", "rf_link_quality");
    if (rf.value !== null) {
      states.push({
        id: "info.signal",
        common: {
          name: (0, import_names.translatedName)("Radio signal"),
          type: "number",
          role: "value",
          unit: "%",
          min: 0,
          max: 100,
          read: true,
          write: false
        },
        value: num(rf.value),
        ts: rf.ts
      });
    }
    const frost = v(t, "lemonbeat", "0", "frost_warning");
    if (frost.value !== null) {
      states.push({
        id: "info.frostWarning",
        common: {
          name: (0, import_names.translatedName)("Frost warning"),
          type: "boolean",
          role: "indicator.alarm",
          read: true,
          write: false
        },
        value: frost.value === 1 || frost.value === true,
        ts: frost.ts
      });
    }
  } else {
    const lq = v(t, "connectivity_monitoring", "0", "link_quality");
    if (lq.value !== null) {
      states.push({
        id: "info.signal",
        common: {
          name: (0, import_names.translatedName)("Radio signal"),
          type: "number",
          role: "value",
          unit: "%",
          min: 0,
          max: 100,
          read: true,
          write: false
        },
        value: typeof lq.value === "number" ? (_c = import_models.GEN2_LINK_QUALITY_PERCENT[lq.value]) != null ? _c : 0 : null,
        ts: lq.ts
      });
    }
    const temp = v(t, "temperature", "0", "sensor_value");
    if (typeof temp.value === "number") {
      states.push({
        id: "info.temperature",
        common: {
          name: (0, import_names.translatedName)("Temperature"),
          type: "number",
          role: "value.temperature",
          unit: "\xB0C",
          read: true,
          write: false
        },
        value: Math.round(temp.value * 10) / 10,
        ts: temp.ts
      });
      states.push({
        id: "info.frostWarning",
        common: {
          name: (0, import_names.translatedName)("Frost warning"),
          type: "boolean",
          role: "indicator.alarm",
          read: true,
          write: false
        },
        value: temp.value < import_models.GEN2_FROST_TEMPERATURE,
        ts: temp.ts
      });
    }
  }
  for (const [res, id, name, texts] of [
    ["state", "firmwareUpdate", (0, import_names.translatedName)("Firmware update"), import_models.FIRMWARE_UPDATE_STATE],
    ["update_result", "firmwareUpdateResult", (0, import_names.translatedName)("Result of the last firmware update"), import_models.FIRMWARE_UPDATE_RESULT]
  ]) {
    const val = v(t, "firmware_update", "0", res);
    if (val.value !== null) {
      states.push({
        id: `info.${id}`,
        common: { name, type: "number", role: "value", read: true, write: false, states: texts },
        value: num(val.value),
        ts: val.ts
      });
    }
  }
  const pkg = v(t, "firmware_update", "0", "pkg_version");
  if (pkg.value !== null) {
    states.push({
      id: "info.firmwareAvailable",
      common: {
        name: (0, import_names.translatedName)("New firmware ready to install (empty = up to date)"),
        type: "string",
        role: "text",
        read: true,
        write: false
      },
      value: firmwareVersion(pkg.value),
      ts: pkg.ts
    });
  }
  if (import_models.GEN1_VALVE_ERRORS[dev.kind]) {
    states.push(button("info.resetErrors", (0, import_names.translatedName)("Reset error messages")));
  }
  states.push({
    id: "info.identify",
    common: {
      name: (0, import_names.translatedName)("Identify (LED flashes)"),
      type: "boolean",
      role: "button",
      read: false,
      write: true
    }
  });
  switch (dev.kind) {
    case "waterControl1":
      addAmbientTemperature(t, states);
      addGen1Valves(t, 1, channels, states, true);
      break;
    case "irrigationControl1":
      addGen1Valves(t, 6, channels, states, false);
      addCloseAll(states);
      break;
    case "waterControl2":
    case "irrigationControl2":
      addGen2Valves(t, channels, states);
      if (dev.kind === "irrigationControl2") {
        addCloseAll(states);
      }
      break;
    case "sensor1":
    case "sensor2":
      addSensor(t, dev.kind, channels, states);
      break;
    case "powerAdapter":
      addPowerAdapter(t, channels, states);
      break;
    case "mower1":
    case "mower2":
      addMowerStatus(t, dev.kind, channels, states);
      break;
    case "pump":
      addPump(t, channels, states);
      break;
    default:
      break;
  }
  return { channels, states };
}
function addAmbientTemperature(t, states) {
  const temp = v(t, "lemonbeat", "0", "ambient_temperature");
  if (temp.value !== null) {
    states.push({
      id: "info.temperature",
      common: {
        name: (0, import_names.translatedName)("Temperature"),
        type: "number",
        role: "value.temperature",
        unit: "\xB0C",
        read: true,
        write: false
      },
      value: num(temp.value),
      ts: temp.ts
    });
  }
}
function wateringEnd(seconds, ts) {
  if (seconds === null) {
    return null;
  }
  if (seconds === 0) {
    return 0;
  }
  return ts === void 0 ? null : ts + Math.abs(seconds) * 1e3;
}
function addSchedulePause(t, nr, ch, states) {
  const raw = v(t, "lemonbeat", "0", `action_paused_until_${nr}`);
  if (raw.value === null) {
    return;
  }
  const pause = (0, import_schedule.decodePause)(raw.value, (0, import_schedule.parseUtcOffset)(v(t, "device", "0", "utc_offset").value));
  states.push({
    id: `${ch}.schedulePaused`,
    common: {
      name: (0, import_names.translatedName)("Schedules paused"),
      type: "boolean",
      role: "indicator",
      read: true,
      write: false
    },
    value: pause ? pause.paused : null,
    ts: raw.ts
  });
  states.push({
    id: `${ch}.pausedUntil`,
    common: {
      name: (0, import_names.translatedName)("Schedules paused until (0 = not paused)"),
      type: "number",
      role: "value.time",
      read: true,
      write: false
    },
    value: pause ? pause.until : null,
    ts: raw.ts
  });
}
function addSchedules(t, ch, states) {
  const raw = v(t, "lemonbeat", "0", "schedule_config");
  if (raw.value === null) {
    return;
  }
  const list = (0, import_schedule.decodeSchedules)(raw.value).map(({ start, end, minutes, days }) => ({
    start,
    end,
    minutes,
    days: (0, import_schedule.weekdayNames)(days)
  }));
  states.push({
    id: `${ch}.schedules`,
    common: {
      name: (0, import_names.translatedName)("Schedules (from the GARDENA app)"),
      type: "string",
      role: "json",
      read: true,
      write: false
    },
    value: JSON.stringify(list),
    ts: raw.ts
  });
}
function valveControls(states, ch, open, ts) {
  states.push({
    id: `${ch}.open`,
    common: {
      name: (0, import_names.translatedName)("Open valve (true = open, false = close)"),
      type: "boolean",
      role: "switch",
      read: true,
      write: true
    },
    value: open,
    ts
  });
  states.push({
    id: `${ch}.duration`,
    common: {
      name: (0, import_names.translatedName)('Watering time when opened via "open"'),
      type: "number",
      role: "level.timer",
      unit: "min",
      min: 1,
      max: 600,
      def: 30,
      read: true,
      write: true
    }
  });
}
function addGen1Valves(t, count, channels, states, waterControl) {
  const connected = num(v(t, "lemonbeat", "0", "valves_connected").value);
  for (let i = 1; i <= count; i++) {
    const ch = `valve${i}`;
    let name = (0, import_names.translatedName)("Valve", count === 1 ? "" : ` ${i}`);
    const opaqueName = v(t, "lemonbeat", "0", `valve_name_${i}`).value;
    if (typeof opaqueName === "string" && opaqueName) {
      const decoded = (0, import_protocol.decodeOpaqueText)(opaqueName);
      if (decoded) {
        name = decoded;
      }
    }
    channels.push({ id: ch, name });
    const timer = v(t, "lemonbeat", "0", `watering_timer_${i}`);
    const timerValue = num(timer.value);
    valveControls(states, ch, timerValue === null ? null : timerValue !== 0, timer.ts);
    states.push({
      id: `${ch}.active`,
      common: {
        name: (0, import_names.translatedName)("Watering active"),
        type: "boolean",
        role: "indicator.working",
        read: true,
        write: false
      },
      value: timerValue === null ? null : timerValue !== 0,
      ts: timer.ts
    });
    states.push({
      id: `${ch}.source`,
      common: {
        name: (0, import_names.translatedName)("Started by"),
        type: "string",
        role: "text",
        read: true,
        write: false,
        states: { off: "off", manual: "manual", schedule: "schedule" }
      },
      value: timerValue === null ? null : timerValue === 0 ? "off" : timerValue > 0 ? "manual" : "schedule",
      ts: timer.ts
    });
    states.push({
      id: `${ch}.endTime`,
      common: {
        name: (0, import_names.translatedName)("Watering ends at (0 = not watering)"),
        type: "number",
        role: "value.time",
        read: true,
        write: false
      },
      value: wateringEnd(timerValue, timer.ts),
      ts: timer.ts
    });
    const error = v(t, "lemonbeat", "0", `valve_error_${i}`);
    states.push({
      id: `${ch}.error`,
      common: {
        name: (0, import_names.translatedName)("Error (0 = no error)"),
        type: "number",
        role: "value",
        read: true,
        write: false,
        states: import_models.GEN1_VALVE_ERRORS[waterControl ? "waterControl1" : "irrigationControl1"]
      },
      value: num(error.value),
      ts: error.ts
    });
    if (connected !== null) {
      states.push({
        id: `${ch}.connected`,
        common: {
          name: (0, import_names.translatedName)("Valve connected"),
          type: "boolean",
          role: "indicator",
          read: true,
          write: false
        },
        value: (connected & 1 << i) !== 0
      });
    }
    addSchedulePause(t, i, ch, states);
    if (waterControl) {
      addSchedules(t, ch, states);
      const button2 = v(t, "lemonbeat", "0", "button_config_time");
      if (button2.value !== null) {
        states.push({
          id: `${ch}.buttonTime`,
          common: {
            name: (0, import_names.translatedName)("Watering time when the button on the device is pressed"),
            type: "number",
            role: "level.timer",
            unit: "min",
            min: 0,
            max: 600,
            read: true,
            write: true
          },
          value: typeof button2.value === "number" ? Math.round(button2.value / 60) : null,
          ts: button2.ts
        });
      }
    }
  }
}
function addGen2Valves(t, channels, states) {
  const ids = (0, import_protocol.instanceIds)(t, "actuator");
  const single = ids.length === 1;
  for (const id of ids) {
    const nr = Number(id) + 1;
    const ch = `valve${nr}`;
    const userName = v(t, "actuator", id, "name").value;
    channels.push({
      id: ch,
      name: typeof userName === "string" && userName.trim() ? userName.trim() : (0, import_names.translatedName)("Valve", single ? "" : ` ${nr}`)
    });
    const state = v(t, "actuator", id, "state");
    const stateNr = num(state.value);
    const active = stateNr === null ? null : stateNr === 1 || stateNr === 2;
    valveControls(states, ch, active, state.ts);
    states.push({
      id: `${ch}.active`,
      common: {
        name: (0, import_names.translatedName)("Watering active"),
        type: "boolean",
        role: "indicator.working",
        read: true,
        write: false
      },
      value: active,
      ts: state.ts
    });
    states.push({
      id: `${ch}.state`,
      common: {
        name: (0, import_names.translatedName)("Valve state"),
        type: "number",
        role: "value",
        read: true,
        write: false,
        states: import_models.GEN2_ACTUATOR_STATES
      },
      value: stateNr,
      ts: state.ts
    });
    const available = v(t, "actuator", id, "available");
    if (available.value !== null) {
      states.push({
        id: `${ch}.connected`,
        common: {
          name: (0, import_names.translatedName)("Valve connected"),
          type: "boolean",
          role: "indicator",
          read: true,
          write: false
        },
        value: available.value === true,
        ts: available.ts
      });
    }
    const error = v(t, "actuator", id, "error");
    states.push({
      id: `${ch}.error`,
      common: {
        name: (0, import_names.translatedName)("Error (0 = no error)"),
        type: "number",
        role: "value",
        read: true,
        write: false,
        states: import_models.GEN2_VALVE_ERRORS
      },
      value: num(error.value),
      ts: error.ts
    });
    const button2 = v(t, "actuator", id, "default_duration_seconds");
    if (button2.value !== null) {
      states.push({
        id: `${ch}.buttonTime`,
        common: {
          name: (0, import_names.translatedName)("Watering time when the button on the device is pressed"),
          type: "number",
          role: "level.timer",
          unit: "min",
          min: 0,
          max: 600,
          read: true,
          write: true
        },
        value: typeof button2.value === "number" ? Math.round(button2.value / 60) : null,
        ts: button2.ts
      });
    }
  }
}
function addCloseAll(states) {
  states.push({
    id: "closeAll",
    common: {
      name: (0, import_names.translatedName)("Close all valves"),
      type: "boolean",
      role: "button",
      read: false,
      write: true
    }
  });
}
function addSensor(t, kind, channels, states) {
  channels.push({ id: "sensor", name: (0, import_names.translatedName)("Measured values") });
  const moisture = v(t, "lemonbeat", "0", kind === "sensor1" ? "soil_humidity" : "soil_moisture");
  states.push({
    id: "sensor.soilMoisture",
    common: {
      name: (0, import_names.translatedName)("Soil moisture"),
      type: "number",
      role: "value.humidity",
      unit: "%",
      min: 0,
      max: 100,
      read: true,
      write: false
    },
    value: num(moisture.value),
    ts: moisture.ts
  });
  const soilTemp = v(t, "lemonbeat", "0", "soil_temperature");
  states.push({
    id: "sensor.soilTemperature",
    common: {
      name: (0, import_names.translatedName)("Soil temperature"),
      type: "number",
      role: "value.temperature",
      unit: "\xB0C",
      read: true,
      write: false
    },
    value: num(soilTemp.value),
    ts: soilTemp.ts
  });
  if (kind === "sensor1") {
    const light = v(t, "lemonbeat", "0", "light");
    states.push({
      id: "sensor.light",
      common: {
        name: (0, import_names.translatedName)("Light intensity"),
        type: "number",
        role: "value.brightness",
        unit: "lx",
        min: 0,
        read: true,
        write: false
      },
      value: num(light.value),
      ts: light.ts
    });
    const amb = v(t, "lemonbeat", "0", "ambient_temperature");
    states.push({
      id: "sensor.temperature",
      common: {
        name: (0, import_names.translatedName)("Air temperature"),
        type: "number",
        role: "value.temperature",
        unit: "\xB0C",
        read: true,
        write: false
      },
      value: num(amb.value),
      ts: amb.ts
    });
  }
  states.push({
    id: "sensor.measure",
    common: { name: (0, import_names.translatedName)("Measure now"), type: "boolean", role: "button", read: false, write: true }
  });
}
function addPowerAdapter(t, channels, states) {
  channels.push({ id: "power", name: (0, import_names.translatedName)("Power socket") });
  const timer = v(t, "lemonbeat", "0", "power_timer");
  const timerValue = num(timer.value);
  states.push({
    id: "power.on",
    common: {
      name: (0, import_names.translatedName)("Power on (true = on, false = off)"),
      type: "boolean",
      role: "switch",
      read: true,
      write: true
    },
    value: timerValue === null ? null : timerValue !== 0,
    ts: timer.ts
  });
  states.push({
    id: "power.duration",
    common: {
      name: (0, import_names.translatedName)('Switch-on time when switched on via "on"'),
      type: "number",
      role: "level.timer",
      unit: "min",
      min: 1,
      max: 1440,
      def: 60,
      read: true,
      write: true
    }
  });
}
const MOWER_STATES = {
  parked: "parked",
  leaving: "leaving",
  mowing: "mowing",
  paused: "paused",
  returning: "returning",
  charging: "charging",
  error: "error",
  unknown: "unknown"
};
function mowerState(kind, status, gen2State) {
  if (status === null) {
    return null;
  }
  if (kind === "mower1") {
    if ([7, 8, 16, 17, 18].includes(status)) {
      return "parked";
    }
    if (status === 4) {
      return "leaving";
    }
    if (status === 1 || status === 15) {
      return "mowing";
    }
    if ([0, 5, 6, 9, 10, 14].includes(status)) {
      return "paused";
    }
    if (status === 2) {
      return "returning";
    }
    if (status === 3) {
      return "charging";
    }
    if (status === 12 || status === 13) {
      return "error";
    }
    return "unknown";
  }
  switch (status) {
    case 1:
      return "charging";
    case 2:
      return "leaving";
    case 3:
      return "mowing";
    case 4:
      return "returning";
    case 5:
      return "parked";
    case 6:
      return "paused";
    default:
      if (gen2State === 5) {
        return "paused";
      }
      if (gen2State === 3 || gen2State === 8) {
        return "error";
      }
      return "unknown";
  }
}
function firmwareVersion(raw) {
  if (typeof raw !== "string" || !raw.trim()) {
    return "";
  }
  const name = raw.trim();
  const swPkg = /SwPkg(?:[_-][a-zA-Z0-9]+)*[_-](\d+\.\d+)/.exec(name);
  const parts = name.split("-");
  const version = swPkg ? swPkg[1] : parts.length === 3 ? parts[2] : name;
  return version.split("+")[0];
}
function button(id, name) {
  return { id, common: { name, type: "boolean", role: "button", read: false, write: true } };
}
function addMowerStatus(t, kind, channels, states) {
  channels.push({ id: "mower", name: (0, import_names.translatedName)("Mower") });
  const raw = kind === "mower1" ? v(t, "lemonbeat", "0", "status") : v(t, "mower_app", "0", "activity");
  const gen2State = kind === "mower2" ? num(v(t, "mower_app", "0", "state").value) : null;
  states.push({
    id: "mower.state",
    common: {
      name: (0, import_names.translatedName)("State"),
      type: "string",
      role: "text",
      read: true,
      write: false,
      states: MOWER_STATES
    },
    value: mowerState(kind, num(raw.value), gen2State),
    ts: raw.ts
  });
  states.push({
    id: kind === "mower1" ? "mower.status" : "mower.activity",
    common: {
      name: (0, import_names.translatedName)("State (raw value)"),
      type: "number",
      role: "value",
      read: true,
      write: false,
      states: kind === "mower1" ? import_models.GEN1_MOWER_STATUS : import_models.GEN2_MOWER_ACTIVITY
    },
    value: num(raw.value),
    ts: raw.ts
  });
  if (kind === "mower1") {
    for (const [res, id, name, unit] of [
      ["charging_cycles", "chargingCycles", (0, import_names.translatedName)("Charging cycles"), ""],
      ["collisions", "collisions", (0, import_names.translatedName)("Collisions"), ""],
      ["cutting_time", "cuttingTime", (0, import_names.translatedName)("Cutting time"), "h"],
      ["running_time", "runningTime", (0, import_names.translatedName)("Running time"), "h"],
      ["last_error_code", "lastErrorCode", (0, import_names.translatedName)("Last error"), ""]
    ]) {
      const val = v(t, "lemonbeat", "0", res);
      if (val.value !== null) {
        states.push({
          id: `mower.${id}`,
          common: {
            name,
            type: "number",
            role: "value",
            ...unit ? { unit } : {},
            ...id === "lastErrorCode" ? { states: import_models.MOWER_ERRORS } : {},
            read: true,
            write: false
          },
          value: num(val.value),
          ts: val.ts
        });
      }
    }
  }
  if (kind === "mower2") {
    const error = v(t, "mower_app", "0", "error");
    if (error.value !== null) {
      states.push({
        id: "mower.error",
        common: {
          name: (0, import_names.translatedName)("Error (0 = no error)"),
          type: "number",
          role: "value",
          read: true,
          write: false,
          states: import_models.MOWER_ERRORS
        },
        value: num(error.value),
        ts: error.ts
      });
    }
  }
  states.push({
    id: "mower.duration",
    common: {
      name: (0, import_names.translatedName)('Mowing time when started via "start"'),
      type: "number",
      role: "level.timer",
      unit: "min",
      min: 1,
      max: 1440,
      def: 60,
      read: true,
      write: true
    }
  });
  states.push(button("mower.start", (0, import_names.translatedName)('Start mowing (for "duration")')));
  states.push(button("mower.parkUntilNextTask", (0, import_names.translatedName)("Park until the next scheduled task")));
  states.push(button("mower.parkUntilFurtherNotice", (0, import_names.translatedName)("Park until further notice")));
  if (kind === "mower2") {
    states.push(button("mower.pause", (0, import_names.translatedName)("Pause at current position")));
  }
}
function addPump(t, channels, states) {
  channels.push({ id: "pump", name: (0, import_names.translatedName)("Pump") });
  const timer = v(t, "lemonbeat", "0", "watering_timer_1");
  const timerValue = num(timer.value);
  states.push({
    id: "pump.on",
    common: {
      name: (0, import_names.translatedName)("Pump on (true = on, false = off)"),
      type: "boolean",
      role: "switch",
      read: true,
      write: true
    },
    value: timerValue === null ? null : timerValue !== 0,
    ts: timer.ts
  });
  states.push({
    id: "pump.duration",
    common: {
      name: (0, import_names.translatedName)('Running time when switched on via "on"'),
      type: "number",
      role: "level.timer",
      unit: "min",
      min: 1,
      max: 600,
      def: 30,
      read: true,
      write: true
    }
  });
  const motor = v(t, "lemonbeat", "0", "pump_on_off");
  states.push({
    id: "pump.running",
    common: {
      name: (0, import_names.translatedName)("Motor running"),
      type: "boolean",
      role: "indicator.working",
      read: true,
      write: false
    },
    value: motor.value === null ? null : motor.value === 1,
    ts: motor.ts
  });
  for (const [res, id, name, role, unit] of [
    ["outlet_pressure", "pressure", (0, import_names.translatedName)("Outlet pressure"), "value.pressure", "bar"],
    ["outlet_temperature", "temperature", (0, import_names.translatedName)("Water temperature"), "value.temperature", "\xB0C"],
    ["flow_rate", "flowRate", (0, import_names.translatedName)("Flow rate"), "value.flow", "l/h"],
    ["flow_total", "flowTotal", (0, import_names.translatedName)("Total water volume"), "value", "m\xB3"],
    ["flow_since_last_reset", "flowSinceReset", (0, import_names.translatedName)("Water volume since reset"), "value", "m\xB3"],
    ["valve_error_1", "error", (0, import_names.translatedName)("Error (0 = no error)"), "value", ""]
  ]) {
    const val = v(t, "lemonbeat", "0", res);
    if (val.value !== null) {
      states.push({
        id: `pump.${id}`,
        common: {
          name,
          type: "number",
          role,
          ...unit ? { unit } : {},
          ...id === "error" ? { states: import_models.GEN1_VALVE_ERRORS.pump } : {},
          read: true,
          write: false
        },
        value: num(val.value),
        ts: val.ts
      });
    }
  }
  const pressure = v(t, "lemonbeat", "0", "turn_on_pressure");
  if (pressure.value !== null) {
    states.push({
      id: "pump.turnOnPressure",
      common: {
        name: (0, import_names.translatedName)("Switch-on pressure: the pump starts when the pressure falls below it"),
        type: "number",
        role: "level",
        unit: "bar",
        step: 0.1,
        read: true,
        write: true
      },
      value: num(pressure.value),
      ts: pressure.ts
    });
  }
  const dripping = v(t, "lemonbeat", "0", "dripping_alert");
  if (dripping.value !== null) {
    states.push({
      id: "pump.drippingAlert",
      common: {
        name: (0, import_names.translatedName)("Dripping alert: stop the pump after a small leak for"),
        type: "number",
        role: "level",
        read: true,
        write: true,
        states: { 0: "60 min", 1: "2 min", 2: "off" }
      },
      value: num(dripping.value),
      ts: dripping.ts
    });
  }
  if (v(t, "lemonbeat", "0", "flow_since_last_reset").value !== null) {
    states.push(button("pump.resetWaterCounter", (0, import_names.translatedName)('Reset "water volume since reset"')));
  }
  const mode = v(t, "lemonbeat", "0", "operating_mode");
  if (mode.value !== null) {
    states.push({
      id: "pump.operatingMode",
      common: {
        name: (0, import_names.translatedName)("Operating mode"),
        type: "number",
        role: "level",
        read: true,
        write: true,
        states: { 0: "scheduled", 1: "automatic" }
      },
      value: num(mode.value),
      ts: mode.ts
    });
  }
}
function buildRawStates(dev) {
  const result = [];
  for (const [object, instances] of Object.entries(dev.tree)) {
    if (object === "_urn" || !instances || typeof instances !== "object") {
      continue;
    }
    for (const [instance, resources] of Object.entries(instances)) {
      if (instance === "_urn" || !resources || typeof resources !== "object") {
        continue;
      }
      for (const [resource, field] of Object.entries(resources)) {
        if (!(0, import_protocol.isValueField)(field)) {
          continue;
        }
        let type = "string";
        let role = "text";
        let value = (0, import_protocol.fieldValue)(field);
        if (field.vb !== void 0) {
          type = "boolean";
          role = "indicator";
        } else if (field.vi !== void 0 || field.vf !== void 0) {
          type = "number";
          role = "value";
        } else if (field.vt !== void 0) {
          type = "number";
          role = "value.time";
          value = field.vt * 1e3;
        } else if (field.ai !== void 0) {
          value = (0, import_protocol.decodeIntArray)(field.ai).join(",");
        }
        result.push({
          id: `raw.${safe(object)}.${safe(instance)}.${safe(resource)}`,
          common: { name: `${object}/${instance}/${resource}`, type, role, read: true, write: false },
          value,
          ts: field.ts ? field.ts * 1e3 : void 0
        });
      }
    }
  }
  return result;
}
function safe(part) {
  return part.replace(/[^A-Za-z0-9_-]/g, "_");
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  DEVICE_COMMANDS,
  buildDevice,
  buildRawStates,
  deviceName,
  firmwareVersion,
  mowerState,
  wateringEnd
});
//# sourceMappingURL=states.js.map

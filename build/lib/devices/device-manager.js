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
var device_manager_exports = {};
__export(device_manager_exports, {
  DEVICES_FOLDER: () => DEVICES_FOLDER,
  DeviceManager: () => DeviceManager,
  serialFromDeviceId: () => serialFromDeviceId
});
module.exports = __toCommonJS(device_manager_exports);
var import_protocol = require("../local/protocol");
var import_models = require("./models");
var import_protocol2 = require("../local/protocol");
var import_states = require("./states");
function serialFromDeviceId(id) {
  if (!/^30[0-9A-Fa-f]{22}$/.test(id)) {
    return null;
  }
  const serial = BigInt(`0x${id}`) & (1n << 38n) - 1n;
  return serial.toString().padStart(8, "0");
}
const DEVICES_FOLDER = "devices";
const MAX_SECONDS = 36e3;
class DeviceManager {
  /**
   * @param adapter adapter instance
   * @param client connection to the gateway
   * @param rawStates also create states for all raw values (expert option)
   */
  constructor(adapter, client, rawStates) {
    this.adapter = adapter;
    this.client = client;
    this.rawStates = rawStates;
  }
  devices = /* @__PURE__ */ new Map();
  /** ids of objects already created/updated in this adapter run */
  knownObjects = /* @__PURE__ */ new Set();
  /** Number of known devices */
  get count() {
    return this.devices.size;
  }
  /**
   * Takes over the result of a discovery and updates all devices.
   *
   * @param discovered devices reported by the gateway
   */
  async sync(discovered) {
    var _a, _b, _c, _d, _e;
    await this.ensureObject(DEVICES_FOLDER, { type: "folder", common: { name: "Devices" }, native: {} });
    for (const [id, { service, tree }] of discovered) {
      const modelNumber = String((_d = (_c = (_b = (_a = tree == null ? void 0 : tree.device) == null ? void 0 : _a["0"]) == null ? void 0 : _b.model_number) == null ? void 0 : _c.vs) != null ? _d : "");
      const kind = (_e = import_models.MODEL_KINDS[modelNumber]) != null ? _e : "unknown";
      if (kind === "unknown") {
        this.adapter.log.info(
          `Device ${id} with model number ${modelNumber || "?"} is not supported yet, only general information is shown. Please open an issue on GitHub with the "raw" values (enable "raw values" in the settings).`
        );
      }
      const dev = { id, kind, service, tree };
      this.devices.set(id, dev);
      await this.updateDevice(dev, true);
    }
  }
  /**
   * Applies an event pushed by the gateway.
   *
   * @param event gateway event
   * @returns false if the device is unknown (a new discovery is needed)
   */
  async applyEvent(event) {
    const deviceId = event.entity.device;
    if (!deviceId) {
      return true;
    }
    const dev = this.devices.get(deviceId);
    if (!dev) {
      return false;
    }
    if (event.op === "delete") {
      (0, import_protocol.deleteAtPath)(dev.tree, event.entity.path);
    } else if (event.payload) {
      (0, import_protocol.mergeAtPath)(dev.tree, event.entity.path, event.payload, event.op === "overwrite");
    }
    await this.updateDevice(dev, false);
    return true;
  }
  /**
   * Takes over the names from the GARDENA app (matched by serial number). A name the user has changed in
   * ioBroker is kept: only the automatically created name (type + serial number) is replaced.
   *
   * @param namesBySerial device name per serial number
   * @returns number of devices renamed
   */
  async applyNames(namesBySerial) {
    var _a, _b, _c;
    let renamed = 0;
    for (const dev of this.devices.values()) {
      const serial = (0, import_protocol2.fieldValue)((0, import_protocol2.getField)(dev.tree, "device", "0", "serial_number"));
      const name = (_b = serial !== null ? namesBySerial.get(String(serial)) : void 0) != null ? _b : namesBySerial.get((_a = serialFromDeviceId(dev.id)) != null ? _a : "");
      if (!name) {
        continue;
      }
      const id = `${DEVICES_FOLDER}.${dev.id}`;
      const obj = await this.adapter.getObjectAsync(id);
      const current = (_c = obj == null ? void 0 : obj.common) == null ? void 0 : _c.name;
      if (current === name) {
        continue;
      }
      if (obj && typeof current === "string" && current !== (0, import_states.deviceName)(dev)) {
        continue;
      }
      await this.adapter.extendObject(id, { common: { name } });
      renamed++;
    }
    return renamed;
  }
  /**
   * Name of a device for log messages: the name of the ioBroker object (e.g. taken from the GARDENA app).
   *
   * @param dev device
   * @returns display name
   */
  async label(dev) {
    var _a, _b, _c;
    const obj = await this.adapter.getObjectAsync(`${DEVICES_FOLDER}.${dev.id}`);
    const name = (_a = obj == null ? void 0 : obj.common) == null ? void 0 : _a.name;
    if (typeof name === "string" && name) {
      return name;
    }
    if (name && typeof name === "object") {
      return (_c = (_b = name.de) != null ? _b : name.en) != null ? _c : (0, import_states.deviceName)(dev);
    }
    return (0, import_states.deviceName)(dev);
  }
  /** Sets all devices offline (e.g. connection to the gateway lost). */
  async setAllOffline() {
    for (const id of this.devices.keys()) {
      await this.adapter.setStateChangedAsync(`${DEVICES_FOLDER}.${id}.info.unreach`, true, true);
    }
  }
  async updateDevice(dev, full) {
    const base = `${DEVICES_FOLDER}.${dev.id}`;
    await this.ensureObject(base, {
      type: "device",
      common: {
        name: (0, import_states.deviceName)(dev),
        statusStates: { offlineId: `${this.adapter.namespace}.${base}.info.unreach` }
      },
      native: { kind: dev.kind, service: dev.service }
    });
    const { channels, states } = (0, import_states.buildDevice)(dev);
    for (const ch of channels) {
      await this.ensureObject(`${base}.${ch.id}`, { type: "channel", common: { name: ch.name }, native: {} });
    }
    const all = this.rawStates ? [...states, ...(0, import_states.buildRawStates)(dev)] : states;
    if (this.rawStates) {
      await this.ensureObject(`${base}.raw`, {
        type: "channel",
        common: { name: "Raw values (expert)" },
        native: {}
      });
    }
    for (const spec of all) {
      const id = `${base}.${spec.id}`;
      if (spec.id.startsWith("raw.")) {
        const [, object, instance] = spec.id.split(".");
        for (const [path, name] of [
          [object, object],
          [`${object}.${instance}`, `${object}/${instance}`]
        ]) {
          await this.ensureObject(`${base}.raw.${path}`, { type: "channel", common: { name }, native: {} });
        }
      }
      if (!this.knownObjects.has(id)) {
        await this.adapter.extendObject(id, {
          type: "state",
          common: spec.common,
          native: {}
        });
        this.knownObjects.add(id);
        if (spec.value === void 0 && spec.common.def !== void 0) {
          const existing = await this.adapter.getStateAsync(id);
          if (!existing || existing.val === null) {
            await this.adapter.setState(id, spec.common.def, true);
          }
        }
      }
      if (spec.value !== void 0 && (spec.value !== null || full)) {
        await this.adapter.setStateChangedAsync(id, {
          val: spec.value,
          ack: true,
          ...spec.ts ? { ts: spec.ts } : {}
        });
      }
    }
    if (full) {
      await this.removeObsolete(base, new Set(all.map((spec) => `${base}.${spec.id}`)));
    }
  }
  /**
   * Deletes states of a device that the adapter no longer creates (e.g. after an update or when the raw
   * values were switched off in the settings).
   *
   * @param base device object id (relative)
   * @param wanted relative ids of all states that should exist
   */
  async removeObsolete(base, wanted) {
    var _a, _b;
    const prefix = `${this.adapter.namespace}.${base}.`;
    const view = await this.adapter.getObjectViewAsync("system", "state", {
      startkey: prefix,
      endkey: `${prefix}\u9999`
    });
    let keptRaw = false;
    for (const row of view.rows) {
      const rel = row.id.slice(this.adapter.namespace.length + 1);
      if (wanted.has(rel) || this.rawStates && rel.startsWith(`${base}.raw.`)) {
        continue;
      }
      const custom = (_b = (_a = row.value) == null ? void 0 : _a.common) == null ? void 0 : _b.custom;
      if (custom && Object.keys(custom).length) {
        this.adapter.log.warn(
          `State ${rel} is no longer used, but kept because it has custom settings (e.g. history). Delete it manually if not needed.`
        );
        keptRaw || (keptRaw = rel.startsWith(`${base}.raw.`));
        continue;
      }
      await this.adapter.delObjectAsync(rel);
      this.knownObjects.delete(rel);
      this.adapter.log.debug(`Removed obsolete state ${rel}`);
    }
    if (!this.rawStates && !keptRaw && await this.adapter.getObjectAsync(`${base}.raw`)) {
      await this.adapter.delObjectAsync(`${base}.raw`, { recursive: true });
      this.knownObjects.delete(`${base}.raw`);
    }
  }
  async ensureObject(id, obj) {
    var _a;
    if (this.knownObjects.has(id)) {
      return;
    }
    if (obj.type === "device") {
      await this.adapter.setObjectNotExistsAsync(id, obj);
      const existing = await this.adapter.getObjectAsync(id);
      const statusStates = (_a = existing == null ? void 0 : existing.common) == null ? void 0 : _a.statusStates;
      if (existing && (statusStates == null ? void 0 : statusStates.onlineId)) {
        delete statusStates.onlineId;
        await this.adapter.setObject(id, existing);
      }
      await this.adapter.extendObject(id, {
        native: obj.native,
        common: { statusStates: obj.common.statusStates }
      });
    } else {
      await this.adapter.extendObject(id, obj);
    }
    this.knownObjects.add(id);
  }
  /**
   * Executes a command written by the user.
   *
   * @param id full state id
   * @param state new state (ack = false)
   */
  async handleCommand(id, state) {
    var _a;
    const rel = id.slice(this.adapter.namespace.length + 1);
    const parts = rel.split(".");
    if (parts[0] !== DEVICES_FOLDER || parts.length < 3) {
      return;
    }
    const dev = this.devices.get(parts[1]);
    if (!dev) {
      this.adapter.log.warn(`Unknown device ${parts[1]}`);
      return;
    }
    const channel = parts[2];
    const name = (_a = parts[3]) != null ? _a : "";
    const gen1 = dev.service === "lemonbeatd";
    if (name === "duration") {
      await this.adapter.setState(id, state.val, true);
      return;
    }
    if ((0, import_protocol2.fieldValue)((0, import_protocol2.getField)(dev.tree, "connection_status", "0", "online")) === false) {
      this.adapter.log.warn(`${await this.label(dev)} is offline, command ${channel}.${name} was not sent`);
      await this.restore(dev, id);
      return;
    }
    try {
      if (channel === "info" && name === "identify") {
        if (gen1) {
          await this.gen1Command(dev, import_models.GEN1_COMMAND.identify);
        } else {
          await this.client.execute(dev.service, dev.id, "sg_common/0/identify");
        }
      } else if (channel === "info" && name === "resetErrors") {
        await this.gen1Command(dev, import_models.GEN1_COMMAND.resetValveErrors);
      } else if (channel === "closeAll") {
        if (gen1) {
          await this.gen1Command(dev, import_models.GEN1_COMMAND.closeAllValves);
        } else {
          await this.client.execute(dev.service, dev.id, "sg_common/0/stop_all_actuators", {
            as: (0, import_protocol.encodeStringArray)([import_models.GEN2_COMMAND_SOURCE])
          });
        }
      } else if (/^valve\d+$/.test(channel)) {
        await this.valveCommand(dev, Number(channel.slice(5)), name, state, id);
        return;
      } else if (channel === "sensor" && name === "measure") {
        await this.gen1Command(dev, import_models.GEN1_COMMAND.measureSoilMoisture);
        await this.gen1Command(dev, import_models.GEN1_COMMAND.measureSoilTemperature);
        if (dev.kind === "sensor1") {
          await this.gen1Command(dev, import_models.GEN1_COMMAND.measureLight);
          await this.gen1Command(dev, import_models.GEN1_COMMAND.measureAmbientTemperature);
        }
      } else if (channel === "power") {
        await this.timerSwitch(dev, "power_timer", name, state, id, 60);
        return;
      } else if (channel === "pump") {
        if (name === "operatingMode") {
          await this.client.write(dev.service, dev.id, "lemonbeat/0/operating_mode", {
            vi: Number(state.val) ? 1 : 0
          });
        } else if (name === "turnOnPressure") {
          const bar = Math.round(Number(state.val) * 10) / 10;
          if (!Number.isFinite(bar) || bar <= 0) {
            this.adapter.log.warn(`Invalid switch-on pressure ${String(state.val)} bar`);
            await this.restore(dev, id);
            return;
          }
          await this.client.write(dev.service, dev.id, "lemonbeat/0/turn_on_pressure", { vf: bar });
        } else if (name === "drippingAlert") {
          const value = Number(state.val);
          if (![0, 1, 2].includes(value)) {
            this.adapter.log.warn(
              `Invalid dripping alert ${String(state.val)} (0 = 60 min, 1 = 2 min, 2 = off)`
            );
            await this.restore(dev, id);
            return;
          }
          await this.client.write(dev.service, dev.id, "lemonbeat/0/dripping_alert", { vi: value });
        } else if (name === "resetWaterCounter") {
          await this.gen1Command(dev, import_models.GEN1_COMMAND.resetWaterCounter);
        } else {
          await this.timerSwitch(dev, "watering_timer_1", name, state, id, 30);
          return;
        }
      } else if (channel === "mower") {
        await this.mowerCommand(dev, name, id);
      } else {
        return;
      }
      this.adapter.log.debug(`Command ${rel} sent`);
    } catch (err) {
      this.adapter.log.warn(
        /did not answer|unknown reason/.test(err.message) ? `${await this.label(dev)} did not react to ${channel}.${name}. Is it in radio range and are the batteries OK?` : `Command ${rel} failed: ${err.message}`
      );
    }
  }
  async valveCommand(dev, valve, name, state, id) {
    const base = id.slice(0, id.lastIndexOf("."));
    const gen1 = dev.service === "lemonbeatd";
    try {
      if (name === "open") {
        const open = state.val === true || state.val === "true" || state.val === 1;
        const seconds = open ? await this.durationSeconds(`${base}.duration`, 30) : 0;
        if (gen1) {
          await this.client.write(dev.service, dev.id, `lemonbeat/0/watering_timer_${valve}`, {
            vi: seconds
          });
        } else if (open) {
          await this.client.execute(dev.service, dev.id, `actuator/${valve - 1}/start`, {
            as: (0, import_protocol.encodeStringArray)([import_models.GEN2_COMMAND_SOURCE, String(seconds)])
          });
        } else {
          await this.client.execute(dev.service, dev.id, `actuator/${valve - 1}/stop`, {
            as: (0, import_protocol.encodeStringArray)([import_models.GEN2_COMMAND_SOURCE])
          });
        }
        this.adapter.log.info(
          open ? `Valve ${valve} of ${await this.label(dev)} opened for ${seconds / 60} min` : `Valve ${valve} of ${await this.label(dev)} closed`
        );
      } else if (name === "buttonTime") {
        const seconds = Math.min(MAX_SECONDS, Math.max(0, Math.round(Number(state.val) * 60)));
        if (gen1) {
          await this.client.write(dev.service, dev.id, "lemonbeat/0/button_config_time", { vi: seconds });
        } else {
          await this.client.write(dev.service, dev.id, `actuator/${valve - 1}/default_duration_seconds`, {
            vi: seconds
          });
        }
      }
    } catch (err) {
      this.adapter.log.warn(`Valve ${valve} of ${await this.label(dev)}: ${err.message}`);
      await this.restore(dev, id);
    }
  }
  /**
   * Switches a Gen1 timer resource (Power Adapter, Pump): >0 = on for seconds, 0 = off.
   *
   * @param dev device
   * @param resource timer resource in `lemonbeat/0`
   * @param name state name (`on`)
   * @param state new state
   * @param id full state id
   * @param defaultMinutes fallback duration
   */
  async timerSwitch(dev, resource, name, state, id, defaultMinutes) {
    if (name !== "on") {
      return;
    }
    try {
      const on = state.val === true || state.val === "true" || state.val === 1;
      const seconds = on ? await this.durationSeconds(id.replace(/\.on$/, ".duration"), defaultMinutes) : 0;
      await this.client.write(dev.service, dev.id, `lemonbeat/0/${resource}`, { vi: seconds });
      this.adapter.log.info(
        on ? `${await this.label(dev)} switched on for ${seconds / 60} min` : `${await this.label(dev)} switched off`
      );
    } catch (err) {
      this.adapter.log.warn(`${await this.label(dev)}: ${err.message}`);
      await this.restore(dev, id);
    }
  }
  /**
   * Mower commands for Gen1 (Lemonbeat) and Gen2 (LwM2M) mowers.
   *
   * @param dev device
   * @param name command (start, parkUntilNextTask, parkUntilFurtherNotice, pause)
   * @param id full state id
   */
  async mowerCommand(dev, name, id) {
    const gen1 = dev.service === "lemonbeatd";
    const seconds = name === "start" ? await this.durationSeconds(id.replace(/\.start$/, ".duration"), 60) : 0;
    if (name === "start" || name === "parkUntilNextTask") {
      if (!gen1) {
        await this.client.execute(dev.service, dev.id, "smart_system_mower_api/0/manual_start", {
          as: (0, import_protocol.encodeStringArray)([String(seconds)])
        });
      } else if ((0, import_protocol2.getField)(dev.tree, "lemonbeat", "0", "mower_timer")) {
        await this.client.write(dev.service, dev.id, "lemonbeat/0/mower_timer", { vi: seconds });
      } else {
        const data = Buffer.alloc(6);
        data.writeUInt32BE(seconds, 2);
        await this.client.write(dev.service, dev.id, "lemonbeat/0/mower_timer_with_distance", {
          vo: data.toString("base64")
        });
      }
    } else if (name === "parkUntilFurtherNotice") {
      if (gen1) {
        const data = Buffer.from([2042 & 255, 2042 >> 8, 12, 31, 22, 0]);
        await this.client.write(dev.service, dev.id, "lemonbeat/0/action_paused_until_1", {
          vo: data.toString("base64")
        });
      } else {
        await this.client.execute(dev.service, dev.id, "smart_system_mower_api/0/park_until_further_notice");
      }
    } else if (name === "pause" && !gen1) {
      await this.client.execute(dev.service, dev.id, "mower_app/0/pause");
    } else {
      return;
    }
    this.adapter.log.info(`${await this.label(dev)}: ${name}${name === "start" ? ` for ${seconds / 60} min` : ""}`);
  }
  async durationSeconds(durationId, defaultMinutes) {
    const st = await this.adapter.getStateAsync(durationId);
    const minutes = typeof (st == null ? void 0 : st.val) === "number" && st.val > 0 ? st.val : defaultMinutes;
    return Math.min(MAX_SECONDS, Math.max(1, Math.round(minutes * 60)));
  }
  async gen1Command(dev, command) {
    await this.client.write("lemonbeatd", dev.id, "lemonbeat/0/command", { vi: command });
  }
  /**
   * Writes the actual device value back after a failed command.
   *
   * @param dev device
   * @param id full state id
   */
  async restore(dev, id) {
    const rel = id.slice(`${this.adapter.namespace}.${DEVICES_FOLDER}.${dev.id}.`.length);
    const spec = (0, import_states.buildDevice)(dev).states.find((s) => s.id === rel);
    if (spec && spec.value !== void 0) {
      await this.adapter.setState(id, { val: spec.value, ack: true });
    }
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  DEVICES_FOLDER,
  DeviceManager,
  serialFromDeviceId
});
//# sourceMappingURL=device-manager.js.map

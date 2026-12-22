"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var utils = __toESM(require("@iobroker/adapter-core"));
var import_cloud_client = require("./lib/cloud/cloud-client");
var import_quota = require("./lib/cloud/quota");
var import_device_manager = require("./lib/devices/device-manager");
var import_gateway_client = require("./lib/local/gateway-client");
var import_connection_test = require("./lib/local/connection-test");
const COMMAND_PATTERNS = [
  "devices.*.open",
  "devices.*.duration",
  "devices.*.buttonTime",
  "devices.*.identify",
  "devices.*.closeAll",
  "devices.*.measure",
  "devices.*.on",
  "devices.*.start",
  "devices.*.parkUntilNextTask",
  "devices.*.parkUntilFurtherNotice",
  "devices.*.pause",
  "devices.*.operatingMode",
  "devices.*.turnOnPressure",
  "devices.*.drippingAlert",
  "devices.*.resetWaterCounter",
  "info.trustNewCertificate",
  "cloud.refresh",
  "cloud.quota.reset"
];
const CLOUD_REFRESH_MS = 24 * 60 * 60 * 1e3;
const CLOUD_BLOCK_DEFAULT_MS = 60 * 60 * 1e3;
const CLOUD_BLOCK_MAX_MS = 24 * 60 * 60 * 1e3;
class GardenaSmart extends utils.Adapter {
  client;
  devices;
  rediscoverTimer;
  discovering = false;
  cloud;
  quota = new import_quota.QuotaCounter();
  cloudNames;
  cloudTimer;
  quotaTimer;
  cloudBlockedUntil = 0;
  /** consecutive "too many requests" answers (for the increasing waiting time) */
  cloudRejections = 0;
  cloudStarted = false;
  /** number of local devices when the names were last read */
  cloudDeviceCount = 0;
  constructor(options = {}) {
    super({
      ...options,
      name: "gardena-smart"
    });
    this.on("ready", this.onReady.bind(this));
    this.on("stateChange", this.onStateChange.bind(this));
    this.on("message", this.onMessage.bind(this));
    this.on("unload", this.onUnload.bind(this));
  }
  async onReady() {
    var _a;
    await this.setState("info.connection", false, true);
    const host = ((_a = this.config.host) != null ? _a : "").trim();
    const port = Number(this.config.port) || 8443;
    if (!host || !this.config.password) {
      this.log.error(
        "Please enter the address and the password of your GARDENA smart Gateway in the adapter settings."
      );
      return;
    }
    for (const pattern of COMMAND_PATTERNS) {
      this.subscribeStates(pattern);
    }
    await this.initCloud();
    this.startClient(host, port);
  }
  /**
   * Creates the gateway connection. A stored certificate is pinned, otherwise it is trusted on first use.
   *
   * @param host address of the gateway
   * @param port port of the local API
   */
  startClient(host, port) {
    this.runAsync(
      (async () => {
        var _a;
        const stored = await this.getStateAsync("info.certificate");
        const certificatePem = typeof (stored == null ? void 0 : stored.val) === "string" && stored.val.includes("BEGIN CERTIFICATE") ? stored.val : void 0;
        const timers = {
          startTimeout: (cb, ms) => this.setTimeout(cb, ms),
          stopTimeout: (h) => this.clearTimeout(h),
          startInterval: (cb, ms) => this.setInterval(cb, ms),
          stopInterval: (h) => this.clearInterval(h)
        };
        const client = new import_gateway_client.GatewayClient({
          host,
          port,
          password: this.config.password,
          certificatePem,
          log: this.log,
          timers
        });
        this.client = client;
        this.devices = new import_device_manager.DeviceManager(this, client, !!this.config.rawStates);
        client.on(
          "certificate",
          (cert) => this.runAsync(this.storeCertificate(cert), "Storing the gateway certificate")
        );
        client.on("connected", () => this.runAsync(this.onConnected(), "Reading the devices"));
        client.on("disconnected", () => this.setConnection(false));
        client.on("authFailed", () => this.setConnection(false));
        client.on("certificateMismatch", () => this.setConnection(false));
        client.on(
          "event",
          (event) => this.runAsync(this.onGatewayEvent(event), "Processing a gateway message")
        );
        if (certificatePem) {
          const fp = await this.getStateAsync("info.certificateFingerprint");
          this.log.debug(`Using pinned gateway certificate ${String((_a = fp == null ? void 0 : fp.val) != null ? _a : "")}`);
        }
        client.start();
      })(),
      "Starting the connection"
    );
  }
  async storeCertificate(cert) {
    await this.setState("info.certificate", cert.pem, true);
    await this.setState("info.certificateFingerprint", cert.fingerprint, true);
    if (cert.hostname) {
      await this.setState("info.gateway", cert.hostname, true);
    }
  }
  async onConnected() {
    await this.setState("info.connection", true, true);
    await this.discover();
  }
  /** Reads all devices from the gateway and updates the objects. */
  async discover() {
    if (!this.client || !this.devices || this.discovering) {
      return;
    }
    this.discovering = true;
    try {
      const found = await this.client.discover();
      await this.devices.sync(found);
      await this.setState("info.devices", this.devices.count, true);
      this.log.info(`${found.size} GARDENA device(s) found`);
      if (this.cloudNames) {
        await this.devices.applyNames(this.cloudNames);
      } else if (this.cloud && !this.cloudStarted) {
        this.cloudStarted = true;
        const last = await this.getStateAsync("cloud.lastUpdate");
        const known = await this.getStateAsync("cloud.devices");
        const fresh = typeof (last == null ? void 0 : last.val) === "number" && Date.now() - last.val < CLOUD_REFRESH_MS;
        if (fresh && (known == null ? void 0 : known.val) === this.devices.count) {
          this.cloudDeviceCount = this.devices.count;
          this.log.debug("Device names from the cloud are up to date, no cloud request needed");
        } else {
          this.runAsync(this.refreshCloud(), "Reading the names from the cloud");
        }
      } else if (this.cloud && this.devices.count > this.cloudDeviceCount) {
        this.runAsync(this.refreshCloud(), "Reading the names from the cloud");
      }
    } catch (err) {
      this.log.warn(`Reading the devices failed: ${err.message}`);
    } finally {
      this.discovering = false;
    }
  }
  async onGatewayEvent(event) {
    if (!this.devices) {
      return;
    }
    try {
      const known = await this.devices.applyEvent(event);
      if (!known && !this.rediscoverTimer) {
        this.rediscoverTimer = this.setTimeout(() => {
          this.rediscoverTimer = void 0;
          this.runAsync(this.discover(), "Reading the devices");
        }, 5e3);
      }
    } catch (err) {
      this.log.warn(`Processing a gateway message failed: ${err.message}`);
    }
  }
  async onStateChange(id, state) {
    var _a, _b, _c, _d;
    if (!state || state.ack) {
      return;
    }
    if (id === `${this.namespace}.info.trustNewCertificate`) {
      this.log.info("Trusting the next certificate the gateway presents");
      (_a = this.client) == null ? void 0 : _a.stop();
      await this.setState("info.certificate", "", true);
      await this.setState("info.certificateFingerprint", "", true);
      this.startClient(((_b = this.config.host) != null ? _b : "").trim(), Number(this.config.port) || 8443);
      return;
    }
    if (id === `${this.namespace}.cloud.refresh`) {
      await this.refreshCloud(true);
      return;
    }
    if (id === `${this.namespace}.cloud.quota.reset`) {
      this.log.info("Request counter of the GARDENA cloud reset");
      this.quota.reset();
      this.cloudBlockedUntil = 0;
      await this.saveQuota();
      return;
    }
    if (!((_c = this.client) == null ? void 0 : _c.connected)) {
      this.log.warn("Command not possible: no connection to the GARDENA smart Gateway");
      return;
    }
    await ((_d = this.devices) == null ? void 0 : _d.handleCommand(id, state));
  }
  /**
   * Messages from the settings page ("Test connection" button).
   *
   * @param obj message
   */
  async onMessage(obj) {
    var _a, _b, _c;
    if (obj.command !== "testConnection" || !obj.callback) {
      return;
    }
    const data = (_a = obj.message) != null ? _a : {};
    const host = typeof data.host === "string" ? data.host.trim() : "";
    const port = Number(data.port) || 8443;
    let certificatePem;
    if (host === ((_b = this.config.host) != null ? _b : "").trim() && port === (Number(this.config.port) || 8443)) {
      const stored = await this.getStateAsync("info.certificate");
      if (typeof (stored == null ? void 0 : stored.val) === "string" && stored.val.includes("BEGIN CERTIFICATE")) {
        certificatePem = stored.val;
      }
    }
    const result = await (0, import_connection_test.testConnection)({
      host,
      port,
      password: typeof data.password === "string" ? data.password : "",
      certificatePem,
      log: this.log,
      timers: {
        startTimeout: (cb, ms) => this.setTimeout(cb, ms),
        stopTimeout: (h) => this.clearTimeout(h),
        startInterval: (cb, ms) => this.setInterval(cb, ms),
        stopInterval: (h) => this.clearInterval(h)
      }
    });
    const system = await this.getForeignObjectAsync("system.config");
    const text = testResultText(result, ((_c = system == null ? void 0 : system.common) == null ? void 0 : _c.language) === "de");
    this.sendTo(obj.from, obj.command, result.outcome === "ok" ? { result: text } : { error: text }, obj.callback);
  }
  /** Prepares the optional cloud connection (only if App Key and App Secret are entered). */
  async initCloud() {
    var _a, _b;
    const appKey = ((_a = this.config.appKey) != null ? _a : "").trim();
    const appSecret = ((_b = this.config.appSecret) != null ? _b : "").trim();
    await this.setState("cloud.connection", false, true);
    const limit = Math.round(Number(this.config.cloudLimit));
    this.quota = new import_quota.QuotaCounter(Date.now, limit > 0 ? limit : import_quota.WEEKLY_LIMIT);
    const stored = await this.getStateAsync("cloud.quota.log");
    this.quota.load(stored == null ? void 0 : stored.val);
    const blocked = await this.getStateAsync("cloud.blockedUntil");
    if (typeof (blocked == null ? void 0 : blocked.val) === "number" && blocked.val > Date.now()) {
      this.cloudBlockedUntil = blocked.val;
    }
    await this.updateQuotaStates();
    this.quotaTimer = this.setInterval(
      () => this.runAsync(this.updateQuotaStates(), "Updating the request counter"),
      60 * 60 * 1e3
    );
    if (!appKey || !appSecret) {
      this.log.debug("No App Key entered: the GARDENA cloud is not used");
      return;
    }
    this.cloud = new import_cloud_client.CloudClient({
      appKey,
      appSecret,
      quota: this.quota,
      onRequest: () => this.runAsync(this.saveQuota(), "Saving the request counter")
    });
    this.cloudTimer = this.setInterval(
      () => this.runAsync(this.refreshCloudIfDue(), "Reading the names from the cloud"),
      60 * 60 * 1e3
    );
  }
  /**
   * Reads the device names from the GARDENA app (cloud) and takes them over.
   *
   * @param manual triggered by the user (may use the reserve kept for commands)
   */
  async refreshCloud(manual = false) {
    var _a, _b;
    if (!this.cloud) {
      this.log.warn("Please enter App Key and App Secret in the settings to use the GARDENA cloud");
      return;
    }
    if (Date.now() < this.cloudBlockedUntil) {
      this.log.info(
        `GARDENA cloud paused until ${new Date(this.cloudBlockedUntil).toLocaleString()} (too many requests)`
      );
      return;
    }
    try {
      const list = await this.cloud.listDevices(manual ? "command" : "background");
      this.cloudRejections = 0;
      const names = /* @__PURE__ */ new Map();
      for (const dev of list) {
        if (dev.serial && dev.name) {
          names.set(dev.serial, dev.name);
        }
      }
      this.cloudNames = names;
      const renamed = this.devices ? await this.devices.applyNames(names) : 0;
      await this.setState("cloud.connection", true, true);
      await this.setState("cloud.lastUpdate", Date.now(), true);
      this.cloudDeviceCount = (_b = (_a = this.devices) == null ? void 0 : _a.count) != null ? _b : 0;
      await this.setState("cloud.devices", this.cloudDeviceCount, true);
      await this.setState("cloud.blocked", false, true);
      this.log.info(`GARDENA cloud: ${list.length} device(s) in the app, ${renamed} name(s) taken over`);
    } catch (err) {
      await this.setState("cloud.connection", false, true);
      if (err instanceof import_cloud_client.CloudAuthError) {
        this.log.error(`GARDENA cloud: ${err.message}`);
      } else if (err instanceof import_cloud_client.CloudQuotaError) {
        const summary = this.quota.summary();
        let waitMs;
        if (err.retryAfterMs !== null) {
          waitMs = err.retryAfterMs;
        } else if (summary.used > 0 && !this.quota.allowsPriority("background") && summary.nextRelease) {
          waitMs = summary.nextRelease - Date.now();
        } else {
          this.cloudRejections++;
          waitMs = Math.min(CLOUD_BLOCK_DEFAULT_MS * 2 ** (this.cloudRejections - 1), CLOUD_BLOCK_MAX_MS);
        }
        this.cloudBlockedUntil = Date.now() + Math.max(waitMs, 6e4);
        await this.setState("cloud.blocked", true, true);
        await this.setState("cloud.blockedUntil", this.cloudBlockedUntil, true);
        this.log.warn(
          `GARDENA cloud: ${err.message}. Next try after ${new Date(this.cloudBlockedUntil).toLocaleString()}`
        );
      } else {
        this.log.warn(`GARDENA cloud: ${err.message}`);
      }
    }
  }
  /** Reads the names again when the last successful read is older than a day. */
  async refreshCloudIfDue() {
    if (!this.cloudStarted) {
      return;
    }
    const last = await this.getStateAsync("cloud.lastUpdate");
    if (typeof (last == null ? void 0 : last.val) !== "number" || Date.now() - last.val >= CLOUD_REFRESH_MS) {
      await this.refreshCloud();
    }
  }
  async saveQuota() {
    await this.setState("cloud.quota.log", this.quota.serialize(), true);
    await this.updateQuotaStates();
  }
  async updateQuotaStates() {
    const q = this.quota.summary();
    await this.setStateChangedAsync("cloud.quota.used", q.used, true);
    await this.setStateChangedAsync("cloud.quota.limit", q.limit, true);
    await this.setStateChangedAsync("cloud.quota.remaining", q.remaining, true);
    await this.setStateChangedAsync("cloud.quota.percent", q.percent, true);
    await this.setStateChangedAsync("cloud.quota.warning", q.warning, true);
    if (this.cloudBlockedUntil && Date.now() >= this.cloudBlockedUntil) {
      this.cloudBlockedUntil = 0;
      await this.setStateChangedAsync("cloud.blocked", false, true);
    }
  }
  /**
   * Runs a promise from an event handler or timer and logs a failure instead of leaving it unhandled.
   *
   * @param promise the running task
   * @param what description for the log
   */
  runAsync(promise, what) {
    promise.catch((err) => {
      var _a;
      return this.log.warn(`${what} failed: ${(_a = err == null ? void 0 : err.message) != null ? _a : String(err)}`);
    });
  }
  /**
   * Sets info.connection; a failure (e.g. while the adapter is stopping) is only logged as debug.
   *
   * @param connected new value
   */
  setConnection(connected) {
    this.setState("info.connection", connected, true).catch(
      (err) => {
        var _a;
        return this.log.debug(`Setting info.connection failed: ${(_a = err == null ? void 0 : err.message) != null ? _a : String(err)}`);
      }
    );
  }
  onUnload(callback) {
    var _a;
    try {
      (_a = this.client) == null ? void 0 : _a.stop();
      if (this.cloudTimer) {
        this.clearInterval(this.cloudTimer);
      }
      if (this.quotaTimer) {
        this.clearInterval(this.quotaTimer);
      }
      this.setConnection(false);
      callback();
    } catch {
      callback();
    }
  }
}
function testResultText(r, de) {
  var _a, _b, _c, _d;
  switch (r.outcome) {
    case "ok":
      return de ? `Verbindung klappt \u2013 ${(_a = r.devices) != null ? _a : 0} Ger\xE4t(e) gefunden. Jetzt speichern.` : `Connection works \u2013 ${(_b = r.devices) != null ? _b : 0} device(s) found. Save the settings now.`;
    case "noAddress":
      return de ? "Bitte Adresse und Passwort des Gateways eingeben." : "Please enter the address and the password of the gateway.";
    case "wrongPassword":
      return de ? "Das Gateway lehnt das Passwort ab. Bitte das Passwort der lokalen API pr\xFCfen." : "The gateway rejects the password. Please check the password of the local API.";
    case "otherGateway":
      return de ? "Unter dieser Adresse antwortet ein anderes Gateway als das gespeicherte (zur\xFCckgesetzt oder getauscht?). Nach dem Speichern einmal \u201Einfo.trustNewCertificate\u201C dr\xFCcken." : 'Another gateway than the stored one answers at this address (reset or replaced?). After saving, press "info.trustNewCertificate" once.';
    case "localApiOff":
      return de ? "Das Gateway antwortet, aber die lokale API ist aus. Bitte in der Weboberfl\xE4che des Gateways unter \u201EErweiterte Einstellungen\u201C einschalten." : 'The gateway answers, but the local API is off. Please switch it on in the web interface of the gateway under "Advanced settings".';
    default:
      return de ? `Gateway nicht erreichbar (${(_c = r.detail) != null ? _c : ""}). Bitte Adresse pr\xFCfen und ob ioBroker das Gateway im Netzwerk erreichen kann.` : `Gateway not reachable (${(_d = r.detail) != null ? _d : ""}). Please check the address and whether ioBroker can reach the gateway in your network.`;
  }
}
if (require.main !== module) {
  module.exports = (options) => new GardenaSmart(options);
} else {
  (() => new GardenaSmart())();
}
//# sourceMappingURL=main.js.map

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
var connection_test_exports = {};
__export(connection_test_exports, {
  testConnection: () => testConnection
});
module.exports = __toCommonJS(connection_test_exports);
var import_gateway_client = require("./gateway-client");
async function testConnection(options) {
  const host = options.host.trim();
  if (!host || !options.password) {
    return { outcome: "noAddress" };
  }
  let onWarning = () => void 0;
  const log = {
    debug: (msg) => options.log.debug(`Connection test: ${msg}`),
    info: (msg) => options.log.debug(`Connection test: ${msg}`),
    warn: (msg) => {
      options.log.debug(`Connection test: ${msg}`);
      onWarning(msg);
    },
    error: (msg) => options.log.debug(`Connection test: ${msg}`)
  };
  const client = new import_gateway_client.GatewayClient({
    host,
    port: options.port,
    password: options.password,
    certificatePem: options.certificatePem,
    log,
    timers: options.timers
  });
  return new Promise((resolve) => {
    var _a;
    let done = false;
    const pending = {};
    const finish = (result) => {
      if (done) {
        return;
      }
      done = true;
      options.timers.stopTimeout(pending.timer);
      client.removeAllListeners();
      client.stop();
      resolve(result);
    };
    pending.timer = options.timers.startTimeout(
      () => finish({ outcome: "unreachable", detail: "no answer" }),
      (_a = options.timeoutMs) != null ? _a : 2e4
    );
    onWarning = (msg) => {
      if (/local API/i.test(msg)) {
        finish({ outcome: "localApiOff" });
      } else {
        finish({ outcome: "unreachable", detail: msg.replace(/^.*failed: /, "") });
      }
    };
    client.on("authFailed", () => finish({ outcome: "wrongPassword" }));
    client.on("certificateMismatch", () => finish({ outcome: "otherGateway" }));
    client.on("connected", () => {
      void client.discover().then((found) => finish({ outcome: "ok", devices: found.size })).catch(() => finish({ outcome: "ok", devices: 0 }));
    });
    client.start();
  });
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  testConnection
});
//# sourceMappingURL=connection-test.js.map

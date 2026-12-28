import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import test from "node:test";

const configUrl = new URL("../astro.config.mjs", import.meta.url).href;
const inspectAdapter = `
  import { registerHooks } from "node:module";
  registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === "@astrojs/cloudflare") {
        return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent('export default (options = {}) => ({ name: "@astrojs/cloudflare", options });') };
      }
      return nextResolve(specifier, context);
    }
  });
  const { default: config } = await import(${JSON.stringify(configUrl)});
  process.stdout.write(JSON.stringify(config.adapter.options));
`;

function adapterOptions(nodeEnv, ci) {
  return JSON.parse(execFileSync(process.execPath, ["--input-type=module", "--eval", inspectAdapter], {
    env: { ...process.env, NODE_ENV: nodeEnv, CI: ci },
    encoding: "utf8",
  }));
}

test("production and CI builds disable remote proxy sessions without relying on Cloudflare credentials", () => {
  assert.equal(adapterOptions("production", "true").remoteBindings, false);
  assert.equal(adapterOptions("production", "").remoteBindings, false);
  assert.equal(adapterOptions("", "true").remoteBindings, false);
  assert.equal(adapterOptions("development", "true").remoteBindings, false);
});

test("local Astro development retains the remote API connection", async () => {
  assert.equal(adapterOptions("development", "").remoteBindings, true);
  const wrangler = JSON.parse(await readFile(new URL("../wrangler.jsonc", import.meta.url), "utf8"));
  const api = wrangler.services.find((service) => service.binding === "API_WORKER");
  assert.equal(api.service, "purdue-photography-club-api");
  assert.equal(api.remote, true);
});

import "./helpers/register-typescript-jsx-paths.mjs";

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const { getSafeDiscordRedirectUrl, getSafeHref } = await import("../src/lib/safe-url.ts");
const { getApiProxyForwardHeaders, isAllowedPublicApiProxyPath } = await import(
  "../src/lib/api-proxy-headers.ts"
);

test("getSafeHref permits relative single-slash and http(s) URLs and rejects unsafe schemes", () => {
  assert.equal(getSafeHref("/dashboard/settings"), "/dashboard/settings");
  assert.equal(getSafeHref("https://toocool.purdue.edu/checkout"), "https://toocool.purdue.edu/checkout");
  assert.equal(getSafeHref("http://localhost:4321/test"), "http://localhost:4321/test");

  for (const unsafe of [
    "javascript:alert(1)",
    "JAVASCRIPT:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox(1)",
    "//evil.example/phish",
    "/\\evil.example",
    "https://example.com/\u0000",
    "",
    null,
    undefined,
  ]) {
    assert.equal(getSafeHref(unsafe), null, `expected null for ${String(unsafe)}`);
  }
});

test("getSafeDiscordRedirectUrl allows only Discord OAuth authorize or same-origin URLs", () => {
  const origin = "https://purduephotoclub.org";
  assert.equal(
    getSafeDiscordRedirectUrl("https://discord.com/oauth2/authorize?client_id=123", origin),
    "https://discord.com/oauth2/authorize?client_id=123",
  );
  assert.equal(
    getSafeDiscordRedirectUrl("https://discord.com/api/oauth2/authorize?client_id=123", origin),
    "https://discord.com/api/oauth2/authorize?client_id=123",
  );
  assert.equal(getSafeDiscordRedirectUrl("/dashboard/verify?discord=linked", origin), "/dashboard/verify?discord=linked");
  assert.equal(
    getSafeDiscordRedirectUrl("https://purduephotoclub.org/dashboard", origin),
    "https://purduephotoclub.org/dashboard",
  );

  for (const rejected of [
    "https://evil.example/oauth2/authorize",
    "https://discord.com/channels/123",
    "http://discord.com/oauth2/authorize",
    "javascript:alert(1)",
    "//evil.example/path",
  ]) {
    assert.equal(getSafeDiscordRedirectUrl(rejected, origin), null, `expected null for ${rejected}`);
  }
});

test("API proxy path check rejects /api/internal/*, Discord-only routes, and traversal segments while allowing public routes", () => {
  assert.equal(isAllowedPublicApiProxyPath("/api/auth/get-session"), true);
  assert.equal(isAllowedPublicApiProxyPath("/api/v1/member-reports"), true);
  assert.equal(isAllowedPublicApiProxyPath("/api/membership"), true);
  assert.equal(isAllowedPublicApiProxyPath("/api/account/discord-profile"), true);

  for (const blocked of [
    "/api/internal/jobs/memberships/expire",
    "/api/internal/receipts",
    "/api/internal/gateway-nonces",
    "/api/v1/internal/receipts",
    "/api/v2/internal/receipts",
    "/api/keys/redeem-by-discord",
    "/api/event-carpools/by-discord",
    "/api/loans/123/discord-sync-state",
    "/api/memberships/discord-rejoin",
    "/api/%69nternal/jobs/test",
    "/api/auth/../internal/receipts",
    "/api/auth/%2e%2e/internal/receipts",
    "/api/test\\internal",
    "/other",
  ]) {
    assert.equal(isAllowedPublicApiProxyPath(blocked), false, `expected blocked for ${blocked}`);
  }
});

test("API proxy header allowlist preserves Turnstile/CSRF headers and strips internal spoofing headers", () => {
  const request = new Request("https://purduephotoclub.org/api/auth/sign-up/email", {
    headers: {
      accept: "application/json",
      "cf-connecting-ip": "203.0.113.5",
      cookie: "session=abc",
      "sec-fetch-dest": "empty",
      "sec-fetch-mode": "cors",
      "sec-fetch-site": "same-origin",
      "true-client-ip": "198.51.100.77",
      "x-captcha-response": "turnstile-token-123",
      "x-client-ip": "198.51.100.78",
      "x-internal-token": "attacker-token",
      "x-pcc-internal-source": "discord-worker",
      "x-real-ip": "198.51.100.79",
    },
    method: "POST",
  });

  const headers = getApiProxyForwardHeaders(request, new URL(request.url), "proxy-secret");
  assert.equal(headers.get("accept"), "application/json");
  assert.equal(headers.get("cookie"), "session=abc");
  assert.equal(headers.get("x-captcha-response"), "turnstile-token-123");
  assert.equal(headers.get("sec-fetch-site"), "same-origin");
  assert.equal(headers.get("sec-fetch-mode"), "cors");
  assert.equal(headers.get("sec-fetch-dest"), "empty");
  assert.equal(headers.get("x-forwarded-for"), "203.0.113.5");
  assert.equal(headers.get("x-internal-token"), "proxy-secret");
  assert.equal(headers.get("x-pcc-internal-source"), null);
  assert.equal(headers.get("x-real-ip"), null);
  assert.equal(headers.get("true-client-ip"), null);
  assert.equal(headers.get("x-client-ip"), null);

  const anonReport = new Request("https://purduephotoclub.org/api/member-reports/", {
    headers: { "cf-connecting-ip": "203.0.113.5" },
    method: "POST",
  });
  assert.equal(getApiProxyForwardHeaders(anonReport, new URL(anonReport.url)).get("x-forwarded-for"), null);
});

test("middleware normalizes trailing slashes on /activate and static _headers defines baseline headers", async () => {
  const [middlewareSource, staticHeaders, wranglerConfig] = await Promise.all([
    readFile(new URL("../src/middleware.ts", import.meta.url), "utf8"),
    readFile(new URL("../public/_headers", import.meta.url), "utf8"),
    readFile(new URL("../wrangler.jsonc", import.meta.url), "utf8"),
  ]);

  assert.match(middlewareSource, /const normalizedPathname = normalizePathname\(pathname\)/);
  assert.match(middlewareSource, /normalizedPathname === "\/activate"/);
  assert.match(staticHeaders, /Content-Security-Policy:/);
  assert.match(staticHeaders, /X-Frame-Options: DENY/);
  assert.match(wranglerConfig, /"workers_dev":\s*false/);
  assert.match(wranglerConfig, /"preview_urls":\s*false/);
});

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { optimize } from "svgo";

const lockfile = JSON.parse(await readFile(new URL("../package-lock.json", import.meta.url), "utf8"));

for (const [name, minimum] of [["css-select", "7.0.0"], ["css-what", "8.1.0"], ["domutils", "4.1.2"]]) {
  test(`the dependency lockfile resolves patched ${name} versions`, () => {
    const entries = Object.entries(lockfile.packages).filter(([path]) => path.endsWith(`node_modules/${name}`));
    assert.ok(entries.length > 0, `${name} must be present in the SVG dependency chain`);
    for (const [path, { version }] of entries) {
      assert.match(version, /^\d+\.\d+\.\d+$/, `${path} must use a stable release`);
      assert.ok(version.localeCompare(minimum, "en", { numeric: true }) >= 0, `${path} resolves ${version}; expected at least ${minimum}`);
    }
  });
}

test("the patched selector stack preserves SVG stylesheet inlining", () => {
  const result = optimize(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <style>g > rect.icon { fill: red } circle[data-color="blue"] { stroke: blue }</style>
    <g><rect class="icon" width="20" height="20"/></g>
    <circle data-color="blue" cx="50" cy="50" r="10"/>
  </svg>`, { plugins: ["inlineStyles", "convertStyleToAttrs"] });
  assert.match(result.data, /<rect[^>]*fill="red"/);
  assert.match(result.data, /<circle[^>]*stroke="blue"/);
  assert.doesNotMatch(result.data, /<style/);
});

test("Astro's SVG optimizer preserves gradient references through the default preset", () => {
  const result = optimize(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <defs><linearGradient id="paint"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#000000"/></linearGradient></defs>
    <rect width="100" height="100" fill="url(#paint)"/>
  </svg>`, { multipass: true });
  const gradient = result.data.match(/<linearGradient[^>]*id="([^"]+)"/);
  assert.ok(gradient, "the referenced gradient must survive optimization");
  assert.ok(result.data.includes(`url(#${gradient[1]})`));
  assert.match(result.data, /viewBox="0 0 100 100"/);
});

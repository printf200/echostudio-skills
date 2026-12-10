import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { apply, inject, name } from "../index.js";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));

function createMockCtx() {
  let registeredFactory = null;
  return {
    skills: {
      registerProvider(factory) {
        registeredFactory = factory;
        return () => {};
      },
    },
    getProvider() {
      assert.ok(registeredFactory, "registerProvider should have been called");
      return registeredFactory({
        signal: new AbortController().signal,
        invalidate: () => {},
      });
    },
  };
}

test("plugin exports name, inject=['skills'], and registers echostudio provider", () => {
  assert.equal(name, "echostudio-skills");
  assert.deepEqual(inject, ["skills"]);

  const ctx = createMockCtx();
  apply(ctx);
  const provider = ctx.getProvider();
  assert.equal(provider.name, "echostudio");
});

test("provider.list() returns sorted bundled EchoStudio candidates with valid resourceBase scripts", async () => {
  const ctx = createMockCtx();
  apply(ctx);
  const provider = ctx.getProvider();

  const candidates = await provider.list({});
  assert.equal(candidates.length, 2);
  assert.deepEqual(
    candidates.map((c) => c.name),
    ["echostudio-douyin-hot", "echostudio-novel-studio"],
  );

  for (const candidate of candidates) {
    assert.ok(candidate.description.length > 0);
    assert.deepEqual(candidate.invocation, {
      modelInvocable: true,
      userInvocable: true,
    });
    assert.equal(candidate.provider, "echostudio");
    assert.equal(candidate.source, "bundled");
    assert.equal(candidate.rank, 600);
    assert.equal(candidate.resourceBase?.kind, "directory");
    assert.ok(
      existsSync(join(candidate.resourceBase.path, "scripts/echostudio_cli.mjs")),
      `missing scripts/echostudio_cli.mjs under ${candidate.resourceBase.path}`,
    );
  }
});

test("provider.get() loads full markdown content without frontmatter and returns undefined for unknown name", async () => {
  const ctx = createMockCtx();
  apply(ctx);
  const provider = ctx.getProvider();

  const candidates = await provider.list({});
  for (const candidate of candidates) {
    const def = await provider.get(candidate, {});
    assert.ok(def, `expected definition for ${candidate.name}`);
    assert.equal(def.name, candidate.name);
    assert.equal(def.description, candidate.description);
    assert.equal(def.content.startsWith("---"), false);
    assert.ok(def.content.includes("echostudio_cli.mjs"));
  }

  const missing = await provider.get({ name: "non-existent-skill" }, {});
  assert.equal(missing, undefined);
});

test("provider.list() and provider.get() respect aborted AbortSignal", async () => {
  const ctx = createMockCtx();
  apply(ctx);
  const provider = ctx.getProvider();

  const controller = new AbortController();
  controller.abort(new Error("aborted test"));

  await assert.rejects(() => provider.list({ signal: controller.signal }), /aborted test/);
  await assert.rejects(
    () => provider.get({ name: "echostudio-douyin-hot" }, { signal: controller.signal }),
    /aborted test/,
  );
});

test("package.json and cordis.patch.yml declare valid DSH bundle metadata", () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  assert.equal(pkg.main, "index.js");
  assert.equal(pkg.dsh?.bundle?.patch, "./cordis.patch.yml");
  assert.ok(pkg.engines?.dsh);
  assert.ok(Array.isArray(pkg.keywords));
  assert.ok(pkg.keywords.includes("dsh-plugin"));
  assert.ok(pkg.keywords.includes("deepseek-harness"));

  const patch = readFileSync(join(ROOT, "cordis.patch.yml"), "utf8");
  assert.ok(patch.includes("echostudio-skills"));
});

test("market/index.json (when present) conforms to DSH format-1 market specification", () => {
  const indexPath = join(ROOT, "market/index.json");
  if (!existsSync(indexPath)) return;

  const index = JSON.parse(readFileSync(indexPath, "utf8"));
  assert.equal(index.format, 1);
  assert.ok(index.title?.en);
  assert.ok(Array.isArray(index.plugins) && index.plugins.length === 1);

  const plugin = index.plugins[0];
  assert.equal(plugin.name, "echostudio-skills");
  assert.ok(plugin.icon);
  if (!plugin.icon.startsWith("data:") && !plugin.icon.startsWith("https://")) {
    assert.ok(existsSync(join(ROOT, "market", plugin.icon)), `missing icon file market/${plugin.icon}`);
  }
  assert.ok(Array.isArray(plugin.versions) && plugin.versions.length >= 1);

  const v = plugin.versions[0];
  assert.equal(v.version, "1.2.0");
  assert.ok(Number.isInteger(v.publishTimestamp) && v.publishTimestamp > 0 && v.publishTimestamp < 1e11);
  assert.equal(v.source?.type, "git");
  assert.match(v.source?.commit ?? "", /^[0-9a-f]{40}$/);
});

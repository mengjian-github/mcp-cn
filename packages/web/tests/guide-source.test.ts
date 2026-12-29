import test from "node:test";
import assert from "node:assert/strict";
import data from "../src/app/learn/lessons.json";
import { lookup } from "../src/app/learn/reading";
import type { ServerInfo } from "../src/schema";

test("a local lesson needs the exact published route and service identity", () => {
  for (const [id, item] of Object.entries(data.service)) {
    const row = item as unknown as ServerInfo;
    assert.equal(lookup(id, row)?.term, item.term);
    assert.equal(lookup("0" + id, row), null);
    assert.equal(lookup(id, null), null);
    for (const update of [
      { server_id: item.server_id + 1 },
      { display_name: "another" },
      { qualified_name: item.qualified_name + "-test" },
      { package_url: "https://example.org/different" },
    ]) {
      assert.equal(lookup(id, { ...row, ...update }), null, id);
    }
  }
});

test("guide references are plain secure links without user info", () => {
  const readings = [data.home, data.playground, ...Object.values(data.service)];
  for (const guide of readings) {
    assert.ok(guide.sections.length && guide.sources.length);
    for (const link of guide.sources) {
      const ref = new URL(link.href);
      assert.equal(ref.protocol, "https:");
      assert.ok(!ref.username && !ref.password);
    }
  }
});

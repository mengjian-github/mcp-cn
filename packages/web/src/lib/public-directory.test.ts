import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import rawDirectory from "./public-directory.json";
import {
  DirectoryRequestError,
  getPublicDirectoryEntry,
  getPublicDirectoryTags,
  PUBLIC_DIRECTORY,
  searchPublicDirectory,
  shouldUsePublicDirectory,
} from "./public-directory";

assert.equal(rawDirectory.length, 75);
assert.equal(PUBLIC_DIRECTORY.length, 75);
assert.equal(
  createHash("sha256").update(JSON.stringify(rawDirectory)).digest("hex"),
  "a8d28395e717ace82332d6fd54ab2d147899f8358f70bf581077bc7de70fe575",
);

const ids = new Set<number>();
for (const record of rawDirectory) {
  assert.equal(record.length, 4);
  assert.equal(typeof record[0], "number");
  assert.equal(Number.isSafeInteger(record[0]), true);
  assert.equal(typeof record[1], "string");
  assert.equal(typeof record[2], "string");
  assert.ok(record[3] === null || typeof record[3] === "string");
  assert.equal(ids.has(record[0]), false);
  ids.add(record[0]);
}

assert.equal(getPublicDirectoryEntry(67)?.displayName, "Context7");
assert.equal(getPublicDirectoryEntry("64")?.displayName, "Playwright");
assert.equal(getPublicDirectoryEntry("74"), undefined);
assert.equal(getPublicDirectoryEntry("not-a-number"), undefined);
assert.equal(getPublicDirectoryEntry(137)?.tag, null);
assert.deepEqual(getPublicDirectoryTags(getPublicDirectoryEntry(137)!), []);

assert.equal(searchPublicDirectory("").length, 75);
assert.equal(searchPublicDirectory("context7")[0]?.serverId, 67);
assert.ok(searchPublicDirectory("向量搜索").some((entry) => entry.serverId === 67));
assert.ok(searchPublicDirectory("Mark Yang").some((entry) => entry.serverId === 114));
assert.ok(searchPublicDirectory("ComfyUI").some((entry) => entry.serverId === 136));
assert.deepEqual(searchPublicDirectory("肯定没有匹配的记录"), []);

assert.equal(shouldUsePublicDirectory(new TypeError("Failed to fetch")), true);
assert.equal(
  shouldUsePublicDirectory(
    new DirectoryRequestError("timeout", { timeout: true }),
  ),
  true,
);
assert.equal(shouldUsePublicDirectory({ name: "TimeoutError" }), true);
for (const status of [500, 502, 503, 504, 599]) {
  assert.equal(
    shouldUsePublicDirectory(
      new DirectoryRequestError("unavailable", { status }),
    ),
    true,
  );
}
for (const status of [200, 400, 401, 403, 404, 499, 600]) {
  assert.equal(
    shouldUsePublicDirectory(
      new DirectoryRequestError("response", { status }),
    ),
    false,
  );
}
assert.equal(shouldUsePublicDirectory({ name: "AbortError" }), false);
assert.equal(shouldUsePublicDirectory(new Error("invalid response")), false);
assert.equal(shouldUsePublicDirectory(null), false);

console.log("public-directory tests passed");

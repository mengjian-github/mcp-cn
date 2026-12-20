import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { GET as list } from '../src/app/api/servers/route';
import { GET as detail } from '../src/app/api/servers/get_details/route';
import { GET as tools } from '../src/app/api/meta_info/get_tools/route';
import { POST as use } from '../src/app/api/servers/increment-use-count/route';

test('OpenNext routes use the bound directory without external requests', async (t) => {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE mcp_servers(server_id INTEGER, qualified_name TEXT, display_name TEXT,
           use_count INTEGER, connections TEXT, updated_at TEXT);
           INSERT INTO mcp_servers VALUES (1,'one','First',3,'[]',NULL),(2,'two','Second',6,'[]',NULL);
           CREATE TABLE mcp_server_metainfo(server_id INTEGER, tools TEXT);
           INSERT INTO mcp_server_metainfo VALUES (1,'[{"name":"help"}]'),(2,'bad');`);
  const key = Symbol.for('__cloudflare-context__');
  const network = t.mock.method(globalThis, 'fetch', () => { throw Error('unexpected request'); });
  t.after(() => { Reflect.deleteProperty(globalThis, key); db.close(); });
  const DB = { prepare(sql: string) {
    const stmt = db.prepare(sql);
    let args: (string | number)[] = [];
    return {
      bind(...values: typeof args) { args = values; return this; },
      first: () => stmt.get(...args) ?? null,
      all: () => ({ results: stmt.all(...args) }),
      run: () => ({ meta: stmt.run(...args) }),
    };
  } };
  Reflect.set(globalThis, key, { env: { DB } });
  const req = (params = '') => new NextRequest('https://test.invalid/?' + params);
  const post = (qualifiedName: string) => use(new NextRequest('https://test.invalid/', {
    method: 'POST', body: JSON.stringify({ qualifiedName }),
  }));
  const page = await (await list(req('pageSize=1'))).json();
  assert.equal(page.pagination.total, 2);
  assert.equal(page.data[0].server_id, 2);
  assert.equal((await (await list(req('page=2&pageSize=1'))).json()).data[0].server_id, 1);
  assert.equal((await (await list(req('keywords=First'))).json()).pagination.total, 1);
  assert.equal((await (await list(req('keywords=%27%20OR%201=1--'))).json()).pagination.total, 0);
  assert.equal((await list(req('pageSize=-1'))).status, 400);
  assert.equal((await (await detail(req('qualifiedName=two&serverId=1'))).json()).data.server_id, 2);
  const valid = await (await detail(req('serverId=1'))).json();
  assert.deepEqual(valid.data.connections, []);
  assert.equal(valid.data.connectionsUnavailable, undefined);
  db.exec("UPDATE mcp_servers SET connections='[{type:broken' WHERE server_id=1");
  const partial = await (await detail(req('serverId=1'))).json();
  assert.equal(partial.data.qualified_name, 'one');
  assert.deepEqual(partial.data.connections, []);
  assert.equal(partial.data.connectionsUnavailable, true);
  assert.equal((await detail(req('serverId=3'))).status, 404);
  assert.equal((await (await tools(req('serverId=1'))).json()).data.tools[0].name, 'help');
  assert.deepEqual((await (await tools(req('serverId=3'))).json()).data.tools, []);
  assert.equal((await tools(req('serverId=2'))).status, 500);
  assert.equal((await post('missing')).status, 404);
  assert.equal((await post('one')).status, 200);
  assert.equal(db.prepare('SELECT use_count FROM mcp_servers WHERE server_id=1').get()?.use_count, 4);
  Reflect.set(globalThis, key, { env: {} });
  assert.equal((await post('one')).status, 503);
  assert.equal((await list(req())).status, 503);
  assert.equal(network.mock.callCount(), 0);
});

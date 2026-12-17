import assert from 'node:assert/strict';
import { test } from 'node:test';
import { serverInfoSchema, serverToolSchema } from '../../schema/servers';
import { previewEntry, previewList, previewServers } from './directory';

test('本地目录的分类筛选确实排除其他分类，并覆盖两种分组', () => {
  const all = previewServers();
  const files = previewList(new URLSearchParams({ category: '文件操作' }));
  assert.ok(files);
  assert.deepEqual(files.data.map((item) => item.server_id), [91001, 91002]);
  assert.equal(files.pagination.total, 2);
  assert.ok(all.length > files.data.length);
  assert.ok(files.data.some((item) => item.is_domestic));
  assert.ok(files.data.some((item) => !item.is_domestic));
  assert.equal(previewList(new URLSearchParams({ tag: '不存在' }))?.data.length, 0);
  assert.equal(previewList(new URLSearchParams({ keywords: '时区' }))?.pagination.total, 1);
  const page = previewList(new URLSearchParams({ page: '2', pageSize: '1' }));
  assert.equal(page?.data[0]?.server_id, 91002);
  assert.equal(page?.pagination.total, all.length);
  assert.equal(previewList(new URLSearchParams({ page: '0' })), null);
});

test('列表、详情及工具共享确定性数据，未知记录不会命中其他服务', () => {
  const list = previewList(new URLSearchParams());
  assert.ok(list);
  for (const row of list.data) {
    const entry = previewEntry(String(row.server_id));
    assert.ok(entry);
    assert.deepEqual(previewEntry('', row.qualified_name), entry);
    assert.deepEqual({ ...row, connections: JSON.parse(row.connections) }, entry.server);
    serverInfoSchema.parse(entry.server);
    assert.ok(entry.tools.length > 0);
    entry.tools.forEach((tool) => serverToolSchema.parse(tool));
    assert.equal(entry.server.logo, '');
    assert.equal(entry.server.introduction, null);
    assert.deepEqual(entry.server.connections, []);
  }
  assert.equal(previewEntry(''), undefined);
  assert.equal(previewEntry('999999'), undefined);
  assert.equal(previewEntry('91001', 'preview-time'), undefined);
  const first = previewServers()[0];
  first.use_count += 1;
  assert.equal(previewServers()[0].use_count, 0);
});

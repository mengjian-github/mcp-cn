import test from 'node:test';
import assert from 'node:assert/strict';
import { AMAP_SUMMARY, catalogDate, detailHeading, isAmap } from '../src/app/server/[id]/detail-identity';

const amap = {
  server_id: 82,
  qualified_name: '@amap/amap-maps-mcp-server',
  display_name: '高德地图',
};

test('Amap editorial text is scoped to the same service and package', () => {
  assert.equal(isAmap(amap), true);
  assert.equal(detailHeading(amap), '高德地图 MCP');
  assert.match(AMAP_SUMMARY, /高德地图 MCP/);
  for (const other of [
    { ...amap, server_id: 83 },
    { ...amap, qualified_name: 'other' },
    { ...amap, qualified_name: amap.qualified_name + '-demo' },
    { ...amap, display_name: '其他产品' },
  ]) {
    assert.equal(isAmap(other), false);
    assert.equal(detailHeading(other), other.display_name);
  }
});

test('detail dates display calendar dates consistently for server and browser', () => {
  assert.equal(catalogDate('2026-12-29 23:59:00'), '2026-12-29');
  assert.equal(catalogDate('2026-12-29T00:02:00Z'), '2026-12-29');
  assert.equal(catalogDate('2024-02-29'), '2024-02-29');
  for (const value of ['', 'unknown', '2026-02-29', '2026-13-40', '2026-01-021']) {
    assert.equal(catalogDate(value), '未记录');
  }
});


import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const config = JSON.parse(readFileSync(resolve(root, 'wrangler.jsonc'), 'utf8'));
const [target] = process.argv.slice(2);
if (!['production', 'preview', 'local'].includes(target)) throw new Error('Choose a Worker target.');
const db = config.d1_databases[0];
const live = process.env.MCP_DIRECTORY_D1_ID;
const id = target === 'local' ? '00000000-0000-0000-0000-000000000001'
  : target === 'production' ? live : process.env.MCP_PREVIEW_D1_ID;
if (db.binding !== 'DB' || config.assets?.binding !== 'ASSETS' || !id ||
    !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)) {
  throw new Error('A verified directory binding is required.');
}
if (target === 'preview' && (!live || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(live) || id.toLowerCase() === live.toLowerCase())) {
  throw new Error('Preview requires a separate directory.');
}
if (target !== 'production') {
  config.name = target === 'preview' ? 'mcp-cn-preview' : 'mcp-cn-local-verification';
  config.workers_dev = false;
  db.database_name = target === 'preview' ? 'mcp-cn-preview' : 'mcp-cn-local';
}
db.database_id = id;
writeFileSync(resolve(root, 'wrangler.bound.jsonc'), JSON.stringify(config, null, 2) + '\n', { mode: 0o600 });

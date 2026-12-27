import manifest from '../../scripts/mcp-servers.json';

type RecordSource = { qualified_name: string; package_url: string | null; connections: unknown };
type Reference = { npm_url?: string; args?: string[]; env?: Record<string, string> };

const packageName = /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/;

// The old import stripped double quotes and truncated some rows. Do not repair
// arbitrary text into commands. Reproduce the importer's known serialization
// from the checked-in catalog and require a whole-record match, byte for byte.
interface Connection {
  type: 'stdio';
  config: { command: string; args: string[]; env?: Record<string, string> };
}
export function installation(row: RecordSource): Connection[] | undefined {
  const raw = row.connections;
  if (typeof raw !== 'string') return;
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return;
    if (!value.length) return [];
    if (!packageName.test(row.qualified_name)) return;
    if (value.every(item => item?.type === 'stdio' && typeof item.config?.command === 'string' &&
      Array.isArray(item.config.args) && item.config.args.every((a: unknown) => typeof a === 'string'))) return value;
    return;
  } catch {
    const name = row.qualified_name;
    if (!packageName.test(name) ||
        row.package_url !== 'https://www.npmjs.com/package/' + name) return;
    const ref: Reference | undefined = (manifest as Reference[]).find(it => it.npm_url === row.package_url);
    const candidate: Connection[] = [{ type: 'stdio', config: {
      command: 'npx',
      args: ['-y', name, ...(ref?.args ?? [])],
      ...(ref?.env && Object.keys(ref.env).length ? { env: ref.env } : {}),
    } }];
    // Without a manifest entry only the exact, argument-free default is valid.
    if (JSON.stringify(candidate).split('"').join('') === raw) return candidate;
  }
}

// The card has no fields for user-provided credentials or arguments.
export function quickInstallReady(row: RecordSource): boolean {
  const entries = installation(row);
  if (entries?.length !== 1) return false;
  const config = entries[0].config;
  return config.command === 'npx' && config.args.length === 2 &&
    config.args[0] === '-y' && config.args[1] === row.qualified_name &&
    Object.keys(config.env ?? {}).length === 0;
}

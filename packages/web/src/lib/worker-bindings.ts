// The Next route runs inside the site's Worker, not the separate Vercel cache proxy.
interface EventDatabase {
  prepare(sql: string): {
    bind(...values: string[]): { run(): Promise<{ success: boolean }> };
  };
}

type WorkerEnv = Record<string, unknown>;

function isDatabase(value: unknown): value is EventDatabase {
  return typeof value === 'object' && value !== null &&
    typeof (value as { prepare?: unknown }).prepare === 'function';
}

function databaseFrom(env: WorkerEnv): EventDatabase | undefined {
  if (isDatabase(env.DB)) return env.DB;
  // Reuse a uniquely bound D1 even when the deployment uses a different binding name.
  const databases = Object.values(env).filter(isDatabase);
  return databases.length === 1 ? databases[0] : undefined;
}

export async function getEventsDatabase(): Promise<EventDatabase | undefined> {
  // OpenNext makes the request's Cloudflare context available on this symbol.
  const runtime = globalThis as typeof globalThis & {
    [key: symbol]: { env?: WorkerEnv } | undefined;
  };
  const context = runtime[Symbol.for('__cloudflare-context__')];
  if (context?.env) return databaseFrom(context.env);

  // Native Workers runtime binding access, without bundling a Workers-only module
  // into the Node.js process that generates Next's production route manifest.
  try {
    const moduleName: string = 'cloudflare:workers';
    const worker = await import(/* webpackIgnore: true */ moduleName) as { env?: WorkerEnv };
    return worker.env ? databaseFrom(worker.env) : undefined;
  } catch {
    return undefined;
  }
}

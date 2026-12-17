import rawDirectory from "./public-directory.json";

export const PUBLIC_DIRECTORY_DATE = "2026-12-17";
export const PUBLIC_DIRECTORY_LABEL = `只读目录 · ${PUBLIC_DIRECTORY_DATE}`;

export type PublicDirectoryRecord = [
  serverId: number,
  displayName: string,
  description: string,
  tag: string | null,
];

export interface PublicDirectoryEntry {
  serverId: number;
  displayName: string;
  description: string;
  tag: string | null;
}

const records = rawDirectory as unknown as PublicDirectoryRecord[];

export const PUBLIC_DIRECTORY: readonly PublicDirectoryEntry[] = records.map(
  ([serverId, displayName, description, tag]) => ({
    serverId,
    displayName,
    description,
    tag,
  }),
);

export function getPublicDirectoryEntry(
  serverId: string | number,
): PublicDirectoryEntry | undefined {
  const normalized = String(serverId).trim();
  if (!/^\d+$/.test(normalized)) return undefined;

  const numericId = Number(normalized);
  if (!Number.isSafeInteger(numericId)) return undefined;

  return PUBLIC_DIRECTORY.find((entry) => entry.serverId === numericId);
}

export function getPublicDirectoryTags(entry: PublicDirectoryEntry): string[] {
  return (
    entry.tag
      ?.split(",")
      .map((tag) => tag.trim())
      .filter(Boolean) ?? []
  );
}

export function searchPublicDirectory(
  query: string,
): readonly PublicDirectoryEntry[] {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  if (!normalizedQuery) return PUBLIC_DIRECTORY;

  return PUBLIC_DIRECTORY.filter((entry) =>
    [entry.displayName, entry.description, entry.tag ?? ""].some((field) =>
      field.toLocaleLowerCase().includes(normalizedQuery),
    ),
  );
}

interface DirectoryRequestErrorOptions {
  status?: number;
  timeout?: boolean;
  cause?: unknown;
}

export class DirectoryRequestError extends Error {
  readonly status?: number;
  readonly timeout: boolean;
  readonly cause?: unknown;

  constructor(message: string, options: DirectoryRequestErrorOptions = {}) {
    super(message);
    this.name = "DirectoryRequestError";
    this.status = options.status;
    this.timeout = options.timeout ?? false;
    this.cause = options.cause;
    Object.setPrototypeOf(this, DirectoryRequestError.prototype);
  }
}

export function isRequestAbort(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: unknown }).name === "AbortError"
  );
}

/** 仅公开目录的网络、超时和 5xx 故障允许回退；取消及客户端错误不算故障。 */
export function shouldUsePublicDirectory(error: unknown): boolean {
  if (isRequestAbort(error)) return false;

  if (error instanceof DirectoryRequestError) {
    if (error.timeout) return true;
    if (typeof error.status === "number") {
      return error.status >= 500 && error.status <= 599;
    }
    return error.cause ? shouldUsePublicDirectory(error.cause) : false;
  }

  if (typeof error === "object" && error !== null) {
    const failure = error as {
      name?: unknown;
      status?: unknown;
      statusCode?: unknown;
    };
    if (failure.name === "TimeoutError") return true;

    const status = Number(failure.status ?? failure.statusCode);
    if (Number.isFinite(status) && status >= 500 && status <= 599) {
      return true;
    }
  }

  return error instanceof TypeError;
}

export interface LiveDirectoryRequestOptions extends RequestInit {
  timeoutMs?: number;
}

/** 实时目录请求共用的超时、取消和 HTTP 状态处理，不制造成功响应。 */
export async function fetchLiveDirectoryResource(
  input: RequestInfo | URL,
  options: LiveDirectoryRequestOptions = {},
): Promise<Response> {
  const {
    timeoutMs = 12000,
    signal: parentSignal,
    ...requestInit
  } = options;
  const controller = new AbortController();
  let timedOut = false;

  const forwardAbort = () => controller.abort(parentSignal?.reason);
  if (parentSignal?.aborted) {
    forwardAbort();
  } else {
    parentSignal?.addEventListener("abort", forwardAbort, { once: true });
  }

  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(input, {
      ...requestInit,
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new DirectoryRequestError(
        `目录请求失败（HTTP ${response.status}）`,
        { status: response.status },
      );
    }

    return response;
  } catch (error) {
    if (timedOut) {
      throw new DirectoryRequestError("目录请求超时", {
        timeout: true,
        cause: error,
      });
    }

    if (parentSignal?.aborted && !isRequestAbort(error)) {
      const abortError = new Error("请求已取消");
      abortError.name = "AbortError";
      throw abortError;
    }

    throw error;
  } finally {
    clearTimeout(timeout);
    parentSignal?.removeEventListener("abort", forwardAbort);
  }
}

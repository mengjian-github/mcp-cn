"use client";

import {
  getPublicDirectoryEntry,
  getPublicDirectoryTags,
  PUBLIC_DIRECTORY_DATE,
  PUBLIC_DIRECTORY_LABEL,
  PublicDirectoryEntry,
  searchPublicDirectory,
} from "@/lib/public-directory";
import Link from "next/link";
import { FC } from "react";

interface CommonProps {
  onRetry: () => void;
  retrying?: boolean;
}

type ReadonlyDirectoryProps = CommonProps &
  (
    | {
        view: "list";
        query: string;
        onQueryChange: (query: string) => void;
      }
    | {
        view: "detail";
        serverId: string;
      }
  );

const Tags: FC<{ entry: PublicDirectoryEntry }> = ({ entry }) => {
  const tags = getPublicDirectoryTags(entry);
  if (tags.length === 0) {
    return <p className="text-sm text-gray-500">暂无标签</p>;
  }

  return (
    <ul className="flex min-w-0 flex-wrap gap-2" aria-label="目录标签">
      {tags.map((tag) => (
        <li
          key={tag}
          className="max-w-full rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-800 [overflow-wrap:anywhere]"
        >
          {tag}
        </li>
      ))}
    </ul>
  );
};

const DirectoryHeader: FC<CommonProps & { list: boolean }> = ({
  onRetry,
  retrying = false,
  list,
}) => (
  <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 sm:p-5">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1
          id="readonly-directory-title"
          aria-label={PUBLIC_DIRECTORY_LABEL}
          className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xl font-bold leading-7 text-gray-900 sm:text-2xl"
        >
          <span>只读目录</span>{" "}
          <span className="whitespace-nowrap text-base font-medium tabular-nums text-gray-700">
            · <time dateTime={PUBLIC_DIRECTORY_DATE}>{PUBLIC_DIRECTORY_DATE}</time>
          </span>
        </h1>
        <p role="status" aria-live="polite" className="mt-2 text-sm leading-6 text-gray-700">
          {retrying ? "正在重试实时请求…" : "实时服务暂不可用。"}
          {list ? "可在本机搜索和浏览。" : "仅可浏览，暂不支持安装或调用工具。"}
        </p>
      </div>
      <button
        type="button"
        disabled={retrying}
        onClick={onRetry}
        className="inline-flex min-h-11 w-full shrink-0 items-center justify-center rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-60 sm:w-auto"
      >
        {retrying ? "重试中…" : "重试实时请求"}
      </button>
    </div>
  </div>
);

const ReadonlyList: FC<{
  query: string;
  onQueryChange: (query: string) => void;
}> = ({ query, onQueryChange }) => {
  const entries = searchPublicDirectory(query);

  return (
    <div>
      <div className="mb-6 max-w-2xl">
        <label
          htmlFor="readonly-directory-search"
          className="mb-2 block text-sm font-medium text-gray-800"
        >
          按名称、简介或标签搜索
        </label>
        <input
          id="readonly-directory-search"
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          autoComplete="off"
          placeholder="搜索只读目录"
          className="min-h-12 w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-base text-gray-900 shadow-sm placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
        />
        <p
          role="status"
          aria-live="polite"
          className="mt-3 text-sm text-gray-600"
        >
          {query.trim()
            ? `找到 ${entries.length} 项匹配记录`
            : `共 ${entries.length} 项目录记录`}
        </p>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white px-5 py-10 text-center">
          <h2 className="text-lg font-semibold text-gray-800">
            没有匹配的目录记录
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            请尝试其他名称、简介或标签。
          </p>
          <button
            type="button"
            onClick={() => onQueryChange("")}
            className="mt-5 min-h-11 rounded-lg border border-gray-300 bg-white px-5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            清除搜索
          </button>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {entries.map((entry) => (
            <li key={entry.serverId} className="min-w-0">
              <Link
                href={`/server/${entry.serverId}`}
                aria-label={`查看 ${entry.displayName} 的只读详情`}
                className="flex h-full min-w-0 flex-col rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition-colors hover:border-blue-300 hover:bg-blue-50/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                <span className="mb-2 text-xs font-medium text-gray-500">
                  编号 {entry.serverId}
                </span>
                <h2 className="text-lg font-semibold text-gray-900 [overflow-wrap:anywhere]">
                  {entry.displayName}
                </h2>
                <p className="mb-4 mt-3 flex-1 text-sm leading-6 text-gray-700 [overflow-wrap:anywhere]">
                  {entry.description}
                </p>
                <Tags entry={entry} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const ReadonlyDetail: FC<{ serverId: string }> = ({ serverId }) => {
  const entry = getPublicDirectoryEntry(serverId);

  return (
    <div>
      <Link
        href="/"
        className="mb-6 inline-flex min-h-11 items-center rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        ← 返回目录
      </Link>

      {entry ? (
        <article className="min-w-0 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-8">
          <p className="text-sm font-medium text-gray-500">
            目录编号 {entry.serverId}
          </p>
          <h2 className="mt-2 text-2xl font-bold text-gray-900 [overflow-wrap:anywhere] sm:text-3xl">
            {entry.displayName}
          </h2>
          <section className="mt-8" aria-labelledby="readonly-description-title">
            <h3
              id="readonly-description-title"
              className="text-lg font-semibold text-gray-900"
            >
              简介
            </h3>
            <p className="mt-3 whitespace-pre-wrap text-base leading-7 text-gray-700 [overflow-wrap:anywhere]">
              {entry.description}
            </p>
          </section>
          <section className="mt-8" aria-labelledby="readonly-tags-title">
            <h3
              id="readonly-tags-title"
              className="mb-3 text-lg font-semibold text-gray-900"
            >
              标签
            </h3>
            <Tags entry={entry} />
          </section>
        </article>
      ) : (
        <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
          <h2 className="text-xl font-semibold text-gray-900">
            该编号未收录于只读目录
          </h2>
          <p className="mt-3 text-gray-700 [overflow-wrap:anywhere]">
            编号 {serverId} 没有可展示的目录记录，请返回目录浏览已收录项目。
          </p>
        </div>
      )}
    </div>
  );
};

export const ReadonlyDirectory: FC<ReadonlyDirectoryProps> = (props) => (
  <section
    aria-labelledby="readonly-directory-title"
    aria-busy={props.retrying ?? false}
    className="min-h-[calc(100vh-4rem)] w-full bg-slate-50"
  >
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 sm:py-8">
      <DirectoryHeader
        onRetry={props.onRetry}
        retrying={props.retrying}
        list={props.view === "list"}
      />
      {props.view === "list" ? (
        <ReadonlyList
          query={props.query}
          onQueryChange={props.onQueryChange}
        />
      ) : (
        <ReadonlyDetail serverId={props.serverId} />
      )}
    </div>
  </section>
);

import lessons from "./lessons.json";
import type { ServerInfo } from "@/schema";

type Identity = {
  server_id: number;
  display_name: string;
  qualified_name: string;
  package_url: string | null;
};
export type Reading = {
  term: string;
  label: string;
  summary: string;
  sections: { title: string; paragraphs: string[] }[];
  sources: { href: string; name: string }[];
};
type Directory = {
  home?: Reading;
  playground?: Reading;
  service: Record<string, Reading & Identity>;
};
const corpus: Directory = lessons;

// Static editorial belongs to one route AND one exact source identity.
// Keep this import on the server side. Never send the full directory to a client.
export function lookup(route: string, service?: ServerInfo | null) {
  if (!service || route !== String(service.server_id)) return null;
  const reading = corpus.service[route];
  if (!reading || reading.server_id !== service.server_id ||
      reading.display_name !== service.display_name ||
      reading.qualified_name !== service.qualified_name ||
      reading.package_url !== service.package_url) return null;
  return reading;
}

export function DirectoryReading({ area }: { area: "home" | "playground" }) {
  const article = corpus[area];
  return article ? <FieldGuide reading={article} /> : null;
}

export function FieldGuide({ reading }: { reading: Reading }) {
  return (
    <article id="field-guide" aria-label={reading.label}
      className="mx-auto my-8 w-full min-w-0 max-w-5xl rounded-xl border border-slate-200 bg-white p-5 text-left leading-8 text-slate-700 sm:p-8"
      style={{ scrollMarginTop: 88, overflowWrap: "anywhere" }}>
      <div className="mx-auto max-w-3xl">
        <nav aria-label="本页小节" className="border-b border-slate-200 pb-5">
          <p className="font-medium text-slate-950">{reading.label}</p>
          <ul className="grid gap-x-5 gap-y-1 pt-2 sm:grid-cols-2">
            {reading.sections.map(({title}, n) => (
              <li key={title}>
                <a href={`#guide-${n + 1}`} className="block py-1 text-sm text-blue-700 underline underline-offset-4">
                  {n + 1}. {title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        {reading.sections.map(({title, paragraphs}, n) => (
          <section id={`guide-${n + 1}`} key={title} style={{ scrollMarginTop: 88 }} className="my-8 space-y-3">
            <h2 className="text-xl font-semibold text-slate-950">{title}</h2>
            {paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </section>
        ))}
        <section aria-label="延伸阅读" className="border-t border-slate-200 pt-5">
          <h2 className="text-lg font-semibold text-slate-950">资料与原始出处</h2>
          <ul className="mt-2 list-disc pl-5">
            {reading.sources.map(({name, href}) => (
              <li key={href}><a className="text-blue-700 underline underline-offset-4" href={href} rel="noreferrer noopener">{name}</a></li>
            ))}
          </ul>
        </section>
        <nav aria-label="返回阅读目录" className="mt-6">
          <a href="#field-guide" className="text-sm text-blue-700 underline">回到本页小节</a>
        </nav>
      </div>
    </article>
  );
}

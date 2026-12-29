"use client";

import { useState } from "react";

const cards = [
  { label: "找到一本书", action: "查阅 A17", output: "A17 · 雾港的风 · 东馆二楼 · 在架", lesson: "先比对书号，再读馆藏地。此结果只说明样例中的在架状态。" },
  { label: "没有记录", action: "查阅 B01", output: "匹配 0 条", lesson: "查阅完成，但这份目录中没有 B01。换回 A17 可以核对正常响应。" },
  { label: "缺少书号", action: "空书号", output: "缺少必填项 bookId，未发出查询", lesson: "客户端可以先提示补上书号。没有任何请求结果可供解读。" },
  { label: "限制访问", action: "查阅 R08", output: "当前读者没有权限", lesson: "不能推断书在不在馆。练习到这里就停止，不申请更大范围的权限。" },
];

export function PaperLab() {
  const [index, setIndex] = useState(0);
  const card = cards[index]!;
  return (
    <section aria-label="图书馆离线练习" className="min-w-0 rounded-xl border border-slate-300 bg-white p-5 text-slate-800">
      <h2 className="text-xl font-semibold">图书馆练习卡</h2>
      <p className="my-3">选择一张卡片，看看同一个查书任务可能得到哪些不同结果。</p>
      <div className="mb-4 flex flex-wrap gap-2">
        {cards.map(({label}, i) => (
          <button key={label} type="button" aria-pressed={i === index}
            className={`min-h-11 rounded-lg border px-4 py-2 focus-visible:outline focus-visible:outline-offset-2 ${i === index ? "border-blue-800 bg-blue-800 text-white" : "border-slate-300 text-slate-900"}`}
            onClick={() => setIndex(i)}>{label}</button>
        ))}
      </div>
      <div aria-live="polite" aria-atomic="true" className="rounded-lg bg-slate-50 p-4">
        <p>本次输入　{card.action}</p>
        <p className="my-2 font-medium">模拟结果　{card.output}</p>
        <p>{card.lesson}</p>
      </div>
      <noscript>当前可阅读第一张卡片。其余三种情况也写在下方指南中。</noscript>
    </section>
  );
}

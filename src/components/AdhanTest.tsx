"use client";

import { useState } from "react";

type Alarm = { test: () => void; stop: () => void };
const alarm = () => (window as unknown as { NoorAdhan?: Alarm }).NoorAdhan;

export function AdhanTest() {
  const [msg, setMsg] = useState("");
  return (
    <div className="glass mt-4 space-y-2 p-4">
      <button
        className="btn btn-gold w-full"
        onClick={() => {
          const a = alarm();
          a?.test();
          setMsg(a ? "أغلق التطبيق الآن، سيؤذّن بعد دقيقة." : "هذا الزر يعمل داخل تطبيق أندرويد فقط.");
        }}
      >
        تجربة منبّه الأذان بعد دقيقة
      </button>
      <button className="btn w-full" onClick={() => alarm()?.stop()}>
        إيقاف الأذان
      </button>
      <p className="text-sm text-cream/60">{msg}</p>
    </div>
  );
}

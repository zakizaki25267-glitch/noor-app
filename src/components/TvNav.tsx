"use client";

import { useEffect } from "react";

/** TV remote: arrow keys move the focus to the nearest control in that direction. */
export function TvNav() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const dir = ({ ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] } as const)[e.key as "ArrowUp"];
      if (!dir) return;
      const [dx, dy] = dir;
      const cur = document.activeElement as HTMLElement | null;
      // let text fields and sliders keep left/right
      if (dx && cur?.tagName === "INPUT") return;
      const root: ParentNode = document.querySelector(".intro, div.fixed.inset-0") ?? document;
      const all = Array.from(root.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input, select, [tabindex='0']")).filter(
        (el) => el !== cur && el.getClientRects().length > 0,
      );
      let best: HTMLElement | undefined;
      if (!cur || cur === document.body) {
        best = all[0];
      } else {
        const a = cur.getBoundingClientRect();
        let score = Infinity;
        for (const el of all) {
          const b = el.getBoundingClientRect();
          const x = b.left + b.width / 2 - (a.left + a.width / 2);
          const y = b.top + b.height / 2 - (a.top + a.height / 2);
          const ahead = x * dx + y * dy;
          if (ahead <= 4) continue;
          const side = Math.abs(dx ? y : x);
          const s = ahead + side * 2;
          if (s < score) {
            score = s;
            best = el;
          }
        }
      }
      if (!best) return;
      e.preventDefault();
      best.focus();
      best.scrollIntoView({ block: "center", inline: "nearest" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return null;
}

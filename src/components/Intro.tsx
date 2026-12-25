"use client";

import { useCallback, useEffect, useState } from "react";

/** Islamic intro, shown once per session. OK / Enter skips it (TV remotes). */
export function Intro() {
  const [show, setShow] = useState(true);
  const [leaving, setLeaving] = useState(false);

  const close = useCallback(() => {
    setLeaving(true);
    try {
      sessionStorage.setItem("nur.intro", "1");
    } catch {
      /* ignore */
    }
    setTimeout(() => setShow(false), 700);
  }, []);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem("nur.intro") === "1";
    } catch {
      /* ignore */
    }
    if (seen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShow(false);
      return;
    }
    const t = setTimeout(close, 6000);
    return () => clearTimeout(t);
  }, [close]);

  if (!show) return null;
  return (
    <div className={`intro ${leaving ? "intro-out" : ""}`} role="dialog" aria-modal="true" aria-label="مقدمة نُور">
      <svg className="intro-star" viewBox="0 0 100 100" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth="1.2">
          <rect x="20" y="20" width="60" height="60" />
          <rect x="20" y="20" width="60" height="60" transform="rotate(45 50 50)" />
          <circle cx="50" cy="50" r="22" />
        </g>
        <path fill="currentColor" d="M56 36a15 15 0 1 0 0 28 17 17 0 1 1 0-28z" />
      </svg>
      <p className="arabic-serif intro-1">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
      <h1 className="arabic-serif intro-2">نُور</h1>
      <p className="intro-3">القرآن الكريم · الأذان · الأذكار</p>
      <button className="btn btn-gold intro-3" onClick={close} autoFocus>
        ادخل
      </button>
    </div>
  );
}

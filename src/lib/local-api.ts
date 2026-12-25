// The APK has no server: /api/* requests run inside the app.
import { GET as prayer } from "./api/prayer/route";
import { GET as reciters } from "./api/reciters/route";
import { GET as surah } from "./api/surah/[n]/route";
import { GET as search } from "./api/geo/search/route";
import { GET as reverse } from "./api/geo/reverse/route";

if (typeof window !== "undefined") {
  const real = window.fetch.bind(window);
  window.fetch = (input, init) => {
    if (typeof input !== "string" || !input.startsWith("/api/")) return real(input, init);
    const url = new URL(input, window.location.origin);
    const req = { nextUrl: url } as never;
    const p = url.pathname;
    if (p === "/api/prayer") return prayer(req);
    if (p === "/api/reciters") return reciters();
    if (p.startsWith("/api/surah/")) return surah(req, { params: Promise.resolve({ n: p.split("/")[3] }) });
    if (p === "/api/geo/search") return search(req);
    if (p === "/api/geo/reverse") return reverse(req);
    return real(input, init);
  };
}

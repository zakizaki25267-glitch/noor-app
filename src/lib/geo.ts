type Pos = { coords: { latitude: number; longitude: number } };
type Plugin = {
  requestPermissions: () => Promise<unknown>;
  getCurrentPosition: (o: PositionOptions) => Promise<Pos>;
};

/** GPS position: native plugin first, then the WebView/browser API. */
export async function getPosition(): Promise<Pos> {
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean; Plugins?: { Geolocation?: Plugin } } }).Capacitor;
  const plugin = cap?.isNativePlatform?.() ? cap.Plugins?.Geolocation : undefined;
  const web = () =>
    new Promise<Pos>((res, rej) =>
      navigator.geolocation.getCurrentPosition(res, rej, { enableHighAccuracy: false, timeout: 30000, maximumAge: 600000 }),
    );
  if (!plugin) return web();
  try {
    await plugin.requestPermissions();
    return await plugin.getCurrentPosition({ enableHighAccuracy: true, timeout: 20000, maximumAge: 600000 });
  } catch {
    return web();
  }
}

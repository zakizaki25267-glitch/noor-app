type Item = { at: number; adhan: boolean; title: string; body: string };
type LN = {
  requestPermissions: () => Promise<{ display: string }>;
  createChannel: (c: Record<string, unknown>) => Promise<void>;
  getPending: () => Promise<{ notifications: { id: number }[] }>;
  cancel: (o: { notifications: { id: number }[] }) => Promise<void>;
  schedule: (o: { notifications: Record<string, unknown>[] }) => Promise<unknown>;
};

let queue: Promise<void> = Promise.resolve();

export function scheduleNative(items: Item[]) {
  queue = queue.then(() => run(items)).catch(() => {});
  return queue;
}

async function run(items: Item[]) {
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean; Plugins?: { LocalNotifications?: LN } } }).Capacitor;
  const ln = cap?.isNativePlatform?.() ? cap.Plugins?.LocalNotifications : undefined;
  if (!ln) return;
  const granted = (await ln.requestPermissions()).display === "granted";
  localStorage.setItem("nur.native", granted ? "1" : "0");
  if (!granted) return;
  // A channel's sound cannot change later, so the id depends on whether an adhan file exists.
  const hasAdhan = await fetch("/audio/adhan1.mp3")
    .then((r) => r.ok)
    .catch(() => false);
  const adhanChannel = hasAdhan ? "adhan-voice" : "adhan";
  await ln.createChannel({ id: adhanChannel, name: "الأذان", importance: 5, vibration: true, ...(hasAdhan ? { sound: "adhan.mp3" } : {}) });
  await ln.createChannel({ id: "alerts", name: "التنبيهات", importance: 4, vibration: true });
  const old = await ln.getPending();
  if (old.notifications.length) await ln.cancel({ notifications: old.notifications.map((n) => ({ id: n.id })) });
  if (!items.length) return;
  await ln.schedule({
    notifications: items.slice(0, 100).map((n, i) => ({
      id: i + 1,
      title: n.title,
      body: n.body,
      channelId: n.adhan ? adhanChannel : "alerts",
      schedule: { at: new Date(n.at), allowWhileIdle: true },
    })),
  });
}

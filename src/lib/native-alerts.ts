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

type Alarm = { schedule: (times: string) => void };

async function run(items: Item[]) {
  const w = window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean; Plugins?: { LocalNotifications?: LN } };
    NoorAdhan?: Alarm;
  };
  const cap = w.Capacitor;
  if (!cap?.isNativePlatform?.()) return;
  // The adhan itself is an Android alarm: it needs no notification permission.
  if (w.NoorAdhan) {
    w.NoorAdhan.schedule(items.filter((i) => i.adhan).map((i) => Math.round(i.at)).join(","));
    localStorage.setItem("nur.native", "1");
  }
  const ln = cap.Plugins?.LocalNotifications;
  if (!ln || (await ln.requestPermissions()).display !== "granted") return;
  const rest = w.NoorAdhan ? items.filter((i) => !i.adhan) : items;
  await ln.createChannel({ id: "alerts", name: "التنبيهات", importance: 4, vibration: true });
  const old = await ln.getPending();
  if (old.notifications.length) await ln.cancel({ notifications: old.notifications.map((n) => ({ id: n.id })) });
  if (!rest.length) return;
  await ln.schedule({
    notifications: rest.slice(0, 100).map((n, i) => ({
      id: i + 1,
      title: n.title,
      body: n.body,
      channelId: "alerts",
      schedule: { at: new Date(n.at), allowWhileIdle: true },
    })),
  });
}

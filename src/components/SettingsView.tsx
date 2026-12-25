"use client";

import { useState, type ReactNode } from "react";
import { BellRing, MapPin, Play, Smartphone, Tv, Volume2 } from "lucide-react";
import { METHODS, NOTIFY_KEYS, PRAYER_NAME, type NotifyKey } from "@/lib/constants";
import { toArabicDigits } from "@/lib/time";
import { useSettings, type AdhanSound } from "./SettingsProvider";
import { usePrayer } from "./PrayerProvider";
import { LocationPicker } from "./LocationPicker";
import { InstallButton } from "./InstallButton";

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-8 w-14 shrink-0 rounded-full transition ${on ? "bg-gold" : "bg-white/15"}`}
    >
      <span
        className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? "end-1" : "end-7"}`}
        style={{ background: on ? "#1a1204" : "#fff" }}
      />
    </button>
  );
}

function Row({ title, desc, children }: { title: string; desc?: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="font-bold">{title}</p>
        {desc && <p className="text-xs leading-5 text-cream/55">{desc}</p>}
      </div>
      {children}
    </div>
  );
}

function Section({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <section className="glass p-5">
      <h2 className="mb-1 flex items-center gap-2 text-lg font-extrabold text-gold-soft">
        {icon} {title}
      </h2>
      <div className="divide-y divide-white/5">{children}</div>
    </section>
  );
}

export function SettingsView() {
  const { settings, update } = useSettings();
  const { notifPermission, requestNotifications, test, stopAdhan, adhanPlaying } = usePrayer();
  const [picker, setPicker] = useState(false);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="arabic-serif text-3xl font-bold text-gold-soft">الإعدادات</h1>
        <p className="text-sm text-cream/60">المنطقة، طريقة الحساب، وتنبيهات الأذان</p>
      </header>

      <Section title="المنطقة وطريقة الحساب" icon={<MapPin size={20} />}>
        <Row title="منطقة السكن" desc={`${settings.location.lat.toFixed(2)}° , ${settings.location.lon.toFixed(2)}°`}>
          <button className="btn btn-gold !py-2" onClick={() => setPicker(true)}>
            {settings.location.name}
          </button>
        </Row>
        <Row title="طريقة حساب المواقيت">
          <select className="input !w-56 !py-2" value={settings.method} onChange={(e) => update({ method: Number(e.target.value) })}>
            {METHODS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </Row>
        <Row title="وقت العصر" desc="المذهب الحنفي يؤخّر العصر قليلاً">
          <select className="input !w-56 !py-2" value={settings.school} onChange={(e) => update({ school: Number(e.target.value) === 1 ? 1 : 0 })}>
            <option value={0}>الجمهور (المالكي/الشافعي/الحنبلي)</option>
            <option value={1}>الحنفي</option>
          </select>
        </Row>
      </Section>

      <Section title="تنبيهات الأذان" icon={<BellRing size={20} />}>
        <Row
          title="إشعارات الجهاز"
          desc={
            notifPermission === "granted"
              ? "الإشعارات مفعّلة ✅"
              : notifPermission === "denied"
                ? "الإشعارات محظورة – فعّلها من إعدادات المتصفح/التطبيق"
                : notifPermission === "unsupported"
                  ? "المتصفح لا يدعم الإشعارات"
                  : "اسمح بالإشعارات ليصلك التنبيه"
          }
        >
          {notifPermission === "default" && (
            <button className="btn btn-gold !py-2" onClick={requestNotifications}>
              تفعيل
            </button>
          )}
        </Row>
        <Row title="التذكير قبل الأذان" desc="نغمة هادئة + إشعار قبل دخول الوقت">
          <Toggle on={settings.reminderOn} onChange={(v) => update({ reminderOn: v })} label="التذكير قبل الأذان" />
        </Row>
        <Row title="مدة التذكير">
          <select
            className="input !w-40 !py-2"
            value={settings.reminderMin}
            disabled={!settings.reminderOn}
            onChange={(e) => update({ reminderMin: Number(e.target.value) })}
          >
            {[1, 2, 3, 5, 10, 15, 20, 30].map((m) => (
              <option key={m} value={m}>
                قبل {toArabicDigits(m)} دقيقة
              </option>
            ))}
          </select>
        </Row>
        <Row title="تشغيل الأذان عند دخول الوقت">
          <Toggle on={settings.adhanOn} onChange={(v) => update({ adhanOn: v })} label="تشغيل الأذان" />
        </Row>
        <Row title="صوت الأذان">
          <select
            className="input !w-40 !py-2"
            value={settings.adhanSound}
            onChange={(e) => update({ adhanSound: e.target.value as AdhanSound })}
          >
            <option value="adhan1">أذان ١</option>
            <option value="adhan2">أذان ٢</option>
            <option value="chime">نغمة فقط</option>
            <option value="silent">صامت (إشعار فقط)</option>
          </select>
        </Row>
        <div className="flex flex-wrap gap-2 py-3">
          <button className="btn !py-2 text-sm" onClick={() => test("reminder")}>
            <Play size={15} /> تجربة التذكير
          </button>
          <button className="btn !py-2 text-sm" onClick={() => test("adhan")}>
            <Volume2 size={15} /> تجربة الأذان
          </button>
          {adhanPlaying && (
            <button className="btn btn-gold !py-2 text-sm" onClick={stopAdhan}>
              إيقاف
            </button>
          )}
        </div>
        <div className="py-3">
          <p className="mb-2 font-bold">الصلوات التي تُنبَّه لها</p>
          <div className="flex flex-wrap gap-2">
            {NOTIFY_KEYS.map((k) => {
              const on = settings.prayerOn[k as NotifyKey];
              return (
                <button
                  key={k}
                  className={`btn !py-1.5 text-sm ${on ? "btn-gold" : ""}`}
                  onClick={() => update({ prayerOn: { ...settings.prayerOn, [k]: !on } })}
                >
                  {PRAYER_NAME[k]}
                </button>
              );
            })}
          </div>
        </div>
      </Section>

      <Section title="تذكير الأذكار" icon={<BellRing size={20} />}>
        <Row title="أذكار الصباح" desc="بعد الفجر بمدة تختارها">
          <Toggle on={settings.azkarMorningOn} onChange={(v) => update({ azkarMorningOn: v })} label="أذكار الصباح" />
        </Row>
        <Row title="أذكار المساء" desc="بعد العصر بمدة تختارها">
          <Toggle on={settings.azkarEveningOn} onChange={(v) => update({ azkarEveningOn: v })} label="أذكار المساء" />
        </Row>
        <Row title="وقت التذكير بعد الصلاة">
          <select className="input !w-40 !py-2" value={settings.azkarOffsetMin} onChange={(e) => update({ azkarOffsetMin: Number(e.target.value) })}>
            {[0, 10, 20, 30, 45, 60].map((m) => (
              <option key={m} value={m}>
                {m === 0 ? "عند الأذان" : `بعد ${toArabicDigits(m)} دقيقة`}
              </option>
            ))}
          </select>
        </Row>
      </Section>

      <Section title="التثبيت والتلفاز" icon={<Smartphone size={20} />}>
        <Row title="إبقاء الشاشة مضاءة" desc="مفيد لشاشة التلفاز أو الهاتف المثبّت على الحامل حتى لا يتوقف التنبيه">
          <Toggle on={settings.keepAwake} onChange={(v) => update({ keepAwake: v })} label="إبقاء الشاشة مضاءة" />
        </Row>
        <div className="space-y-3 py-3 text-sm leading-7 text-cream/75">
          <InstallButton />
          <p className="flex gap-2">
            <Smartphone size={18} className="mt-1 shrink-0 text-gold" />
            <span>
              <b>الهاتف:</b> من متصفح Chrome اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».
            </span>
          </p>
          <p className="flex gap-2">
            <Tv size={18} className="mt-1 shrink-0 text-gold" />
            <span>
              <b>تلفاز أندرويد:</b> افتح عنوان التطبيق في متصفح التلفاز (مثل Puffin TV / TV Bro) وتنقّل بأزرار الريموت، وأبقِ التطبيق مفتوحاً ليعمل الأذان والتنبيه.
            </span>
          </p>
          <p className="rounded-xl bg-black/25 p-3 text-xs text-cream/60">
            ملاحظة: تطبيقات الويب لا تستطيع تشغيل صوت الأذان والتطبيق مغلق تماماً. للحصول على أفضل نتيجة ثبّت التطبيق وأبقه مفتوحاً (أو في الخلفية) واسمح بالإشعارات.
          </p>
        </div>
      </Section>

      <LocationPicker open={picker} onClose={() => setPicker(false)} />
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SectionTitle } from "@/components/layout/Screen";
import { Switch } from "@/components/ui/Input";
import { GlassIcon, type IconName, type Tone } from "@/components/ui/Icon";
import { showError } from "@/components/ui/AlertHost";
import { callNotifications, currentSubscription, pushSupport, turnOffPush, turnOnPush, type PushSupport } from "@/lib/pushClient";

type Settings = {
  notifyEmail: boolean;
  notifyCompleted: boolean;
  notifyNewTasks: boolean;
  notifyChanges: boolean;
};

const TOPICS: { key: keyof Settings; label: string; icon: IconName; tone: Tone }[] = [
  { key: "notifyCompleted", label: "A classmate finishes a task", icon: "check", tone: "brand" },
  { key: "notifyNewTasks", label: "A new task is added", icon: "plus", tone: "blue" },
  { key: "notifyChanges", label: "A task is changed or deleted", icon: "pencil", tone: "orange" },
];

const PUSH_HINT: Record<PushSupport, string | null> = {
  ok: null,
  "needs-install": "On iPhone: tap Share, then Add to Home Screen, and open CampusOS from there.",
  unsupported: "This browser doesn't support pop-ups.",
  blocked: "Blocked. Allow notifications for this site in your browser settings.",
};

function Row({ icon, tone, label, hint, ...input }: {
  icon: IconName;
  tone: Tone;
  label: string;
  hint?: string | null;
  checked: boolean;
  disabled?: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-3.5 px-4 py-3">
      <GlassIcon name={icon} tone={tone} />
      <span className="min-w-0 flex-1">
        <span className="block text-[16px]">{label}</span>
        {hint && <span className="mt-0.5 block text-[13px] leading-snug text-muted">{hint}</span>}
      </span>
      <span className={input.disabled ? "opacity-45" : undefined}>
        <Switch checked={input.checked} disabled={input.disabled} onChange={(e) => input.onChange(e.target.checked)} />
      </span>
    </label>
  );
}

export function NotificationSettings({
  initial,
  devices,
  publicKey,
  realEmail,
}: {
  initial: Settings;
  /** Addresses of this person's devices that have pop-ups on. */
  devices: string[];
  publicKey: string | null;
  realEmail: boolean;
}) {
  const [settings, setSettings] = useState(initial);
  const [support, setSupport] = useState<PushSupport>("ok");
  const [push, setPush] = useState(false);
  const [busy, setBusy] = useState(true);
  const router = useRouter();

  useEffect(() => {
    setSupport(pushSupport());
    currentSubscription()
      .then((s) => setPush(Boolean(s && Notification.permission === "granted" && devices.includes(s.endpoint))))
      .catch(() => {})
      .finally(() => setBusy(false));
    // Only on open; afterwards the switch itself knows its state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const change = async (key: keyof Settings, on: boolean) => {
    setSettings((s) => ({ ...s, [key]: on })); // move the switch at once
    try {
      await callNotifications("PATCH", { [key]: on });
      router.refresh();
    } catch (err) {
      setSettings((s) => ({ ...s, [key]: !on }));
      showError((err as Error).message);
    }
  };

  const changePush = async (on: boolean) => {
    if (!publicKey) return;
    setBusy(true);
    setPush(on);
    try {
      if (on) setPush((await turnOnPush(publicKey)) !== null);
      else await turnOffPush();
      router.refresh();
    } catch (err) {
      setPush(!on);
      showError(on ? "Couldn't turn on pop-ups on this device. Check your connection and try again." : (err as Error).message);
    } finally {
      setSupport(pushSupport());
      setBusy(false);
    }
  };

  return (
    <section className="space-y-3">
      <div>
        <SectionTitle>Notifications</SectionTitle>
        <div className="glass rows overflow-hidden">
          {publicKey && (
            <Row
              icon="bell"
              tone="red"
              label="Pop-ups on this device"
              hint={PUSH_HINT[support] ?? "Turn this on for each phone or laptop you use."}
              checked={push}
              disabled={busy || support !== "ok"}
              onChange={changePush}
            />
          )}
          <Row
            icon="mail"
            tone="teal"
            label="Email"
            hint={realEmail ? null : "Add your real email below to get these."}
            checked={settings.notifyEmail && realEmail}
            disabled={!realEmail}
            onChange={(on) => change("notifyEmail", on)}
          />
        </div>
      </div>
      <div>
        <p className="mb-2 px-1 text-[14px] text-muted">Tell me when</p>
        <div className="glass rows overflow-hidden">
          {TOPICS.map((t) => (
            <Row
              key={t.key}
              icon={t.icon}
              tone={t.tone}
              label={t.label}
              checked={settings[t.key]}
              onChange={(on) => change(t.key, on)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

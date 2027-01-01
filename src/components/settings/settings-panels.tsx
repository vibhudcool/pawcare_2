"use client";

import { Bell, Check, Download, Loader2, Lock, Smartphone, SunMoon, Trash2, Unplug } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { requestDataExport } from "@/app/actions/account";
import { disconnectPartner, saveRoomSettings } from "@/app/actions/couple";
import { deletePushSubscription, savePushSubscription } from "@/app/actions/notifications";
import { requestAccountDeletion, saveNotificationPreferences, savePrivacy } from "@/app/actions/profile";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { TIMEZONES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { NotificationPreference, PrivacySettings } from "@/types";

function Panel({
  title,
  description,
  icon: Icon,
  children,
  tone,
}: {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  tone?: "danger";
}) {
  return (
    <section className={cn("surface-card p-5", tone === "danger" && "border-red-200/70 dark:border-red-400/20")}>
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-xl bg-[var(--elevated)] text-deeprose dark:text-rose-200",
            tone === "danger" && "bg-red-50 text-red-600 dark:bg-red-400/10 dark:text-red-300",
          )}
        >
          <Icon className="size-4" />
        </span>
        <div className="min-w-0">
          <h2 className="display text-base font-semibold text-ink">{title}</h2>
          <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{description}</p>
        </div>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function AppearancePanel() {
  return (
    <Panel title="Appearance" description="Warm light by day, deep plum at night. Your choice is remembered on this device." icon={SunMoon}>
      <div className="flex items-center justify-between">
        <span className="text-[13px] text-ink">Theme</span>
        <ThemeToggle />
      </div>
    </Panel>
  );
}

export function PrivacyPanel({ privacy }: { privacy: PrivacySettings }) {
  const router = useRouter();
  const [values, setValues] = useState(privacy);
  const [pending, startTransition] = useTransition();

  const fields: Array<{ key: keyof PrivacySettings; label: string; hint: string }> = [
    { key: "showBirthday", label: "Show my birthday", hint: "Countdowns and calendar reminders for your partner." },
    { key: "showRelationshipStart", label: "Show our start date", hint: "Days-together counter on your shared dashboard." },
    { key: "showStreaks", label: "Show my streaks", hint: "Whether your partner sees your writing streak." },
    { key: "showMoodHistory", label: "Share mood history", hint: "Individual mood entries marked private always stay private." },
    { key: "showAchievements", label: "Show achievements", hint: "Badges you have unlocked." },
  ];

  return (
    <Panel title="Field-level privacy" description="Decide what your partner can see. Your diary pages and letters are governed separately by their own visibility setting." icon={Lock}>
      <div className="space-y-3">
        {fields.map((field) => (
          <label key={field.key} className="flex items-start justify-between gap-3">
            <span>
              <span className="block text-[13px] text-ink">{field.label}</span>
              <span className="block text-[11px] text-muted">{field.hint}</span>
            </span>
            <Switch
              checked={values[field.key]}
              onCheckedChange={(checked) => setValues((current) => ({ ...current, [field.key]: checked }))}
            />
          </label>
        ))}
      </div>
      <Button
        className="mt-4"
        size="sm"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await savePrivacy(values);
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            toast.success("Privacy updated");
            router.refresh();
          })
        }
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Save privacy
      </Button>
    </Panel>
  );
}

export function NotificationPanel({ preferences }: { preferences: NotificationPreference }) {
  const router = useRouter();
  const [values, setValues] = useState({
    emailEnabled: preferences.emailEnabled,
    emailDiary: preferences.emailDiary,
    emailLetters: preferences.emailLetters,
    emailReminders: preferences.emailReminders,
    emailAchievements: preferences.emailAchievements,
    pushEnabled: preferences.pushEnabled,
    inAppEnabled: preferences.inAppEnabled,
  });
  const [pending, startTransition] = useTransition();

  const rows: Array<{ key: keyof typeof values; label: string }> = [
    { key: "inAppEnabled", label: "In-app notifications" },
    { key: "emailEnabled", label: "Email notifications" },
    { key: "emailDiary", label: "Partner writes in a shared diary" },
    { key: "emailLetters", label: "A letter unlocks" },
    { key: "emailReminders", label: "Daily writing reminders" },
    { key: "emailAchievements", label: "Achievements unlocked" },
    { key: "pushEnabled", label: "Push notifications (this device)" },
  ];

  return (
    <Panel
      title="Notifications"
      description="Email and push previews never contain private content — only a neutral nudge like “something new in your diary”."
      icon={Bell}
    >
      <div className="space-y-3">
        {rows.map((row) => (
          <label key={row.key} className="flex items-center justify-between gap-3 text-[13px] text-ink">
            {row.label}
            <Switch checked={values[row.key]} onCheckedChange={(checked) => setValues((current) => ({ ...current, [row.key]: checked }))} />
          </label>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          size="sm"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await saveNotificationPreferences(values);
              if (!result.ok) {
                toast.error(result.error);
                return;
              }
              toast.success("Preferences saved");
              router.refresh();
            })
          }
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Save preferences
        </Button>
        <PushButton />
      </div>
    </Panel>
  );
}

function PushButton() {
  const [pending, startTransition] = useTransition();
  const [subscribed, setSubscribed] = useState(false);
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  const urlBase64ToUint8Array = (base64: string) => {
    const padding = "=".repeat((4 - (base64.length % 4)) % 4);
    const raw = window.atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from([...raw].map((char) => char.charCodeAt(0)));
  };

  return (
    <Button
      size="sm"
      variant="secondary"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          if (!publicKey) {
            toast.error("Push is not configured on this deployment yet.");
            return;
          }
          if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
            toast.error("This browser does not support push notifications.");
            return;
          }
          try {
            const permission = await Notification.requestPermission();
            if (permission !== "granted") {
              toast.error("Permission was declined.");
              return;
            }
            const registration = await navigator.serviceWorker.ready;
            const existing = await registration.pushManager.getSubscription();
            if (existing) {
              const result = await deletePushSubscription(existing.endpoint);
              if (!result.ok) {
                toast.error(result.error);
                return;
              }
              await existing.unsubscribe();
              setSubscribed(false);
              toast.success("Push disabled on this device");
              return;
            }
            const subscription = await registration.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: urlBase64ToUint8Array(publicKey),
            });
            const json = subscription.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
            const result = await savePushSubscription(json);
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            setSubscribed(true);
            toast.success("Push enabled on this device");
          } catch {
            toast.error("Push could not be enabled on this device.");
          }
        })
      }
    >
      {pending ? <Loader2 className="size-4 animate-spin" /> : <Smartphone className="size-4" />}
      {subscribed ? "Disable push here" : "Enable push on this device"}
    </Button>
  );
}

export function RelationshipPanel({
  timezone,
  relationshipStartDate,
  anniversaryDate,
  partnerName,
}: {
  timezone: string;
  relationshipStartDate: string;
  anniversaryDate: string;
  partnerName: string;
}) {
  const router = useRouter();
  const [zone, setZone] = useState(timezone);
  const [start, setStart] = useState(relationshipStartDate);
  const [anniversary, setAnniversary] = useState(anniversaryDate);
  const [pending, startTransition] = useTransition();

  return (
    <Panel
      title="Your shared room"
      description={`Timezone drives streaks and day boundaries for both of you. Connected with ${partnerName}.`}
      icon={Check}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Couple timezone</Label>
          <Select value={zone} onValueChange={setZone}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {TIMEZONES.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="rs-start">Together since</Label>
          <Input id="rs-start" type="date" value={start} onChange={(event) => setStart(event.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="rs-anniversary">Anniversary</Label>
          <Input id="rs-anniversary" type="date" value={anniversary} onChange={(event) => setAnniversary(event.target.value)} />
        </div>
      </div>
      <Button
        className="mt-4"
        size="sm"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await saveRoomSettings({
              timezone: zone,
              relationshipStartDate: start || null,
              anniversaryDate: anniversary || null,
              relationshipNickname: null,
            });
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            toast.success("Relationship settings saved");
            router.refresh();
          })
        }
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Save room settings
      </Button>
    </Panel>
  );
}

export function DataPanel() {
  const [pending, startTransition] = useTransition();
  const [summary, setSummary] = useState<string | null>(null);

  return (
    <Panel title="Your data" description="Download everything you have written, kept, and recorded — only your own content." icon={Download}>
      <Button
        size="sm"
        variant="secondary"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await requestDataExport();
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            setSummary(
              `${result.data?.counts.diaryEntries ?? 0} entries · ${result.data?.counts.memories ?? 0} memories · ${result.data?.counts.lettersWritten ?? 0} letters`,
            );
            toast.success("Export ready — downloading now");
            window.location.href = "/api/account/export";
          })
        }
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />} Export my data
      </Button>
      {summary && <p className="mt-2 text-[11.5px] text-muted">Included: {summary}</p>}
    </Panel>
  );
}

export function DangerPanel() {
  const router = useRouter();
  const [disconnectText, setDisconnectText] = useState("");
  const [deleteText, setDeleteText] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <Panel
      tone="danger"
      title="Careful things"
      description="Disconnecting revokes access for both of you immediately. Your own entries stay yours; memories in the shared room are never transferred to the other person."
      icon={Unplug}
    >
      <div className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="disconnect">Disconnect from your partner</Label>
          <p className="text-[11.5px] text-muted">Type DISCONNECT to confirm. Export your data first if you want a copy.</p>
          <div className="flex flex-wrap gap-2">
            <Input
              id="disconnect"
              value={disconnectText}
              onChange={(event) => setDisconnectText(event.target.value)}
              placeholder="DISCONNECT"
              className="max-w-[12rem]"
            />
            <Button
              variant="secondary"
              size="sm"
              disabled={pending || disconnectText !== "DISCONNECT"}
              onClick={() =>
                startTransition(async () => {
                  const result = await disconnectPartner({ confirmation: "DISCONNECT" });
                  if (!result.ok) {
                    toast.error(result.error);
                    return;
                  }
                  toast.success("You are disconnected. Access is revoked on both sides.");
                  router.push("/connect-partner");
                  router.refresh();
                })
              }
            >
              {pending ? <Loader2 className="size-4 animate-spin" /> : <Unplug className="size-4" />} Disconnect
            </Button>
          </div>
        </div>

        <div className="space-y-2 border-t border-[var(--line)] pt-4">
          <Label htmlFor="delete">Delete my account</Label>
          <p className="text-[11.5px] text-muted">
            Opens a deletion request reviewed by the team within 30 days. Type DELETE to ask for it.
          </p>
          <div className="flex flex-wrap gap-2">
            <Input
              id="delete"
              value={deleteText}
              onChange={(event) => setDeleteText(event.target.value)}
              placeholder="DELETE"
              className="max-w-[12rem]"
            />
            <Button
              variant="destructive"
              size="sm"
              disabled={pending || deleteText !== "DELETE"}
              onClick={() =>
                startTransition(async () => {
                  const result = await requestAccountDeletion({ confirmation: "DELETE", reason: null });
                  if (!result.ok) {
                    toast.error(result.error);
                    return;
                  }
                  toast.success("Deletion request received");
                  setDeleteText("");
                  router.refresh();
                })
              }
            >
              {pending ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />} Request deletion
            </Button>
          </div>
        </div>
      </div>
    </Panel>
  );
}

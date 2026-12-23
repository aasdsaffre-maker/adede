import { StatusDot, type StatusTone } from "@/components/jarvis/StatusDot";
import { useSystemStatus } from "@/hooks/use-system-status";
import { useI18n } from "@/i18n/I18nProvider";

export function SystemStatusList({ showNote = true }: { showNote?: boolean }) {
  const { t, locale } = useI18n();
  const status = useSystemStatus();

  const networkTone: StatusTone =
    status.network === "online" ? "ok" : status.network === "offline" ? "down" : "pending";
  const networkText =
    status.network === "online"
      ? t.status.online
      : status.network === "offline"
        ? t.status.offline
        : t.status.checking;

  const storageText =
    status.storageMode === "supabase"
      ? t.status.storageSignedIn
      : locale === "ar"
        ? "محفوظ على الجهاز"
        : "Saved locally";

  const aiTone: StatusTone =
    status.aiConfigured === true ? "ok" : status.aiConfigured === false ? "off" : "pending";
  const aiText =
    status.aiConfigured === true
      ? locale === "ar"
        ? "متصل"
        : "Connected"
      : status.aiConfigured === false
        ? locale === "ar"
          ? "بحاجة إلى مفتاح"
          : "Key required"
        : t.status.checking;

  const rows: { label: string; value: string; tone: StatusTone }[] = [
    { label: t.status.interface, value: t.status.running, tone: "ok" },
    { label: t.status.network, value: networkText, tone: networkTone },
    {
      label: t.status.storage,
      value: storageText,
      tone: status.storageMode === "supabase" ? "ok" : "pending",
    },
    { label: t.status.ai, value: aiText, tone: aiTone },
    {
      label: t.status.microphone,
      value: status.microphoneActive ? t.eye.listening : t.status.inactive,
      tone: status.microphoneActive ? "ok" : "off",
    },
  ];

  return (
    <div>
      <ul className="flex flex-col divide-y divide-border">
        {rows.map((row) => (
          <li
            key={row.label}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2 text-sm"
          >
            <span className="truncate text-muted-foreground">{row.label}</span>
            <span className="flex items-center gap-2 text-foreground">
              <StatusDot tone={row.tone} />
              {row.value}
            </span>
          </li>
        ))}
      </ul>
      {showNote ? (
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{t.status.note}</p>
      ) : null}
    </div>
  );
}

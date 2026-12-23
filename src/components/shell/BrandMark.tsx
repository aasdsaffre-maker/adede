import { AiEye } from "@/components/jarvis/AiEye";
import { useI18n } from "@/i18n/I18nProvider";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n();
  return (
    <div className="flex min-w-0 items-center gap-3">
      <AiEye className={compact ? "size-9 shrink-0" : "size-11 shrink-0"} />
      <div className="min-w-0">
        <p dir="ltr" className="latin-track text-glow truncate font-display text-sm font-bold text-foreground">
          {t.brand.name}
        </p>
        <p className="hud-label truncate text-primary">{t.brand.subtitle}</p>
      </div>
    </div>
  );
}

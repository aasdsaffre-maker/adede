import { Check, Languages } from "lucide-react";

import { HoloPanel } from "@/components/jarvis/HoloPanel";
import type { Locale } from "@/i18n/config";
import { useI18n } from "@/i18n/I18nProvider";
import { cn } from "@/lib/utils";

export function LanguageSettings() {
  const { t, locale, setLocale } = useI18n();
  const options: { value: Locale; label: string; hint: string }[] = [
    { value: "ar", label: t.settingsPage.arabic, hint: t.settingsPage.arabicHint },
    { value: "en", label: t.settingsPage.english, hint: t.settingsPage.englishHint },
  ];

  return (
    <HoloPanel title={t.settingsPage.languageTitle} icon={Languages}>
      <p className="text-sm leading-relaxed text-muted-foreground">{t.settingsPage.languageBody}</p>
      <div role="radiogroup" aria-label={t.settingsPage.languageTitle} className="mt-4 grid gap-3 sm:grid-cols-2">
        {options.map((option) => {
          const active = option.value === locale;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setLocale(option.value)}
              className={cn(
                "grid min-h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border p-4 text-start transition-colors",
                active
                  ? "shadow-glow border-primary/50 bg-primary/10"
                  : "border-border bg-surface/50 hover:border-primary/40 hover:bg-accent/50",
              )}
            >
              <span className="min-w-0">
                <span className="block text-base font-semibold text-foreground">{option.label}</span>
                <span className="block text-xs text-muted-foreground">{option.hint}</span>
              </span>
              {active ? (
                <span className="flex items-center gap-1 text-xs font-medium text-primary">
                  <Check className="size-4" aria-hidden />
                  {t.settingsPage.active}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{t.settingsPage.saved}</p>
    </HoloPanel>
  );
}

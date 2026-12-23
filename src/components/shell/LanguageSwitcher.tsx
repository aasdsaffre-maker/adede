import { Languages } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/I18nProvider";

/** One-tap toggle between Arabic and English; the label names the language it switches to. */
export function LanguageSwitcher() {
  const { locale, setLocale, t } = useI18n();
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      aria-label={t.header.switchLanguage}
      onClick={() => setLocale(locale === "ar" ? "en" : "ar")}
      className="h-10 gap-2 border-border bg-transparent px-3 text-foreground hover:bg-accent"
    >
      <Languages className="size-4 text-primary" aria-hidden />
      <span lang={locale === "ar" ? "en" : "ar"} className="text-sm font-medium">
        {t.header.switchLanguageShort}
      </span>
    </Button>
  );
}

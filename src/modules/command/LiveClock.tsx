import { useEffect, useState } from "react";

import { intlLocale } from "@/i18n/config";
import { useI18n } from "@/i18n/I18nProvider";

/** Device date and time. Rendered only in the browser so the server never prints a stale time. */
export function LiveClock() {
  const { locale } = useI18n();
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const tag = intlLocale(locale);
  const date = now
    ? new Intl.DateTimeFormat(tag, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(now)
    : "—";
  const time = now
    ? new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(now)
    : "--:--:--";

  return (
    <div>
      <p dir="ltr" className="text-glow text-start font-mono text-3xl font-medium text-foreground sm:text-4xl">
        <time>{time}</time>
      </p>
      <p className="mt-1 text-sm text-muted-foreground">{date}</p>
    </div>
  );
}

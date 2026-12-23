import { Link } from "@tanstack/react-router";
import { ArrowLeft, CircleDashed, Info } from "lucide-react";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format } from "@/i18n/config";
import { useI18n } from "@/i18n/I18nProvider";
import { getModule, type ModuleId } from "@/modules/registry";

import { HoloPanel } from "./HoloPanel";
import { PageHeader } from "./PageHeader";

interface ModulePageProps {
  id: ModuleId;
  /** Working features for this module render here, above the planned list. */
  children?: ReactNode;
}

/**
 * Standard module workspace. Until a module's stage is built it states plainly
 * what is planned and that nothing is active yet; real features replace the
 * planned list stage by stage.
 */
export function ModulePage({ id, children }: ModulePageProps) {
  const { t } = useI18n();
  const module = getModule(id);
  const copy = t.modules[id];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={copy.name}
        description={copy.description}
        icon={module.icon}
        code={module.code}
        badge={
          <Badge variant="outline" className="border-warning/40 text-warning">
            {format(t.common.activatesInStage, { n: module.stage })}
          </Badge>
        }
      />

      {children}

      <div className="grid gap-4 lg:grid-cols-3">
        <HoloPanel title={children ? t.settingsPage.otherTitle : t.modulePage.planned} className="lg:col-span-2">
          <ul className="grid gap-2 sm:grid-cols-2">
            {copy.features.map((feature) => (
              <li
                key={feature}
                className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-lg border border-border bg-surface/50 p-3 text-sm"
              >
                <CircleDashed className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                <div className="min-w-0">
                  <p className="text-foreground">{feature}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{t.modulePage.notBuilt}</p>
                </div>
              </li>
            ))}
          </ul>
        </HoloPanel>

        <HoloPanel title={t.modulePage.statusTitle} icon={Info}>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {format(t.modulePage.statusBody, { n: module.stage })}
          </p>
          <Button
            asChild
            variant="outline"
            className="mt-4 h-11 justify-start gap-2 border-border bg-transparent text-foreground hover:bg-accent"
          >
            <Link to="/">
              <ArrowLeft className="size-4 text-primary rtl:rotate-180" aria-hidden />
              {t.common.backToCommand}
            </Link>
          </Button>
        </HoloPanel>
      </div>
    </div>
  );
}

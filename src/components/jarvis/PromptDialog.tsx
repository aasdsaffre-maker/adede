import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/i18n/I18nProvider";

interface PromptDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  onSubmit: () => void;
  confirmLabel?: string;
  busy?: boolean;
  children?: ReactNode;
}

/** Standard "type a value and confirm" dialog used by every module's create/edit flows. */
export function PromptDialog({
  open,
  onOpenChange,
  title,
  description,
  label,
  value,
  onValueChange,
  onSubmit,
  confirmLabel,
  busy,
  children,
}: PromptDialogProps) {
  const { t } = useI18n();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-primary/30 bg-background">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        <div className="flex flex-col gap-2">
          <label className="hud-label text-xs text-muted-foreground">{label}</label>
          <Input
            autoFocus
            value={value}
            onChange={(event) => onValueChange(event.target.value)}
            className="h-11 border-border bg-surface/60 text-foreground"
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                onSubmit();
              }
            }}
          />
          {children}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="border-border bg-transparent text-foreground">
            {t.common.close}
          </Button>
          <Button onClick={onSubmit} disabled={busy || !value.trim()} className="bg-primary text-primary-foreground hover:bg-primary-glow">
            {confirmLabel ?? t.common.open}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

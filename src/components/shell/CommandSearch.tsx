import { useNavigate } from "@tanstack/react-router";
import { BookOpen, CheckSquare, FileText, Search } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ar } from "@/i18n/ar";
import { en } from "@/i18n/en";
import { useI18n } from "@/i18n/I18nProvider";
import { useStudyData } from "@/lib/study-store";
import { MODULES } from "@/modules/registry";

/** Global search across all eight modules plus saved subjects, lessons, notes and tasks. */
export function CommandSearch() {
  const { t, locale } = useI18n();
  const data = useStudyData();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const hasStudyContent =
    data.subjects.length > 0 ||
    data.lessons.length > 0 ||
    data.notes.length > 0 ||
    data.tasks.length > 0;

  return (
    <>
      <Button
        type="button"
        variant="outline"
        aria-label={t.header.search}
        onClick={() => setOpen(true)}
        className="h-10 gap-2 border-border bg-transparent px-3 text-muted-foreground hover:bg-accent hover:text-foreground md:w-56 md:justify-start lg:w-64"
      >
        <Search className="size-4 shrink-0 text-primary" aria-hidden />
        <span className="hidden min-w-0 flex-1 truncate text-start text-sm md:inline">
          {t.header.search}
        </span>
        <kbd
          dir="ltr"
          className="hidden rounded border border-border px-1.5 font-mono text-[0.625rem] md:inline"
        >
          Ctrl K
        </kbd>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="overflow-hidden border-primary/30 bg-popover p-0 sm:max-w-lg">
          <DialogTitle className="sr-only">{t.header.search}</DialogTitle>
          <DialogDescription className="sr-only">{t.header.searchHint}</DialogDescription>
          <Command className="bg-transparent">
            <CommandInput
              placeholder={
                locale === "ar"
                  ? "ابحث في الأقسام والمواد والدروس والمهام…"
                  : "Search modules, subjects, lessons, tasks…"
              }
              className="h-12"
            />
            <CommandList>
              <CommandEmpty>{t.header.searchEmpty}</CommandEmpty>
              <CommandGroup heading={t.nav.allModules}>
                {MODULES.map((module) => {
                  const Icon = module.icon;
                  return (
                    <CommandItem
                      key={module.id}
                      value={`${en.modules[module.id].name} ${ar.modules[module.id].name}`}
                      onSelect={() => {
                        setOpen(false);
                        void navigate({ to: module.path });
                      }}
                      className="min-h-11 gap-3"
                    >
                      <Icon className="size-4 text-primary" aria-hidden />
                      <span className="min-w-0 flex-1 truncate">{t.modules[module.id].name}</span>
                      <span dir="ltr" className="font-mono text-xs text-muted-foreground">
                        {module.code}
                      </span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>

              {data.subjects.length > 0 ? (
                <CommandGroup heading={locale === "ar" ? "المواد الدراسية" : "Subjects"}>
                  {data.subjects.slice(0, 12).map((subject) => (
                    <CommandItem
                      key={`subj-${subject.id}`}
                      value={`subject ${subject.name}`}
                      onSelect={() => {
                        setOpen(false);
                        void navigate({ to: "/subjects" });
                      }}
                      className="min-h-10 gap-3"
                    >
                      <BookOpen className="size-4 text-primary" aria-hidden />
                      <span className="min-w-0 flex-1 truncate">{subject.name}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              ) : null}

              {data.lessons.length > 0 ? (
                <CommandGroup heading={locale === "ar" ? "الدروس" : "Lessons"}>
                  {data.lessons.slice(0, 15).map((lesson) => (
                    <CommandItem
                      key={`less-${lesson.id}`}
                      value={`lesson ${lesson.title}`}
                      onSelect={() => {
                        setOpen(false);
                        void navigate({ to: "/subjects" });
                      }}
                      className="min-h-10 gap-3"
                    >
                      <FileText className="size-4 text-primary" aria-hidden />
                      <span className="min-w-0 flex-1 truncate">{lesson.title}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              ) : null}

              {data.tasks.length > 0 ? (
                <CommandGroup heading={locale === "ar" ? "المهام" : "Tasks"}>
                  {data.tasks.slice(0, 15).map((task) => (
                    <CommandItem
                      key={`task-${task.id}`}
                      value={`task ${task.title} ${task.detail}`}
                      onSelect={() => {
                        setOpen(false);
                        void navigate({ to: "/mission-control" });
                      }}
                      className="min-h-10 gap-3"
                    >
                      <CheckSquare className="size-4 text-primary" aria-hidden />
                      <span className="min-w-0 flex-1 truncate">{task.title}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              ) : null}
            </CommandList>
            <p className="border-t border-border px-4 py-3 text-xs leading-relaxed text-muted-foreground">
              {hasStudyContent
                ? locale === "ar"
                  ? "البحث يشمل الأقسام والمواد والدروس والمهام المحفوظة."
                  : "Searching across modules and your saved study items."
                : t.header.searchHint}
            </p>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  );
}

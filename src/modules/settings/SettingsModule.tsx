import {
  Bell,
  BrainCircuit,
  Database,
  Download,
  LogOut,
  Mic,
  Shield,
  Trash2,
  Upload,
  UserRound,
  Volume2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { ConfirmDialog } from "@/components/jarvis/ConfirmDialog";
import { HoloPanel } from "@/components/jarvis/HoloPanel";
import { PageHeader } from "@/components/jarvis/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useI18n } from "@/i18n/I18nProvider";
import { useAuth } from "@/lib/auth-context";
import {
  clearAllAiConversations,
  clearAllLocalData,
  exportStudyDataJson,
  importStudyDataJson,
  updateProfile,
  updateSettings,
  useStudyData,
} from "@/lib/study-store";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { getModule } from "@/modules/registry";

import { LanguageSettings } from "./LanguageSettings";

export function SettingsModule() {
  const { t, locale } = useI18n();
  const module = getModule("settings");
  const { user, signOut } = useAuth();
  const data = useStudyData();
  const copy = locale === "ar" ? AR : EN;

  const [displayName, setDisplayName] = useState(data.profile.display_name);
  const [targetGrade, setTargetGrade] = useState(
    String(data.profile.target_grade_percent ?? 93),
  );
  const [nextExamDate, setNextExamDate] = useState(data.profile.next_exam_date ?? "");
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [accountMsg, setAccountMsg] = useState<string | null>(null);
  const [dataMsg, setDataMsg] = useState<string | null>(null);

  const [clearAiOpen, setClearAiOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const importRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDisplayName(data.profile.display_name);
    setTargetGrade(String(data.profile.target_grade_percent ?? 93));
    setNextExamDate(data.profile.next_exam_date ?? "");
  }, [data.profile.display_name, data.profile.target_grade_percent, data.profile.next_exam_date]);

  async function handleSaveProfile() {
    const parsedGrade = Number(targetGrade);
    const clampedGrade = Number.isFinite(parsedGrade)
      ? Math.max(1, Math.min(100, Math.round(parsedGrade)))
      : 93;
    await updateProfile({
      display_name: displayName.trim().slice(0, 80),
      target_grade_percent: clampedGrade,
      next_exam_date: nextExamDate || null,
      locale,
    });
    setProfileMsg(t.settingsPage.saveOk);
    window.setTimeout(() => setProfileMsg(null), 2500);
  }

  async function handlePasswordReset() {
    if (!isSupabaseConfigured || !user?.email) return;
    const { error } = await supabase.auth.resetPasswordForEmail(user.email);
    setAccountMsg(error ? error.message : copy.resetEmailSent);
  }

  function handleExport() {
    const json = exportStudyDataJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `jarvis-study-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setDataMsg(copy.exported);
    window.setTimeout(() => setDataMsg(null), 3000);
  }

  function handleImportFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";
    const reader = new FileReader();
    reader.onload = () => {
      const res = importStudyDataJson(typeof reader.result === "string" ? reader.result : "");
      setDataMsg(res.ok ? copy.imported : (res.error ?? copy.importFailed));
      window.setTimeout(() => setDataMsg(null), 4000);
    };
    reader.readAsText(file);
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={t.modules.settings.name}
        description={t.modules.settings.description}
        icon={module.icon}
        code={module.code}
        badge={
          <Badge variant="outline" className="border-primary/40 text-primary">
            {isSupabaseConfigured && user ? copy.cloudMode : copy.localMode}
          </Badge>
        }
      />

      <LanguageSettings />

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Profile & target goal */}
        <HoloPanel title={t.settingsPage.profileTitle} icon={UserRound}>
          <p className="mb-4 text-sm text-muted-foreground">{t.settingsPage.profileBody}</p>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="set-name">{t.settingsPage.nameLabel}</Label>
              <Input
                id="set-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={80}
                className="h-10 border-border bg-surface/60 text-foreground"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="set-target">{t.settingsPage.targetLabel}</Label>
                <Input
                  id="set-target"
                  type="number"
                  min={1}
                  max={100}
                  value={targetGrade}
                  onChange={(e) => setTargetGrade(e.target.value)}
                  className="h-10 border-border bg-surface/60 font-mono text-foreground"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="set-exam">{t.settingsPage.examDateLabel}</Label>
                <Input
                  id="set-exam"
                  type="date"
                  value={nextExamDate}
                  onChange={(e) => setNextExamDate(e.target.value)}
                  className="h-10 border-border bg-surface/60 text-foreground"
                />
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-xs text-success">{profileMsg}</span>
              <Button
                type="button"
                onClick={() => void handleSaveProfile()}
                className="shadow-glow bg-primary text-primary-foreground hover:bg-primary-glow"
              >
                {t.settingsPage.save}
              </Button>
            </div>
          </div>
        </HoloPanel>

        {/* Notifications & Audio & Voice */}
        <HoloPanel title={t.settingsPage.notificationsTitle} icon={Bell}>
          <div className="flex flex-col divide-y divide-border">
            <label className="flex items-center justify-between gap-3 py-3 text-sm">
              <div>
                <p className="font-medium text-foreground">{t.settingsPage.notificationsTitle}</p>
                <p className="text-xs text-muted-foreground">{t.settingsPage.notificationsBody}</p>
              </div>
              <Switch
                checked={data.settings.notifications_enabled}
                onCheckedChange={(v) => void updateSettings({ notifications_enabled: v })}
              />
            </label>
            <label className="flex items-center justify-between gap-3 py-3 text-sm">
              <div>
                <p className="flex items-center gap-1.5 font-medium text-foreground">
                  <Volume2 className="size-4 text-primary" aria-hidden />
                  {t.settingsPage.audioTitle}
                </p>
                <p className="text-xs text-muted-foreground">{t.settingsPage.audioBody}</p>
              </div>
              <Switch
                checked={data.settings.sound_enabled}
                onCheckedChange={(v) => void updateSettings({ sound_enabled: v })}
              />
            </label>
            <label className="flex items-center justify-between gap-3 py-3 text-sm">
              <div>
                <p className="flex items-center gap-1.5 font-medium text-foreground">
                  <Mic className="size-4 text-primary" aria-hidden />
                  {t.settingsPage.voiceTitle}
                </p>
                <p className="text-xs text-muted-foreground">{t.settingsPage.voiceBody}</p>
              </div>
              <Switch
                checked={data.settings.voice_enabled}
                onCheckedChange={(v) => void updateSettings({ voice_enabled: v })}
              />
            </label>
          </div>
        </HoloPanel>

        {/* AI & Memory */}
        <HoloPanel title={t.settingsPage.aiTitle} icon={BrainCircuit}>
          <div className="flex flex-col divide-y divide-border">
            <label className="flex items-center justify-between gap-3 py-3 text-sm">
              <span className="text-foreground">{t.settingsPage.aiMemory}</span>
              <Switch
                checked={data.settings.ai_memory_enabled}
                onCheckedChange={(v) => void updateSettings({ ai_memory_enabled: v })}
              />
            </label>
            <label className="flex items-center justify-between gap-3 py-3 text-sm">
              <span className="text-foreground">{t.settingsPage.aiShareData}</span>
              <Switch
                checked={data.settings.share_data_with_ai}
                onCheckedChange={(v) => void updateSettings({ share_data_with_ai: v })}
              />
            </label>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => setClearAiOpen(true)}
            className="mt-4 w-full gap-2 border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/20"
          >
            <Trash2 className="size-4" aria-hidden />
            {t.settingsPage.clearAiTitle}
          </Button>
        </HoloPanel>

        {/* Account & Storage Security */}
        <HoloPanel title={t.settingsPage.accountTitle} icon={Shield}>
          <p className="text-sm text-muted-foreground">
            {isSupabaseConfigured && user ? user.email : copy.localNotice}
          </p>
          {accountMsg ? <p className="mt-2 text-xs text-primary">{accountMsg}</p> : null}
          <div className="mt-4 flex flex-wrap gap-2">
            {isSupabaseConfigured && user ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void handlePasswordReset()}
                  className="border-border bg-transparent text-foreground"
                >
                  {t.settingsPage.changePassword}
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => void signOut()}
                  className="gap-2"
                >
                  <LogOut className="size-4" aria-hidden />
                  {t.auth.signOut}
                </Button>
              </>
            ) : null}
          </div>
        </HoloPanel>
      </div>

      {/* Backup & Data management */}
      <HoloPanel title={t.settingsPage.dataTitle} icon={Database}>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleExport}
            className="gap-2 border-primary/40 bg-primary/10 text-primary"
          >
            <Download className="size-4" aria-hidden />
            {copy.exportBackup}
          </Button>
          <input
            ref={importRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="sr-only"
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => importRef.current?.click()}
            className="gap-2 border-border bg-transparent text-foreground"
          >
            <Upload className="size-4" aria-hidden />
            {copy.importBackup}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setConfirmText("");
              setResetOpen(true);
            }}
            className="gap-2 border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/20"
          >
            <Trash2 className="size-4" aria-hidden />
            {copy.resetLocal}
          </Button>
        </div>
        {dataMsg ? <p className="mt-3 text-xs text-primary">{dataMsg}</p> : null}
        {resetOpen ? (
          <div className="mt-4 flex flex-col gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3">
            <p className="text-xs text-destructive">{t.settingsPage.deleteTypeToConfirm}</p>
            <div className="flex flex-wrap gap-2">
              <Input
                dir="ltr"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="DELETE"
                className="h-9 max-w-44 border-destructive/40 bg-background font-mono"
              />
              <Button
                type="button"
                variant="destructive"
                disabled={confirmText.trim() !== "DELETE"}
                onClick={() => {
                  clearAllLocalData();
                  setResetOpen(false);
                  setConfirmText("");
                  setDataMsg(copy.cleared);
                }}
              >
                {copy.confirmDelete}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setResetOpen(false)}
                className="border-border bg-transparent text-foreground"
              >
                {t.common.close}
              </Button>
            </div>
          </div>
        ) : null}
      </HoloPanel>

      <ConfirmDialog
        open={clearAiOpen}
        onOpenChange={setClearAiOpen}
        title={t.settingsPage.clearAiTitle}
        description={t.settingsPage.clearAiConfirm}
        confirmLabel={t.settingsPage.clearAiTitle}
        onConfirm={() => {
          void clearAllAiConversations();
          setClearAiOpen(false);
        }}
      />
    </div>
  );
}

const EN = {
  cloudMode: "Cloud synced",
  localMode: "Local device storage",
  localNotice:
    "Data is saved automatically on this device. Export a JSON backup anytime, or configure Supabase env vars to enable cloud accounts.",
  resetEmailSent: "Password reset email sent.",
  exportBackup: "Export JSON backup",
  importBackup: "Import JSON backup",
  resetLocal: "Reset local data",
  exported: "Backup downloaded.",
  imported: "Backup restored.",
  importFailed: "Could not import backup file.",
  cleared: "All local data cleared.",
  confirmDelete: "Delete all",
};

const AR = {
  cloudMode: "مزامنة سحابية",
  localMode: "تخزين محلي على الجهاز",
  localNotice:
    "يتم حفظ بياناتك تلقائيًا على هذا الجهاز. يمكنك تصدير نسخة احتياطية JSON في أي وقت، أو إضافة متغيرات Supabase لتفعيل الحسابات السحابية.",
  resetEmailSent: "تم إرسال رابط استعادة كلمة المرور.",
  exportBackup: "تصدير نسخة احتياطية JSON",
  importBackup: "استيراد نسخة احتياطية JSON",
  resetLocal: "حذف البيانات المحلية",
  exported: "تم تنزيل النسخة الاحتياطية.",
  imported: "تم استعادة النسخة الاحتياطية.",
  importFailed: "تعذّر قراءة ملف النسخة الاحتياطية.",
  cleared: "تم مسح البيانات المحلية.",
  confirmDelete: "حذف الكل",
};

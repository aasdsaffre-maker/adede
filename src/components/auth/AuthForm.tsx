import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/i18n/I18nProvider";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

type Mode = "sign_in" | "sign_up" | "reset";

export function AuthForm({ onSuccess }: { onSuccess?: () => void }) {
  const { locale } = useI18n();
  const [mode, setMode] = useState<Mode>("sign_in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const copy = useMemo(() => (locale === "ar" ? AR_COPY : EN_COPY), [locale]);

  if (!isSupabaseConfigured) {
    return (
      <div className="flex flex-col gap-3">
        <p className="rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm leading-relaxed text-foreground">
          {locale === "ar"
            ? "حسابات السحابة (Supabase) غير مربوطة بعد في هذا المشروع. يمكنك استخدام جميع الأقسام الثمانية الآن وسيتم حفظ بياناتك تلقائيًا على هذا الجهاز مع إمكانية التصدير كنسخة احتياطية."
            : "Cloud accounts (Supabase) are not connected yet. You can use all eight modules immediately with automatic saving on this device and JSON backup export."}
        </p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {locale === "ar"
            ? "لتفعيل الحسابات والمزامنة السحابية لاحقًا، أضف VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY في إعدادات المشروع."
            : "To enable cloud accounts and sync later, configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY."}
        </p>
        <Button
          type="button"
          onClick={() => onSuccess?.()}
          className="h-11 bg-primary text-primary-foreground hover:bg-primary-glow"
        >
          {locale === "ar" ? "متابعة على هذا الجهاز" : "Continue on this device"}
        </Button>
      </div>
    );
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setInfo(null);

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError(copy.invalidEmail);
      return;
    }
    if (mode !== "reset" && password.length < 8) {
      setError(copy.passwordTooShort);
      return;
    }

    setBusy(true);
    try {
      if (mode === "sign_in") {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (err) throw err;
      } else if (mode === "sign_up") {
        const { data, error: err } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: { data: { display_name: displayName.trim() } },
        });
        if (err) throw err;
        if (!data.session) {
          setInfo(copy.checkEmail);
          setMode("sign_in");
        }
      } else {
        const { error: err } = await supabase.auth.resetPasswordForEmail(trimmedEmail);
        if (err) throw err;
        setInfo(copy.resetSent);
      }
      onSuccess?.();
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      setError(
        message.includes("Invalid login") || message.includes("invalid")
          ? copy.invalidCredentials
          : message.includes("already registered")
            ? copy.emailTaken
            : copy.genericError,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      {mode === "sign_up" ? (
        <div className="flex flex-col gap-2">
          <Label htmlFor="auth-name">{copy.nameLabel}</Label>
          <Input
            id="auth-name"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            autoComplete="name"
            maxLength={80}
            className="h-11 border-border bg-surface/60 text-foreground"
          />
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        <Label htmlFor="auth-email">{copy.emailLabel}</Label>
        <Input
          id="auth-email"
          type="email"
          dir="ltr"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
          className="h-11 border-border bg-surface/60 text-foreground"
        />
      </div>

      {mode !== "reset" ? (
        <div className="flex flex-col gap-2">
          <Label htmlFor="auth-password">{copy.passwordLabel}</Label>
          <Input
            id="auth-password"
            type="password"
            dir="ltr"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete={mode === "sign_up" ? "new-password" : "current-password"}
            required
            minLength={8}
            className="h-11 border-border bg-surface/60 text-foreground"
          />
          {mode === "sign_in" ? (
            <button
              type="button"
              onClick={() => {
                setMode("reset");
                setError(null);
              }}
              className="self-start text-xs text-primary hover:underline"
            >
              {copy.forgotPassword}
            </button>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {info ? (
        <p role="status" className="rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-sm text-primary">
          {info}
        </p>
      ) : null}

      <Button type="submit" disabled={busy} className="shadow-glow h-11 bg-primary text-primary-foreground hover:bg-primary-glow">
        {busy ? copy.working : mode === "sign_in" ? copy.signIn : mode === "sign_up" ? copy.signUp : copy.sendReset}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        {mode === "sign_in" ? copy.noAccount : copy.haveAccount}{" "}
        <button
          type="button"
          onClick={() => {
            setMode(mode === "sign_in" ? "sign_up" : "sign_in");
            setError(null);
            setInfo(null);
          }}
          className="text-primary hover:underline"
        >
          {mode === "sign_in" ? copy.signUpLink : copy.signInLink}
        </button>
        {mode === "reset" ? (
          <>
            {" · "}
            <button
              type="button"
              onClick={() => {
                setMode("sign_in");
                setError(null);
                setInfo(null);
              }}
              className="text-primary hover:underline"
            >
              {copy.backToSignIn}
            </button>
          </>
        ) : null}
      </p>
    </form>
  );
}

const EN_COPY = {
  nameLabel: "Your name (optional)",
  emailLabel: "Email",
  passwordLabel: "Password (8+ characters)",
  forgotPassword: "Forgot your password?",
  signIn: "Sign in",
  signUp: "Create account",
  sendReset: "Send reset link",
  working: "Working…",
  noAccount: "No account yet?",
  haveAccount: "Already have an account?",
  signUpLink: "Create one",
  signInLink: "Sign in",
  backToSignIn: "Back to sign in",
  invalidEmail: "Please enter a valid email address.",
  passwordTooShort: "Password must be at least 8 characters.",
  invalidCredentials: "Wrong email or password.",
  emailTaken: "This email is already registered. Try signing in.",
  checkEmail: "Account created. Check your inbox to confirm, then sign in.",
  resetSent: "If that email exists, a reset link has been sent.",
  genericError: "Something went wrong. Please try again.",
};

const AR_COPY = {
  nameLabel: "اسمك (اختياري)",
  emailLabel: "البريد الإلكتروني",
  passwordLabel: "كلمة المرور (٨ أحرف على الأقل)",
  forgotPassword: "نسيت كلمة المرور؟",
  signIn: "تسجيل الدخول",
  signUp: "إنشاء حساب",
  sendReset: "إرسال رابط الاستعادة",
  working: "جارٍ التنفيذ…",
  noAccount: "ليس لديك حساب؟",
  haveAccount: "لديك حساب بالفعل؟",
  signUpLink: "أنشئ حسابًا",
  signInLink: "تسجيل الدخول",
  backToSignIn: "العودة لتسجيل الدخول",
  invalidEmail: "يرجى إدخال بريد إلكتروني صحيح.",
  passwordTooShort: "كلمة المرور يجب أن تكون ٨ أحرف على الأقل.",
  invalidCredentials: "البريد أو كلمة المرور غير صحيحة.",
  emailTaken: "هذا البريد مسجّل مسبقًا. جرّب تسجيل الدخول.",
  checkEmail: "تم إنشاء الحساب. راجع بريدك للتأكيد ثم سجّل الدخول.",
  resetSent: "إن كان البريد موجودًا فسيصلك رابط الاستعادة.",
  genericError: "حدث خطأ ما. حاول مجددًا.",
};

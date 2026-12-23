import {
  AlertCircle,
  BrainCircuit,
  MessageSquarePlus,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { AiEye } from "@/components/jarvis/AiEye";
import { ConfirmDialog } from "@/components/jarvis/ConfirmDialog";
import { EmptyState } from "@/components/jarvis/EmptyState";
import { HoloPanel } from "@/components/jarvis/HoloPanel";
import { PageHeader } from "@/components/jarvis/PageHeader";
import { StatusDot } from "@/components/jarvis/StatusDot";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/i18n/I18nProvider";
import { useAssistant } from "@/lib/assistant-context";
import { askJarvis } from "@/lib/jarvis-ai.functions";
import { buildStudyContextSummary } from "@/lib/notifications";
import {
  addChatMessage,
  clearAllAiConversations,
  createConversation,
  deleteConversation,
  updateSettings,
  useStudyData,
} from "@/lib/study-store";
import type { ChatMessageRow } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { getModule } from "@/modules/registry";

type ChatMode = ChatMessageRow["mode"];
const MODES: readonly ChatMode[] = ["tutor", "analyst", "planner", "quick"];

interface SpeechRecognitionResultEvent {
  resultIndex?: number;
  results: ArrayLike<{
    isFinal?: boolean;
    [index: number]: { transcript: string };
  }>;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort?: () => void;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

export function IntelligenceModule() {
  const { t, locale } = useI18n();
  const module = getModule("intelligence");
  const data = useStudyData();
  const { eyeState, setEyeState, aiConfigured, micActive, setMicActive, refreshAiStatus } =
    useAssistant();
  const copy = locale === "ar" ? AR : EN;

  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [mode, setMode] = useState<ChatMode>("tutor");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clearAllOpen, setClearAllOpen] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const voiceBaseInputRef = useRef("");
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const selectedConvId =
    activeConvId && data.conversations.some((c) => c.id === activeConvId)
      ? activeConvId
      : (data.conversations[0]?.id ?? null);

  const messages = useMemo(
    () => data.chatMessages.filter((m) => m.conversation_id === selectedConvId),
    [data.chatMessages, selectedConvId],
  );

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, busy]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore if recognition was not running
      }
      setMicActive(false);
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setEyeState("idle");
    };
  }, [setMicActive, setEyeState]);

  function stopSpeaking() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
    if (!busy && !micActive) setEyeState("idle");
  }

  function speakText(msgId: string, text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speakingId === msgId) {
      stopSpeaking();
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = locale === "ar" ? "ar-SA" : "en-US";
    utter.onstart = () => {
      setSpeakingId(msgId);
      setEyeState("speaking");
    };
    utter.onend = () => {
      setSpeakingId(null);
      setEyeState("idle");
    };
    utter.onerror = () => {
      setSpeakingId(null);
      setEyeState("idle");
    };
    window.speechSynthesis.speak(utter);
  }

  function toggleVoiceInput() {
    if (micActive) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore stop errors
      }
      setMicActive(false);
      if (!busy) setEyeState("idle");
      return;
    }

    if (!data.settings.voice_enabled) {
      void updateSettings({ voice_enabled: true });
    }

    const SpeechRec =
      typeof window !== "undefined"
        ? (
            window as unknown as {
              SpeechRecognition?: new () => SpeechRecognitionInstance;
              webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
            }
          ).SpeechRecognition ||
          (
            window as unknown as {
              webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
            }
          ).webkitSpeechRecognition
        : undefined;

    if (!SpeechRec) {
      setError(copy.voiceUnsupported);
      return;
    }

    setError(null);
    stopSpeaking();
    voiceBaseInputRef.current = input.trim();

    const rec = new SpeechRec();
    rec.lang = locale === "ar" ? "ar-SA" : "en-US";
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      setMicActive(true);
      setEyeState("listening");
    };
    rec.onresult = (event) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        const piece = event.results[i]?.[0]?.transcript ?? "";
        if (piece) transcript += (transcript ? " " : "") + piece.trim();
      }
      if (transcript) {
        setInput(voiceBaseInputRef.current ? `${voiceBaseInputRef.current} ${transcript}` : transcript);
      }
    };
    rec.onerror = (event) => {
      const code = event?.error ?? "";
      setMicActive(false);
      if (code === "aborted") {
        if (!busy) setEyeState("idle");
        return;
      }
      if (code === "not-allowed" || code === "service-not-allowed") {
        setError(copy.voiceDenied);
      } else if (code === "audio-capture") {
        setError(copy.voiceNoMic);
      } else if (code === "no-speech") {
        setError(copy.voiceNoSpeech);
      } else if (code === "network") {
        setError(copy.voiceNetwork);
      } else {
        setError(copy.voiceError);
      }
      setEyeState("error");
      window.setTimeout(() => setEyeState("idle"), 1500);
    };
    rec.onend = () => {
      setMicActive(false);
      if (!busy) setEyeState("idle");
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      setMicActive(false);
      setError(copy.voiceDenied);
      setEyeState("error");
      window.setTimeout(() => setEyeState("idle"), 1500);
    }
  }

  async function handleNewConversation() {
    const conv = await createConversation(copy.newChatTitle);
    setActiveConvId(conv.id);
    setError(null);
  }

  async function handleSend(promptOverride?: string) {
    const prompt = (promptOverride ?? input).trim();
    if (!prompt || busy) return;

    setError(null);
    setInput("");
    setBusy(true);
    setEyeState("thinking");

    try {
      let convId = selectedConvId;
      if (!convId) {
        const created = await createConversation(prompt.slice(0, 48));
        convId = created.id;
        setActiveConvId(created.id);
      }

      await addChatMessage({
        conversation_id: convId,
        role: "user",
        content: prompt,
        mode,
      });

      const history = data.settings.ai_memory_enabled
        ? data.chatMessages
            .filter((m) => m.conversation_id === convId)
            .slice(-10)
            .map((m) => ({ role: m.role, content: m.content }))
        : [];

      const contextSummary = data.settings.share_data_with_ai
        ? buildStudyContextSummary(data)
        : undefined;

      const result = await askJarvis({
        data: {
          prompt,
          mode,
          locale,
          history,
          ...(contextSummary ? { contextSummary } : {}),
        },
      });

      await refreshAiStatus();

      if (!result.ok) {
        setError(result.error);
        setEyeState("error");
        window.setTimeout(() => setEyeState("idle"), 2000);
        return;
      }

      const savedMsg = await addChatMessage({
        conversation_id: convId,
        role: "assistant",
        content: result.reply,
        mode,
      });

      if (data.settings.voice_enabled) {
        speakText(savedMsg.id, result.reply);
      } else {
        setEyeState("idle");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.genericError);
      setEyeState("error");
      window.setTimeout(() => setEyeState("idle"), 2000);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={t.modules.intelligence.name}
        description={t.modules.intelligence.description}
        icon={module.icon}
        code={module.code}
        badge={
          <Badge
            variant="outline"
            className={cn(
              aiConfigured ? "border-success/40 text-success" : "border-warning/40 text-warning",
            )}
          >
            <StatusDot tone={aiConfigured ? "ok" : "pending"} className="me-1.5" />
            {aiConfigured ? copy.connected : copy.keyNeeded}
          </Badge>
        }
      />

      {aiConfigured === false ? (
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm text-foreground">
          <AlertCircle className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
          <div>
            <p className="font-medium">{copy.notConfiguredTitle}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {copy.notConfiguredBody}
            </p>
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[17rem_minmax(0,1fr)]">
        {/* Conversations sidebar */}
        <HoloPanel
          title={copy.historyTitle}
          icon={BrainCircuit}
          action={
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="icon"
                aria-label={copy.newChat}
                onClick={() => void handleNewConversation()}
                className="size-8 bg-primary text-primary-foreground hover:bg-primary-glow"
              >
                <MessageSquarePlus className="size-4" aria-hidden />
              </Button>
              {data.conversations.length > 0 ? (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={copy.clearAll}
                  onClick={() => setClearAllOpen(true)}
                  className="size-8 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-4" aria-hidden />
                </Button>
              ) : null}
            </div>
          }
        >
          {data.conversations.length === 0 ? (
            <EmptyState icon={BrainCircuit} title={copy.noChats} hint={copy.noChatsHint} />
          ) : (
            <ul className="flex max-h-[26rem] flex-col gap-1.5 overflow-y-auto">
              {data.conversations.map((conv) => (
                <li key={conv.id} className="group flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setActiveConvId(conv.id)}
                    className={cn(
                      "min-w-0 flex-1 truncate rounded-lg border px-3 py-2 text-start text-sm transition-colors",
                      conv.id === selectedConvId
                        ? "border-primary/50 bg-primary/10 text-foreground"
                        : "border-transparent bg-surface/40 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {conv.title}
                  </button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={copy.deleteChat}
                    onClick={() => void deleteConversation(conv.id)}
                    className="size-7 shrink-0 text-muted-foreground opacity-70 hover:text-destructive hover:opacity-100"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </HoloPanel>

        {/* Chat workspace */}
        <HoloPanel className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
            <div className="flex items-center gap-3">
              <AiEye state={eyeState} label={t.eye.label} className="size-12 shrink-0" />
              <div>
                <p className="font-display text-sm font-semibold text-foreground">J.A.R.V.I.S.</p>
                <p className="text-xs text-muted-foreground">{t.eye[eyeState]}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1 rounded-lg border border-border bg-surface/50 p-1">
              {MODES.map((m) => (
                <Button
                  key={m}
                  type="button"
                  size="sm"
                  variant={mode === m ? "default" : "ghost"}
                  onClick={() => setMode(m)}
                  className="h-8 text-xs"
                >
                  {copy.modes[m]}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex max-h-[26rem] min-h-[16rem] flex-col gap-3 overflow-y-auto px-1">
            {messages.length === 0 ? (
              <div className="my-auto flex flex-col items-center gap-4 py-6 text-center">
                <p className="max-w-md text-sm text-muted-foreground">{copy.welcomePrompt}</p>
                <div className="flex flex-wrap justify-center gap-2">
                  {copy.quickPrompts.map((item) => (
                    <Button
                      key={item}
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void handleSend(item)}
                      className="h-9 gap-1.5 border-border bg-surface/50 text-xs text-foreground hover:border-primary/50"
                    >
                      <Sparkles className="size-3.5 text-primary" aria-hidden />
                      {item}
                    </Button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "max-w-[88%] rounded-xl border px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap",
                    msg.role === "user"
                      ? "ms-auto border-primary/40 bg-primary/15 text-foreground"
                      : "me-auto border-border bg-surface/70 text-foreground",
                  )}
                >
                  <p>{msg.content}</p>
                  {msg.role === "assistant" && data.settings.voice_enabled ? (
                    <button
                      type="button"
                      onClick={() => speakText(msg.id, msg.content)}
                      className="mt-2 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                    >
                      {speakingId === msg.id ? (
                        <>
                          <VolumeX className="size-3.5" aria-hidden />
                          {copy.stopSpeak}
                        </>
                      ) : (
                        <>
                          <Volume2 className="size-3.5" aria-hidden />
                          {copy.speak}
                        </>
                      )}
                    </button>
                  ) : null}
                </div>
              ))
            )}
            <div ref={scrollEndRef} />
          </div>

          {error ? (
            <p
              role="alert"
              className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              {error}
            </p>
          ) : null}

          <div className="flex items-end gap-2 border-t border-border pt-3">
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label={micActive ? copy.stopMic : copy.startMic}
              aria-pressed={micActive}
              onClick={toggleVoiceInput}
              className={cn(
                "size-11 shrink-0 border-border bg-transparent",
                micActive
                  ? "animate-pulse border-primary bg-primary/15 text-primary"
                  : data.settings.voice_enabled
                    ? "text-foreground hover:border-primary/60 hover:text-primary"
                    : "text-muted-foreground",
              )}
            >
              {data.settings.voice_enabled || micActive ? (
                <Mic className="size-5" aria-hidden />
              ) : (
                <MicOff className="size-5" aria-hidden />
              )}
            </Button>
            <Textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend();
                }
              }}
              placeholder={copy.inputPlaceholder}
              className="min-h-11 resize-none border-border bg-surface/60 text-foreground"
            />
            <Button
              type="button"
              size="icon"
              disabled={busy || !input.trim()}
              aria-label={copy.send}
              onClick={() => void handleSend()}
              className="shadow-glow size-11 shrink-0 bg-primary text-primary-foreground hover:bg-primary-glow"
            >
              <Send className="size-4 rtl:rotate-180" aria-hidden />
            </Button>
          </div>
        </HoloPanel>
      </div>

      <ConfirmDialog
        open={clearAllOpen}
        onOpenChange={setClearAllOpen}
        title={t.settingsPage.clearAiTitle}
        description={t.settingsPage.clearAiConfirm}
        confirmLabel={copy.clearAll}
        onConfirm={() => {
          void clearAllAiConversations();
          setActiveConvId(null);
          setClearAllOpen(false);
        }}
      />
    </div>
  );
}

const EN = {
  connected: "AI connected",
  keyNeeded: "Key not configured",
  notConfiguredTitle: "AI is not connected yet",
  notConfiguredBody:
    "Add GEMINI_API_KEY in Settings > Secrets on the server to activate real Gemini responses. Nothing is simulated.",
  historyTitle: "Conversations",
  newChat: "New conversation",
  newChatTitle: "New study chat",
  clearAll: "Clear all",
  deleteChat: "Delete conversation",
  noChats: "No conversations yet",
  noChatsHint: "Start chatting with JARVIS to save history here.",
  welcomePrompt: "Ask for a lesson explanation, summary, study plan, quiz, or mistake analysis.",
  quickPrompts: [
    "Build a study plan from my open tasks",
    "Analyze my current study progress",
    "Give me a quick revision checklist",
    "Quiz me on my saved notes",
  ],
  inputPlaceholder: "Ask JARVIS about your lessons or study plan…",
  send: "Send message",
  startMic: "Start voice input",
  stopMic: "Stop voice input",
  speak: "Read aloud",
  stopSpeak: "Stop reading",
  voiceDisabledHint: "Voice is off. Click the mic or enable it in System Settings.",
  voiceUnsupported: "Voice recognition is not supported in this browser. Try Chrome or Safari.",
  voiceDenied: "Microphone permission was denied. Allow microphone access in your browser settings.",
  voiceNoMic: "No microphone was detected on this device.",
  voiceNoSpeech: "No speech detected. Please try speaking again.",
  voiceNetwork: "Voice recognition needs an active internet connection.",
  voiceError: "Could not start the microphone. Please try again.",
  genericError: "Could not reach the AI service.",
  modes: {
    tutor: "Tutor",
    analyst: "Analyst",
    planner: "Planner",
    quick: "Quick",
  } as Record<ChatMode, string>,
};

const AR = {
  connected: "متصل بالذكاء الاصطناعي",
  keyNeeded: "المفتاح غير مضاف",
  notConfiguredTitle: "المساعد الذكي غير متصل بعد",
  notConfiguredBody:
    "أضف المتغير GEMINI_API_KEY في Settings > Secrets على الخادم لتفعيل ردود Gemini الحقيقية. لا يوجد أي رد وهمي.",
  historyTitle: "المحادثات",
  newChat: "محادثة جديدة",
  newChatTitle: "محادثة دراسية جديدة",
  clearAll: "مسح الكل",
  deleteChat: "حذف المحادثة",
  noChats: "لا توجد محادثات بعد",
  noChatsHint: "ابدأ محادثة مع جارفيس لحفظ السجل هنا.",
  welcomePrompt: "اطلب شرح درس، ملخصًا، خطة مذاكرة، اختبارًا قصيرًا، أو تحليل أخطائك.",
  quickPrompts: [
    "ضع لي خطة دراسة بناءً على مهامي الحالية",
    "حلّل تقدمي الدراسي الحقيقي",
    "أعطني قائمة مراجعة سريعة",
    "اختبرني في ملاحظاتي المحفوظة",
  ],
  inputPlaceholder: "اسأل جارفيس عن دروسك أو خطتك الدراسية…",
  send: "إرسال",
  startMic: "تشغيل الميكروفون",
  stopMic: "إيقاف الميكروفون",
  speak: "قراءة بصوت عالٍ",
  stopSpeak: "إيقاف القراءة",
  voiceDisabledHint: "الصوت متوقف. اضغط الميكروفون أو فعّله من إعدادات النظام.",
  voiceUnsupported: "المتصفح الحالي لا يدعم التعرّف الصوتي. جرّب Chrome أو Safari.",
  voiceDenied: "تم رفض صلاحية الميكروفون. اسمح بالوصول للميكروفون من إعدادات المتصفح.",
  voiceNoMic: "لم يتم العثور على ميكروفون متصل بهذا الجهاز.",
  voiceNoSpeech: "لم يتم التقاط صوت. حاول التحدث مرة أخرى.",
  voiceNetwork: "التعرّف الصوتي يحتاج إلى اتصال نشط بالإنترنت.",
  voiceError: "تعذّر تشغيل الميكروفون. حاول مرة أخرى.",
  genericError: "تعذّر الاتصال بخدمة الذكاء الاصطناعي.",
  modes: {
    tutor: "معلم",
    analyst: "محلل",
    planner: "مخطط",
    quick: "سريع",
  } as Record<ChatMode, string>,
};

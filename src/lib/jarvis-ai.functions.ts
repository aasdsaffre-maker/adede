import { GoogleGenAI } from "@google/genai";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const MODEL = "gemini-helium";

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey || !apiKey.trim()) return null;
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

export const checkAiStatus = createServerFn({ method: "GET" }).handler(async () => {
  const configured = Boolean(process.env["GEMINI_API_KEY"]?.trim());
  return { configured, model: MODEL };
});

const AskSchema = z.object({
  prompt: z.string().min(1).max(8000),
  mode: z.enum(["tutor", "analyst", "planner", "quick"]),
  locale: z.enum(["ar", "en"]),
  contextSummary: z.string().max(12000).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(4000),
      }),
    )
    .max(12)
    .optional(),
});

const MODE_INSTRUCTIONS: Record<z.infer<typeof AskSchema>["mode"], string> = {
  tutor:
    "Mode: TUTOR. Explain concepts clearly step by step, use simple examples, and check understanding with a short follow-up question.",
  analyst:
    "Mode: ANALYST. Analyze the student's actual progress, exam mistakes, and weak spots strictly from the provided study context. Never invent scores or statistics.",
  planner:
    "Mode: PLANNER. Create actionable, realistic daily or weekly study plans and revision schedules based strictly on the student's subjects, deadlines, and tasks.",
  quick:
    "Mode: QUICK RESPONSE. Give a crisp, accurate, concise answer (3–6 short lines) without unnecessary filler.",
};

export const askJarvis = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => AskSchema.parse(input))
  .handler(async ({ data }) => {
    const ai = getGeminiClient();
    if (!ai) {
      return {
        ok: false as const,
        notConfigured: true as const,
        error:
          data.locale === "ar"
            ? "لم يتم ربط مفتاح Gemini API على الخادم بعد. أضف المتغير GEMINI_API_KEY في إعدادات الأسرار (Settings > Secrets) لتفعيل المساعد الذكي."
            : "Gemini API key is not configured on the server yet. Add GEMINI_API_KEY in Settings > Secrets to enable JARVIS.",
      };
    }

    const langRule =
      data.locale === "ar"
        ? "Always respond in clear, natural Arabic (Modern Standard Arabic) unless the user asks for another language."
        : "Respond in clear, concise English unless the user asks for another language.";

    const systemInstruction = [
      "You are J.A.R.V.I.S., a personal AI study assistant inside J.A.R.V.I.S. STUDY OS.",
      langRule,
      MODE_INSTRUCTIONS[data.mode],
      "Never fabricate grades, study hours, lesson completions, or exam results. Only reference data explicitly provided in the study context below.",
      data.contextSummary ? `\n--- STUDENT STUDY CONTEXT ---\n${data.contextSummary}\n--- END CONTEXT ---` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const transcript = (data.history ?? [])
      .map((turn) => `${turn.role === "user" ? "Student" : "JARVIS"}: ${turn.content}`)
      .join("\n\n");

    const finalInput = transcript
      ? `Previous conversation:\n${transcript}\n\nStudent: ${data.prompt}`
      : data.prompt;

    try {
      const interaction = await ai.interactions.create({
        model: MODEL,
        input: finalInput,
        system_instruction: systemInstruction,
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        return {
          ok: false as const,
          notConfigured: false as const,
          error:
            data.locale === "ar"
              ? "لم يُرجع النموذج نصًا. حاول إعادة صياغة سؤالك."
              : "The model returned an empty response. Try rephrasing your question.",
        };
      }

      return { ok: true as const, reply, model: MODEL };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return {
        ok: false as const,
        notConfigured: false as const,
        error:
          data.locale === "ar"
            ? `تعذّر الاتصال بـ Gemini: ${message}`
            : `Gemini request failed: ${message}`,
      };
    }
  });

const GenerateExamSchema = z.object({
  topic: z.string().min(1).max(300),
  count: z.number().int().min(1).max(15),
  locale: z.enum(["ar", "en"]),
  contextSummary: z.string().max(8000).optional(),
});

export const generateExamQuestions = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => GenerateExamSchema.parse(input))
  .handler(async ({ data }) => {
    const ai = getGeminiClient();
    if (!ai) {
      return {
        ok: false as const,
        notConfigured: true as const,
        error:
          data.locale === "ar"
            ? "لتوليد أسئلة بالذكاء الاصطناعي أضف GEMINI_API_KEY في Settings > Secrets، أو أضف أسئلتك يدويًا."
            : "Add GEMINI_API_KEY in Settings > Secrets to generate AI questions, or add questions manually.",
      };
    }

    const prompt = [
      `Create ${data.count} exam questions in ${data.locale === "ar" ? "Arabic" : "English"} about: "${data.topic}".`,
      "Mix multiple-choice (mcq with 4 options), true_false (options: True/False or صح/خطأ), and short_answer questions.",
      data.contextSummary ? `Use this study context:\n${data.contextSummary}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    try {
      const interaction = await ai.interactions.create({
        model: MODEL,
        input: prompt,
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "array",
            items: {
              type: "object",
              properties: {
                type: { type: "string", enum: ["mcq", "true_false", "short_answer"] },
                prompt: { type: "string" },
                options: { type: "array", items: { type: "string" } },
                answer: { type: "string" },
                explanation: { type: "string" },
              },
              required: ["type", "prompt", "answer"],
            },
          },
        },
      });

      const raw = interaction.output_text?.trim() || "[]";
      const parsed = JSON.parse(raw) as Array<{
        type: "mcq" | "true_false" | "short_answer";
        prompt: string;
        options?: string[];
        answer: string;
        explanation?: string;
      }>;

      const questions = parsed.map((q, idx) => ({
        id: `q-${Date.now()}-${idx}`,
        type: q.type,
        prompt: q.prompt,
        ...(q.options && q.options.length > 0 ? { options: q.options } : {}),
        answer: q.answer,
        ...(q.explanation ? { explanation: q.explanation } : {}),
      }));

      return { ok: true as const, questions };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return {
        ok: false as const,
        notConfigured: false as const,
        error: message,
      };
    }
  });

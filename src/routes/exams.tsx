import { createFileRoute } from "@tanstack/react-router";

import { ExamSimulatorModule } from "@/modules/exams/ExamSimulatorModule";

const title = "Exam Simulator · محاكي الاختبارات — J.A.R.V.I.S. STUDY OS";
const description = "Timed practice exams, saved results and a mistake bank.";

export const Route = createFileRoute("/exams")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ExamSimulatorModule,
});

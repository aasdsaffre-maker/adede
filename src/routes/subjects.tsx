import { createFileRoute } from "@tanstack/react-router";

import { SubjectsModule } from "@/modules/subjects/SubjectsModule";

const title = "Subject Database · قاعدة المواد — J.A.R.V.I.S. STUDY OS";
const description = "Every subject, unit, lesson and study file in one organised library.";

export const Route = createFileRoute("/subjects")({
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
  component: SubjectsModule,
});

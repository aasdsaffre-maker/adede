import { createFileRoute } from "@tanstack/react-router";

import { IntelligenceModule } from "@/modules/intelligence/IntelligenceModule";

const title = "JARVIS Intelligence · ذكاء جارفيس — J.A.R.V.I.S. STUDY OS";
const description = "Your AI study assistant with memory and optional voice.";

export const Route = createFileRoute("/intelligence")({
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
  component: IntelligenceModule,
});

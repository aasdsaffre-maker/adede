import { createFileRoute } from "@tanstack/react-router";

import { PerformanceLabModule } from "@/modules/performance/PerformanceLabModule";

const title = "Performance Lab · مختبر الأداء — J.A.R.V.I.S. STUDY OS";
const description = "Real study analytics built only from your saved activity.";

export const Route = createFileRoute("/performance")({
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
  component: PerformanceLabModule,
});

import { createFileRoute } from "@tanstack/react-router";

import { FocusChamberModule } from "@/modules/focus/FocusChamberModule";

const title = "Focus Chamber · غرفة التركيز — J.A.R.V.I.S. STUDY OS";
const description = "Distraction-free study sessions with a saved focus timer.";

export const Route = createFileRoute("/focus")({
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
  component: FocusChamberModule,
});

import { createFileRoute } from "@tanstack/react-router";

import { MissionControlModule } from "@/modules/mission/MissionControlModule";

const title = "Mission Control · إدارة المهام — J.A.R.V.I.S. STUDY OS";
const description = "Plan study missions, tasks and deadlines in J.A.R.V.I.S. STUDY OS.";

export const Route = createFileRoute("/mission-control")({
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
  component: MissionControlModule,
});

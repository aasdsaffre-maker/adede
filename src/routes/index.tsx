import { createFileRoute } from "@tanstack/react-router";

import { CommandCenter } from "@/modules/command/CommandCenter";

const title = "Command Center · مركز القيادة — J.A.R.V.I.S. STUDY OS";
const description =
  "Your study command center: goals, tasks, sessions, exams and alerts in one dashboard.";

// No og:image here, so hosting can supply the project's social preview.
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CommandCenter,
});

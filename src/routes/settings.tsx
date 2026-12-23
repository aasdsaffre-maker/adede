import { createFileRoute } from "@tanstack/react-router";

import { SettingsModule } from "@/modules/settings/SettingsModule";

const title = "System Settings · إعدادات النظام — J.A.R.V.I.S. STUDY OS";
const description = "Language, profile, notification and data preferences.";

export const Route = createFileRoute("/settings")({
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
  component: SettingsModule,
});

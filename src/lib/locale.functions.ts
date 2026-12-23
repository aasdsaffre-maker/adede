import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";

import { parseLocaleCookie } from "@/i18n/config";

/** Reads the visitor's saved language during server rendering so the first paint has the right direction. */
export const getServerLocale = createServerFn({ method: "GET" }).handler(async () =>
  parseLocaleCookie(getRequestHeader("cookie")),
);

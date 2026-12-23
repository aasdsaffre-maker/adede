import { describe, expect, it } from "vitest";

import { ar } from "@/i18n/ar";
import { DEFAULT_LOCALE, dirOf, parseLocaleCookie } from "@/i18n/config";
import { en } from "@/i18n/en";
import { MODULES } from "@/modules/registry";

function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, inner]) => [key, shape(inner)]),
    );
  }
  return typeof value;
}

describe("localization", () => {
  it("defaults to Arabic", () => {
    expect(DEFAULT_LOCALE).toBe("ar");
    expect(parseLocaleCookie(undefined)).toBe("ar");
    expect(parseLocaleCookie("other=1; jarvis_locale=fr")).toBe("ar");
  });

  it("restores a saved language preference", () => {
    expect(parseLocaleCookie("a=b; jarvis_locale=en")).toBe("en");
    expect(parseLocaleCookie("jarvis_locale=ar")).toBe("ar");
  });

  it("lays Arabic out right-to-left and English left-to-right", () => {
    expect(dirOf("ar")).toBe("rtl");
    expect(dirOf("en")).toBe("ltr");
  });

  it("translates every English entry into Arabic", () => {
    expect(shape(ar)).toEqual(shape(en));
  });
});

describe("module registry", () => {
  it("exposes all eight modules with unique paths", () => {
    expect(MODULES.map((module) => module.id)).toEqual([
      "command",
      "mission",
      "subjects",
      "focus",
      "performance",
      "intelligence",
      "exams",
      "settings",
    ]);
    expect(new Set(MODULES.map((module) => module.path)).size).toBe(8);
  });
});

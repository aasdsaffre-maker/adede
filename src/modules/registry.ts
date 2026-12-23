import {
  Activity,
  BrainCircuit,
  ClipboardCheck,
  Database,
  LayoutDashboard,
  Settings,
  Target,
  Timer,
  type LucideIcon,
} from "lucide-react";

export type ModuleId =
  | "command"
  | "mission"
  | "subjects"
  | "focus"
  | "performance"
  | "intelligence"
  | "exams"
  | "settings";

export type ModulePath =
  | "/"
  | "/mission-control"
  | "/subjects"
  | "/focus"
  | "/performance"
  | "/intelligence"
  | "/exams"
  | "/settings";

export interface ModuleDefinition {
  id: ModuleId;
  path: ModulePath;
  icon: LucideIcon;
  /** Implementation stage in roadmap.md that delivers this module's features. */
  stage: number;
  /** Two-digit index shown in the navigation HUD. */
  code: string;
}

/** Single source of truth for the eight modules: navigation, search and pages all read from here. */
export const MODULES: readonly ModuleDefinition[] = [
  { id: "command", path: "/", icon: LayoutDashboard, stage: 3, code: "01" },
  { id: "mission", path: "/mission-control", icon: Target, stage: 3, code: "02" },
  { id: "subjects", path: "/subjects", icon: Database, stage: 3, code: "03" },
  { id: "focus", path: "/focus", icon: Timer, stage: 4, code: "04" },
  { id: "performance", path: "/performance", icon: Activity, stage: 5, code: "05" },
  { id: "intelligence", path: "/intelligence", icon: BrainCircuit, stage: 6, code: "06" },
  { id: "exams", path: "/exams", icon: ClipboardCheck, stage: 7, code: "07" },
  { id: "settings", path: "/settings", icon: Settings, stage: 8, code: "08" },
];

export function getModule(id: ModuleId): ModuleDefinition {
  const found = MODULES.find((module) => module.id === id);
  if (!found) throw new Error(`Unknown module: ${id}`);
  return found;
}

export function findModuleByPath(pathname: string): ModuleDefinition | undefined {
  const exact = MODULES.find((module) => module.path === pathname);
  if (exact) return exact;
  return MODULES.find((module) => module.path !== "/" && pathname.startsWith(`${module.path}/`));
}

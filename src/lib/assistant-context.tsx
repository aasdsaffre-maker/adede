import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type { AiEyeState } from "@/components/jarvis/AiEye";
import { checkAiStatus } from "@/lib/jarvis-ai.functions";

interface AssistantContextValue {
  eyeState: AiEyeState;
  setEyeState: (state: AiEyeState) => void;
  aiConfigured: boolean | null;
  aiModel: string;
  micActive: boolean;
  setMicActive: (active: boolean) => void;
  refreshAiStatus: () => Promise<void>;
}

const AssistantContext = createContext<AssistantContextValue>({
  eyeState: "idle",
  setEyeState: () => {},
  aiConfigured: null,
  aiModel: "gemini-helium",
  micActive: false,
  setMicActive: () => {},
  refreshAiStatus: async () => {},
});

export function AssistantProvider({ children }: { children: ReactNode }) {
  const [eyeState, setEyeState] = useState<AiEyeState>("idle");
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [aiModel, setAiModel] = useState("gemini-helium");
  const [micActive, setMicActive] = useState(false);

  const refreshAiStatus = useCallback(async () => {
    try {
      const status = await checkAiStatus();
      setAiConfigured(status.configured);
      setAiModel(status.model);
    } catch {
      setAiConfigured(false);
    }
  }, []);

  useEffect(() => {
    void refreshAiStatus();
  }, [refreshAiStatus]);

  const value = useMemo<AssistantContextValue>(
    () => ({
      eyeState,
      setEyeState,
      aiConfigured,
      aiModel,
      micActive,
      setMicActive,
      refreshAiStatus,
    }),
    [eyeState, aiConfigured, aiModel, micActive, refreshAiStatus],
  );

  return <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAssistant() {
  return useContext(AssistantContext);
}

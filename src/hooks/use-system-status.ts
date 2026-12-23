import { useEffect, useState } from "react";

import { useAssistant } from "@/lib/assistant-context";
import { useAuth } from "@/lib/auth-context";

export type NetworkStatus = "checking" | "online" | "offline";

export interface SystemStatus {
  network: NetworkStatus;
  storageMode: "supabase" | "local";
  storageConnected: boolean;
  aiConfigured: boolean | null;
  microphoneActive: boolean;
}

export function useSystemStatus(): SystemStatus {
  const [network, setNetwork] = useState<NetworkStatus>("checking");
  const { aiConfigured, micActive } = useAssistant();
  const { user, isCloudConfigured } = useAuth();

  useEffect(() => {
    const update = () => setNetwork(navigator.onLine ? "online" : "offline");
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  const storageMode = isCloudConfigured && user ? "supabase" : "local";

  return {
    network,
    storageMode,
    storageConnected: true,
    aiConfigured,
    microphoneActive: micActive,
  };
}

import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from "react";

import { supabase } from "../lib/supabase";

type PremiumStatus = "loading" | "paid" | "unpaid" | "error";

type PremiumContextType = {
  status: PremiumStatus;
  isDemo: boolean;
  demoExpiresAt: string | null;
  refreshPremiumAccess: () => Promise<PremiumStatus>;
};

const PremiumAccessContext = createContext<PremiumContextType | undefined>(
  undefined,
);

type Props = {
  userId: string | null;
  enabled: boolean;
  children: ReactNode;
};

export function PremiumAccessProvider({ userId, enabled, children }: Props) {
  const [status, setStatus] = useState<PremiumStatus>("loading");
  const [isDemo, setIsDemo] = useState(false);
  const [demoExpiresAt, setDemoExpiresAt] = useState<string | null>(null);

  const refreshPremiumAccess = useCallback(async (): Promise<PremiumStatus> => {
    if (!userId || !enabled) {
      setStatus("loading");
      setIsDemo(false);
      setDemoExpiresAt(null);
      return "loading";
    }

    try {
      setStatus("loading");

      const { data, error } = await supabase
        .from("user_access")
        .select("is_paid, is_demo, demo_expires_at")
        .eq("user_id", userId)
        .maybeSingle();

      if (error) throw error;

      const hasPaidAccess = data?.is_paid === true;
      const hasActiveDemo =
        data?.is_demo === true &&
        Boolean(data?.demo_expires_at) &&
        new Date(data.demo_expires_at).getTime() > Date.now();

      const nextStatus: PremiumStatus =
        hasPaidAccess || hasActiveDemo ? "paid" : "unpaid";

      setIsDemo(!hasPaidAccess && hasActiveDemo);
      setDemoExpiresAt(
        !hasPaidAccess && hasActiveDemo ? (data?.demo_expires_at ?? null) : null,
      );
      setStatus(nextStatus);
      return nextStatus;
    } catch (error) {
      console.error("Premium access check failed:", error);
      setStatus("error");
      setIsDemo(false);
      setDemoExpiresAt(null);
      return "error";
    }
  }, [userId, enabled]);

  useEffect(() => {
    if (!userId || !enabled) {
      setStatus("loading");
      setIsDemo(false);
      setDemoExpiresAt(null);
      return;
    }

    refreshPremiumAccess();
  }, [userId, enabled, refreshPremiumAccess]);

  return (
    <PremiumAccessContext.Provider
      value={{ status, isDemo, demoExpiresAt, refreshPremiumAccess }}
    >
      {children}
    </PremiumAccessContext.Provider>
  );
}

export function usePremiumAccess() {
  const context = useContext(PremiumAccessContext);

  if (!context) {
    throw new Error(
      "usePremiumAccess must be used inside PremiumAccessProvider",
    );
  }

  return context;
}

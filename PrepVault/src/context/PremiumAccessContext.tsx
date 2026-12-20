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

  const refreshPremiumAccess = useCallback(async (): Promise<PremiumStatus> => {
    if (!userId || !enabled) {
      setStatus("loading");
      return "loading";
    }

    try {
      setStatus("loading");

      const { data, error } = await supabase
        .from("user_access")
        .select("is_paid")
        .eq("user_id", userId)
        .maybeSingle();

      if (error) throw error;

      const nextStatus: PremiumStatus =
        data?.is_paid === true ? "paid" : "unpaid";
      setStatus(nextStatus);
      return nextStatus;
    } catch (error) {
      console.error("Premium access check failed:", error);
      setStatus("error");
      return "error";
    }
  }, [userId, enabled]);

  useEffect(() => {
    if (!userId || !enabled) {
      setStatus("loading");
      return;
    }

    refreshPremiumAccess();
  }, [userId, enabled, refreshPremiumAccess]);

  return (
    <PremiumAccessContext.Provider value={{ status, refreshPremiumAccess }}>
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

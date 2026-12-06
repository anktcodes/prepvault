import { useRouter } from "expo-router";
import { ReactNode, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase } from "../lib/supabase";

interface PremiumGateProps {
  children?: ReactNode;
}

export default function PremiumGate({ children }: PremiumGateProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [isPaid, setIsPaid] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function checkAccess() {
      try {
        // Safety timeout so loading never hangs forever
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Timeout")), 4000),
        );

        const fetchPromise = (async () => {
          const {
            data: { user },
          } = await supabase.auth.getUser();

          if (!user) return false;

          const { data } = await supabase
            .from("user_access")
            .select("is_paid")
            .eq("user_id", user.id)
            .single();

          return data ? !!data.is_paid : false;
        })();

        const paidStatus = await Promise.race([fetchPromise, timeoutPromise]);

        if (isMounted) {
          setIsPaid(Boolean(paidStatus));
        }
      } catch (err) {
        console.log(
          "Premium check timeout or error, defaulting to free/unlocked:",
          err,
        );
        // Fallback: if offline or timeout, default to false or true depending on preference
        if (isMounted) setIsPaid(false);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    checkAccess();

    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={{ marginTop: 10, color: "#64748b", fontSize: 13 }}>
          Loading access...
        </Text>
      </SafeAreaView>
    );
  }

  if (!isPaid) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.card}>
          <View style={styles.iconBox}>
            <Text style={{ fontSize: 28 }}>🔒</Text>
          </View>
          <Text style={styles.title}>Premium Content Locked</Text>
          <Text style={styles.subtitle}>
            Unlock full access to all PYQs, mock tests, and topic-wise material
            with a single payment of ₹99.
          </Text>
          <Pressable
            style={styles.button}
            onPress={() => router.push("/upgrade" as any)}
          >
            <Text style={styles.buttonText}>Unlock Now — ₹99</Text>
          </Pressable>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
    justifyContent: "center",
    padding: 24,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f8fafc",
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 24,
    alignItems: "center",
    gap: 16,
    elevation: 3,
  },
  iconBox: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#eff6ff",
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1e293b",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    color: "#64748b",
    textAlign: "center",
    lineHeight: 20,
  },
  button: {
    backgroundColor: "#2563eb",
    borderRadius: 12,
    paddingVertical: 14,
    width: "100%",
    alignItems: "center",
    marginTop: 6,
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "bold",
  },
  backButton: {
    paddingVertical: 8,
  },
  backButtonText: {
    color: "#64748b",
    fontSize: 14,
    fontWeight: "600",
  },
});

import { useRouter } from "expo-router";
import { useThemedStyles } from "../context/ThemeContext";
import { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { usePremiumAccess } from "../context/PremiumAccessContext";

interface PremiumGateProps {
  children?: ReactNode;
}

export default function PremiumGate({ children }: PremiumGateProps) {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const { status, refreshPremiumAccess } = usePremiumAccess();

  if (status === "loading") {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={{ marginTop: 10, color: "#64748b", fontSize: 13 }}>
          Loading access...
        </Text>
      </SafeAreaView>
    );
  }

  if (status === "error") {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>Could Not Verify Access</Text>
          <Text style={styles.subtitle}>
            Please check your internet connection and try again.
          </Text>
          <Pressable style={styles.button} onPress={refreshPremiumAccess}>
            <Text style={styles.buttonText}>Retry</Text>
          </Pressable>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if (status !== "paid") {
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

const baseStyles = StyleSheet.create({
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

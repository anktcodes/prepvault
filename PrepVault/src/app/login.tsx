import Ionicons from "@expo/vector-icons/Ionicons";
import { useThemedStyles } from "../context/ThemeContext";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase } from "../lib/supabase";

WebBrowser.maybeCompleteAuthSession();

const redirectTo = "prepvault://google-auth";

const HIGHLIGHTS = [
  {
    icon: "document-text-outline" as const,
    text: "Complete CUET PG SCQP09 PYQ Archive",
  },
  {
    icon: "layers-outline" as const,
    text: "High-Weightage Topic-Wise Tests",
  },
  {
    icon: "shield-checkmark-outline" as const,
    text: "Actual Exam level difficulty.",
  },
];

export default function LoginScreen() {
  const styles = useThemedStyles(baseStyles);
  const [loading, setLoading] = useState(false);

  async function signInWithGoogle() {
    try {
      setLoading(true);

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          skipBrowserRedirect: true,
          queryParams: {
            prompt: "select_account",
          },
        },
      });

      if (error) throw error;
      if (!data.url) throw new Error("Could not start Google login.");

      const result = await WebBrowser.openAuthSessionAsync(
        data.url,
        redirectTo,
      );

      if (result.type === "success") {
        const params = Linking.parse(result.url).queryParams;
        const code = params?.code;

        if (typeof code !== "string") {
          throw new Error("Google login did not return an authorization code.");
        }

        const { error: exchangeError } =
          await supabase.auth.exchangeCodeForSession(code);

        if (exchangeError) throw exchangeError;
      }
    } catch (error: any) {
      Alert.alert("Login failed", error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <StatusBar barStyle="light-content" />

      {/* Top Indigo Hero Brand Section */}
      <View style={styles.heroSection}>
        <View style={styles.vaultBadge}>
          <View style={styles.vaultInner}>
            <Ionicons name="lock-closed" size={28} color="#ffffff" />
          </View>
        </View>

        <View style={styles.examPill}>
          <Text style={styles.examPillText}>CUET PG • SCQP09</Text>
        </View>

        <Text style={styles.title}>PrepVault</Text>
        <Text style={styles.subtitle}>
          Your focused CUET PG preparation vault for DU, JNU & top central
          universities.
        </Text>
      </View>

      {/* Bottom Elevated Auth Card */}
      <View style={styles.bottomSection}>
        <View style={styles.card}>
          <Text style={styles.cardHeading}>Get Started</Text>
          <Text style={styles.cardSubheading}>
            Sign in with your Google account to sync your progress and study
            library.
          </Text>

          {/* Feature Highlights */}
          <View style={styles.highlightsContainer}>
            {HIGHLIGHTS.map((item, index) => (
              <View key={index} style={styles.highlightRow}>
                <View style={styles.highlightIconBox}>
                  <Ionicons name={item.icon} size={16} color="#2563eb" />
                </View>
                <Text style={styles.highlightText}>{item.text}</Text>
              </View>
            ))}
          </View>

          {/* Google Sign-In Button */}
          <Pressable
            style={({ pressed }) => [
              styles.googleButton,
              pressed && styles.googleButtonPressed,
              loading && styles.googleButtonDisabled,
            ]}
            onPress={signInWithGoogle}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#1e1b4b" />
            ) : (
              <View style={styles.googleButtonContent}>
                <View style={styles.googleIconBadge}>
                  <Ionicons name="logo-google" size={18} color="#2563eb" />
                </View>
                <Text style={styles.googleButtonText}>
                  Continue with Google
                </Text>
              </View>
            )}
          </Pressable>

          <View style={styles.securityNote}>
            <Ionicons name="checkmark-circle" size={14} color="#15803d" />
            <Text style={styles.securityText}>
              Sign-in is secure and your data is private.
            </Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const baseStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1e1b4b",
  },
  heroSection: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 28,
    paddingTop: 16,
  },
  vaultBadge: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: "rgba(37, 99, 235, 0.25)",
    borderWidth: 1,
    borderColor: "rgba(96, 165, 250, 0.4)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 18,
  },
  vaultInner: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: "#2563eb",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#2563eb",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 6,
  },
  examPill: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
    marginBottom: 12,
  },
  examPillText: {
    color: "#fbbf24",
    fontSize: 11,
    fontWeight: "bold",
    letterSpacing: 1,
  },
  title: {
    fontSize: 34,
    fontWeight: "bold",
    color: "#ffffff",
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 14,
    color: "#cbd5e1",
    textAlign: "center",
    marginTop: 8,
    lineHeight: 20,
    maxWidth: 310,
  },
  bottomSection: {
    backgroundColor: "#f8fafc",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingHorizontal: 22,
    paddingTop: 26,
    paddingBottom: 20,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 22,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  cardHeading: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1e293b",
    marginBottom: 4,
  },
  cardSubheading: {
    fontSize: 13,
    color: "#64748b",
    lineHeight: 18,
    marginBottom: 18,
  },
  highlightsContainer: {
    backgroundColor: "#f8fafc",
    borderRadius: 12,
    padding: 14,
    gap: 10,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#f1f5f9",
  },
  highlightRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  highlightIconBox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: "#eff6ff",
    justifyContent: "center",
    alignItems: "center",
  },
  highlightText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#334155",
    flex: 1,
  },
  googleButton: {
    backgroundColor: "#ffffff",
    borderWidth: 1.5,
    borderColor: "#cbd5e1",
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 14,
    width: "100%",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  googleButtonPressed: {
    backgroundColor: "#f1f5f9",
  },
  googleButtonDisabled: {
    opacity: 0.7,
  },
  googleButtonContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  googleIconBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#eff6ff",
    justifyContent: "center",
    alignItems: "center",
  },
  googleButtonText: {
    color: "#1e293b",
    fontSize: 16,
    fontWeight: "bold",
  },
  securityNote: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 14,
  },
  securityText: {
    fontSize: 12,
    color: "#64748b",
  },
  footer: {
    color: "#64748b",
    textAlign: "center",
    marginTop: 16,
    fontSize: 11,
    lineHeight: 16,
    paddingHorizontal: 12,
  },
});

import { useLocalSearchParams, useRouter } from "expo-router";
import { usePremiumAccess } from "../../context/PremiumAccessContext";
import { useThemedStyles } from "../../context/ThemeContext";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function SampleTestResultScreen() {
  const styles = useThemedStyles(baseStyles);
  const { status } = usePremiumAccess();
  const isPaid = status === "paid";
  const router = useRouter();
  const params = useLocalSearchParams<{
    set?: string;
    attemptId?: string;
    score: string;
    correctCount: string;
    incorrectCount: string;
    unattemptedCount: string;
    total: string;
  }>();

  const isSet30 = params.set === "30";
  const score = parseInt(params.score || "0");
  const correct = parseInt(params.correctCount || "0");
  const incorrect = parseInt(params.incorrectCount || "0");
  const unattempted = parseInt(params.unattemptedCount || "0");
  const total = parseInt(params.total || (isSet30 ? "30" : "25"));
  const maxScore = total * 4;
  const accuracy =
    correct + incorrect > 0
      ? Math.round((correct / (correct + incorrect)) * 100)
      : 0;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {isSet30 ? "30-Q Free Mock Scorecard" : "Sample Test Scorecard"}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <View style={styles.scoreBadge}>
            <Text style={styles.scoreTitle}>Final Score</Text>
            <Text style={styles.scoreValue}>
              {score} <Text style={styles.maxScore}>/ {maxScore}</Text>
            </Text>
          </View>

          <View style={styles.statsGrid}>
            <View style={[styles.statBox, { backgroundColor: "#dcfce7" }]}>
              <Text style={[styles.statNum, { color: "#166534" }]}>
                {correct}
              </Text>
              <Text style={styles.statLabel}>Correct (+4)</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: "#fee2e2" }]}>
              <Text style={[styles.statNum, { color: "#991b1b" }]}>
                {incorrect}
              </Text>
              <Text style={styles.statLabel}>Incorrect (-1)</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: "#f1f5f9" }]}>
              <Text style={[styles.statNum, { color: "#334155" }]}>
                {unattempted}
              </Text>
              <Text style={styles.statLabel}>Unattempted</Text>
            </View>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Accuracy Rate</Text>
            <Text style={styles.summaryValue}>{accuracy}%</Text>
          </View>

          <Pressable
            style={styles.analysisButton}
            onPress={() => {
              if (isPaid) {
                router.replace({
                  pathname: "/analysis" as any,
                  params: params.attemptId
                    ? { attemptId: params.attemptId }
                    : {},
                });
              } else {
                router.push("/upgrade" as any);
              }
            }}
          >
            <Text style={styles.analysisButtonText}>
              {isPaid ? "View Full Analysis" : "🔒 Unlock Full Analysis"}
            </Text>
          </Pressable>

          <Pressable
            style={styles.homeButton}
            onPress={() => router.replace("/")}
          >
            <Text style={styles.homeButtonText}>Back to Home</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const baseStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc" },
  header: {
    backgroundColor: "#1e1b4b",
    paddingHorizontal: 20,
    paddingVertical: 16,
    alignItems: "center",
  },
  headerTitle: { fontSize: 18, fontWeight: "bold", color: "#ffffff" },
  content: { padding: 20 },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 24,
    gap: 20,
    elevation: 2,
  },
  scoreBadge: {
    backgroundColor: "#1e1b4b",
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    gap: 6,
  },
  scoreTitle: { color: "#94a3b8", fontSize: 14, fontWeight: "600" },
  scoreValue: { color: "#ffffff", fontSize: 38, fontWeight: "bold" },
  maxScore: { fontSize: 18, color: "#94a3b8" },
  statsGrid: { flexDirection: "row", gap: 10 },
  statBox: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
    gap: 4,
  },
  statNum: { fontSize: 20, fontWeight: "bold" },
  statLabel: { fontSize: 11, fontWeight: "600", color: "#475569" },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: "#f1f5f9",
  },
  summaryLabel: { fontSize: 15, color: "#64748b", fontWeight: "500" },
  summaryValue: { fontSize: 16, fontWeight: "bold", color: "#1e293b" },
  analysisButton: {
    backgroundColor: "#eff6ff",
    borderWidth: 1,
    borderColor: "#bfdbfe",
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: "center",
  },
  analysisButtonText: { color: "#1d4ed8", fontSize: 16, fontWeight: "bold" },
  homeButton: {
    backgroundColor: "#2563eb",
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 4,
  },
  homeButtonText: { color: "#ffffff", fontSize: 16, fontWeight: "bold" },
});

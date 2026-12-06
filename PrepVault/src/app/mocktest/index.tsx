import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import PremiumGate from "../../components/PremiumGate";

export default function MockTestIndex() {
  const router = useRouter();

  return (
    <PremiumGate>
      <SafeAreaView style={styles.container} edges={["top"]}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={22} color="#ffffff" />
          </Pressable>
          <Text style={styles.headerTitle}>Mock Tests</Text>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.main}>
            <Text style={styles.sectionHeading}>Available Mock Tests</Text>

            <Pressable
              style={styles.card}
              onPress={() => router.push("/mocktest/instructions" as any)}
            >
              <View style={styles.iconBox}>
                <Ionicons name="timer-outline" size={24} color="#2563eb" />
              </View>
              <View style={styles.textGroup}>
                <Text style={styles.cardTitle}>CUET PG Mock Test 2026</Text>
                <Text style={styles.cardSubtitle}>
                  75 Questions • 90 Minutes • +4 / -1 Marking
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    </PremiumGate>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc" },
  header: {
    backgroundColor: "#1e1b4b",
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  backButton: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: "bold", color: "#ffffff", flex: 1 },
  content: { padding: 20 },
  main: { width: "100%", maxWidth: 600, gap: 16, alignSelf: "center" },
  sectionHeading: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#1e293b",
    marginBottom: 4,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    gap: 14,
    elevation: 2,
  },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: "#eff6ff",
    justifyContent: "center",
    alignItems: "center",
  },
  textGroup: { flex: 1, gap: 4 },
  cardTitle: { fontSize: 16, fontWeight: "bold", color: "#1e293b" },
  cardSubtitle: { fontSize: 13, color: "#64748b" },
});

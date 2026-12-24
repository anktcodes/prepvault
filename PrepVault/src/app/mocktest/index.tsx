import Ionicons from "@expo/vector-icons/Ionicons";
import { useThemedStyles } from "../../context/ThemeContext";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import PremiumGate from "../../components/PremiumGate";
import {
  MOCK_TESTS_BY_YEAR,
  MOCK_TEST_YEARS,
} from "../../constants/mockTestData";

export default function MockTestIndex() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();

  return (
    <PremiumGate>
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={22} color="#ffffff" />
          </Pressable>
          <Text style={styles.headerTitle}>CBT Mock Tests</Text>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.main}>
            <Pressable
              style={({ pressed }) => [
                styles.card,
                { borderColor: "#2563eb", borderWidth: 1.5 },
                pressed && styles.cardPressed,
              ]}
              onPress={() => router.push("/mocktest/custom" as any)}
            >
              <View style={[styles.iconBox, { backgroundColor: "#dbeafe" }]}>
                <Ionicons name="shuffle" size={22} color="#1d4ed8" />
              </View>
              <View style={styles.textGroup}>
                <Text style={styles.cardTitle}>Randomize Mock Test (75 Q)</Text>
                <Text style={styles.cardSubtitle}>
                  Select papers • 75 Random Questions • 90 Mins
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#2563eb" />
            </Pressable>

            <Text style={styles.sectionHeading}>
              Full-Length PYQ Mock Tests (6)
            </Text>

            {MOCK_TEST_YEARS.map((year) => {
              const test = MOCK_TESTS_BY_YEAR[year];
              return (
                <Pressable
                  key={year}
                  style={({ pressed }) => [
                    styles.card,
                    pressed && styles.cardPressed,
                  ]}
                  onPress={() =>
                    router.push({
                      pathname: "/mocktest/instructions" as any,
                      params: { year },
                    })
                  }
                >
                  <View style={styles.iconBox}>
                    <Text style={styles.yearBadgeText}>{year}</Text>
                  </View>
                  <View style={styles.textGroup}>
                    <Text style={styles.cardTitle}>{test.title}</Text>
                    <Text style={styles.cardSubtitle}>
                      {test.totalQuestions} Questions • {test.durationMinutes}{" "}
                      Mins • +4 / -1
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </SafeAreaView>
    </PremiumGate>
  );
}

const baseStyles = StyleSheet.create({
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
  main: { width: "100%", maxWidth: 600, gap: 14, alignSelf: "center" },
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
  cardPressed: { opacity: 0.85, backgroundColor: "#f8fafc" },
  iconBox: {
    width: 52,
    height: 46,
    borderRadius: 12,
    backgroundColor: "#eff6ff",
    justifyContent: "center",
    alignItems: "center",
  },
  yearBadgeText: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#2563eb",
  },
  textGroup: { flex: 1, gap: 4 },
  cardTitle: { fontSize: 16, fontWeight: "bold", color: "#1e293b" },
  cardSubtitle: { fontSize: 13, color: "#64748b" },
});

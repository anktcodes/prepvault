import Ionicons from "@expo/vector-icons/Ionicons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import PremiumGate from "../../components/PremiumGate";
import {
  MOCK_TESTS_BY_YEAR,
  MOCK_TEST_YEARS,
  type MockTestYear,
} from "../../constants/mockTestData";
import { useTheme, useThemedStyles } from "../../context/ThemeContext";

export const CUSTOM_MOCK_STORAGE_KEY = "custom_mock_test_active";
export const CUSTOM_MOCK_TIMER_KEY = "mock_test_end_time_custom";
const TARGET_QUESTION_COUNT = 75;

export interface CustomMockQuestionRef {
  year: MockTestYear;
  questionNumber: number;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function CustomMockTestScreen() {
  const styles = useThemedStyles(baseStyles);
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const [selectedYears, setSelectedYears] = useState<MockTestYear[]>([
    ...MOCK_TEST_YEARS,
  ]);
  const [starting, setStarting] = useState(false);

  const totalPool = useMemo(
    () =>
      selectedYears.reduce(
        (sum, yr) => sum + MOCK_TESTS_BY_YEAR[yr].questions.length,
        0,
      ),
    [selectedYears],
  );

  const canStart = selectedYears.length > 0 && totalPool >= TARGET_QUESTION_COUNT;

  const toggleYear = (year: MockTestYear) => {
    setSelectedYears((prev) =>
      prev.includes(year) ? prev.filter((y) => y !== year) : [...prev, year],
    );
  };

  const handleSelectAll = () => {
    setSelectedYears([...MOCK_TEST_YEARS]);
  };

  const handleClearAll = () => {
    setSelectedYears([]);
  };

  const handleStart = async () => {
    if (!canStart) return;
    try {
      setStarting(true);
      const pool: CustomMockQuestionRef[] = [];
      for (const year of selectedYears) {
        const qs = MOCK_TESTS_BY_YEAR[year].questions;
        for (const q of qs) {
          pool.push({ year, questionNumber: q.questionNumber });
        }
      }

      const picked = shuffle(pool).slice(0, TARGET_QUESTION_COUNT);
      await AsyncStorage.setItem(
        CUSTOM_MOCK_STORAGE_KEY,
        JSON.stringify(picked),
      );
      await AsyncStorage.removeItem(CUSTOM_MOCK_TIMER_KEY);

      router.push({
        pathname: "/mocktest/exam" as any,
        params: { year: "custom" },
      });
    } catch (error: any) {
      Alert.alert(
        "Error",
        error?.message || "Could not generate randomized mock test.",
      );
    } finally {
      setStarting(false);
    }
  };

  return (
    <PremiumGate>
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={22} color="#ffffff" />
          </Pressable>
          <Text style={styles.headerTitle}>Randomize Mock Test</Text>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.main}>
            {/* Summary banner */}
            <View
              style={[
                styles.summaryCard,
                {
                  backgroundColor: isDark ? "#172554" : "#eff6ff",
                  borderColor: isDark ? "#1d4ed8" : "#bfdbfe",
                },
              ]}
            >
              <View style={styles.summaryIconBox}>
                <Ionicons name="shuffle" size={22} color="#2563eb" />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text
                  style={[
                    styles.summaryTitle,
                    { color: isDark ? "#dbeafe" : "#1e3a8a" },
                  ]}
                >
                  75 Random Questions • 90 Mins
                </Text>
                <Text
                  style={[
                    styles.summarySubtitle,
                    { color: isDark ? "#93c5fd" : "#1d4ed8" },
                  ]}
                >
                  Pick one or more PYQ papers below to build a shuffled mock.
                </Text>
              </View>
            </View>

            {/* Controls row */}
            <View style={styles.controlsRow}>
              <Text style={styles.sectionHeading}>
                Select Papers ({selectedYears.length}/{MOCK_TEST_YEARS.length})
              </Text>
              <View style={styles.quickActions}>
                <Pressable onPress={handleSelectAll} style={styles.chipButton}>
                  <Text style={styles.chipButtonText}>Select All</Text>
                </Pressable>
                <Pressable onPress={handleClearAll} style={styles.chipButton}>
                  <Text style={styles.chipButtonText}>Clear</Text>
                </Pressable>
              </View>
            </View>

            {/* Checkbox cards */}
            {MOCK_TEST_YEARS.map((year) => {
              const test = MOCK_TESTS_BY_YEAR[year];
              const isSelected = selectedYears.includes(year);
              return (
                <Pressable
                  key={year}
                  style={[
                    styles.paperCard,
                    isSelected && {
                      borderColor: "#2563eb",
                      backgroundColor: isDark ? "#172554" : "#eff6ff",
                    },
                  ]}
                  onPress={() => toggleYear(year)}
                >
                  <View
                    style={[
                      styles.checkbox,
                      isSelected && styles.checkboxSelected,
                    ]}
                  >
                    {isSelected && (
                      <Ionicons name="checkmark" size={16} color="#ffffff" />
                    )}
                  </View>
                  <View style={styles.paperTextGroup}>
                    <Text style={[styles.paperTitle, { color: colors.text }]}>
                      {test.title}
                    </Text>
                    <Text
                      style={[
                        styles.paperSubtitle,
                        { color: colors.textMuted },
                      ]}
                    >
                      {test.questions.length} Questions available
                    </Text>
                  </View>
                  <View style={styles.yearBadge}>
                    <Text style={styles.yearBadgeText}>{year}</Text>
                  </View>
                </Pressable>
              );
            })}

            {/* Pool count & CTA */}
            <View style={styles.footerCard}>
              <View style={styles.poolRow}>
                <Text style={styles.poolLabel}>Question Pool</Text>
                <Text
                  style={[
                    styles.poolValue,
                    !canStart && { color: "#dc2626" },
                  ]}
                >
                  {totalPool} selected
                </Text>
              </View>
              <Text style={styles.poolHint}>
                {selectedYears.length === 0
                  ? "Select at least 1 paper to generate a 75-question mock."
                  : totalPool < TARGET_QUESTION_COUNT
                    ? `Select papers with at least ${TARGET_QUESTION_COUNT} total questions.`
                    : `75 unique questions will be randomly picked from ${totalPool} questions.`}
              </Text>

              <Pressable
                style={[
                  styles.startButton,
                  (!canStart || starting) && styles.startButtonDisabled,
                ]}
                disabled={!canStart || starting}
                onPress={handleStart}
              >
                {starting ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <View style={styles.startInner}>
                    <Ionicons name="shuffle" size={18} color="#ffffff" />
                    <Text style={styles.startButtonText}>
                      Start 75-Question Random Mock
                    </Text>
                  </View>
                )}
              </Pressable>
            </View>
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
  content: { padding: 20, paddingBottom: 40 },
  main: { width: "100%", maxWidth: 600, gap: 12, alignSelf: "center" },
  summaryCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  summaryIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "rgba(37, 99, 235, 0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  summaryTitle: { fontSize: 15, fontWeight: "bold" },
  summarySubtitle: { fontSize: 12, lineHeight: 17 },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  sectionHeading: { fontSize: 15, fontWeight: "bold", color: "#1e293b" },
  quickActions: { flexDirection: "row", gap: 8 },
  chipButton: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: "#e2e8f0",
  },
  chipButtonText: { fontSize: 12, fontWeight: "600", color: "#334155" },
  paperCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    gap: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "#94a3b8",
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxSelected: {
    backgroundColor: "#2563eb",
    borderColor: "#2563eb",
  },
  paperTextGroup: { flex: 1, gap: 2 },
  paperTitle: { fontSize: 14, fontWeight: "bold" },
  paperSubtitle: { fontSize: 12 },
  yearBadge: {
    backgroundColor: "#eff6ff",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  yearBadgeText: { fontSize: 12, fontWeight: "bold", color: "#2563eb" },
  footerCard: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 16,
    gap: 10,
    marginTop: 6,
  },
  poolRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  poolLabel: { fontSize: 14, fontWeight: "600", color: "#475569" },
  poolValue: { fontSize: 15, fontWeight: "bold", color: "#16a34a" },
  poolHint: { fontSize: 12, color: "#64748b", lineHeight: 17 },
  startButton: {
    backgroundColor: "#2563eb",
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 4,
  },
  startButtonDisabled: { opacity: 0.45 },
  startInner: { flexDirection: "row", alignItems: "center", gap: 8 },
  startButtonText: { color: "#ffffff", fontSize: 15, fontWeight: "bold" },
});

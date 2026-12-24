import Ionicons from "@expo/vector-icons/Ionicons";
import ZoomableQuestionImage from "../../components/ZoomableQuestionImage";
import { useTheme, useThemedStyles } from "../../context/ThemeContext";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import {
  MOCK_TESTS_BY_YEAR,
  type MockQuestion,
  type MockTestYear,
} from "../../constants/mockTestData";
import {
  buildMockAttemptRecord,
  saveMockAttempt,
} from "../../lib/mockAnalysis";
import {
  CUSTOM_MOCK_STORAGE_KEY,
  CUSTOM_MOCK_TIMER_KEY,
  type CustomMockQuestionRef,
} from "./custom";

type QuestionStatus =
  | "unvisited"
  | "not-answered"
  | "answered"
  | "review"
  | "review-answered";

export default function MockTestExamScreen() {
  const styles = useThemedStyles(baseStyles, ["imageWrapper"]);
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ year?: string }>();
  const isCustom = params.year === "custom";
  const year = (
    params.year && params.year in MOCK_TESTS_BY_YEAR ? params.year : "2026_A"
  ) as MockTestYear;
  const displayYear = isCustom ? "Custom" : year;
  const baseMockTest = MOCK_TESTS_BY_YEAR[year];
  const durationMinutes = isCustom ? 90 : baseMockTest.durationMinutes;
  const testTitle = isCustom
    ? "Custom Randomized Mock Test (75 Q)"
    : baseMockTest.title;
  const timerStorageKey = isCustom
    ? CUSTOM_MOCK_TIMER_KEY
    : `mock_test_end_time_${year}`;

  const [customQuestions, setCustomQuestions] = useState<MockQuestion[] | null>(
    isCustom ? null : baseMockTest.questions,
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<{ [qId: number]: number }>({});
  const [statuses, setStatuses] = useState<{ [qId: number]: QuestionStatus }>(
    {},
  );
  const [timeLeft, setTimeLeft] = useState(durationMinutes * 60);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [imageError, setImageError] = useState(false);

  // Load shuffled question refs for custom mock mode
  useEffect(() => {
    if (!isCustom) {
      setCustomQuestions(baseMockTest.questions);
      return;
    }

    let cancelled = false;
    async function loadCustomQuestions() {
      try {
        const raw = await AsyncStorage.getItem(CUSTOM_MOCK_STORAGE_KEY);
        if (!raw) {
          if (!cancelled) {
            Alert.alert(
              "No Custom Mock Found",
              "Please select papers to generate a randomized mock test.",
              [{ text: "OK", onPress: () => router.replace("/mocktest/custom" as any) }],
            );
          }
          return;
        }
        const refs: CustomMockQuestionRef[] = JSON.parse(raw);
        const reconstructed: MockQuestion[] = [];
        refs.forEach((ref, idx) => {
          const paper = MOCK_TESTS_BY_YEAR[ref.year];
          const found = paper?.questions.find(
            (q) => q.questionNumber === ref.questionNumber,
          );
          if (found) {
            reconstructed.push({
              ...found,
              id: idx + 1,
              questionNumber: idx + 1,
            });
          }
        });
        if (!cancelled) {
          if (reconstructed.length === 0) {
            router.replace("/mocktest/custom" as any);
          } else {
            setCustomQuestions(reconstructed);
          }
        }
      } catch {
        if (!cancelled) router.replace("/mocktest/custom" as any);
      }
    }
    loadCustomQuestions();
    return () => {
      cancelled = true;
    };
  }, [isCustom, baseMockTest.questions, router]);

  const questions = customQuestions ?? [];
  const currentQ = questions[currentIndex];

  useEffect(() => {
    setImageError(false);
  }, [currentIndex, year]);

  const handleSubmitTest = useCallback(
    (isAutoSubmit = false) => {
      AsyncStorage.removeItem(timerStorageKey);

      const durationSecondsUsed = Math.max(
        0,
        durationMinutes * 60 - timeLeft,
      );
      const attempt = buildMockAttemptRecord({
        testType: "full",
        year: displayYear,
        title: testTitle,
        durationSecondsUsed,
        questions,
        answers,
      });
      void saveMockAttempt(attempt);

      router.replace({
        pathname: "/mocktest/result" as any,
        params: {
          year: displayYear,
          attemptId: attempt.id,
          autoSubmitted: isAutoSubmit ? "1" : "0",
          score: attempt.score.toString(),
          correctCount: attempt.correctCount.toString(),
          incorrectCount: attempt.incorrectCount.toString(),
          unattemptedCount: attempt.unattemptedCount.toString(),
          total: attempt.totalQuestions.toString(),
        },
      });
    },
    [
      answers,
      displayYear,
      durationMinutes,
      questions,
      router,
      testTitle,
      timeLeft,
      timerStorageKey,
    ],
  );

  // Persistent wall-clock timer scoped per mock test year
  useEffect(() => {
    if (questions.length === 0) return;
    let interval: ReturnType<typeof setInterval> | undefined;
    let isCancelled = false;

    async function initTimer() {
      let endTime = await AsyncStorage.getItem(timerStorageKey);
      const now = Date.now();

      if (!endTime) {
        endTime = (now + durationMinutes * 60 * 1000).toString();
        await AsyncStorage.setItem(timerStorageKey, endTime);
      }

      const endMs = parseInt(endTime, 10);
      const remaining = Math.max(0, Math.floor((endMs - now) / 1000));
      if (!isCancelled) {
        setTimeLeft(remaining);
      }

      if (remaining <= 0) {
        await AsyncStorage.removeItem(timerStorageKey);
        if (!isCancelled) handleSubmitTest(true);
        return;
      }

      interval = setInterval(() => {
        const left = Math.max(0, Math.floor((endMs - Date.now()) / 1000));
        if (!isCancelled) {
          setTimeLeft(left);
        }

        if (left <= 0) {
          if (interval) clearInterval(interval);
          AsyncStorage.removeItem(timerStorageKey);
          if (!isCancelled) handleSubmitTest(true);
        }
      }, 1000);
    }

    initTimer();

    return () => {
      isCancelled = true;
      if (interval) clearInterval(interval);
    };
  }, [durationMinutes, handleSubmitTest, questions.length, timerStorageKey]);

  // Mark current question as visited
  useEffect(() => {
    if (!currentQ) return;
    setStatuses((prev) => {
      if (!prev[currentQ.id] || prev[currentQ.id] === "unvisited") {
        return { ...prev, [currentQ.id]: "not-answered" };
      }
      return prev;
    });
  }, [currentIndex, currentQ]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleSelectOption = (optionIdx: number) => {
    setAnswers((prev) => ({ ...prev, [currentQ.id]: optionIdx }));
    setStatuses((prev) => ({
      ...prev,
      [currentQ.id]:
        prev[currentQ.id] === "review" ? "review-answered" : "answered",
    }));
  };

  const handleClearResponse = () => {
    setAnswers((prev) => {
      const copy = { ...prev };
      delete copy[currentQ.id];
      return copy;
    });
    setStatuses((prev) => ({ ...prev, [currentQ.id]: "not-answered" }));
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleSaveAndNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handleMarkForReview = () => {
    setStatuses((prev) => ({
      ...prev,
      [currentQ.id]:
        answers[currentQ.id] !== undefined ? "review-answered" : "review",
    }));
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  if (!currentQ) {
    return (
      <SafeAreaView
        style={[
          styles.container,
          { justifyContent: "center", alignItems: "center", gap: 12 },
        ]}
        edges={["top"]}
      >
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={{ color: colors.textMuted, fontSize: 14 }}>
          Generating randomized mock test...
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Top CBT Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>
            {isCustom ? "Random Mock Mix" : `Mock Test ${year}`}
          </Text>
          <Text style={styles.headerSub}>
            Q.{currentIndex + 1} of {questions.length}
          </Text>
        </View>

        <View style={styles.timerBadge}>
          <Ionicons name="time-outline" size={16} color="#fbbf24" />
          <Text style={styles.timerText}>{formatTime(timeLeft)}</Text>
        </View>

        <Pressable
          style={styles.paletteToggle}
          onPress={() => setIsSidebarOpen(!isSidebarOpen)}
        >
          <Ionicons name="grid-outline" size={20} color="#ffffff" />
        </Pressable>
      </View>

      <View style={styles.body}>
        {/* Question Area */}
        <ScrollView contentContainerStyle={styles.questionContainer}>
          <View style={styles.questionMetaRow}>
            <Text style={styles.sectionTag}>{currentQ.section}</Text>
            <Text style={styles.marksTag}>+4 / -1 Marks</Text>
          </View>

          {/* Reading Passage (if any, e.g. 2023 Q1-Q5) */}
          {currentQ.passageImageSource ? (
            <View
              style={{
                width: "100%",
                backgroundColor: "#ffffff",
                borderRadius: 12,
                borderWidth: 1,
                borderColor: "#e2e8f0",
                padding: 10,
                marginBottom: 12,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  color: "#475569",
                  marginBottom: 8,
                }}
              >
                Read the passage carefully:
              </Text>
              <ZoomableQuestionImage
                source={currentQ.passageImageSource}
                fallbackAspectRatio={1.1}
              />
            </View>
          ) : null}

          {/* Question Text (e.g. 2022 paper) */}
          {currentQ.questionText ? (
            <View
              style={{
                width: "100%",
                backgroundColor: colors.surface,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 16,
                marginBottom: currentQ.imageSource ? 12 : 0,
              }}
            >
              <Text
                style={{
                  fontSize: 15,
                  lineHeight: 23,
                  color: colors.text,
                  fontWeight: "500",
                }}
              >
                {currentQ.questionText}
              </Text>
            </View>
          ) : null}

          {/* Question Image */}
          {!currentQ.questionText || currentQ.imageSource ? (
            <View style={styles.imageWrapper}>
              {imageError || !currentQ.imageSource ? (
                <View style={styles.imageErrorBox}>
                  <Ionicons name="image-outline" size={40} color="#94a3b8" />
                  <Text style={styles.imageErrorText}>
                    Asset for {year} Q{currentIndex + 1} not added yet.
                  </Text>
                </View>
              ) : (
                <ZoomableQuestionImage
                  source={currentQ.imageSource}
                  fallbackAspectRatio={1.8}
                  onError={() => setImageError(true)}
                />
              )}
            </View>
          ) : null}

          {/* Options */}
          <View style={styles.optionsContainer}>
            {currentQ.options.map((opt, idx) => {
              const isSelected = answers[currentQ.id] === idx;
              return (
                <Pressable
                  key={idx}
                  style={[
                    styles.optionCard,
                    isSelected && styles.optionSelected,
                  ]}
                  onPress={() => handleSelectOption(idx)}
                >
                  <View
                    style={[
                      styles.radioCircle,
                      isSelected && styles.radioSelected,
                    ]}
                  >
                    {isSelected && <View style={styles.radioInner} />}
                  </View>
                  <Text
                    style={[
                      styles.optionText,
                      isSelected && styles.optionTextSelected,
                    ]}
                  >
                    {opt}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        {/* Question Palette Sidebar / Drawer */}
        {isSidebarOpen && (
          <View style={styles.sidebar}>
            <View style={styles.sidebarHeader}>
              <Text style={styles.sidebarTitle}>Question Palette</Text>
              <Pressable onPress={() => setIsSidebarOpen(false)}>
                <Ionicons name="close" size={22} color="#1e293b" />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.grid}>
              {questions.map((q, idx) => {
                const status = statuses[q.id] || "unvisited";
                let bg = "#e2e8f0";
                let fg = "#334155";

                if (status === "not-answered") {
                  bg = "#fee2e2";
                  fg = "#991b1b";
                } else if (status === "answered") {
                  bg = "#dcfce7";
                  fg = "#166534";
                } else if (status === "review") {
                  bg = "#f3e8ff";
                  fg = "#6b21a8";
                } else if (status === "review-answered") {
                  bg = "#c084fc";
                  fg = "#ffffff";
                }

                return (
                  <Pressable
                    key={q.id}
                    style={[
                      styles.gridItem,
                      { backgroundColor: bg },
                      currentIndex === idx && styles.gridItemActive,
                    ]}
                    onPress={() => {
                      setCurrentIndex(idx);
                      setIsSidebarOpen(false);
                    }}
                  >
                    <Text style={[styles.gridText, { color: fg }]}>
                      {idx + 1}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        )}
      </View>

      {/* Bottom Action Footer */}
      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom, 14) },
        ]}
      >
        <View style={styles.footerRow}>
          <Pressable
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={handleClearResponse}
          >
            <Ionicons name="close-circle-outline" size={16} color="#475569" />
            <Text style={styles.secondaryButtonText} numberOfLines={1}>
              Clear
            </Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.reviewButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={handleMarkForReview}
          >
            <Ionicons name="bookmark-outline" size={16} color="#6b21a8" />
            <Text style={styles.reviewButtonText} numberOfLines={1}>
              Mark Review
            </Text>
          </Pressable>
        </View>

        <View style={styles.footerRow}>
          <Pressable
            style={({ pressed }) => [
              styles.navButton,
              currentIndex === 0 && styles.buttonDisabled,
              pressed && currentIndex > 0 && styles.buttonPressed,
            ]}
            disabled={currentIndex === 0}
            onPress={handlePrev}
          >
            <Ionicons
              name="chevron-back"
              size={16}
              color={currentIndex === 0 ? "#94a3b8" : "#1e293b"}
            />
            <Text
              style={[
                styles.navButtonText,
                currentIndex === 0 && styles.buttonDisabledText,
              ]}
              numberOfLines={1}
            >
              Prev
            </Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              currentIndex === questions.length - 1 && styles.primaryDisabled,
              pressed &&
                currentIndex < questions.length - 1 &&
                styles.buttonPressed,
            ]}
            disabled={currentIndex === questions.length - 1}
            onPress={handleSaveAndNext}
          >
            <Text style={styles.primaryButtonText} numberOfLines={1}>
              Next
            </Text>
            <Ionicons name="chevron-forward" size={16} color="#ffffff" />
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.submitExamButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={() =>
              Alert.alert(
                "Submit Test",
                "Are you sure you want to finish and submit your test?",
                [
                  { text: "Cancel", style: "cancel" },
                  { text: "Submit", onPress: () => handleSubmitTest(false) },
                ],
              )
            }
          >
            <Text style={styles.submitExamText} numberOfLines={1}>
              Submit
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const baseStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc" },
  header: {
    backgroundColor: "#1e1b4b",
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: { fontSize: 16, fontWeight: "bold", color: "#ffffff" },
  headerSub: { fontSize: 12, color: "#94a3b8" },
  timerBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  timerText: { color: "#fbbf24", fontWeight: "bold", fontSize: 14 },
  paletteToggle: {
    padding: 6,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 8,
  },
  body: { flex: 1, flexDirection: "row" },
  questionContainer: { padding: 16, gap: 16 },
  questionMetaRow: { flexDirection: "row", justifyContent: "space-between" },
  sectionTag: {
    backgroundColor: "#eff6ff",
    color: "#2563eb",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    fontWeight: "600",
    fontSize: 12,
  },
  marksTag: { color: "#64748b", fontSize: 12, fontWeight: "600" },
  imageWrapper: {
    width: "100%",
    minHeight: 96,
    padding: 10,
    backgroundColor: "#ffffff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    overflow: "hidden",
    justifyContent: "center",
  },
  questionImage: {
    width: "100%",
    height: undefined,
  },
  imageErrorBox: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    gap: 8,
  },
  imageErrorText: {
    color: "#64748b",
    fontSize: 13,
    textAlign: "center",
  },
  optionsContainer: { gap: 10 },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    gap: 12,
  },
  optionSelected: { borderColor: "#2563eb", backgroundColor: "#eff6ff" },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#cbd5e1",
    justifyContent: "center",
    alignItems: "center",
  },
  radioSelected: { borderColor: "#2563eb" },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#2563eb",
  },
  optionText: { flex: 1, fontSize: 14, color: "#334155", fontWeight: "500" },
  optionTextSelected: { color: "#1d4ed8", fontWeight: "bold" },
  sidebar: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: 280,
    backgroundColor: "#ffffff",
    borderLeftWidth: 1,
    borderColor: "#e2e8f0",
    zIndex: 50,
    elevation: 10,
  },
  sidebarHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderColor: "#e2e8f0",
  },
  sidebarTitle: { fontSize: 16, fontWeight: "bold", color: "#1e293b" },
  grid: { flexDirection: "row", flexWrap: "wrap", padding: 12, gap: 8 },
  gridItem: {
    width: 40,
    height: 40,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  gridItemActive: { borderWidth: 2, borderColor: "#1e1b4b" },
  gridText: { fontSize: 13, fontWeight: "bold" },
  footer: {
    backgroundColor: "#ffffff",
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 14,
    borderTopWidth: 1,
    borderColor: "#e2e8f0",
    gap: 8,
  },
  footerRow: { flexDirection: "row", gap: 8 },
  buttonPressed: { opacity: 0.8 },
  secondaryButton: {
    flex: 1,
    height: 42,
    flexDirection: "row",
    backgroundColor: "#f1f5f9",
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
  },
  secondaryButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#334155",
    textAlign: "center",
  },
  reviewButton: {
    flex: 1,
    height: 42,
    flexDirection: "row",
    backgroundColor: "#f3e8ff",
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
  },
  reviewButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#6b21a8",
    textAlign: "center",
  },
  navButton: {
    flex: 1,
    height: 44,
    flexDirection: "row",
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    gap: 4,
  },
  navButtonText: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#1e293b",
    textAlign: "center",
  },
  buttonDisabled: {
    backgroundColor: "#f8fafc",
    borderColor: "#e2e8f0",
  },
  buttonDisabledText: { color: "#94a3b8" },
  primaryButton: {
    flex: 1,
    height: 44,
    flexDirection: "row",
    backgroundColor: "#2563eb",
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    gap: 4,
  },
  primaryDisabled: { opacity: 0.45 },
  primaryButtonText: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#ffffff",
    textAlign: "center",
  },
  submitExamButton: {
    flex: 1,
    height: 44,
    backgroundColor: "#1e1b4b",
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  submitExamText: {
    color: "#ffffff",
    fontWeight: "bold",
    fontSize: 13,
    textAlign: "center",
  },
});

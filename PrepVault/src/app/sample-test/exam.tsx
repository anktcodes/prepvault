import Ionicons from "@expo/vector-icons/Ionicons";
import ZoomableQuestionImage from "../../components/ZoomableQuestionImage";
import { useThemedStyles } from "../../context/ThemeContext";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
    Alert,
    Image,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { FREE_TEST_30_DATA } from "../../constants/freeTest30Data";
import { SAMPLE_TEST_DATA } from "../../constants/sampleTestData";
import {
  buildMockAttemptRecord,
  saveMockAttempt,
} from "../../lib/mockAnalysis";

type QuestionStatus =
  | "unvisited"
  | "not-answered"
  | "answered"
  | "review"
  | "review-answered";

export default function SampleTestExamScreen() {
  const styles = useThemedStyles(baseStyles, ["imageWrapper"]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ set?: string }>();
  const isSet30 = params.set === "30";
  const testData = isSet30 ? FREE_TEST_30_DATA : SAMPLE_TEST_DATA;
  const timerStorageKey = isSet30
    ? "free_test_30_end_time"
    : "sample_test_end_time";

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<{ [qId: number]: number }>({});
  const [statuses, setStatuses] = useState<{ [qId: number]: QuestionStatus }>(
    {},
  );
  const [timeLeft, setTimeLeft] = useState(testData.durationMinutes * 60);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const questions = testData.questions;
  const currentQ = questions[currentIndex];

  useEffect(() => {
    async function initTimer() {
      let endTime = await AsyncStorage.getItem(timerStorageKey);
      const now = Date.now();

      if (!endTime) {
        endTime = (now + testData.durationMinutes * 60 * 1000).toString();
        await AsyncStorage.setItem(timerStorageKey, endTime);
      }

      const remaining = Math.max(
        0,
        Math.floor((parseInt(endTime) - now) / 1000),
      );
      setTimeLeft(remaining);

      const interval = setInterval(() => {
        const left = Math.max(
          0,
          Math.floor((parseInt(endTime!) - Date.now()) / 1000),
        );
        setTimeLeft(left);

        if (left <= 0) {
          clearInterval(interval);
          AsyncStorage.removeItem(timerStorageKey);
          handleSubmitTest();
        }
      }, 1000);

      return () => clearInterval(interval);
    }
    initTimer();
  }, []);

  useEffect(() => {
    setStatuses((prev) => {
      if (!prev[currentQ.id] || prev[currentQ.id] === "unvisited") {
        return { ...prev, [currentQ.id]: "not-answered" };
      }
      return prev;
    });
  }, [currentIndex]);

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

  const handleSubmitTest = () => {
    AsyncStorage.removeItem(timerStorageKey);

    const durationSecondsUsed = Math.max(
      0,
      testData.durationMinutes * 60 - timeLeft,
    );
    const attempt = buildMockAttemptRecord({
      testType: "sample",
      year: isSet30 ? "Free 30" : "Sample",
      title: testData.title,
      durationSecondsUsed,
      questions,
      answers,
    });
    void saveMockAttempt(attempt);

    router.replace({
      pathname: "/sample-test/result" as any,
      params: {
        set: isSet30 ? "30" : "25",
        attemptId: attempt.id,
        score: attempt.score.toString(),
        correctCount: attempt.correctCount.toString(),
        incorrectCount: attempt.incorrectCount.toString(),
        unattemptedCount: attempt.unattemptedCount.toString(),
        total: attempt.totalQuestions.toString(),
      },
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>
            {isSet30 ? "Free 30-Q Mock" : "Sample CBT Test"}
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
        <ScrollView contentContainerStyle={styles.questionContainer}>
          <View style={styles.questionMetaRow}>
            <Text style={styles.sectionTag}>{currentQ.section}</Text>
            <Text style={styles.marksTag}>+4 / -1 Marks</Text>
          </View>

          <View style={styles.imageWrapper}>
            <ZoomableQuestionImage
              source={currentQ.imageSource}
              fallbackAspectRatio={1.8}
            />
          </View>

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
                "Are you sure you want to finish and submit your sample test?",
                [
                  { text: "Cancel", style: "cancel" },
                  { text: "Submit", onPress: handleSubmitTest },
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
  questionImage: { width: "100%", height: undefined },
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

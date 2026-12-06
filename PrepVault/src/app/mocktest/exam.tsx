import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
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
import { SafeAreaView } from "react-native-safe-area-context";
import { MOCK_TEST_2026 } from "../../constants/mockTestData";

type QuestionStatus =
  | "unvisited"
  | "not-answered"
  | "answered"
  | "review"
  | "review-answered";

export default function MockTestExamScreen() {
  const router = useRouter();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<{ [qId: number]: number }>({});
  const [statuses, setStatuses] = useState<{ [qId: number]: QuestionStatus }>(
    {},
  );
  const [timeLeft, setTimeLeft] = useState(90 * 60); // 90 minutes in seconds
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [imageError, setImageError] = useState(false);

  const questions = MOCK_TEST_2026.questions;
  const currentQ = questions[currentIndex];

  // Reset image error state when changing questions
  useEffect(() => {
    setImageError(false);
  }, [currentIndex]);

  // Persistent wall-clock timer initialization
  useEffect(() => {
    async function initTimer() {
      const STORAGE_KEY = "mock_test_end_time";
      let endTime = await AsyncStorage.getItem(STORAGE_KEY);
      const now = Date.now();

      if (!endTime) {
        endTime = (now + 90 * 60 * 1000).toString();
        await AsyncStorage.setItem(STORAGE_KEY, endTime);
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
          AsyncStorage.removeItem(STORAGE_KEY);
          handleSubmitTest(true);
        }
      }, 1000);

      return () => clearInterval(interval);
    }
    initTimer();
  }, []);

  // Mark current question as visited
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

  const handleSubmitTest = (isAutoSubmit = false) => {
    AsyncStorage.removeItem("mock_test_end_time");

    let score = 0;
    let correctCount = 0;
    let incorrectCount = 0;
    let unattemptedCount = 0;

    questions.forEach((q) => {
      const userAns = answers[q.id];
      if (userAns === undefined) {
        unattemptedCount++;
      } else if (userAns === q.correctOption) {
        correctCount++;
        score += 4;
      } else {
        incorrectCount++;
        score -= 1;
      }
    });

    router.replace({
      pathname: "/mocktest/result" as any,
      params: {
        score: score.toString(),
        correctCount: correctCount.toString(),
        incorrectCount: incorrectCount.toString(),
        unattemptedCount: unattemptedCount.toString(),
        total: questions.length.toString(),
      },
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Top CBT Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Mock Test 2026</Text>
          <Text style={styles.headerSub}>Q.{currentIndex + 1} of 75</Text>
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

          {/* Question Image fetched from Supabase */}
          <View style={styles.imageWrapper}>
            {imageError ? (
              <View style={styles.imageErrorBox}>
                <Ionicons name="image-outline" size={40} color="#94a3b8" />
                <Text style={styles.imageErrorText}>
                  Image &quot;q{currentIndex + 1}.jpg&quot; not found in
                  Supabase storage yet.
                </Text>
              </View>
            ) : (
              <Image
                source={currentQ.imageSource}
                style={styles.questionImage}
                resizeMode="contain"
                onError={() => setImageError(true)}
              />
            )}
          </View>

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
                    ({String.fromCharCode(65 + idx)}) {opt}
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
      <View style={styles.footer}>
        <View style={styles.footerRow}>
          <Pressable
            style={styles.secondaryButton}
            onPress={handleClearResponse}
          >
            <Text style={styles.secondaryButtonText}>Clear</Text>
          </Pressable>
          <Pressable
            style={styles.secondaryButton}
            onPress={handleMarkForReview}
          >
            <Text style={styles.secondaryButtonText}>Mark Review</Text>
          </Pressable>
          <Pressable style={styles.primaryButton} onPress={handleSaveAndNext}>
            <Text style={styles.primaryButtonText}>Save & Next</Text>
          </Pressable>
        </View>

        <Pressable
          style={styles.submitExamButton}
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
          <Text style={styles.submitExamText}>Submit Test</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
    height: 240,
    backgroundColor: "#ffffff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    overflow: "hidden",
  },
  questionImage: {
    width: "100%",
    height: "100%",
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
  optionText: { fontSize: 15, color: "#334155", fontWeight: "500" },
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
    padding: 12,
    borderTopWidth: 1,
    borderColor: "#e2e8f0",
    gap: 10,
  },
  footerRow: { flexDirection: "row", gap: 8 },
  secondaryButton: {
    flex: 1,
    backgroundColor: "#f1f5f9",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  secondaryButtonText: { fontSize: 13, fontWeight: "bold", color: "#334155" },
  primaryButton: {
    flex: 1.5,
    backgroundColor: "#2563eb",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  primaryButtonText: { fontSize: 13, fontWeight: "bold", color: "#ffffff" },
  submitExamButton: {
    backgroundColor: "#1e1b4b",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  submitExamText: { color: "#ffffff", fontWeight: "bold", fontSize: 14 },
});

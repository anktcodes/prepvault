import Ionicons from "@expo/vector-icons/Ionicons";
import { useThemedStyles } from "../../context/ThemeContext";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  MOCK_TESTS_BY_YEAR,
  type MockTestYear,
} from "../../constants/mockTestData";

export default function MockTestInstructions() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const params = useLocalSearchParams<{ year?: string }>();
  const year = (
    params.year && params.year in MOCK_TESTS_BY_YEAR ? params.year : "2026_A"
  ) as MockTestYear;
  const mockTest = MOCK_TESTS_BY_YEAR[year];

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={22} color="#ffffff" />
        </Pressable>
        <Text style={styles.headerTitle}>Instructions & Syllabus</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.title}>{mockTest.title}</Text>
          <Text style={styles.subtitle}>
            Please read the instructions carefully before starting your test.
          </Text>

          <View style={styles.divider} />

          <Text style={styles.sectionHeading}>
            Exam Pattern & Marking Scheme
          </Text>
          <View style={styles.bulletList}>
            <Text style={styles.bullet}>
              • Total Questions: {mockTest.totalQuestions}
            </Text>
            <Text style={styles.bullet}>
              • Duration: {mockTest.durationMinutes} Minutes (Timer will keep
              running continuously)
            </Text>
            <Text style={styles.bullet}>
              • Correct Answer:{" "}
              <Text style={{ color: "#16a34a", fontWeight: "bold" }}>
                +4 Marks
              </Text>
            </Text>
            <Text style={styles.bullet}>
              • Incorrect Answer:{" "}
              <Text style={{ color: "#dc2626", fontWeight: "bold" }}>
                -1 Mark
              </Text>
            </Text>
            <Text style={styles.bullet}>• Unattempted: 0 Marks</Text>
          </View>

          <Text style={styles.sectionHeading}>Syllabus Covered</Text>
          {mockTest.syllabus.map((item, idx) => (
            <Text key={idx} style={styles.syllabusText}>
              ✓ {item}
            </Text>
          ))}

          <Pressable
            style={styles.startButton}
            onPress={() =>
              router.push({
                pathname: "/mocktest/exam" as any,
                params: { year },
              })
            }
          >
            <Text style={styles.startButtonText}>I am ready to begin</Text>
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
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  backButton: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: "bold", color: "#ffffff", flex: 1 },
  content: { padding: 20 },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 22,
    gap: 16,
    elevation: 2,
  },
  title: { fontSize: 20, fontWeight: "bold", color: "#1e293b" },
  subtitle: { fontSize: 14, color: "#64748b" },
  divider: { height: 1, backgroundColor: "#f1f5f9" },
  sectionHeading: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#1e293b",
    marginTop: 6,
  },
  bulletList: { gap: 6 },
  bullet: { fontSize: 14, color: "#334155" },
  syllabusText: { fontSize: 13, color: "#475569", lineHeight: 20 },
  startButton: {
    backgroundColor: "#2563eb",
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 10,
  },
  startButtonText: { color: "#ffffff", fontSize: 16, fontWeight: "bold" },
});

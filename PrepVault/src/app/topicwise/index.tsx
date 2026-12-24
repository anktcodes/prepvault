import Ionicons from "@expo/vector-icons/Ionicons";
import { useThemedStyles } from "../../context/ThemeContext";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import PremiumGate from "../../components/PremiumGate";

const subjects = [
  {
    key: "Maths",
    title: "Mathematics",
    subtitle: "Algebra, Set Theory, Calculus & Coordinate Geometry",
    icon: "calculator-outline" as const,
    route: "/topicwise/maths" as const,
  },
  {
    key: "Computer",
    title: "Computer Science",
    subtitle: "OS, Data Structures, Digital Logic & Fundamentals",
    icon: "code-slash-outline" as const,
    route: "/topicwise/computer" as const,
  },
  {
    key: "Reasoning",
    title: "Reasoning & Aptitude",
    subtitle: "Verbal, Analytical, Pattern Trends & Decision Making",
    icon: "bulb-outline" as const,
    route: "/topicwise/reasoning" as const,
  },
];

export default function TopicwiseIndex() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();

  return (
    <PremiumGate>
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={22} color="#ffffff" />
          </Pressable>
          <Text style={styles.headerTitle}>Topicwise PYQs</Text>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.main}>
            <Text style={styles.sectionHeading}>
              Practice by Subject
            </Text>

            {subjects.map((subject) => (
              <Pressable
                key={subject.key}
                style={({ pressed }) => [
                  styles.item,
                  pressed && styles.itemPressed,
                ]}
                onPress={() => router.push(subject.route)}
              >
                <View style={styles.iconBox}>
                  <Ionicons name={subject.icon} size={22} color="#2563eb" />
                </View>
                <View style={styles.textGroup}>
                  <Text style={styles.itemText}>{subject.title}</Text>
                  <Text style={styles.itemSubtext}>{subject.subtitle}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
              </Pressable>
            ))}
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
    fontSize: 15,
    fontWeight: "bold",
    color: "#475569",
    marginBottom: 2,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    gap: 14,
    elevation: 2,
  },
  itemPressed: { opacity: 0.85, backgroundColor: "#f8fafc" },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#eff6ff",
    justifyContent: "center",
    alignItems: "center",
  },
  textGroup: { flex: 1, gap: 3 },
  itemText: { fontSize: 16, fontWeight: "bold", color: "#1e293b" },
  itemSubtext: { fontSize: 13, color: "#64748b" },
});

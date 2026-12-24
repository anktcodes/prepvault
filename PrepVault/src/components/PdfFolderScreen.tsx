import Ionicons from "@expo/vector-icons/Ionicons";
import { useThemedStyles } from "../context/ThemeContext";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  fetchFilesFromFolderResult,
  type StorageFile,
} from "../lib/storage";

interface PdfFolderScreenProps {
  title: string;
  folderPath: string; // e.g., "pyq/2022" or "topicwise/computer" or "" for bucket root
  bucketName?: string; // defaults to "pdf-library"
}

export default function PdfFolderScreen({
  title,
  folderPath,
  bucketName = "pdf-library",
}: PdfFolderScreenProps) {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const [files, setFiles] = useState<StorageFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadFiles = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const { files: results, error } = await fetchFilesFromFolderResult(
      folderPath,
      bucketName,
    );
    setFiles(results);
    setErrorMsg(error);
    setLoading(false);
  }, [folderPath, bucketName]);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={22} color="#ffffff" />
        </Pressable>
        <Text style={styles.headerTitle}>{title}</Text>
      </View>

      {/* Content */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>Loading PDFs from storage...</Text>
        </View>
      ) : errorMsg ? (
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={48} color="#f59e0b" />
          <Text style={styles.emptyTitle}>Couldn&apos;t load PDFs</Text>
          <Text style={styles.emptySubtitle}>{errorMsg}</Text>
          <Pressable style={styles.retryButton} onPress={loadFiles}>
            <Ionicons name="refresh" size={18} color="#ffffff" />
            <Text style={styles.retryButtonText}>Retry</Text>
          </Pressable>
        </View>
      ) : files.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="folder-open-outline" size={48} color="#94a3b8" />
          <Text style={styles.emptyTitle}>No PDFs found</Text>
          <Text style={styles.emptySubtitle}>
            Upload PDF files to &quot;
            {folderPath ? `${bucketName}/${folderPath}` : bucketName}&quot; in
            your Supabase Storage.
          </Text>
          <Pressable style={styles.retryButton} onPress={loadFiles}>
            <Ionicons name="refresh" size={18} color="#ffffff" />
            <Text style={styles.retryButtonText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={files}
          keyExtractor={(item) => item.name}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Pressable
              style={styles.card}
              onPress={() =>
                router.push({
                  pathname: "/reader",
                  params: { url: item.url, title: item.title },
                })
              }
            >
              <View style={styles.iconBox}>
                <Ionicons name="document-text" size={22} color="#2563eb" />
              </View>
              <View style={styles.textGroup}>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.cardSubtitle}>PDF Document</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const baseStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  header: {
    backgroundColor: "#1e1b4b",
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#ffffff",
    flex: 1,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 30,
    gap: 10,
  },
  loadingText: {
    color: "#64748b",
    fontSize: 14,
    marginTop: 8,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1e293b",
    marginTop: 8,
  },
  emptySubtitle: {
    fontSize: 13,
    color: "#64748b",
    textAlign: "center",
    lineHeight: 18,
  },
  list: {
    padding: 20,
    gap: 12,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    gap: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 2,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "#eff6ff",
    justifyContent: "center",
    alignItems: "center",
  },
  textGroup: {
    flex: 1,
    gap: 2,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#1e293b",
  },
  cardSubtitle: {
    fontSize: 12,
    color: "#64748b",
  },
  retryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 10,
    backgroundColor: "#2563eb",
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 12,
  },
  retryButtonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
});

import { useEffect, useState } from "react";
import { useThemedStyles } from "../context/ThemeContext";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import Ionicons from "@expo/vector-icons/Ionicons";
import * as FileSystem from "expo-file-system/legacy";
import { useLocalSearchParams, useRouter } from "expo-router";
import { PdfView } from "react-native-pdf-jsi";
import { SafeAreaView } from "react-native-safe-area-context";

import ScreenProtection from "../components/ScreenProtection";

export default function ReaderScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const { url, title } = useLocalSearchParams<{
    url: string;
    title: string;
  }>();

  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [localUri, setLocalUri] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const pdfUrl = Array.isArray(url) ? url[0] : url;
  const pdfTitle = Array.isArray(title) ? title[0] : title || "Document Reader";

  useEffect(() => {
    async function downloadPdfLocally() {
      if (!pdfUrl) return;

      try {
        setLoading(true);
        setErrorMsg(null);

        const baseDir =
          FileSystem.cacheDirectory || FileSystem.documentDirectory;
        if (!baseDir) {
          throw new Error("Local file system directory is unavailable");
        }

        const filename =
          pdfUrl.split("/").pop()?.split("?")[0] || `doc_${Date.now()}.pdf`;
        const fileUri = `${baseDir}${filename}`;

        // Download file securely from Supabase signed URL into sandbox cache
        const downloadResult = await FileSystem.downloadAsync(pdfUrl, fileUri);

        if (downloadResult.status === 200) {
          setLocalUri(downloadResult.uri);
        } else {
          throw new Error(
            `Failed to download document (HTTP ${downloadResult.status})`,
          );
        }
      } catch (err: any) {
        console.error("Local PDF Cache Error:", err);
        setErrorMsg(err.message || "Could not load document.");
        setLoading(false);
      }
    }

    downloadPdfLocally();
  }, [pdfUrl]);

  if (!pdfUrl) {
    return (
      <SafeAreaView style={styles.container}>
        <ScreenProtection />
        <View style={styles.center}>
          <Text style={styles.error}>PDF not found.</Text>
          <Pressable onPress={() => router.back()} style={styles.retryButton}>
            <Text style={styles.retryText}>‹ Back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScreenProtection />

      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={20} color="#2563eb" />
          <Text style={styles.back}>Back</Text>
        </Pressable>

        <Text style={styles.title} numberOfLines={1}>
          {pdfTitle}
        </Text>

        <Text style={styles.pages}>
          {page}/{pageCount || "..."}
        </Text>
      </View>

      {/* Native PDF View */}
      <View style={styles.viewerContainer}>
        {(loading || !localUri) && !errorMsg && (
          <View style={styles.loaderOverlay}>
            <ActivityIndicator size="large" color="#2563eb" />
            <Text style={styles.loadingText}>Loading secure document...</Text>
          </View>
        )}

        {errorMsg ? (
          <View style={styles.center}>
            <Text style={styles.error}>Error: {errorMsg}</Text>
            <Pressable onPress={() => router.back()} style={styles.retryButton}>
              <Text style={styles.retryText}>Go Back</Text>
            </Pressable>
          </View>
        ) : localUri ? (
          <PdfView
            style={styles.pdf}
            source={{ uri: localUri }}
            fitPolicy="width"
            onLoad={({ pageCount }) => {
              setPageCount(pageCount);
              setLoading(false);
            }}
            onPageChange={({ page }) => setPage(page + 1)}
            onError={(error) => {
              console.log("PDF Render Error:", error.message);
              setLoading(false);
              setErrorMsg(error.message);
            }}
          />
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const baseStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
    gap: 10,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  back: {
    fontSize: 15,
    color: "#2563eb",
    fontWeight: "600",
  },
  title: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#1e293b",
    flex: 1,
    textAlign: "center",
  },
  pages: {
    fontSize: 14,
    color: "#64748b",
    fontWeight: "500",
  },
  viewerContainer: {
    flex: 1,
    backgroundColor: "#e2e8f0",
  },
  pdf: {
    flex: 1,
    width: "100%",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  error: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#ef4444",
    marginBottom: 12,
  },
  retryButton: {
    backgroundColor: "#2563eb",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryText: {
    color: "#ffffff",
    fontWeight: "600",
  },
  loaderOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#ffffff",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
    gap: 10,
  },
  loadingText: {
    color: "#64748b",
    fontSize: 14,
    fontWeight: "500",
  },
});

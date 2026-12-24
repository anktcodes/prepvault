import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ImageLoadEvent,
  type ImageSourcePropType,
} from "react-native";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import {
  ensureQuestionImageCached,
  getCachedQuestionImageUriSync,
  isRemoteQuestionImage,
  type RemoteQuestionImageSource,
} from "../lib/questionImageCache";

interface ZoomableQuestionImageProps {
  source: ImageSourcePropType | RemoteQuestionImageSource;
  fallbackAspectRatio?: number;
  onError?: () => void;
}

export default function ZoomableQuestionImage({
  source,
  fallbackAspectRatio = 1.8,
  onError,
}: ZoomableQuestionImageProps) {
  const [modalVisible, setModalVisible] = useState(false);

  const remotePath = isRemoteQuestionImage(source) ? source.storagePath : null;
  const [resolvedUri, setResolvedUri] = useState<string | null>(() =>
    remotePath ? getCachedQuestionImageUriSync(remotePath) : null,
  );
  const [loadingRemote, setLoadingRemote] = useState<boolean>(
    () => remotePath !== null && !getCachedQuestionImageUriSync(remotePath),
  );
  const [dynamicRatio, setDynamicRatio] = useState<number | null>(null);

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);

  // Resolve remote Supabase image from local persistent cache (or download lazily)
  useEffect(() => {
    setDynamicRatio(null);
    if (!remotePath) {
      setResolvedUri(null);
      setLoadingRemote(false);
      return;
    }

    const syncUri = getCachedQuestionImageUriSync(remotePath);
    if (syncUri) {
      setResolvedUri(syncUri);
      setLoadingRemote(false);
      return;
    }

    let cancelled = false;
    setLoadingRemote(true);
    setResolvedUri(null);

    ensureQuestionImageCached(remotePath).then((uri) => {
      if (cancelled) return;
      if (uri) {
        setResolvedUri(uri);
        setLoadingRemote(false);
      } else {
        setLoadingRemote(false);
        onError?.();
      }
    });

    return () => {
      cancelled = true;
    };
  }, [remotePath]);

  // Measure remote/local file:// image dimensions dynamically
  useEffect(() => {
    if (!resolvedUri) return;
    let cancelled = false;
    Image.getSize(
      resolvedUri,
      (width, height) => {
        if (!cancelled && width > 0 && height > 0) {
          setDynamicRatio(width / height);
        }
      },
      () => {
        // Fallback ratio will be used until onLoad provides dimensions
      },
    );
    return () => {
      cancelled = true;
    };
  }, [resolvedUri]);

  const effectiveSource: ImageSourcePropType | null = remotePath
    ? resolvedUri
      ? { uri: resolvedUri }
      : null
    : (source as ImageSourcePropType);

  let aspectRatio = fallbackAspectRatio;
  if (dynamicRatio && dynamicRatio > 0) {
    aspectRatio = dynamicRatio;
  } else if (!remotePath && effectiveSource) {
    const resolved = Image.resolveAssetSource(effectiveSource);
    if (resolved?.width && resolved?.height) {
      aspectRatio = resolved.width / resolved.height;
    }
  }

  const handleLoad = (e: ImageLoadEvent) => {
    const { width, height } = e.nativeEvent?.source ?? {};
    if (width > 0 && height > 0) {
      setDynamicRatio(width / height);
    }
  };

  const resetZoom = () => {
    scale.value = withTiming(1);
    savedScale.value = 1;
    translateX.value = withTiming(0);
    translateY.value = withTiming(0);
    savedX.value = 0;
    savedY.value = 0;
  };

  const openModal = () => {
    if (!effectiveSource) return;
    scale.value = 1;
    savedScale.value = 1;
    translateX.value = 0;
    translateY.value = 0;
    savedX.value = 0;
    savedY.value = 0;
    setModalVisible(true);
  };

  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      const next = savedScale.value * e.scale;
      scale.value = Math.min(Math.max(next, 1), 4);
    })
    .onEnd(() => {
      savedScale.value = scale.value;
      if (scale.value <= 1.05) {
        scale.value = withTiming(1);
        savedScale.value = 1;
        translateX.value = withTiming(0);
        translateY.value = withTiming(0);
        savedX.value = 0;
        savedY.value = 0;
      }
    });

  const panGesture = Gesture.Pan()
    .onUpdate((e) => {
      if (scale.value > 1) {
        translateX.value = savedX.value + e.translationX;
        translateY.value = savedY.value + e.translationY;
      }
    })
    .onEnd(() => {
      savedX.value = translateX.value;
      savedY.value = translateY.value;
    });

  const doubleTapGesture = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (scale.value > 1.2) {
        scale.value = withTiming(1);
        savedScale.value = 1;
        translateX.value = withTiming(0);
        translateY.value = withTiming(0);
        savedX.value = 0;
        savedY.value = 0;
      } else {
        scale.value = withTiming(2.4);
        savedScale.value = 2.4;
      }
    });

  const composed = Gesture.Simultaneous(
    pinchGesture,
    panGesture,
    doubleTapGesture,
  );

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  if (loadingRemote || !effectiveSource) {
    return (
      <View style={styles.loadingBox}>
        <ActivityIndicator size="small" color="#2563eb" />
        <Text style={styles.loadingText}>Loading question...</Text>
      </View>
    );
  }

  return (
    <>
      <Pressable onPress={openModal} style={styles.inlinePress}>
        <Image
          source={effectiveSource}
          style={[styles.inlineImage, { aspectRatio }]}
          resizeMode="contain"
          onLoad={handleLoad}
          onError={onError}
        />
        <View style={styles.zoomHint}>
          <Ionicons name="expand-outline" size={12} color="#334155" />
          <Text style={styles.zoomHintText}>Zoom</Text>
        </View>
      </Pressable>

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <GestureHandlerRootView style={styles.modalBackdrop}>
          <View style={styles.modalTopBar}>
            <Text style={styles.modalHint}>
              Pinch or double-tap to zoom
            </Text>
            <View style={styles.modalActions}>
              <Pressable onPress={resetZoom} style={styles.iconBtn}>
                <Ionicons name="refresh" size={20} color="#ffffff" />
              </Pressable>
              <Pressable
                onPress={() => setModalVisible(false)}
                style={styles.iconBtn}
              >
                <Ionicons name="close" size={22} color="#ffffff" />
              </Pressable>
            </View>
          </View>

          <GestureDetector gesture={composed}>
            <Animated.View style={[styles.zoomStage, animatedStyle]}>
              <View style={styles.modalImageCard}>
                <Image
                  source={effectiveSource}
                  style={[styles.modalImage, { aspectRatio }]}
                  resizeMode="contain"
                />
              </View>
            </Animated.View>
          </GestureDetector>
        </GestureHandlerRootView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  loadingBox: {
    width: "100%",
    minHeight: 110,
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  loadingText: {
    fontSize: 12,
    color: "#64748b",
    fontWeight: "500",
  },
  inlinePress: {
    width: "100%",
    position: "relative",
  },
  inlineImage: {
    width: "100%",
    height: undefined,
  },
  zoomHint: {
    position: "absolute",
    right: 4,
    bottom: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(241, 245, 249, 0.9)",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#cbd5e1",
  },
  zoomHintText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#334155",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(2, 6, 23, 0.94)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalTopBar: {
    position: "absolute",
    top: 48,
    left: 16,
    right: 16,
    zIndex: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  modalHint: {
    color: "#cbd5e1",
    fontSize: 13,
    fontWeight: "600",
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255, 255, 255, 0.16)",
    justifyContent: "center",
    alignItems: "center",
  },
  zoomStage: {
    width: "100%",
    paddingHorizontal: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  modalImageCard: {
    width: "100%",
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 10,
  },
  modalImage: {
    width: "100%",
    height: undefined,
  },
});

import { useEventListener } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";
import { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";

const SPLASH_VIDEO = require("../../assets/splash_screen.mp4");

type Props = {
  onFinish: () => void;
};

export default function SplashVideoOverlay({ onFinish }: Props) {
  const opacity = useRef(new Animated.Value(1)).current;
  const finishedRef = useRef(false);

  const player = useVideoPlayer(SPLASH_VIDEO, (p) => {
    p.loop = false;
    p.muted = true;
    p.play();
  });

  const dismiss = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    Animated.timing(opacity, {
      toValue: 0,
      duration: 320,
      useNativeDriver: true,
    }).start(() => {
      onFinish();
    });
  };

  useEventListener(player, "playToEnd", () => {
    dismiss();
  });

  // Safety fallback so a slow/unsupported decoder can never block app entry
  useEffect(() => {
    const timer = setTimeout(dismiss, 6500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Animated.View style={[styles.overlay, { opacity }]}>
      <View style={styles.videoContainer}>
        <VideoView
          player={player}
          style={styles.video}
          contentFit="cover"
          nativeControls={false}
          allowsPictureInPicture={false}
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#221F73",
    zIndex: 9999,
    elevation: 9999,
  },
  videoContainer: {
    flex: 1,
    backgroundColor: "#221F73",
  },
  video: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
});

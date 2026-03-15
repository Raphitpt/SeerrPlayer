import ThemedText from '@app/components/Common/ThemedText';
import { XMark } from '@nandorojo/heroicons/24/solid';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StatusBar,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface JellyfinVideoPlayerProps {
  streamUrl: string | null;
  title?: string;
  onClose: () => void;
}

/**
 * Full-screen in-app video player for Jellyfin HLS streams.
 *
 * Renders as a Modal so it overlays the entire screen. Uses expo-video's
 * native AVPlayer (iOS) / ExoPlayer (Android) for hardware-accelerated
 * HLS playback with native controls (quality, subtitles, timeline…).
 */
const JellyfinVideoPlayer = ({
  streamUrl,
  title,
  onClose,
}: JellyfinVideoPlayerProps) => {
  const insets = useSafeAreaInsets();
  const videoViewRef = useRef<VideoView>(null);

  const player = useVideoPlayer(null, (p) => {
    p.loop = false;
    p.keepScreenOnWhilePlaying = true;
  });

  useEffect(() => {
    if (streamUrl) {
      // Use replaceAsync to load the HLS source off the main thread.
      player
        .replaceAsync({
          uri: streamUrl,
          contentType: 'hls',
          ...(title && {
            metadata: { title },
          }),
        })
        .then(() => {
          player.play();
        })
        .catch(() => {
          // Ignore replace errors — the VideoView status will reflect them.
        });
    } else {
      player.pause();
    }
  }, [player, streamUrl, title]);

  // Clean up when the modal is dismissed.
  const handleClose = () => {
    player.pause();
    onClose();
  };

  return (
    <Modal
      visible={!!streamUrl}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <StatusBar hidden />
      <View className="flex-1 bg-black">
        {streamUrl ? (
          <VideoView
            ref={videoViewRef}
            player={player}
            style={{ flex: 1 }}
            contentFit="contain"
            nativeControls
            allowsPictureInPicture
            fullscreenOptions={{
              enable: true,
              orientation: 'landscape',
            }}
            onFullscreenExit={handleClose}
          />
        ) : (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#ffffff" />
          </View>
        )}

        {/* Close button — visible until native controls take over */}
        <Pressable
          onPress={handleClose}
          style={{ top: insets.top + 8, left: 16 }}
          className="absolute z-50 rounded-full bg-black/60 p-2"
          hitSlop={12}
        >
          <XMark color="#ffffff" width={20} height={20} />
        </Pressable>

        {title ? (
          <ThemedText
            style={{ top: insets.top + 10, right: 16 }}
            className="absolute z-50 text-sm font-semibold text-white drop-shadow"
            numberOfLines={1}
          >
            {title}
          </ThemedText>
        ) : null}
      </View>
    </Modal>
  );
};

export default JellyfinVideoPlayer;

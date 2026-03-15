import type { RootState } from '@app/store';
import {
  buildJellyfinDeepLink,
  buildJellyfinStreamUrl,
  buildJellyfinWebUrl,
  parseJellyfinItemId,
  parseJellyfinServerUrl,
} from '@app/utils/jellyfin';
import { MediaServerType } from '@server/constants/server';
import { useCallback } from 'react';
import { Linking, Platform } from 'react-native';
import { useSelector } from 'react-redux';
import useSettings from './useSettings';

interface JellyfinPlaybackResult {
  /**
   * Opens the media item using the best available method:
   * 1. Native Jellyfin app deep link (if the app is installed)
   * 2. In-app expo-video player — calls `onPlayInApp(streamUrl)` when
   *    credentials are stored and the Jellyfin app is not installed.
   * 3. Browser web URL as last resort.
   *
   * @param mediaUrl  The `mediaInfo.mediaUrl` value from the Seerr API.
   * @param onPlayInApp  Optional callback called with an HLS stream URL when
   *                     the in-app player should be shown.
   */
  openInJellyfin: (
    mediaUrl: string,
    onPlayInApp?: (streamUrl: string) => void
  ) => Promise<void>;
  /**
   * Returns an HLS streaming URL for the given Seerr `mediaUrl`.
   * Returns `null` if Jellyfin credentials are not stored.
   */
  getStreamUrl: (mediaUrl: string) => string | null;
  /**
   * Whether the configured media server is Jellyfin or Emby.
   */
  isJellyfinServer: boolean;
  /**
   * Whether a Jellyfin access token is stored (enables in-app playback).
   */
  hasCredentials: boolean;
}

/**
 * Hook providing Jellyfin-specific playback utilities.
 *
 * Resolution order when `openInJellyfin` is called:
 *   1. Try `jellyfin://openurl` deep link → opens the native Jellyfin app.
 *   2. If the Jellyfin app is absent but we have a stored access token,
 *      call `onPlayInApp(streamUrl)` to trigger the in-app video player.
 *   3. Fall back to opening the Jellyfin web URL in the system browser.
 */
const useJellyfinPlayback = (): JellyfinPlaybackResult => {
  const settings = useSettings();
  const jellyfin = useSelector((state: RootState) => state.jellyfin);

  const mediaServerType = settings.currentSettings?.mediaServerType;
  const isJellyfinServer =
    mediaServerType === MediaServerType.JELLYFIN ||
    mediaServerType === MediaServerType.EMBY;

  const hasCredentials = Boolean(jellyfin.accessToken && jellyfin.serverUrl);

  const openInJellyfin = useCallback(
    async (
      mediaUrl: string,
      onPlayInApp?: (streamUrl: string) => void
    ): Promise<void> => {
      if (!mediaUrl) return;

      const itemId = parseJellyfinItemId(mediaUrl);
      const serverUrl =
        jellyfin.serverUrl ?? parseJellyfinServerUrl(mediaUrl);

      // ── Step 1: Try native Jellyfin app deep link ─────────────────────────
      if (itemId && serverUrl && (Platform.OS === 'ios' || Platform.OS === 'android')) {
        const deepLink = buildJellyfinDeepLink(serverUrl, itemId);
        const canOpen = await Linking.canOpenURL(deepLink);
        if (canOpen) {
          await Linking.openURL(deepLink);
          return;
        }
      }

      // ── Step 2: In-app player via expo-video (requires stored token) ───────
      if (
        onPlayInApp &&
        hasCredentials &&
        itemId &&
        jellyfin.serverUrl &&
        jellyfin.accessToken
      ) {
        const streamUrl = buildJellyfinStreamUrl(
          jellyfin.serverUrl,
          itemId,
          jellyfin.accessToken
        );
        onPlayInApp(streamUrl);
        return;
      }

      // ── Step 3: Browser fallback ───────────────────────────────────────────
      const webUrl =
        itemId && serverUrl
          ? buildJellyfinWebUrl(serverUrl, itemId)
          : mediaUrl;
      await Linking.openURL(webUrl);
    },
    [hasCredentials, jellyfin.accessToken, jellyfin.serverUrl]
  );

  const getStreamUrl = useCallback(
    (mediaUrl: string): string | null => {
      if (!hasCredentials || !mediaUrl) return null;
      const itemId = parseJellyfinItemId(mediaUrl);
      const serverUrl =
        jellyfin.serverUrl ?? parseJellyfinServerUrl(mediaUrl);
      if (!itemId || !serverUrl || !jellyfin.accessToken) return null;
      return buildJellyfinStreamUrl(serverUrl, itemId, jellyfin.accessToken);
    },
    [hasCredentials, jellyfin.accessToken, jellyfin.serverUrl]
  );

  return {
    openInJellyfin,
    getStreamUrl,
    isJellyfinServer,
    hasCredentials,
  };
};

export default useJellyfinPlayback;

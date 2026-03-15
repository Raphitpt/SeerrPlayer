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
   * Opens the media item in the Jellyfin app (if installed) or falls back
   * to the browser web URL.
   */
  openInJellyfin: (mediaUrl: string) => Promise<void>;
  /**
   * Returns an HLS streaming URL that can be passed to a video player.
   * Returns null if Jellyfin credentials are not available.
   */
  getStreamUrl: (mediaUrl: string) => string | null;
  /**
   * Whether the current media server is Jellyfin or Emby (Jellyfin-compatible).
   */
  isJellyfinServer: boolean;
  /**
   * Whether direct Jellyfin credentials (accessToken) are stored in the app.
   * When true, the app can generate authenticated playback URLs.
   */
  hasCredentials: boolean;
}

/**
 * Hook that provides Jellyfin-specific playback utilities.
 *
 * When the configured media server is Jellyfin/Emby and the user has logged in
 * with their Jellyfin credentials, this hook exposes methods to:
 *   - Open a media item directly in the native Jellyfin mobile app
 *   - Generate HLS stream URLs for in-app video playback
 *   - Fall back to opening the Jellyfin web UI in the browser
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
    async (mediaUrl: string) => {
      if (!mediaUrl) return;

      const itemId = parseJellyfinItemId(mediaUrl);

      // Resolve the Jellyfin server URL: prefer stored credentials (which may
      // use the internal hostname), fall back to parsing from the mediaUrl.
      const serverUrl =
        jellyfin.serverUrl ?? parseJellyfinServerUrl(mediaUrl);

      if (itemId && serverUrl) {
        // On mobile, try the native Jellyfin app first via deep link.
        if (Platform.OS === 'ios' || Platform.OS === 'android') {
          const deepLink = buildJellyfinDeepLink(serverUrl, itemId);
          const canOpen = await Linking.canOpenURL(deepLink);
          if (canOpen) {
            await Linking.openURL(deepLink);
            return;
          }
        }

        // Fall back to the web UI URL in the browser.
        const webUrl = buildJellyfinWebUrl(serverUrl, itemId);
        await Linking.openURL(webUrl);
        return;
      }

      // Last resort: open the original mediaUrl as-is.
      await Linking.openURL(mediaUrl);
    },
    [jellyfin.serverUrl]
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

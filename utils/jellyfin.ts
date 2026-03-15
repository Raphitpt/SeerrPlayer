import type { AxiosError, AxiosResponse } from 'axios';
import axios from 'axios';

export const JELLYFIN_ASYNC_STORAGE_KEY = 'jellyfin-credentials';

const EMBY_AUTH_HEADER =
  'MediaBrowser Client="Jellyfin Web", Device="Firefox", DeviceId="TW96aWxsYS81LjAgKFdpbmRvd3MgTlQgMTAuMDsgV2luNjQ7IHg2NDsgcnY6ODUuMCkgR2Vja28vMjAxMDAxMDEgRmlyZWZveC84NS4wfDE2MTI5MjcyMDM5NzM1", Version="10.8.0"';

interface JellyfinAuthenticationResult {
  Id: string;
  AccessToken: string;
  ServerId: string;
}

/**
 * Parses the Jellyfin item ID from a Seerr-provided mediaUrl.
 *
 * Jellyseerr builds the mediaUrl in the format:
 *   http://<jellyfin-server>/web/index.html#!/details?id=<itemId>&serverId=<serverId>
 *
 * We extract the `id` parameter from the URL hash fragment query string.
 */
export function parseJellyfinItemId(mediaUrl: string): string | null {
  try {
    // The item ID is in the hash fragment after "#!/details?id=..."
    const hashIndex = mediaUrl.indexOf('#!');
    if (hashIndex === -1) return null;

    const hashPart = mediaUrl.slice(hashIndex + 2); // remove "#!"
    const queryIndex = hashPart.indexOf('?');
    if (queryIndex === -1) return null;

    const queryString = hashPart.slice(queryIndex + 1);
    const params = new URLSearchParams(queryString);
    return params.get('id');
  } catch {
    return null;
  }
}

/**
 * Extracts the Jellyfin base server URL from a Seerr-provided mediaUrl.
 * e.g. "http://jellyfin:8096/web/index.html#!/details?id=abc" → "http://jellyfin:8096"
 */
export function parseJellyfinServerUrl(mediaUrl: string): string | null {
  try {
    const webIndex = mediaUrl.indexOf('/web/index.html');
    if (webIndex === -1) return null;
    return mediaUrl.slice(0, webIndex);
  } catch {
    return null;
  }
}

/**
 * Builds a Jellyfin deep link that opens the native Jellyfin mobile app.
 * Falls back gracefully if the item ID cannot be parsed.
 */
export function buildJellyfinDeepLink(
  serverUrl: string,
  itemId: string
): string {
  const webUrl = `${serverUrl}/web/index.html#!/details?id=${itemId}`;
  return `jellyfin://openurl?url=${encodeURIComponent(webUrl)}`;
}

/**
 * Builds a Jellyfin HLS streaming URL for direct video playback.
 * Requires a valid access token.
 */
export function buildJellyfinStreamUrl(
  serverUrl: string,
  itemId: string,
  accessToken: string
): string {
  return `${serverUrl}/Videos/${itemId}/master.m3u8?api_key=${accessToken}&PlaySessionId=seerr-player&MediaSourceId=${itemId}`;
}

/**
 * Builds the Jellyfin web URL with API key for auto-authenticated access.
 */
export function buildJellyfinWebUrl(
  serverUrl: string,
  itemId: string
): string {
  return `${serverUrl}/web/index.html#!/details?id=${itemId}`;
}

class JellyAPI {
  public login(
    Hostname?: string,
    Username?: string,
    Password?: string
  ): Promise<JellyfinAuthenticationResult> {
    return new Promise(
      (
        resolve: (result: JellyfinAuthenticationResult) => void,
        reject: (e: Error) => void
      ) => {
        axios
          .post(
            Hostname + '/Users/AuthenticateByName',
            {
              Username: Username,
              Pw: Password,
            },
            {
              headers: {
                'X-Emby-Authorization': EMBY_AUTH_HEADER,
              },
            }
          )
          .then((resp: AxiosResponse) => {
            const response: JellyfinAuthenticationResult = {
              Id: resp.data.User.Id,
              AccessToken: resp.data.AccessToken,
              ServerId: resp.data.ServerId,
            };
            resolve(response);
          })
          .catch((e: AxiosError) => {
            reject(e);
          });
      }
    );
  }
}

export default JellyAPI;

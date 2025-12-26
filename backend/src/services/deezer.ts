import axios from 'axios';

const DEEZER_API_BASE = 'https://api.deezer.com';

export interface DeezerTrackResult {
  deezerTrackId: number;
  previewUrl: string;
  duration: number; // in milliseconds
}

/**
 * Search Deezer for a track by name and artist
 * Returns the preview URL (30-second MP3 clip) for the best match
 *
 * @param trackName - The name of the track
 * @param artistName - The name of the artist
 * @returns DeezerTrackResult or null if not found
 */
export async function searchDeezerTrack(
  trackName: string,
  artistName: string
): Promise<DeezerTrackResult | null> {
  try {
    // Use Deezer's advanced search for accurate matching
    const primaryArtist = artistName.split(',')[0].trim();
    const query = `artist:"${primaryArtist}" track:"${trackName}"`;

    const response = await axios.get(`${DEEZER_API_BASE}/search`, {
      params: { q: query },
      timeout: 5000,
    });

    // Find first track with valid preview URL
    if (response.data.data && response.data.data.length > 0) {
      for (const track of response.data.data) {
        if (track.preview) {
          return {
            deezerTrackId: track.id,
            previewUrl: track.preview,
            duration: track.duration * 1000,
          };
        }
      }
    }

    return null;
  } catch (error: any) {
    console.error('Deezer API error:', error.message);
    return null;
  }
}

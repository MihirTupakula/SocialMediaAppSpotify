import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../../middlewares/auth';
import {
  SaveTrackBody,
  SaveTrackResponse,
  AddToPlaylistBody,
  AddToPlaylistResponse,
  CreatePlaylistBody,
  CreatePlaylistResponse,
  GetMyPlaylistsResponse,
  SpotifyPlaylistSummary,
} from '@shared/types/api';
import {
  saveTrack,
  addTracksToPlaylist,
  createPlaylist,
  getUserPlaylists,
} from '../../services/spotify-encrypted';
import { upsertTrackFromSpotify } from '../../services/explore';

const router = Router();

/**
 * POST /api/spotify/save-track
 * Save a track to user's Liked Songs
 */
router.post(
  '/save-track',
  authMiddleware,
  async (req: AuthRequest<{}, SaveTrackResponse, SaveTrackBody>, res: Response<SaveTrackResponse>) => {
    try {
    const { spotifyTrackId } = req.body;
      const userId = req.user!.id;

    if (!spotifyTrackId) {
      res.status(400).json({ error: 'spotifyTrackId is required' } as any);
      return;
    }

      // Save track to Spotify library
      await saveTrack(userId, spotifyTrackId);

      // Also upsert track in our DB
      await upsertTrackFromSpotify(spotifyTrackId, userId);

    res.json({ success: true });
    } catch (error: any) {
      console.error('Error saving track:', error);
      res.status(500).json({ error: error.message || 'Failed to save track' } as any);
    }
  }
);

/**
 * POST /api/spotify/add-to-playlist
 * Add tracks to a playlist
 */
router.post(
  '/add-to-playlist',
  authMiddleware,
  async (
    req: AuthRequest<{}, AddToPlaylistResponse, AddToPlaylistBody>,
    res: Response<AddToPlaylistResponse>
  ) => {
    try {
    const { spotifyPlaylistId, spotifyTrackIds } = req.body;
      const userId = req.user!.id;

      if (!spotifyPlaylistId || !spotifyTrackIds || !Array.isArray(spotifyTrackIds) || spotifyTrackIds.length === 0) {
        res.status(400).json({ error: 'spotifyPlaylistId and non-empty spotifyTrackIds array are required' } as any);
      return;
    }

      await addTracksToPlaylist(userId, spotifyPlaylistId, spotifyTrackIds);

    res.json({ success: true });
    } catch (error: any) {
      console.error('Error adding tracks to playlist:', error);
      res.status(500).json({ error: error.message || 'Failed to add tracks to playlist' } as any);
    }
  }
);

/**
 * POST /api/spotify/create-playlist
 * Create a new playlist
 */
router.post(
  '/create-playlist',
  authMiddleware,
  async (
    req: AuthRequest<{}, CreatePlaylistResponse, CreatePlaylistBody>,
    res: Response<CreatePlaylistResponse>
  ) => {
    try {
    const { name, description, spotifyTrackIds } = req.body;
      const userId = req.user!.id;

    if (!name) {
      res.status(400).json({ error: 'name is required' } as any);
      return;
    }

    if (!spotifyTrackIds || !Array.isArray(spotifyTrackIds)) {
      res.status(400).json({ error: 'spotifyTrackIds array is required' } as any);
      return;
    }

      // Create playlist
      const playlist = await createPlaylist(userId, name, description, false);

      // Add tracks if provided
      if (spotifyTrackIds.length > 0) {
        await addTracksToPlaylist(userId, playlist.id, spotifyTrackIds);
      }

      res.json({ success: true, playlistId: playlist.id });
    } catch (error: any) {
      console.error('Error creating playlist:', error);
      res.status(500).json({ error: error.message || 'Failed to create playlist' } as any);
    }
  }
);

/**
 * GET /api/spotify/me/playlists
 * Get user's playlists
 */
router.get(
  '/me/playlists',
  authMiddleware,
  async (req: AuthRequest, res: Response<GetMyPlaylistsResponse>) => {
    try {
      const userId = req.user!.id;

      const response = await getUserPlaylists(userId, 50, 0);
      const playlists: SpotifyPlaylistSummary[] = response.items.map((playlist) => ({
        id: playlist.id,
        name: playlist.name,
        trackCount: playlist.tracks.total,
        isOwner: playlist.owner.id === userId, // This should check against spotify_user_id, but simplified for now
      }));

    res.json({ playlists });
    } catch (error: any) {
      console.error('Error fetching playlists:', error);
      res.status(500).json({ error: error.message || 'Failed to fetch playlists' } as any);
    }
  }
);

export default router;

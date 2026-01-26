import { Router, Request, Response } from 'express';
import axios from 'axios';
import { supabaseAdmin } from '../../services/supabase';
import { issueJwt, verifyJwt } from '../../services/users';
import { env } from '../../config';
import { storeEncryptedTokens } from '../../services/spotify-encrypted';

const router = Router();

const SPOTIFY_AUTH_BASE = 'https://accounts.spotify.com';
const SPOTIFY_SCOPES = [
  'user-read-email',
  'user-read-private',
  'user-read-currently-playing',
  'user-read-playback-state',
  'user-modify-playback-state', // NEW: Required for play/pause/seek
  'user-read-recently-played',
  'user-top-read',
  'streaming', // NEW: Required for playback control
  'user-library-read',
  'user-library-modify',
  'playlist-read-private',
  'playlist-modify-public',
  'playlist-modify-private',
].join(' ');

/**
 * GET /api/auth/spotify/login
 * Build authorization URL with state JWT containing userId
 */
router.get('/login', (req: Request, res: Response) => {
  try {
    console.log('Spotify login endpoint hit');
    console.log('Query params:', req.query);
    console.log('Headers:', req.headers);
    
    // Optional: get userId from query if provided (frontend can pass app JWT)
    const userId = req.query.userId as string | undefined;
    
    if (!userId) {
      console.warn('No userId provided in Spotify login request');
    }
    
    let state: string;
    if (userId) {
      // Sign state as JWT with userId
      state = issueJwt(userId);
      console.log('Created state JWT for userId:', userId);
    } else {
      // Fallback: random state (for cases where user isn't logged in yet)
      state = Math.random().toString(36).substring(2, 15);
      console.warn('No userId provided, using random state');
    }

    const authUrl = `${SPOTIFY_AUTH_BASE}/authorize?${new URLSearchParams({
      response_type: 'code',
      client_id: env.SPOTIFY_CLIENT_ID,
      redirect_uri: env.SPOTIFY_REDIRECT_URI,
      scope: SPOTIFY_SCOPES,
      state,
    })}`;

    console.log('Redirecting to Spotify authorization URL');
    console.log('Redirect URI (from env):', env.SPOTIFY_REDIRECT_URI);
    console.log('Full auth URL:', authUrl);
    console.log('Client ID:', env.SPOTIFY_CLIENT_ID);
    
    // Set CORS headers explicitly
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    
    res.redirect(authUrl);
  } catch (error: any) {
    console.error('Spotify login error:', error);
    res.status(500).json({ error: 'Failed to initiate Spotify OAuth', details: error.message });
  }
});

/**
 * GET /api/auth/spotify/callback
 * Handle Spotify OAuth callback
 */
router.get('/callback', async (req: Request, res: Response) => {
  try {
    console.log('Spotify callback endpoint hit');
    console.log('Query params:', req.query);
    
    // Set CORS headers
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    
    const { code, state, error: spotifyError } = req.query;

    // Check if Spotify returned an error
    if (spotifyError) {
      console.error('Spotify OAuth error:', spotifyError);
      const errorUrl = `spotify-social://auth/spotify/error?message=${encodeURIComponent(`Spotify authorization failed: ${spotifyError}`)}`;
      res.redirect(errorUrl);
      return;
    }

    if (!code || typeof code !== 'string') {
      res.status(400).json({ error: 'Missing authorization code' });
      return;
    }

    console.log('Spotify callback received - code length:', code.length);

    // Decode state to get userId
    let userId: string | undefined;
    if (state && typeof state === 'string') {
      const decoded = verifyJwt(state);
      if (decoded) {
        userId = decoded.userId;
      }
    }

    // Exchange code for tokens
    // IMPORTANT: redirect_uri must exactly match the one used in authorize step and registered in Spotify dashboard
    console.log('Exchanging authorization code for tokens...');
    console.log('Redirect URI:', env.SPOTIFY_REDIRECT_URI);
    console.log('Code length:', code.length);
    
    let tokenResponse;
    try {
      // Build the request body as URL-encoded form data
      const tokenRequestBody = new URLSearchParams({
        grant_type: 'authorization_code',
        code: code,
        redirect_uri: env.SPOTIFY_REDIRECT_URI,
      }).toString();

      console.log('Token request body:', tokenRequestBody.replace(/code=[^&]+/, 'code=***')); // Log without exposing full code
      
      tokenResponse = await axios.post(
        `${SPOTIFY_AUTH_BASE}/api/token`,
        tokenRequestBody,
      {
        headers: {
            Authorization: `Basic ${Buffer.from(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }
    );

      console.log('Token exchange successful');
    } catch (error: any) {
      console.error('Spotify token exchange error:', error.response?.data || error.message);
      if (error.response?.data?.error === 'invalid_grant') {
        // Authorization code expired or already used
        const errorUrl = `spotify-social://auth/spotify/error?message=${encodeURIComponent('Authorization code expired. Please try connecting again.')}`;
        res.redirect(errorUrl);
        return;
      }
      throw error;
    }

    const { access_token, refresh_token, expires_in, scope } = tokenResponse.data;

    // Get Spotify user info
    const spotifyUserResponse = await axios.get('https://api.spotify.com/v1/me', {
      headers: {
        Authorization: `Bearer ${access_token}`,
      },
    });

    const spotifyUserId = spotifyUserResponse.data.id;

    if (!userId) {
      // If no userId in state, try to find existing account or create new user
      const { data: existingAccount } = await supabaseAdmin
        .from('spotify_accounts')
        .select('user_id')
        .eq('spotify_user_id', spotifyUserId)
        .single();

      if (existingAccount) {
        userId = existingAccount.user_id;
      } else {
        // Create new user from Spotify email
        const email = spotifyUserResponse.data.email;
        const { data: existingUser } = await supabaseAdmin
          .from('users')
          .select('id')
          .eq('email', email)
          .single();

        if (existingUser) {
          userId = existingUser.id;
        } else {
          // User doesn't exist - they need to log in via Supabase Auth first
          // Redirect to a helpful error page or show message
          const errorUrl = `spotify-social://auth/spotify/error?message=${encodeURIComponent('Please log in to the app first before connecting Spotify')}`;
          res.redirect(errorUrl);
          return;
        }
      }
    }

    // Store tokens (encrypted if encryption is enabled)
    const scopes = scope ? scope.split(' ') : [];

    // Store encrypted tokens (includes spotify_user_id now, no need for separate upsert)
    await storeEncryptedTokens(userId, spotifyUserId, access_token, refresh_token, expires_in, scopes);

    // Issue app JWT
    const appJwt = issueJwt(userId);

    // Redirect to app deep link
    // Use spotify-social scheme to match app.json
    const deepLink = `spotify-social://auth/spotify/callback?token=${appJwt}`;
    res.redirect(deepLink);
  } catch (error: any) {
    console.error('Spotify OAuth callback error:', error);
    
    // If it's an axios error with response data, log it
    if (error.response?.data) {
      console.error('Spotify API error response:', error.response.data);
    }
    
    // Try to redirect to app with error message
    const errorMessage = error.response?.data?.error_description || error.message || 'Failed to complete OAuth flow';
    const errorUrl = `spotify-social://auth/spotify/error?message=${encodeURIComponent(errorMessage)}`;
    
    try {
      res.redirect(errorUrl);
    } catch {
      // If redirect fails, return JSON error
      res.status(500).json({ 
        error: 'Failed to complete OAuth flow',
        details: errorMessage 
      });
    }
  }
});

export default router;

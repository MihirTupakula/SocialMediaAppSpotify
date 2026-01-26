import express from 'express';
import cors from 'cors';
import { env } from './config';

// Auth routes
import sessionRoutes from './routes/auth/session';
import spotifyAuthRoutes from './routes/auth/spotify';

// Explore routes
import exploreFeedRoutes from './routes/explore/feed';
import exploreStoriesRoutes from './routes/explore/stories';

// Post routes
import sotdRoutes from './routes/posts/sotd';
import seasonRoutes from './routes/posts/season';

// Reaction routes
import reactionsRoutes from './routes/reactions';

// Comment routes
import commentsRoutes from './routes/comments';

// Friendship routes
import friendshipsRoutes from './routes/friendships';

// User routes
import userSearchRoutes from './routes/users/search';

// Profile routes
import profileRoutes from './routes/profile';

// Spotify action routes (library/playlist features)
import spotifyActionsRoutes from './routes/spotify/actions';
// Note: Spotify playback route removed - using Deezer/iTunes previews only

// Music search (iTunes)
import musicSearchRoutes from './routes/music/search';

// Track routes
import trackSnippetRoutes from './routes/track/snippet';

// Game routes
import gameHighlightsRoutes from './routes/games/highlights';

const app = express();

// Middleware
app.use(cors({
  origin: true, // Allow all origins (for development)
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/auth', sessionRoutes);
app.use('/api/auth/spotify', spotifyAuthRoutes);
app.use('/api/explore/feed', exploreFeedRoutes);
app.use('/api/explore/stories', exploreStoriesRoutes);
app.use('/api/explore/game-highlights', gameHighlightsRoutes);
app.use('/api/posts/sotd', sotdRoutes);
app.use('/api/posts/season', seasonRoutes);
app.use('/api/reactions', reactionsRoutes);
app.use('/api/comments', commentsRoutes);
app.use('/api/friendships', friendshipsRoutes);
app.use('/api/users', userSearchRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/music/search', musicSearchRoutes); // iTunes search (no auth required)
app.use('/api/spotify', spotifyActionsRoutes); // Spotify library/playlist features
app.use('/api/track/snippet', trackSnippetRoutes);

// Legacy routes for backward compatibility (frontend might use these)
app.use('/auth/spotify', spotifyAuthRoutes);

app.listen(env.PORT, '0.0.0.0', () => {
  console.log(`🚀 Backend server running on http://0.0.0.0:${env.PORT}`);
  console.log(`📊 Health check: http://127.0.0.1:${env.PORT}/health (local)`);
  console.log(`📊 Health check: http://192.168.5.133:${env.PORT}/health (network)`);
  console.log(`📚 API routes available under /api/*`);
  console.log(`🎵 Spotify redirect URI: ${env.SPOTIFY_REDIRECT_URI}`);
});

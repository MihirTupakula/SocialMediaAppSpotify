import { Router, Request, Response } from 'express';
import { authMiddleware, AuthRequest } from '../../middlewares/auth';

const router = Router();

router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  // Stub endpoint - will be implemented later
  res.json({ game: null, message: 'Daily game endpoint (stub)' });
});

router.post('/result', authMiddleware, async (req: AuthRequest, res: Response) => {
  // Stub endpoint - will be implemented later
  const { score } = req.body;
  res.json({ success: true, message: 'Game result saved (stub)' });
});

export default router;


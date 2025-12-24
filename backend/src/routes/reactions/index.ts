import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../../middlewares/auth';
import {
  AddReactionBody,
  AddReactionResponse,
  RemoveReactionBody,
  RemoveReactionResponse,
  GetReactionsResponse,
  ReactionTargetType,
  ReactionType,
} from '@shared/types/api';
import { supabaseAdmin } from '../../services/supabase';
import { getReactionsSummary } from '../../services/reactions';

const router = Router();

/**
 * POST /api/reactions/add
 * Add a reaction to a post or track
 */
router.post(
  '/add',
  authMiddleware,
  async (req: AuthRequest<{}, AddReactionResponse, AddReactionBody>, res: Response<AddReactionResponse>) => {
    try {
      console.log('👍 Adding reaction:', req.body);
      const { targetType, targetId, reactionType } = req.body;
      const userId = req.user!.id;

      // Validate required fields
      if (!targetType || !targetId || !reactionType) {
        res.status(400).json({ error: 'targetType, targetId, and reactionType are required' } as any);
        return;
      }

    if (!['POST', 'TRACK'].includes(targetType)) {
      res.status(400).json({ error: 'targetType must be POST or TRACK' } as any);
      return;
    }

    if (!['LIKE', 'FIRE', 'WOW', 'FUNNY'].includes(reactionType)) {
      res.status(400).json({ error: 'reactionType must be LIKE, FIRE, WOW, or FUNNY' } as any);
      return;
    }

      // Upsert reaction (update if exists, insert if not)
      console.log('  Upserting reaction to database...');
      const { error: upsertError } = await supabaseAdmin
        .from('reactions')
        .upsert(
          {
            user_id: userId,
            target_type: targetType.toLowerCase(), // Database expects lowercase
            target_id: targetId,
            reaction_type: reactionType,
          },
          {
            onConflict: 'user_id,target_type,target_id',
          }
        );

      if (upsertError) {
        console.error('❌ Upsert error:', upsertError);
        res.status(500).json({ error: `Failed to add reaction: ${upsertError.message}` } as any);
        return;
      }

      console.log('  ✅ Reaction upserted successfully');

      // Get updated reactions summary
      const reactions = await getReactionsSummary(targetType as ReactionTargetType, targetId, userId);

    res.json({
      success: true,
      targetType: targetType as ReactionTargetType,
      targetId,
      reactions,
    });
    } catch (error: any) {
      console.error('Error adding reaction:', error);
      res.status(500).json({ error: error.message || 'Failed to add reaction' } as any);
    }
  }
);

/**
 * POST /api/reactions/remove
 * Remove a reaction from a post or track
 */
router.post(
  '/remove',
  authMiddleware,
  async (
    req: AuthRequest<{}, RemoveReactionResponse, RemoveReactionBody>,
    res: Response<RemoveReactionResponse>
  ) => {
    try {
    const { targetType, targetId } = req.body;
      const userId = req.user!.id;

    // Validate required fields
    if (!targetType || !targetId) {
      res.status(400).json({ error: 'targetType and targetId are required' } as any);
      return;
    }

    if (!['POST', 'TRACK'].includes(targetType)) {
      res.status(400).json({ error: 'targetType must be POST or TRACK' } as any);
      return;
    }

      // Delete reaction
      const { error: deleteError } = await supabaseAdmin
        .from('reactions')
        .delete()
        .eq('user_id', userId)
        .eq('target_type', targetType.toLowerCase()) // Database expects lowercase
        .eq('target_id', targetId);

      if (deleteError) {
        res.status(500).json({ error: `Failed to remove reaction: ${deleteError.message}` } as any);
        return;
      }

      // Get updated reactions summary
      const reactions = await getReactionsSummary(targetType as ReactionTargetType, targetId, userId);

    res.json({
      success: true,
      targetType: targetType as ReactionTargetType,
      targetId,
      reactions,
    });
    } catch (error: any) {
      console.error('Error removing reaction:', error);
      res.status(500).json({ error: error.message || 'Failed to remove reaction' } as any);
    }
  }
);

/**
 * GET /api/reactions/:targetType/:targetId
 * Get reactions for a post or track
 */
router.get(
  '/:targetType/:targetId',
  authMiddleware,
  async (req: AuthRequest<{ targetType: string; targetId: string }>, res: Response<GetReactionsResponse>) => {
    try {
    const { targetType, targetId } = req.params;
      const userId = req.user!.id;

    if (!['POST', 'TRACK'].includes(targetType)) {
      res.status(400).json({ error: 'targetType must be POST or TRACK' } as any);
      return;
    }

    const targetIdNum = parseInt(targetId, 10);
    if (isNaN(targetIdNum)) {
      res.status(400).json({ error: 'targetId must be a number' } as any);
      return;
    }

      const reactions = await getReactionsSummary(targetType as ReactionTargetType, targetIdNum, userId);

    res.json({
      targetType: targetType as ReactionTargetType,
      targetId: targetIdNum,
      reactions,
    });
    } catch (error: any) {
      console.error('Error getting reactions:', error);
      res.status(500).json({ error: error.message || 'Failed to get reactions' } as any);
    }
  }
);

export default router;

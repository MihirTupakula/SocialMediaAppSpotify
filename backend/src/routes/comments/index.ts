import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../../middlewares/auth';
import {
  Comment,
  CreateCommentBody,
  CreateCommentResponse,
  GetCommentsResponse,
  DeleteCommentResponse,
  UserSummary,
} from '@shared/types/api';
import { supabaseAdmin } from '../../services/supabase';

const router = Router();

/**
 * POST /api/comments
 * Create a new comment
 */
router.post(
  '/',
  authMiddleware,
  async (req: AuthRequest<{}, CreateCommentResponse, CreateCommentBody>, res: Response<CreateCommentResponse>) => {
    try {
      const { postId, content } = req.body;
      const userId = req.user!.id;

      if (!content || content.trim().length === 0) {
        res.status(400).json({ error: 'Comment content is required' } as any);
        return;
      }

      if (content.length > 280) {
        res.status(400).json({ error: 'Comment must be 280 characters or less' } as any);
        return;
      }

      // Insert comment
      const { data: comment, error } = await supabaseAdmin
        .from('comments')
        .insert({
          post_id: postId,
          user_id: userId,
          content: content.trim(),
        })
        .select('*, users(*)')
        .single();

      if (error || !comment) {
        console.error('Error creating comment:', error);
        res.status(500).json({ error: 'Failed to create comment' } as any);
        return;
      }

      const author = comment.users as any;
      const commentResponse: Comment = {
        id: comment.id,
        postId: comment.post_id,
        author: {
          id: author.id,
          displayName: author.display_name,
          username: author.username,
          avatarUrl: author.avatar_url,
        },
        content: comment.content,
        createdAt: comment.created_at,
      };

      res.json({ comment: commentResponse });
    } catch (error: any) {
      console.error('Error creating comment:', error);
      res.status(500).json({ error: error.message || 'Failed to create comment' } as any);
    }
  }
);

/**
 * GET /api/comments/:postId
 * Get all comments for a post
 */
router.get(
  '/:postId',
  authMiddleware,
  async (req: AuthRequest, res: Response<GetCommentsResponse>) => {
    try {
      const postId = parseInt(req.params.postId);

      if (isNaN(postId)) {
        res.status(400).json({ error: 'Invalid postId' } as any);
        return;
      }

      const { data: comments, error } = await supabaseAdmin
        .from('comments')
        .select('*, users(*)')
        .eq('post_id', postId)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Error fetching comments:', error);
        res.status(500).json({ error: 'Failed to fetch comments' } as any);
        return;
      }

      const commentsList: Comment[] = (comments || []).map((comment: any) => {
        const author = comment.users;
        return {
          id: comment.id,
          postId: comment.post_id,
          author: {
            id: author.id,
            displayName: author.display_name,
            username: author.username,
            avatarUrl: author.avatar_url,
          },
          content: comment.content,
          createdAt: comment.created_at,
        };
      });

      res.json({
        comments: commentsList,
        total: commentsList.length,
      });
    } catch (error: any) {
      console.error('Error fetching comments:', error);
      res.status(500).json({ error: error.message || 'Failed to fetch comments' } as any);
    }
  }
);

/**
 * DELETE /api/comments/:commentId
 * Delete a comment (only if you're the author)
 */
router.delete(
  '/:commentId',
  authMiddleware,
  async (req: AuthRequest, res: Response<DeleteCommentResponse>) => {
    try {
      const commentId = parseInt(req.params.commentId);
      const userId = req.user!.id;

      if (isNaN(commentId)) {
        res.status(400).json({ error: 'Invalid commentId' } as any);
        return;
      }

      // Delete comment (RLS policy ensures only owner can delete)
      const { error } = await supabaseAdmin
        .from('comments')
        .delete()
        .eq('id', commentId)
        .eq('user_id', userId);

      if (error) {
        console.error('Error deleting comment:', error);
        res.status(500).json({ error: 'Failed to delete comment' } as any);
        return;
      }

      res.json({ success: true });
    } catch (error: any) {
      console.error('Error deleting comment:', error);
      res.status(500).json({ error: error.message || 'Failed to delete comment' } as any);
    }
  }
);

export default router;

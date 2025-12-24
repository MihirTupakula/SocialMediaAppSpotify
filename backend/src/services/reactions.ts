import { supabaseAdmin } from './supabase';
import { ReactionsSummary, ReactionTargetType } from '@shared/types/api';

/**
 * Get reactions summary for a target (POST or TRACK)
 */
export async function getReactionsSummary(
  targetType: ReactionTargetType,
  targetId: number,
  currentUserId?: string
): Promise<ReactionsSummary> {
  // Get all reactions for this target
  const { data: reactions, error } = await supabaseAdmin
    .from('reactions')
    .select('reaction_type, user_id')
    .eq('target_type', targetType.toLowerCase()) // Database stores lowercase
    .eq('target_id', targetId);

  if (error || !reactions) {
    return {
      total: 0,
      countsByType: {
        LIKE: 0,
        FIRE: 0,
        WOW: 0,
        FUNNY: 0,
      },
      currentUserReaction: null,
    };
  }

  // Count by type
  const countsByType = {
    LIKE: 0,
    FIRE: 0,
    WOW: 0,
    FUNNY: 0,
  };

  let currentUserReaction: 'LIKE' | 'FIRE' | 'WOW' | 'FUNNY' | null = null;

  for (const reaction of reactions) {
    const type = reaction.reaction_type as 'LIKE' | 'FIRE' | 'WOW' | 'FUNNY';
    countsByType[type]++;

    if (currentUserId && reaction.user_id === currentUserId) {
      currentUserReaction = type;
    }
  }

  return {
    total: reactions.length,
    countsByType,
    currentUserReaction,
  };
}


import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Comment } from '@shared/types/api';
import { commentsApi } from '../../api/comments';
import { colors, spacing, typography, borderRadius, borderWidth } from '../../theme';
import { Y2KButton } from '../buttons/Y2KButton';

interface CommentSectionProps {
  postId: number;
  initialCommentCount: number;
  onCommentAdded?: () => void;
}

export function CommentSection({ postId, initialCommentCount, onCommentAdded }: CommentSectionProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadComments();
  }, [postId]);

  const loadComments = async () => {
    try {
      setIsLoading(true);
      const response = await commentsApi.getComments(postId);
      setComments(response.comments);
    } catch (error) {
      console.error('Error loading comments:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitComment = async () => {
    if (!newComment.trim()) return;

    if (newComment.length > 280) {
      Alert.alert('Error', 'Comment must be 280 characters or less');
      return;
    }

    try {
      setIsSubmitting(true);
      const response = await commentsApi.createComment({
        postId,
        content: newComment.trim(),
      });
      setComments([...comments, response.comment]);
      setNewComment('');
      onCommentAdded?.(); // Notify parent component
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to post comment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    Alert.alert('Delete Comment', 'Are you sure you want to delete this comment?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await commentsApi.deleteComment(commentId);
            setComments(comments.filter((c) => c.id !== commentId));
          } catch (error: any) {
            Alert.alert('Error', 'Failed to delete comment');
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      {/* Comments List */}
      {isLoading ? (
        <ActivityIndicator size="small" color={colors.accentYellow} />
      ) : comments.length === 0 ? (
        <Text style={styles.emptyText}>No comments yet. Be the first!</Text>
      ) : (
        <View style={styles.commentsList}>
          {comments.map((comment) => (
            <View key={comment.id} style={styles.commentItem}>
              <View style={styles.commentHeader}>
                <Text style={styles.commentAuthor}>
                  {comment.author.displayName || comment.author.username || 'Unknown'}
                </Text>
                <Text style={styles.commentTime}>
                  {new Date(comment.createdAt).toLocaleDateString()}
                </Text>
              </View>
              <Text style={styles.commentContent}>{comment.content}</Text>
            </View>
          ))}
        </View>
      )}

      {/* New Comment Input */}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Add a comment..."
          placeholderTextColor={colors.textMuted}
          value={newComment}
          onChangeText={setNewComment}
          multiline
          maxLength={280}
        />
        <Y2KButton
          title={isSubmitting ? 'Posting...' : 'Post'}
          onPress={handleSubmitComment}
          variant="primary"
          size="small"
          disabled={isSubmitting || !newComment.trim()}
          style={styles.postButton}
        />
      </View>
      <Text style={styles.charCount}>{newComment.length}/280</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  commentsList: {
    gap: spacing.sm,
  },
  commentItem: {
    padding: spacing.sm,
    backgroundColor: colors.windowBgAlt,
    borderRadius: borderRadius.md,
    borderWidth: borderWidth.thin,
    borderColor: colors.borderLight,
    marginBottom: spacing.sm,
  },
  commentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  commentAuthor: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  commentTime: {
    ...typography.caption,
    color: colors.textMuted,
  },
  commentContent: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
  },
  emptyText: {
    ...typography.bodyMedium,
    color: colors.textMuted,
    textAlign: 'center',
    padding: spacing.lg,
  },
  inputContainer: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-end',
  },
  input: {
    flex: 1,
    ...typography.bodyMedium,
    backgroundColor: colors.windowBgAlt,
    borderWidth: borderWidth.medium,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    color: colors.textPrimary,
    minHeight: 40,
    maxHeight: 80,
    textAlignVertical: 'top',
  },
  postButton: {
    minWidth: 60,
  },
  charCount: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'right',
  },
});

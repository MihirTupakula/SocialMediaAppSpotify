export const SOTD_TAGS = [
  { id: 'gym' as const, label: 'Gym', emoji: '🏋️', color: '#FF6B6B' },
  { id: 'work' as const, label: 'Work', emoji: '💼', color: '#4ECDC4' },
  { id: 'sleep' as const, label: 'Sleep', emoji: '😴', color: '#9B59B6' },
  { id: 'roadtrip' as const, label: 'Roadtrip', emoji: '🚗', color: '#F39C12' },
  { id: 'party' as const, label: 'Party', emoji: '🎉', color: '#E91E63' },
  { id: 'study' as const, label: 'Study', emoji: '📚', color: '#3498DB' },
  { id: 'chill' as const, label: 'Chill', emoji: '🧘', color: '#95A5A6' },
  { id: 'feels' as const, label: 'Feels', emoji: '💔', color: '#34495E' },
  { id: 'morning' as const, label: 'Morning', emoji: '☕', color: '#E67E22' },
  { id: 'night' as const, label: 'Night', emoji: '🌙', color: '#2C3E50' },
];

export type SOTDTagId = typeof SOTD_TAGS[number]['id'];

export function getTagById(id: SOTDTagId | null) {
  if (!id) return null;
  return SOTD_TAGS.find(tag => tag.id === id) || null;
}

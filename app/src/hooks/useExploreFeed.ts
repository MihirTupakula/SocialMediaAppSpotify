import { useQuery } from '@tanstack/react-query';
import { exploreApi } from '../api/explore';

export function useExploreFeed(filter: 'global' | 'friends' = 'global') {
  return useQuery({
    queryKey: ['explore', 'feed', filter], // Include filter in cache key
    queryFn: () => exploreApi.getFeed(filter),
    staleTime: 0, // Always refetch to show latest posts
    refetchOnMount: 'always', // Always refetch when screen mounts/focuses
    refetchOnWindowFocus: true, // Refetch when window regains focus
  });
}


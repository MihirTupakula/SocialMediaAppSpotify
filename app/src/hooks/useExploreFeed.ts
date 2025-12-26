import { useQuery } from '@tanstack/react-query';
import { exploreApi } from '../api/explore';

export function useExploreFeed() {
  return useQuery({
    queryKey: ['explore', 'feed'],
    queryFn: () => exploreApi.getFeed(),
    staleTime: 0, // Always refetch to show latest posts
    refetchOnMount: 'always', // Always refetch when screen mounts/focuses
    refetchOnWindowFocus: true, // Refetch when window regains focus
  });
}


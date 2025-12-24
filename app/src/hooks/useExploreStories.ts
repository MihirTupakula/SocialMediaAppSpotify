import { useQuery } from '@tanstack/react-query';
import { exploreApi } from '../api/explore';

export function useExploreStories() {
  return useQuery({
    queryKey: ['explore', 'stories'],
    queryFn: () => exploreApi.getStories(),
    staleTime: 0, // Always refetch to show latest activity
  });
}


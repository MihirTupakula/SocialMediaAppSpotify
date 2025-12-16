import { useQuery } from '@tanstack/react-query';
import { exploreApi } from '../api/explore';

export function useExploreStories() {
  return useQuery({
    queryKey: ['explore', 'stories'],
    queryFn: () => exploreApi.getStories(),
    staleTime: 30000, // 30 seconds
  });
}


import { useQuery } from '@tanstack/react-query';
import { exploreApi } from '../api/explore';

export function useExploreFeed() {
  return useQuery({
    queryKey: ['explore', 'feed'],
    queryFn: () => exploreApi.getFeed(),
    staleTime: 60000, // 1 minute
  });
}


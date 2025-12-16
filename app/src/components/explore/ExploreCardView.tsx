import React from 'react';
import { ExploreCard } from '@shared/types/api';
import { SOTDCardView } from './cards/SOTDCardView';
import { SeasonCardView } from './cards/SeasonCardView';
import { TrendingCardView } from './cards/TrendingCardView';
import { BreakingOutCardView } from './cards/BreakingOutCardView';
import { GameHighlightCardView } from './cards/GameHighlightCardView';

interface ExploreCardViewProps {
  card: ExploreCard;
}

export function ExploreCardView({ card }: ExploreCardViewProps) {
  switch (card.type) {
    case 'SOTD':
      return <SOTDCardView card={card} />;
    case 'SEASON':
      return <SeasonCardView card={card} />;
    case 'TRENDING':
      return <TrendingCardView card={card} />;
    case 'BREAKING_OUT':
      return <BreakingOutCardView card={card} />;
    case 'GAME_HIGHLIGHT':
      return <GameHighlightCardView card={card} />;
    default:
      return null;
  }
}


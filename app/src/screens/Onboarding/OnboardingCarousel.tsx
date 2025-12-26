import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Y2KButton } from '../../components/buttons/Y2KButton';
import { Window } from '../../components/windows/Window';
import { colors, spacing, typography } from '../../theme';

const { width } = Dimensions.get('window');

interface OnboardingSlide {
  emoji: string;
  title: string;
  description: string;
}

const slides: OnboardingSlide[] = [
  {
    emoji: '🎵',
    title: 'Discover music from friends',
    description: 'See what your friends are listening to and discover new tracks together',
  },
  {
    emoji: '🎧',
    title: 'Preview the best part of every track',
    description: 'Listen to the highlight snippet of any song before saving it',
  },
  {
    emoji: '💾',
    title: 'Save straight to Spotify',
    description: 'One tap to save tracks to your Liked Songs or playlists',
  },
];

interface OnboardingCarouselProps {
  navigation?: any;
}

export function OnboardingCarousel({ navigation }: OnboardingCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  const handleScroll = (event: any) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / width);
    setCurrentIndex(index);
  };

  const handleNext = () => {
    if (currentIndex < slides.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      navigation?.navigate('GetStarted');
    }
  };

  const onSkip = () => {
    navigation?.navigate('GetStarted');
  };

  return (
    <LinearGradient
      colors={[colors.backgroundGradient.start, colors.backgroundGradient.middle, colors.backgroundGradient.end]}
      style={styles.container}
    >
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        style={styles.scrollView}
      >
        {slides.map((slide, index) => (
          <View key={index} style={styles.slide}>
            <Window title={`Onboarding.exe`} icon="✨" style={styles.window}>
              <View style={styles.slideContent}>
                <Text style={styles.emoji}>{slide.emoji}</Text>
                <Text style={styles.title}>{slide.title}</Text>
                <Text style={styles.description}>{slide.description}</Text>
              </View>
            </Window>
          </View>
        ))}
      </ScrollView>

      <View style={styles.dots}>
        {slides.map((_, index) => (
          <View
            key={index}
            style={[
              styles.dot,
              index === currentIndex && styles.dotActive,
            ]}
          />
        ))}
      </View>

      <View style={styles.buttons}>
        <Y2KButton
          title="Skip"
          onPress={onSkip}
          variant="secondary"
          size="medium"
          style={styles.skipButton}
        />
        <Y2KButton
          title={currentIndex === slides.length - 1 ? 'Get Started' : 'Next'}
          onPress={handleNext}
          variant="accent"
          size="medium"
          style={styles.nextButton}
        />
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  slide: {
    width,
    padding: spacing.lg,
    justifyContent: 'center',
  },
  window: {
    width: '100%',
    flex: 0,
  },
  slideContent: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emoji: {
    fontSize: 64,
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.titleLarge,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  description: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: spacing.md,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.borderMuted,
  },
  dotActive: {
    backgroundColor: colors.accentYellow,
    width: 24,
  },
  buttons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  skipButton: {
    flex: 1,
  },
  nextButton: {
    flex: 2,
  },
});

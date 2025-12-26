import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Y2KButton } from '../../components/buttons/Y2KButton';
import { Window } from '../../components/windows/Window';
import { colors, spacing, typography } from '../../theme';

interface GetStartedScreenProps {
  navigation?: any;
}

export function GetStartedScreen({ navigation }: GetStartedScreenProps) {
  const onGetStarted = () => {
    navigation?.navigate('AuthChoice');
  };
  
  const onLogin = () => {
    navigation?.navigate('Login');
  };

  return (
    <LinearGradient
      colors={[colors.backgroundGradient.start, colors.backgroundGradient.middle, colors.backgroundGradient.end]}
      style={styles.container}
    >
      <View style={styles.content}>
        <Window title="Welcome.exe" icon="🎉" style={styles.window}>
          <View style={styles.innerContent}>
            <Text style={styles.emoji}>🎵</Text>
            <Text style={styles.title}>Ready to explore?</Text>
            <Text style={styles.description}>
              Join your friends and discover amazing music together
            </Text>
          </View>
        </Window>

        <View style={styles.buttons}>
          <Y2KButton
            title="Get Started"
            onPress={onGetStarted}
            variant="accent"
            size="large"
            style={styles.primaryButton}
          />
          <Y2KButton
            title="Already have an account? Log in"
            onPress={onLogin}
            variant="secondary"
            size="medium"
            style={styles.secondaryButton}
          />
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  window: {
    marginBottom: spacing.xl,
    flex: 0,
  },
  innerContent: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  emoji: {
    fontSize: 80,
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
  },
  buttons: {
    gap: spacing.md,
  },
  primaryButton: {
    width: '100%',
  },
  secondaryButton: {
    width: '100%',
  },
});

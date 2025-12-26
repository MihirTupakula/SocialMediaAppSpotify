import React from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Y2KButton } from '../../components/buttons/Y2KButton';
import { Window } from '../../components/windows/Window';
import { colors, spacing } from '../../theme';

interface AuthChoiceScreenProps {
  navigation?: any;
}

export function AuthChoiceScreen({ navigation }: AuthChoiceScreenProps) {
  const onSignup = () => {
    navigation?.navigate('Signup');
  };
  
  const onLogin = () => {
    navigation?.navigate('Login');
  };

  const onBack = () => {
    navigation?.goBack();
  };
  return (
    <LinearGradient
      colors={[colors.backgroundGradient.start, colors.backgroundGradient.middle, colors.backgroundGradient.end]}
      style={styles.container}
    >
      <View style={styles.content}>
        <Window title="Auth.exe" icon="🔐" style={styles.window} onClose={onBack}>
          <View style={styles.buttons}>
            <Y2KButton
              title="Create Account"
              onPress={onSignup}
              variant="accent"
              size="large"
              style={styles.button}
            />
            <Y2KButton
              title="Log In"
              onPress={onLogin}
              variant="primary"
              size="large"
              style={styles.button}
            />
          </View>
        </Window>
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
    width: '100%',
    flex: 0,
  },
  buttons: {
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  button: {
    width: '100%',
  },
});


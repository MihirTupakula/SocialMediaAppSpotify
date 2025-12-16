import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Y2KButton } from '../../components/buttons/Y2KButton';
import { Window } from '../../components/windows/Window';
import { supabase } from '../../services/supabase';
import { apiClient } from '../../api/client';
import { colors, spacing, typography, borderRadius, borderWidth } from '../../theme';

interface LoginScreenProps {
  navigation?: any;
}

export function LoginScreen({ navigation }: LoginScreenProps) {
  const onSuccess = () => {
    // Check if Spotify is connected, if not go to SpotifyConnect
    navigation?.navigate('SpotifyConnect');
  };
  
  const onBack = () => {
    navigation?.goBack();
  };
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      if (data.user) {
        // Call backend /api/auth/session to create user profile and get app JWT
        try {
          const response = await apiClient.instance.post('/api/auth/session', {
            supabaseUserId: data.user.id,
            displayName: data.user.user_metadata?.display_name,
            avatarUrl: data.user.user_metadata?.avatar_url,
            username: data.user.user_metadata?.username,
          });
          
          if (response.data.token) {
            await apiClient.setAuthToken(response.data.token);
            onSuccess();
          } else {
            throw new Error('No token received from backend');
          }
        } catch (sessionError: any) {
          console.error('Error creating session:', sessionError);
          const errorMessage = sessionError.response?.data?.error || sessionError.message || 'Unknown error';
          Alert.alert('Error', `Failed to create session: ${errorMessage}. Please try again.`);
        }
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to log in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient
      colors={[colors.backgroundGradient.start, colors.backgroundGradient.middle, colors.backgroundGradient.end]}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Window title="Login.exe" icon="🔑" style={styles.window} onClose={onBack}>
          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="your@email.com"
                placeholderTextColor={colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor={colors.textMuted}
                secureTextEntry
                autoCapitalize="none"
              />
            </View>

            <Y2KButton
              title="Log In"
              onPress={handleLogin}
              variant="accent"
              size="large"
              loading={loading}
              style={styles.submitButton}
            />
          </View>
        </Window>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  window: {
    width: '100%',
  },
  form: {
    gap: spacing.md,
  },
  inputGroup: {
    gap: spacing.xs,
  },
  label: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  input: {
    ...typography.bodyMedium,
    backgroundColor: colors.windowBgAlt,
    borderWidth: borderWidth.medium,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    color: colors.textPrimary,
  },
  submitButton: {
    marginTop: spacing.md,
  },
});


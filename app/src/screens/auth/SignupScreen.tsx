import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Y2KButton } from '../../components/buttons/Y2KButton';
import { Window } from '../../components/windows/Window';
import { supabase } from '../../services/supabase';
import { apiClient } from '../../api/client';
import { colors, spacing, typography, borderRadius, borderWidth } from '../../theme';

interface SignupScreenProps {
  navigation?: any;
}

export function SignupScreen({ navigation }: SignupScreenProps) {
  const onSuccess = () => {
    navigation?.navigate('SpotifyConnect');
  };
  
  const onBack = () => {
    navigation?.goBack();
  };
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignup = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            display_name: displayName,
            username: username,
          },
        },
      });

      if (error) throw error;

      if (data.user) {
        // Call backend /api/auth/session to create user profile and get app JWT
        // Add a small delay to ensure Supabase user is fully created
        await new Promise(resolve => setTimeout(resolve, 500));
        
        let retries = 3;
        let lastError: any = null;
        
        while (retries > 0) {
          try {
            const response = await apiClient.instance.post('/api/auth/session', {
              supabaseUserId: data.user.id,
              displayName: displayName || data.user.user_metadata?.display_name,
              avatarUrl: data.user.user_metadata?.avatar_url,
              username: username || data.user.user_metadata?.username,
            });
            
            if (response.data.token) {
              await apiClient.setAuthToken(response.data.token);
              onSuccess();
              return; // Success, exit the function
            } else {
              throw new Error('No token received from backend');
            }
          } catch (sessionError: any) {
            lastError = sessionError;
            console.error(`Error creating session (${4 - retries}/3):`, sessionError.response?.data || sessionError.message);
            
            if (sessionError.response?.status === 401 && retries > 1) {
              // User might not be immediately available, retry after delay
              await new Promise(resolve => setTimeout(resolve, 1000));
              retries--;
              continue;
            }
            
            // If it's not a 401 or we're out of retries, break
            break;
          }
        }
        
        // If we get here, all retries failed
        console.error('Failed to create session after retries:', lastError);
        Alert.alert('Error', `Account created but failed to create session: ${lastError.response?.data?.error || lastError.message}. Please try logging in.`);
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to create account');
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
        <Window title="Signup.exe" icon="📝" style={styles.window} onClose={onBack}>
          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email *</Text>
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
              <Text style={styles.label}>Password *</Text>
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

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Display Name</Text>
              <TextInput
                style={styles.input}
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Your Name"
                placeholderTextColor={colors.textMuted}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Username</Text>
              <TextInput
                style={styles.input}
                value={username}
                onChangeText={setUsername}
                placeholder="username"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <Y2KButton
              title="Create Account"
              onPress={handleSignup}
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


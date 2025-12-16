import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { OnboardingCarousel } from '../screens/Onboarding/OnboardingCarousel';
import { GetStartedScreen } from '../screens/Onboarding/GetStartedScreen';
import { AuthChoiceScreen } from '../screens/auth/AuthChoiceScreen';
import { SignupScreen } from '../screens/auth/SignupScreen';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { SpotifyConnectScreen } from '../screens/auth/SpotifyConnectScreen';

const Stack = createNativeStackNavigator();

export default function AuthNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Onboarding"
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name="Onboarding" component={OnboardingCarousel} />
      <Stack.Screen name="GetStarted" component={GetStartedScreen} />
      <Stack.Screen name="AuthChoice" component={AuthChoiceScreen} />
      <Stack.Screen name="Signup" component={SignupScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="SpotifyConnect" component={SpotifyConnectScreen} />
    </Stack.Navigator>
  );
}

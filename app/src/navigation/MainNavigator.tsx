import React from 'react';
import { Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { ExploreScreen } from '../screens/Explore/ExploreScreen';
import { GamesScreen } from '../screens/Games/GamesScreen';
import { ProfileScreen } from '../screens/Profile/ProfileScreen';
import { colors } from '../theme';

const Tab = createBottomTabNavigator();

// Icon mapping function
const getTabIcon = (routeName: string, focused: boolean, size: number) => {
  const iconMap: Record<string, string> = {
    Explore: '🔍',
    Games: '🎮',
    Profile: '👤',
  };
  
  const emoji = iconMap[routeName] || '•';
  
  return (
    <Text 
      style={{ 
        fontSize: size || 24,
        opacity: focused ? 1 : 0.6,
      }}
    >
      {emoji}
    </Text>
  );
};

export default function MainNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.accentYellow,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarIcon: ({ focused, color, size }) => 
          getTabIcon(route.name, focused, size),
        tabBarLabel: '', // Remove text labels
        tabBarStyle: {
          backgroundColor: colors.windowBg,
          borderTopWidth: 2,
          borderTopColor: colors.border,
          paddingBottom: 12,
          paddingTop: 12,
          height: 70,
        },
      })}
    >
      <Tab.Screen
        name="Explore"
        component={ExploreScreen}
      />
      <Tab.Screen
        name="Games"
        component={GamesScreen}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
      />
    </Tab.Navigator>
  );
}

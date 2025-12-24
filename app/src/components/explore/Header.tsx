import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../theme';

/**
 * Simple header component with LISTN text
 * Matches Figma spec: centered, 2px letter spacing
 */
export function Header() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>LISTN</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 16,
    paddingBottom: 12,
    alignItems: 'center',
    backgroundColor: colors.screenBackground,
  },
  text: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 2,  // Critical: 2px letter spacing per Figma
    color: colors.textPrimary,
    textTransform: 'uppercase',
  },
});


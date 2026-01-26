import React from 'react';
import { View, Image, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, borderRadius } from '../../theme';

interface AvatarProps {
  url: string | null;
  name: string;
  size?: number;
  onPress?: () => void;
  showBorder?: boolean;
}

export const Avatar: React.FC<AvatarProps> = ({
  url,
  name,
  size = 80,
  onPress,
  showBorder = false,
}) => {
  const initials = getInitials(name);

  const containerStyle = [
    styles.container,
    {
      width: size,
      height: size,
      borderRadius: size / 2,
    },
    showBorder && styles.border,
  ];

  const content = url ? (
    <Image
      source={{ uri: url }}
      style={[styles.image, { width: size, height: size, borderRadius: size / 2 }]}
    />
  ) : (
    <View style={[styles.placeholder, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[styles.initials, { fontSize: size * 0.4 }]}>{initials}</Text>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity style={containerStyle} onPress={onPress} activeOpacity={0.7}>
        {content}
      </TouchableOpacity>
    );
  }

  return <View style={containerStyle}>{content}</View>;
};

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  border: {
    borderWidth: 3,
    borderColor: colors.accentYellow,
  },
  image: {
    resizeMode: 'cover',
  },
  placeholder: {
    backgroundColor: colors.accentBlue,
    justifyContent: 'center',
    alignItems: 'center',
  },
  initials: {
    color: colors.textWhite,
    fontWeight: 'bold',
  },
});


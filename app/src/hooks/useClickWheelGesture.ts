import { useSharedValue } from 'react-native-reanimated';
import { Gesture } from 'react-native-gesture-handler';

interface UseClickWheelGestureProps {
  onRotate: (direction: 'clockwise' | 'counterclockwise') => void;
  sensitivity?: number;
}

export function useClickWheelGesture({ onRotate, sensitivity = 30 }: UseClickWheelGestureProps) {
  const lastAngle = useSharedValue(0);
  const totalRotation = useSharedValue(0);
  const hasTriggered = useSharedValue(false);

  const gesture = Gesture.Pan()
    .onStart((event) => {
      'worklet';
      // Calculate initial angle from center
      // Use absoluteX/absoluteY or x/y depending on gesture handler version
      const centerX = event.absoluteX ?? event.x ?? 0;
      const centerY = event.absoluteY ?? event.y ?? 0;
      lastAngle.value = Math.atan2(centerY, centerX);
      totalRotation.value = 0;
      hasTriggered.value = false;
    })
    .onUpdate((event) => {
      'worklet';
      // Calculate current angle
      const currentX = event.absoluteX ?? event.x ?? 0;
      const currentY = event.absoluteY ?? event.y ?? 0;
      const currentAngle = Math.atan2(currentY, currentX);
      
      // Calculate angle difference
      let angleDiff = currentAngle - lastAngle.value;
      
      // Normalize angle difference to [-π, π]
      if (angleDiff > Math.PI) {
        angleDiff -= 2 * Math.PI;
      } else if (angleDiff < -Math.PI) {
        angleDiff += 2 * Math.PI;
      }
      
      // Accumulate rotation
      totalRotation.value += angleDiff * (180 / Math.PI); // Convert to degrees
      
      // Trigger rotation event when threshold is reached
      if (!hasTriggered.value) {
        if (totalRotation.value > sensitivity) {
          hasTriggered.value = true;
          onRotate('clockwise');
        } else if (totalRotation.value < -sensitivity) {
          hasTriggered.value = true;
          onRotate('counterclockwise');
        }
      }
      
      lastAngle.value = currentAngle;
    })
    .onEnd(() => {
      'worklet';
      totalRotation.value = 0;
      hasTriggered.value = false;
    });

  return gesture;
}


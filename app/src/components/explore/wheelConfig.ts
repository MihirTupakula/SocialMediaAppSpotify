/**
 * Click Wheel Configuration
 * 
 * Centralized configuration for all wheel parameters and tuning.
 * Adjust these values to fine-tune the rotation feel and visual feedback.
 */

export const WHEEL_CONFIG = {
  // Dimensions (px)
  wheelSize: 260,
  centerSize: 140,
  buttonSize: 32,
  buttonOffset: 15,
  
  // Rotation Detection (degrees)
  rotationThreshold: 30,        // Degrees to trigger song change
  hapticInterval: 30,            // Degrees between haptic pulses
  
  // Visual Feedback Scales
  idleScale: 1.0,
  touchScale: 1.02,
  activeScale: 1.05,
  pulseScale: 1.08,
  
  // Animation Timing (ms)
  touchDuration: 150,
  activeDuration: 100,
  returnDuration: 200,
  
  // Spring Physics
  touchDamping: 20,
  touchStiffness: 400,
  activeDamping: 15,
  activeStiffness: 300,
  returnDamping: 20,
  returnStiffness: 300,
  
  // Rotation Visual
  rotationMultiplier: 0.15,     // Visual rotation is 15% of actual
  rotationDamping: 25,
  rotationStiffness: 400,
  
  // Momentum
  momentumMultiplier: 500,
  momentumDeceleration: 0.997,
  
  // Indicators
  indicatorIdleOpacity: 0.2,
  indicatorActiveOpacity: 0.6,
  indicatorWidth: 4,
  indicatorHeight: 30,
  
  // Color Pulse (Option A)
  colorPulseEnabled: true,
  colorPulseHueRange: [180, 200, 220] as [number, number, number],
  
  // 3D Perspective (Option C)
  perspectiveEnabled: false,
  perspectiveDistance: 1000,
  perspectiveRotation: 5,
  
  // Computed values
  get wheelRadius() {
    return this.wheelSize / 2;
  },
  get centerRadius() {
    return this.centerSize / 2;
  },
  get trackWidth() {
    return this.wheelRadius - this.centerRadius;
  },
};


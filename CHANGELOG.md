# Changelog

## [0.1.0] — M1 Foundation

### Added
- Vite + TypeScript strict-mode project scaffold.
- ESLint (flat config) and Prettier with lint-staged and Husky pre-commit hook.
- Vitest suite for math utilities.
- Capacitor 6 configuration (`com.realracingpro.game`, landscape, dark status bar, splash screen).
- Fixed-timestep game loop (60 Hz physics, render interpolation, background pause).
- Three.js renderer with shadows, ACES tone mapping and resize handling.
- First scene: road, lane markings, sky/fog, directional sun and hemisphere light.
- Placeholder car with four wheels that spin, steer and are followed by a damped chase camera.
- Keyboard input layer emitting a normalized input frame.
- Capacitor bridge: splash hide, status bar, landscape lock, keep-awake, haptics.
- FPS debug overlay.
- README, CREDITS and CHANGELOG.

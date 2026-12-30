# RealRacing-Pro

3D realistic racing simulation for Android, built with Three.js (WebGL2), Rapier3D physics and Capacitor 6.

## Requirements

- Node.js 20+ / npm 10+
- JDK 17+
- Android SDK with API 34+ and matching Build Tools

## Web development

```bash
npm install
npm run dev
```

Open the printed URL (default http://localhost:5173).

Controls (desktop): W/Up or S/Down for throttle/brake, A/D or Left/Right for steering, Space for handbrake.

## Tests and lint

```bash
npm run test
npm run lint
npm run format:check
```

## Production build

```bash
npm run build
```

Outputs the web bundle to `dist/`.

## Android APK

```bash
npm run android:sync
cd android && ./gradlew assembleDebug
```

The debug APK lands at `android/app/build/outputs/apk/debug/app-debug.apk`.

For a signed release build, generate a keystore and inject the credentials through environment
variables (`KEYSTORE_PASSWORD`, `KEY_PASSWORD`) — never commit them.

## Project layout

- `src/core` — game loop, event bus, configuration.
- `src/render` — renderer, scene, camera, lighting.
- `src/systems` — input and platform systems.
- `src/mobile` — Capacitor bridge.
- `src/utils` — math helpers and debug overlays.
- `src/tests` — Vitest suites.

## Milestones

- M1 (this version): foundation, tooling, Capacitor wiring, first car and first track element.
- M2: vehicle physics (wheels, suspension, tires, drivetrain).
- M3: touch controls with haptics.
- M4+: visuals, audio, AI, game modes, UI, content, release build.

## License

MIT — see `LICENSE`.

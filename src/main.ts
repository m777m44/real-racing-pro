import { Config } from './core/Config';
import { EventBus } from './core/EventBus';
import { GameLoop } from './core/GameLoop';
import { Renderer } from './render/Renderer';
import { SceneManager } from './render/SceneManager';
import { InputSystem } from './systems/InputSystem';
import { TouchSystem } from './systems/TouchSystem';
import { TouchControls } from './ui/TouchControls';
import { CapacitorBridge } from './mobile/CapacitorBridge';

async function bootstrap(): Promise<void> {
  const config = new Config();
  const eventBus = new EventBus();
  const renderer = new Renderer('root');
  const scene = new SceneManager(eventBus);
  const input = new InputSystem(eventBus);
  const touchSystem = new TouchSystem(eventBus, {
    sensitivity: 1.0,
    deadZone: 12,
    leftHanded: false,
    hapticsEnabled: true,
  });
  const touchControls = new TouchControls(touchSystem, {
    sensitivity: 1.0,
    deadZone: 12,
    leftHanded: false,
    hapticsEnabled: true,
  });
  const gameLoop = new GameLoop(renderer, scene, input, config);

  await CapacitorBridge.init();
  gameLoop.start();

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) gameLoop.stop();
    else gameLoop.start();
  });

  const handleBeforeUnload = (): void => {
    touchControls.destroy();
    touchSystem.destroy();
    gameLoop.dispose();
    renderer.dispose();
    scene.dispose();
    eventBus.clear();
  };

  window.addEventListener('beforeunload', handleBeforeUnload);
}

void bootstrap();

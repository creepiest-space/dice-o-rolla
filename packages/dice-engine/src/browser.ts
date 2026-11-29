/// <reference lib="dom" />

import { cryptoRandomSource } from '@dice-o-rolla/dice-core';
import type { RapierPhysicsWorldOptions } from '@dice-o-rolla/dice-physics-rapier';
import type { ThreeDiceRendererOptions } from '@dice-o-rolla/dice-renderer-three';

import { initializeOwnedDiceEngine } from './composition.js';
import type { DiceEngine } from './dice-engine.js';
import { DEFAULT_TRAY } from './tray-defaults.js';
import type { DiceEngineOptions } from './types.js';

export interface DefaultDiceEngineOptions {
  readonly container: HTMLElement;
  readonly physics?: RapierPhysicsWorldOptions;
  readonly renderer?: Omit<ThreeDiceRendererOptions, 'trayFrame'> & {
    readonly trayView?: 'top-down' | 'perspective';
  };
  readonly engine?: Omit<DiceEngineOptions, 'physics' | 'renderer'>;
}

async function loadAdapters() {
  const [physics, renderer] = await Promise.all([
    import('@dice-o-rolla/dice-physics-rapier').then(async (adapter) => {
      await adapter.initializeRapier();
      return adapter;
    }),
    import('@dice-o-rolla/dice-renderer-three'),
  ]);
  return {
    RapierPhysics: physics.RapierPhysics,
    ThreeDiceRenderer: renderer.ThreeDiceRenderer,
    TopDownDiceRenderer: renderer.TopDownDiceRenderer,
  };
}

let adapters: ReturnType<typeof loadAdapters> | undefined;

function prepareAdapters(): ReturnType<typeof loadAdapters> {
  adapters ??= loadAdapters().catch((error: unknown) => {
    adapters = undefined;
    throw error;
  });
  return adapters;
}

export async function preloadDefaultDiceEngine(): Promise<void> {
  await prepareAdapters();
}

export async function createDefaultDiceEngine(
  options: DefaultDiceEngineOptions,
): Promise<DiceEngine> {
  const { RapierPhysics, ThreeDiceRenderer, TopDownDiceRenderer } = await prepareAdapters();
  const physics = await RapierPhysics.create(options.physics);
  const { trayView, ...rendererOptions } = options.renderer ?? {};
  const Renderer = trayView === 'top-down' ? TopDownDiceRenderer : ThreeDiceRenderer;
  return initializeOwnedDiceEngine(
    physics,
    () =>
      new Renderer(options.container, {
        ...rendererOptions,
        ...(trayView === undefined ? {} : { trayFrame: options.engine?.tray ?? DEFAULT_TRAY }),
      }),
    {
      ...options.engine,
      random: options.engine?.random ?? cryptoRandomSource,
    },
  );
}

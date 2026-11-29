import { expect, test } from 'bun:test';

import { Vector3 } from 'three';

import { ThreeCamera } from '../src/scene.js';
import { TopDownCamera } from '../src/top-down-camera.js';

const tray = { width: 10, depth: 10, wallHeight: 6, wallThickness: 0.25 };

test.each([
  [385, 265],
  [200, 400],
  [800, 300],
])('fits the full rim in both tray views at %i × %i', (width, height) => {
  for (const camera of [new ThreeCamera(tray), new TopDownCamera({ trayFrame: tray })]) {
    camera.resize(width, height);
    let edge = 0;
    for (const x of [-5.25, 5.25]) {
      for (const y of [0, 0.2]) {
        for (const z of [-5.25, 5.25]) {
          const corner = new Vector3(x, y, z).project(camera.value);
          expect(Math.abs(corner.z)).toBeLessThan(1);
          edge = Math.max(edge, Math.abs(corner.x), Math.abs(corner.y));
        }
      }
    }
    expect(edge).toBeCloseTo(1 / 1.08);
  }
});

test('compact framing increases projected die width in both views', () => {
  const pairs = [
    [new TopDownCamera(), new TopDownCamera({ trayFrame: tray })],
    [new ThreeCamera(), new ThreeCamera(tray)],
  ] as const;
  for (const [original, compact] of pairs) {
    original.resize(385, 265);
    compact.resize(385, 265);
    original.value.updateMatrixWorld();
    expect(projectedWidth(compact)).toBeGreaterThan(projectedWidth(original) * 1.25);
  }
});

function projectedWidth(camera: ThreeCamera | TopDownCamera): number {
  const left = new Vector3(-0.75, 0.75, 0).project(camera.value);
  const right = new Vector3(0.75, 0.75, 0).project(camera.value);
  return right.x - left.x;
}

import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import type { PerspectiveCamera } from 'three';

export interface TrayFrameOptions {
  readonly width: number;
  readonly depth: number;
  readonly wallHeight: number;
  readonly wallThickness: number;
}

function rimHeight(tray: TrayFrameOptions): number {
  return Math.min(tray.wallHeight, 0.2);
}

export class TrayRim {
  readonly value = new Group();
  readonly #material = new MeshStandardMaterial({ color: 0x66736e, roughness: 0.9 });
  readonly #side: BoxGeometry;
  readonly #end: BoxGeometry;

  constructor(tray: TrayFrameOptions) {
    const { width, depth, wallThickness: thickness } = tray;
    const height = rimHeight(tray);
    this.#side = new BoxGeometry(thickness, height, depth + 2 * thickness);
    this.#end = new BoxGeometry(width, height, thickness);
    for (const sign of [-1, 1]) {
      const side = new Mesh(this.#side, this.#material);
      side.position.set((sign * (width + thickness)) / 2, height / 2, 0);
      const end = new Mesh(this.#end, this.#material);
      end.position.set(0, height / 2, (sign * (depth + thickness)) / 2);
      this.value.add(side, end);
    }
  }

  dispose(): void {
    this.value.removeFromParent();
    this.#side.dispose();
    this.#end.dispose();
    this.#material.dispose();
  }
}

export function fitTrayFrame(
  camera: PerspectiveCamera,
  tray: TrayFrameOptions,
  direction: Vector3,
  aspect: number,
): void {
  const center = new Vector3(0, rimHeight(tray) / 2, 0);
  const axis = direction.clone().normalize();
  camera.position.copy(center).add(axis);
  camera.lookAt(center);
  const inverse = camera.quaternion.clone().invert();
  const tanVertical = Math.tan((camera.fov * Math.PI) / 360);
  const halfWidth = tray.width / 2 + tray.wallThickness;
  const halfDepth = tray.depth / 2 + tray.wallThickness;
  let distance = camera.near;
  // In camera space each corner must fit both frustum slopes at its own depth.
  for (const x of [-halfWidth, halfWidth]) {
    for (const y of [0, rimHeight(tray)]) {
      for (const z of [-halfDepth, halfDepth]) {
        const point = new Vector3(x, y, z).sub(center).applyQuaternion(inverse);
        const extent = Math.max(Math.abs(point.x) / aspect, Math.abs(point.y));
        distance = Math.max(
          distance,
          point.z + Math.max(camera.near, (1.08 * extent) / tanVertical),
        );
      }
    }
  }
  camera.position.copy(center).addScaledVector(axis, distance);
  camera.aspect = aspect;
  camera.far = Math.max(100, distance + Math.hypot(halfWidth, tray.wallHeight, halfDepth) + 1);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

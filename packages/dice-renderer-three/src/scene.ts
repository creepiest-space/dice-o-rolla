import {
  AmbientLight,
  Color,
  DirectionalLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Vector3,
} from 'three';

import { fitTrayFrame, type TrayFrameOptions } from './tray-frame.js';

const CAMERA_DIRECTION = new Vector3(7, 8, 9);
// Keep the incline while aligning the tray width with the viewport.
const TRAY_CAMERA_DIRECTION = new Vector3(0, CAMERA_DIRECTION.y, Math.hypot(7, 9));

export class ThreeScene {
  readonly value = new Scene();
  readonly #floorGeometry: PlaneGeometry;
  readonly #floorMaterial = new MeshStandardMaterial({ color: 0x20242b, roughness: 0.9 });
  readonly #lighting: ThreeLighting;

  constructor(tray?: TrayFrameOptions) {
    this.#floorGeometry =
      tray === undefined
        ? new PlaneGeometry(20, 20)
        : new PlaneGeometry(
            tray.width + 2 * tray.wallThickness,
            tray.depth + 2 * tray.wallThickness,
          );
    this.value.background = new Color(0x101318);
    const floor = new Mesh(this.#floorGeometry, this.#floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.value.add(floor);
    this.#lighting = new ThreeLighting(this.value);
  }

  dispose(): void {
    this.#lighting.dispose(this.value);
    this.#floorGeometry.dispose();
    this.#floorMaterial.dispose();
    this.value.clear();
  }
}

export class ThreeCamera {
  readonly value: PerspectiveCamera;

  constructor(private readonly tray?: TrayFrameOptions) {
    this.value = new PerspectiveCamera(tray === undefined ? 42 : 25, 1, 0.1, 100);
    this.value.position.copy(CAMERA_DIRECTION);
    this.value.lookAt(0, 0.8, 0);
  }

  resize(width: number, height: number): void {
    if (this.tray !== undefined) {
      fitTrayFrame(this.value, this.tray, TRAY_CAMERA_DIRECTION, width / height);
      return;
    }
    this.value.aspect = width / height;
    this.value.updateProjectionMatrix();
  }
}

export class ThreeLighting {
  readonly #ambient = new AmbientLight(0xffffff, 1.25);
  readonly #key = new DirectionalLight(0xffffff, 3.25);

  constructor(scene: Scene) {
    this.#key.position.set(5, 10, 6);
    this.#key.castShadow = true;
    this.#key.shadow.mapSize.set(1024, 1024);
    scene.add(this.#ambient, this.#key);
  }

  dispose(scene: Scene): void {
    scene.remove(this.#ambient, this.#key);
    this.#key.dispose();
  }
}

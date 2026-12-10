import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

export class CarEntity {
  public model: THREE.Object3D;
  private loader: GLTFLoader;

  constructor(scene: THREE.Scene, assetPath: string = '/assets/models/cars/kenney_car.glb') {
    this.model = new THREE.Group();
    scene.add(this.model);

    this.loader = new GLTFLoader();
    const dracoLoader = new DRACOLoader();
    // M1 (تطوير): فك ترميز Draco عبر CDN — في الإنتاج يُستضاف محليًا
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
    this.loader.setDRACOLoader(dracoLoader);

    this.loadAsset(assetPath);
  }

  private loadAsset(path: string): void {
    this.loader.load(
      path,
      (gltf) => {
        this.model.add(gltf.scene);
        this.model.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });
        console.log('[CarEntity] Asset loaded successfully:', path);
      },
      undefined,
      () => {
        console.warn(`[CarEntity] Failed to load ${path}. Generating procedural fallback.`);
        this.createProceduralFallback();
      }
    );
  }

  private createProceduralFallback(): void {
    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(2, 0.5, 4),
      new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.3, metalness: 0.7 })
    );
    chassis.position.y = 0.5;
    chassis.castShadow = true;
    this.model.add(chassis);

    const wheelGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.3, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1d3557, roughness: 0.9 });

    const positions = [
      { x: -1.1, z: 1.2 }, { x: 1.1, z: 1.2 },
      { x: -1.1, z: -1.2 }, { x: 1.1, z: -1.2 }
    ];
    for (const pos of positions) {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.position.set(pos.x, 0.4, pos.z);
      wheel.castShadow = true;
      this.model.add(wheel);
    }
  }

  public update(delta: number): void {
    // M1: حركة تحقق بسيطة من GameLoop — ربط Rapier الكامل في M2
    this.model.position.z += 2 * delta;
    if (this.model.position.z > 10) this.model.position.z = -10;
  }

  public dispose(): void {
    this.model.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.geometry.dispose();
        if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
        else child.material.dispose();
      }
    });
    this.model.parent?.remove(this.model);
  }
}
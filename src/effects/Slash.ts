import * as THREE from 'three';

const LIFE = 0.2;

interface Trail {
  mesh: THREE.Mesh;
  age: number;
}

export class Slashes {
  private readonly trails: Trail[] = [];
  private readonly shapes = new Map<string, THREE.BufferGeometry>();

  constructor(private readonly scene: THREE.Scene) {}

  spawn(at: THREE.Vector3, facing: number, range: number, arc: number, frost: boolean): void {
    const material = new THREE.MeshBasicMaterial({
      color: frost ? 0x9fdcff : 0xfff1d6,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(this.shape(range, arc), material);
    mesh.position.set(at.x, at.y + (frost ? 0.25 : 0.9), at.z);
    mesh.rotation.y = facing;
    this.scene.add(mesh);
    this.trails.push({ mesh, age: 0 });
  }

  update(dt: number): void {
    for (let i = this.trails.length - 1; i >= 0; i--) {
      const t = this.trails[i];
      t.age += dt;
      const k = t.age / LIFE;
      (t.mesh.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - k);
      t.mesh.scale.setScalar(0.8 + k * 0.3);
      if (k < 1) continue;
      this.drop(t);
      this.trails.splice(i, 1);
    }
  }

  clear(): void {
    for (const t of this.trails) this.drop(t);
    this.trails.length = 0;
  }

  private drop(t: Trail): void {
    t.mesh.removeFromParent();
    (t.mesh.material as THREE.Material).dispose();
  }

  private shape(range: number, arc: number): THREE.BufferGeometry {
    const key = `${range}:${arc}`;
    let geo = this.shapes.get(key);
    if (!geo) {
      const a = THREE.MathUtils.degToRad(arc);
      geo = new THREE.RingGeometry(range * 0.45, range, 24, 1, -Math.PI / 2 - a / 2, a);
      geo.rotateX(-Math.PI / 2);
      this.shapes.set(key, geo);
    }
    return geo;
  }
}

import * as THREE from 'three';

export type ToyKind = 'soldier' | 'king' | 'hussar';

const COATS: Record<ToyKind, { coat: number; pants: number; belt: number; hat: number; band: number }> = {
  soldier: { coat: 0xc8172c, pants: 0xf3efe6, belt: 0x1d6b4f, hat: 0x111114, band: 0xe8bf6a },
  king: { coat: 0xb3122a, pants: 0x1c2f6b, belt: 0x111114, hat: 0xe8bf6a, band: 0xe8bf6a },
  hussar: { coat: 0xd31f34, pants: 0xd31f34, belt: 0xf3efe6, hat: 0xc8172c, band: 0x1d6b4f },
};

const lacquer = (color: number) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 });

/** Деревянный лакированный щелкунчик, точёный на «токарном станке». Высота около 2.3. */
export class ToyNutcracker {
  readonly root = new THREE.Group();
  private readonly jaw = new THREE.Group();
  private readonly armR = new THREE.Group();
  private phase = Math.random() * 6;

  constructor(kind: ToyKind) {
    const c = COATS[kind];
    const gold = new THREE.MeshStandardMaterial({ color: 0xe8bf6a, metalness: 1, roughness: 0.22 });
    const black = lacquer(0x0e0e10);
    const white = lacquer(0xf6f1e7);
    const skin = lacquer(0xf1c6a0);
    const coat = lacquer(c.coat);
    const hair = new THREE.MeshStandardMaterial({ color: kind === 'king' ? 0xe9e6df : 0xb9b4ad, roughness: 0.9 });

    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = this.root) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      parent.add(m);
      return m;
    };
    const lathe = (pts: [number, number][], mat: THREE.Material, parent?: THREE.Object3D) =>
      add(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 64), mat, 0, 0, 0, parent);
    const ring = (r: number, y: number, tube = 0.018) => add(new THREE.TorusGeometry(r, tube, 12, 64), gold, 0, y).rotation.x = Math.PI / 2;

    lathe([[0, 0], [0.46, 0], [0.47, 0.03], [0.46, 0.09], [0.42, 0.1], [0, 0.1]], black);
    ring(0.465, 0.05, 0.02);

    for (const x of [-0.13, 0.13]) {
      add(new THREE.CylinderGeometry(0.115, 0.125, 0.36, 40), black, x, 0.28);
      add(new THREE.TorusGeometry(0.117, 0.014, 10, 40), gold, x, 0.45).rotation.x = Math.PI / 2;
      add(new THREE.CylinderGeometry(0.12, 0.115, 0.34, 40), lacquer(c.pants), x, 0.63);
    }

    lathe([[0, 0.76], [0.29, 0.76], [0.34, 0.82], [0.35, 0.95], [0.34, 1.1], [0.31, 1.24], [0.24, 1.33], [0.13, 1.37], [0, 1.37]], coat);
    add(new THREE.CylinderGeometry(0.352, 0.352, 0.08, 64), lacquer(c.belt), 0, 0.92);
    add(new THREE.BoxGeometry(0.11, 0.1, 0.04), gold, 0, 0.92, 0.35);
    for (const s of [-1, 1]) {
      const strap = add(new THREE.BoxGeometry(0.06, 0.52, 0.02), white, s * 0.08, 1.12, 0.322);
      strap.rotation.z = s * 0.55;
      strap.rotation.x = -0.12;
    }
    for (let i = 0; i < 4; i++) add(new THREE.SphereGeometry(0.022, 16, 12), gold, 0, 1.0 + i * 0.075, 0.345 - i * 0.012);

    for (const s of [-1, 1]) {
      const arm = s > 0 ? this.armR : new THREE.Group();
      arm.position.set(s * 0.39, 1.24, 0);
      this.root.add(arm);
      add(new THREE.CylinderGeometry(0.085, 0.09, 0.4, 32), coat, 0, -0.2, 0, arm);
      add(new THREE.CylinderGeometry(0.095, 0.095, 0.06, 32), gold, 0, -0.38, 0, arm);
      add(new THREE.SphereGeometry(0.1, 24, 16), white, 0, -0.46, 0.02, arm);
      const ep = add(new THREE.SphereGeometry(0.12, 32, 16), gold, s * 0.01, 0.02, 0, arm);
      ep.scale.set(1, 0.45, 1);
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        add(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 6), gold, Math.cos(a) * 0.11, -0.04, Math.sin(a) * 0.11, arm);
      }
    }
    if (kind === 'king') {
      const staff = add(new THREE.CylinderGeometry(0.022, 0.022, 1.0, 12), gold, 0.08, -0.25, 0.12, this.armR);
      staff.rotation.x = 0.25;
      add(new THREE.SphereGeometry(0.07, 24, 16), lacquer(0x1d6b4f), 0.08, 0.25, 0.25, this.armR);
      add(new THREE.CylinderGeometry(0.38, 0.52, 1.1, 48, 1, true, Math.PI * 0.55, Math.PI * 0.9), new THREE.MeshStandardMaterial({ color: 0xd9a640, metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide }), 0, 0.85, -0.02);
    } else {
      const blade = add(new THREE.BoxGeometry(0.03, 0.75, 0.012), new THREE.MeshStandardMaterial({ color: 0xdfe4ea, metalness: 1, roughness: 0.15 }), 0, -0.85, 0.05, this.armR);
      blade.rotation.x = 0.1;
      add(new THREE.BoxGeometry(0.16, 0.03, 0.05), gold, 0, -0.48, 0.05, this.armR);
    }

    add(new THREE.CylinderGeometry(0.13, 0.15, 0.08, 32), skin, 0, 1.4);
    lathe([[0, 1.42], [0.17, 1.44], [0.205, 1.54], [0.205, 1.68], [0.185, 1.78], [0, 1.8]], skin);
    add(new THREE.CylinderGeometry(0.215, 0.225, 0.34, 48, 1, true, Math.PI * 0.62, Math.PI * 0.76), hair, 0, 1.6).material.side = THREE.DoubleSide;

    this.jaw.position.set(0, 1.53, 0.06);
    this.root.add(this.jaw);
    add(new THREE.BoxGeometry(0.2, 0.05, 0.1), lacquer(0x5a0d16), 0, -0.02, 0.07, this.jaw);
    const beard = add(new THREE.SphereGeometry(0.16, 32, 24), hair, 0, -0.15, 0.03, this.jaw);
    beard.scale.set(1, 0.95, 0.7);
    for (const s of [-1, 1]) {
      const m = add(new THREE.CapsuleGeometry(0.03, 0.09, 6, 12), hair, s * 0.068, 1.548, 0.215);
      m.rotation.z = s * 1.2;
      const brow = add(new THREE.CapsuleGeometry(0.014, 0.05, 4, 8), hair, s * 0.075, 1.705, 0.185);
      brow.rotation.z = s * 1.45;
      add(new THREE.SphereGeometry(0.04, 20, 14), white, s * 0.075, 1.65, 0.17);
      add(new THREE.SphereGeometry(0.026, 16, 12), lacquer(0x2554a8), s * 0.075, 1.65, 0.2);
      add(new THREE.SphereGeometry(0.012, 10, 8), black, s * 0.075, 1.65, 0.222);
      const cheek = add(new THREE.SphereGeometry(0.04, 16, 12), lacquer(0xe96f7c), s * 0.13, 1.59, 0.15);
      cheek.scale.z = 0.4;
    }
    add(new THREE.SphereGeometry(0.045, 20, 14), skin, 0, 1.6, 0.205);

    if (kind === 'king') {
      lathe([[0.2, 1.76], [0.215, 1.77], [0.22, 1.9], [0.205, 1.9], [0.19, 1.78]], gold);
      add(new THREE.SphereGeometry(0.19, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), lacquer(0xa0102a), 0, 1.84);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        add(new THREE.ConeGeometry(0.035, 0.12, 12), gold, Math.cos(a) * 0.21, 1.96, Math.sin(a) * 0.21);
        add(new THREE.SphereGeometry(0.022, 12, 8), lacquer(k % 2 ? 0x1d6b4f : 0xd0203a), Math.cos(a) * 0.222, 1.83, Math.sin(a) * 0.222);
      }
      add(new THREE.SphereGeometry(0.04, 16, 12), gold, 0, 2.04, 0);
    } else {
      const tall = kind === 'hussar' ? 2.28 : 2.2;
      lathe([[0.2, 1.76], [0.215, 1.78], [0.25, tall - 0.04], [0.255, tall], [0, tall]], lacquer(c.hat));
      ring(0.218, 1.8);
      ring(0.252, tall - 0.03);
      if (kind === 'hussar') add(new THREE.CylinderGeometry(0.255, 0.245, 0.1, 48), lacquer(c.band), 0, tall - 0.1);
      add(new THREE.SphereGeometry(0.05, 20, 14), gold, 0, 1.95, 0.24).scale.z = 0.4;
      add(new THREE.ConeGeometry(0.035, 0.22, 16), gold, 0, tall + 0.1, 0);
      add(new THREE.SphereGeometry(0.03, 16, 12), lacquer(0x1d6b4f), 0, tall + 0.22, 0);
    }
  }

  update(dt: number): void {
    this.phase += dt;
    const bite = Math.max(0, Math.sin(this.phase * 1.3)) ** 6;
    this.jaw.position.y = 1.53 - bite * 0.06;
    this.armR.rotation.x = Math.sin(this.phase * 0.8) * 0.05 - bite * 0.25;
    this.root.rotation.z = Math.sin(this.phase * 1.1) * 0.012;
  }
}

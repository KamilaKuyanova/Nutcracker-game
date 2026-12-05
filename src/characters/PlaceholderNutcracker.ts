import * as THREE from 'three';

export class PlaceholderNutcracker {
  readonly root = new THREE.Group();
  private readonly body = new THREE.Group();
  private readonly legL = new THREE.Group();
  private readonly legR = new THREE.Group();
  private readonly armL = new THREE.Group();
  private readonly armR = new THREE.Group();
  private phase = 0;

  constructor() {
    const m = {
      red: new THREE.MeshStandardMaterial({ color: 0x9c1d2a, roughness: 0.55 }),
      navy: new THREE.MeshStandardMaterial({ color: 0x1d2a5c, roughness: 0.7 }),
      black: new THREE.MeshStandardMaterial({ color: 0x111114, roughness: 0.25, metalness: 0.2 }),
      gold: new THREE.MeshStandardMaterial({ color: 0xe0b04a, roughness: 0.3, metalness: 0.85 }),
      skin: new THREE.MeshStandardMaterial({ color: 0xe8b98f, roughness: 0.6 }),
      hair: new THREE.MeshStandardMaterial({ color: 0x3a2618, roughness: 0.8 }),
      white: new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.6 }),
      cheek: new THREE.MeshStandardMaterial({ color: 0xe0707a, roughness: 0.6 }),
      eye: new THREE.MeshStandardMaterial({ color: 0x2a4fa8, roughness: 0.2 }),
      steel: new THREE.MeshStandardMaterial({ color: 0xd8dde6, roughness: 0.2, metalness: 0.9 }),
    };
    const mesh = (g: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
      const o = new THREE.Mesh(g, mat);
      o.position.set(x, y, z);
      o.castShadow = true;
      return o;
    };

    for (const [leg, x] of [[this.legL, -0.12], [this.legR, 0.12]] as const) {
      leg.position.set(x, 0.82, 0);
      leg.add(mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.5, 10), m.navy, 0, -0.25, 0));
      leg.add(mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.36, 10), m.black, 0, -0.62, 0));
      leg.add(mesh(new THREE.BoxGeometry(0.2, 0.1, 0.3), m.black, 0, -0.77, 0.05));
      leg.add(mesh(new THREE.BoxGeometry(0.1, 0.06, 0.02), m.gold, 0, -0.55, 0.11));
      this.root.add(leg);
    }

    this.body.position.y = 0.82;
    this.root.add(this.body);
    const b = this.body;
    b.add(mesh(new THREE.CylinderGeometry(0.25, 0.27, 0.5, 14), m.red, 0, 0.27, 0));
    b.add(mesh(new THREE.CylinderGeometry(0.28, 0.33, 0.22, 14, 1, true), m.red, 0, -0.04, 0));
    b.add(mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.07, 14), m.gold, 0, 0.04, 0));
    for (let i = 0; i < 4; i++) {
      b.add(mesh(new THREE.BoxGeometry(0.2, 0.025, 0.02), m.gold, 0, 0.14 + i * 0.09, 0.255));
    }
    for (const x of [-0.27, 0.27]) b.add(mesh(new THREE.BoxGeometry(0.16, 0.05, 0.18), m.gold, x, 0.53, 0));

    const head = new THREE.Group();
    head.position.y = 0.72;
    b.add(head);
    head.add(mesh(new THREE.SphereGeometry(0.22, 18, 14), m.skin, 0, 0, 0));
    head.add(mesh(new THREE.SphereGeometry(0.225, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), m.hair, 0, 0.01, -0.03));
    for (const x of [-0.08, 0.08]) {
      head.add(mesh(new THREE.SphereGeometry(0.045, 10, 8), m.white, x, 0.03, 0.19));
      head.add(mesh(new THREE.SphereGeometry(0.028, 8, 6), m.eye, x, 0.03, 0.225));
      head.add(mesh(new THREE.SphereGeometry(0.04, 8, 6), m.cheek, x * 1.6, -0.06, 0.17));
    }
    head.add(mesh(new THREE.SphereGeometry(0.035, 8, 6), m.skin, 0, -0.03, 0.22));
    const stache = mesh(new THREE.CapsuleGeometry(0.025, 0.14, 4, 8), m.hair, 0, -0.08, 0.205);
    stache.rotation.z = Math.PI / 2;
    head.add(stache);

    head.add(mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.34, 18), m.black, 0, 0.32, 0));
    head.add(mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.05, 18), m.red, 0, 0.17, 0));
    const band = mesh(new THREE.TorusGeometry(0.2, 0.012, 6, 20), m.gold, 0, 0.42, 0);
    band.rotation.x = Math.PI / 2;
    head.add(band);
    head.add(mesh(new THREE.CircleGeometry(0.06, 10), m.gold, 0, 0.32, 0.208));
    const visor = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 18, 1, false, -Math.PI / 2, Math.PI), m.black, 0, 0.16, 0.04);
    head.add(visor);
    head.add(mesh(new THREE.ConeGeometry(0.035, 0.18, 8), m.white, 0, 0.57, 0));

    for (const [arm, x] of [[this.armL, -0.33], [this.armR, 0.33]] as const) {
      arm.position.set(x, 0.48, 0);
      arm.add(mesh(new THREE.CylinderGeometry(0.075, 0.07, 0.42, 10), m.red, 0, -0.2, 0));
      arm.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 10), m.white, 0, -0.42, 0));
      arm.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), m.skin, 0, -0.5, 0));
      b.add(arm);
    }
    const sword = new THREE.Group();
    sword.position.set(0, -0.5, 0.02);
    sword.add(mesh(new THREE.BoxGeometry(0.16, 0.025, 0.04), m.gold, 0, 0, 0));
    const blade = mesh(new THREE.BoxGeometry(0.03, 0.012, 0.75), m.steel, 0, 0, 0.4);
    sword.add(blade);
    sword.rotation.x = -0.35;
    this.armR.add(sword);

    this.root.scale.setScalar(0.87);
  }

  animate(dt: number, speed01: number, grounded: boolean, attack01: number, spin01: number): void {
    this.phase += dt * (4 + speed01 * 8);
    const swing = Math.sin(this.phase) * 0.75 * speed01;

    if (grounded) {
      this.legL.rotation.x = swing;
      this.legR.rotation.x = -swing;
      this.body.position.y = 0.82 + Math.abs(Math.cos(this.phase)) * 0.05 * speed01;
    } else {
      this.legL.rotation.x = -0.6;
      this.legR.rotation.x = 0.3;
    }
    this.armL.rotation.x = -swing * 0.8;
    this.armL.rotation.z = grounded ? 0.08 : 0.6;

    if (attack01 > 0) {
      const t = attack01;
      const raise = t < 0.35 ? t / 0.35 : 1 - (t - 0.35) / 0.65;
      this.armR.rotation.x = -2.4 * raise + (t > 0.35 ? -0.4 * (1 - raise) : 0);
      this.armR.rotation.z = -0.3 * raise;
    } else {
      this.armR.rotation.x = swing * 0.8 - 0.2;
      this.armR.rotation.z = grounded ? -0.08 : -0.6;
    }
    this.body.rotation.y = spin01 > 0 ? spin01 * Math.PI * 2 : 0;
    if (spin01 > 0) this.armR.rotation.set(-1.5, 0, -0.2);
    this.body.rotation.x = speed01 * 0.08 + (speed01 === 0 ? Math.sin(this.phase * 0.5) * 0.01 : 0);
  }
}

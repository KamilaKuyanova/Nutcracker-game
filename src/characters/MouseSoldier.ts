import * as THREE from 'three';

export const ATTACK_TIME = 0.8;

type Pose = 'idle' | 'walk' | 'run' | 'attack';

const mat = (color: number, roughness = 0.75, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const lathe = (pts: [number, number][], seg = 18) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

const M = {
  fur: mat(0x8a8480, 0.9),
  furDark: mat(0x5e5753, 0.9),
  belly: mat(0xc4b9ae, 0.9),
  pink: mat(0xdb9aa0, 0.6),
  dark: mat(0x1d1517, 0.35),
  eye: mat(0xff3020, 0.2, { emissive: 0xb01008, emissiveIntensity: 1 }),
  coat: mat(0xa3242a, 0.6),
  coatCaptain: mat(0x23305e, 0.6),
  white: mat(0xf1ece2, 0.8),
  gold: mat(0xe0b04a, 0.3, { metalness: 0.6 }),
  steel: mat(0xd2d8e0, 0.25, { metalness: 0.7 }),
  plume: mat(0xd8262e, 0.8),
  tooth: mat(0xf4ead2, 0.4),
};

const G = {
  thigh: new THREE.CapsuleGeometry(0.055, 0.12, 4, 10),
  boot: lathe([[0, -0.2], [0.06, -0.2], [0.055, -0.08], [0.065, -0.06], [0, -0.06]], 12),
  foot: new THREE.CapsuleGeometry(0.035, 0.09, 4, 8),
  torso: lathe([[0, 0], [0.15, 0.02], [0.19, 0.14], [0.17, 0.3], [0.12, 0.4], [0, 0.42]], 20),
  belt: new THREE.TorusGeometry(0.18, 0.018, 6, 22),
  strap: new THREE.TorusGeometry(0.185, 0.012, 5, 22),
  button: new THREE.SphereGeometry(0.014, 6, 5),
  epaulette: new THREE.SphereGeometry(0.055, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
  sleeve: new THREE.CapsuleGeometry(0.04, 0.16, 4, 8),
  paw: new THREE.SphereGeometry(0.04, 8, 6),
  skull: new THREE.SphereGeometry(0.12, 18, 14),
  snout: lathe([[0.1, 0], [0.085, 0.07], [0.055, 0.14], [0.025, 0.19], [0, 0.2]], 14),
  nose: new THREE.SphereGeometry(0.022, 8, 6),
  ear: new THREE.CylinderGeometry(0.085, 0.085, 0.02, 18),
  earIn: new THREE.CylinderGeometry(0.062, 0.062, 0.022, 18),
  eye: new THREE.SphereGeometry(0.022, 10, 8),
  tooth: new THREE.BoxGeometry(0.016, 0.03, 0.008),
  whisker: new THREE.CylinderGeometry(0.002, 0.0015, 0.16, 3),
  shako: lathe([[0, 0], [0.085, 0], [0.095, 0.15], [0, 0.15]], 16),
  shakoTall: lathe([[0, 0], [0.09, 0], [0.105, 0.2], [0, 0.2]], 16),
  band: new THREE.TorusGeometry(0.088, 0.012, 5, 18),
  visor: new THREE.CylinderGeometry(0.1, 0.1, 0.012, 16, 1, false, -Math.PI / 2, Math.PI),
  badge: new THREE.CircleGeometry(0.035, 10),
  pompon: new THREE.SphereGeometry(0.035, 8, 6),
  plume: new THREE.ConeGeometry(0.035, 0.16, 8),
  grip: new THREE.CylinderGeometry(0.012, 0.012, 0.09, 6),
  guard: new THREE.TorusGeometry(0.035, 0.006, 4, 10, Math.PI),
  blade: new THREE.BoxGeometry(0.012, 0.5, 0.035).translate(0, 0.3, 0),
  tail: new THREE.CapsuleGeometry(0.018, 0.08, 3, 6),
};

export class MouseSoldier {
  readonly root = new THREE.Group();
  private readonly body = new THREE.Group();
  private readonly head = new THREE.Group();
  private readonly armL = new THREE.Group();
  private readonly armR = new THREE.Group();
  private readonly legL = new THREE.Group();
  private readonly legR = new THREE.Group();
  private readonly tail: THREE.Object3D[] = [];
  private pose: Pose = 'idle';
  private speed = 0;
  private attack = -1;
  private phase = Math.random() * 6;
  private t = Math.random() * 10;

  constructor(captain = false) {
    const add = (parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
      const o = new THREE.Mesh(g, m);
      o.position.set(x, y, z);
      parent.add(o);
      return o;
    };
    const coat = captain ? M.coatCaptain : M.coat;

    for (const [leg, side] of [[this.legL, -1], [this.legR, 1]] as const) {
      leg.position.set(side * 0.085, 0.34, 0);
      add(leg, G.thigh, M.fur, 0, -0.08, 0);
      add(leg, G.boot, M.dark, 0, -0.08, 0);
      add(leg, G.foot, M.pink, 0, -0.31, 0.06).rotation.x = Math.PI / 2;
      this.root.add(leg);
    }

    this.body.position.y = 0.34;
    this.root.add(this.body);
    const b = this.body;
    add(b, G.torso, coat);
    add(b, G.belt, M.dark, 0, 0.05, 0).rotation.x = Math.PI / 2;
    for (const side of [-1, 1]) add(b, G.strap, M.white, 0, 0.2, 0).rotation.set(Math.PI / 2, side * 0.55, 0);
    for (let i = 0; i < 3; i++) add(b, G.button, M.gold, 0, 0.12 + i * 0.07, 0.185 - i * 0.012);
    for (const side of [-1, 1]) {
      const ep = add(b, G.epaulette, M.gold, side * 0.15, 0.33, 0);
      ep.scale.set(captain ? 1.3 : 1, 0.5, 1);
      ep.rotation.z = side * -0.4;
    }

    for (const [arm, side] of [[this.armL, -1], [this.armR, 1]] as const) {
      arm.position.set(side * 0.19, 0.31, 0);
      add(arm, G.sleeve, coat, 0, -0.1, 0);
      add(arm, G.paw, M.pink, 0, -0.22, 0.01);
      b.add(arm);
    }
    const sabre = new THREE.Group();
    sabre.position.set(0, -0.22, 0.02);
    sabre.rotation.x = Math.PI / 2 - 0.3;
    add(sabre, G.grip, M.dark);
    add(sabre, G.guard, M.gold, 0, 0.05, 0).rotation.y = Math.PI / 2;
    add(sabre, G.blade, M.steel);
    this.armR.add(sabre);

    this.head.position.set(0, 0.5, 0.02);
    b.add(this.head);
    const h = this.head;
    add(h, G.skull, M.fur).scale.set(1, 0.95, 1.05);
    const snout = add(h, G.snout, M.fur, 0, -0.03, 0.05);
    snout.rotation.x = Math.PI / 2;
    add(h, G.nose, M.dark, 0, -0.03, 0.25);
    add(h, G.paw, M.belly, 0, -0.08, 0.11).scale.set(1.3, 0.7, 1.4);
    for (const side of [-1, 1]) {
      add(h, G.tooth, M.tooth, side * 0.009, -0.075, 0.22);
      const ear = new THREE.Group();
      ear.position.set(side * 0.1, 0.1, -0.02);
      ear.rotation.set(-0.1, side * -0.3, side * -0.45);
      add(ear, G.ear, M.fur).rotation.x = Math.PI / 2;
      add(ear, G.earIn, M.pink, 0, 0, 0.003).rotation.x = Math.PI / 2;
      h.add(ear);
      add(h, G.eye, M.eye, side * 0.055, 0.025, 0.1).scale.set(1, 0.8, 0.6);
      for (let k = 0; k < 3; k++) {
        const w = add(h, G.whisker, M.dark, side * 0.09, -0.04 + (k - 1) * 0.014, 0.2);
        w.rotation.set(0, side * -0.3, Math.PI / 2 + side * (k - 1) * 0.18);
      }
    }

    const shako = new THREE.Group();
    shako.position.set(0, 0.07, -0.01);
    shako.rotation.x = -0.1;
    h.add(shako);
    const top = captain ? 0.2 : 0.15;
    add(shako, captain ? G.shakoTall : G.shako, M.dark);
    add(shako, G.band, M.gold, 0, top - 0.01, 0).rotation.x = Math.PI / 2;
    add(shako, G.visor, M.dark, 0, 0.005, 0.02);
    add(shako, G.badge, M.gold, 0, top * 0.55, 0.096).rotation.x = -0.07;
    if (captain) add(shako, G.plume, M.white, 0, top + 0.08, 0);
    else add(shako, G.pompon, M.plume, 0, top + 0.03, 0.03);

    let parent: THREE.Object3D = this.body;
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Group();
      seg.position.set(0, i === 0 ? 0.04 : 0, i === 0 ? -0.15 : -0.09);
      seg.rotation.x = i === 0 ? 0.9 : -0.18;
      add(seg, G.tail, M.pink, 0, 0, -0.045).rotation.x = Math.PI / 2;
      parent.add(seg);
      this.tail.push(seg);
      parent = seg;
    }

    this.root.traverse((o) => (o.castShadow = (o as THREE.Mesh).isMesh));
  }

  play(pose: string, _fade?: number, restart = false): void {
    if (pose === 'attack' && (restart || this.pose !== 'attack')) this.attack = 0;
    this.pose = pose as Pose;
  }

  duration(): number {
    return ATTACK_TIME;
  }

  update(dt: number): void {
    this.t += dt;
    const want = this.pose === 'run' ? 1 : this.pose === 'walk' ? 0.45 : 0;
    this.speed = THREE.MathUtils.damp(this.speed, want, 8, dt);
    const s = this.speed;
    this.phase += dt * (3 + s * 11);
    const swing = Math.sin(this.phase) * 0.9 * s;
    this.legL.rotation.x = swing;
    this.legR.rotation.x = -swing;
    this.body.position.y = 0.34 + Math.abs(Math.cos(this.phase)) * 0.05 * s + Math.sin(this.t * 2.4) * 0.006;
    this.body.rotation.x = 0.06 + s * 0.28;
    this.body.rotation.z = Math.sin(this.phase) * 0.06 * s;
    this.head.rotation.x = -this.body.rotation.x * 0.7;
    this.head.rotation.y = Math.sin(this.t * 0.9) * 0.3 * (1 - s);
    this.armL.rotation.set(-swing * 0.8 - 0.15, 0, -0.15);

    if (this.attack >= 0) {
      this.attack += dt;
      const k = this.attack / ATTACK_TIME;
      const arm = k < 0.4 ? THREE.MathUtils.lerp(-0.5, -2.7, k / 0.4) : k < 0.55 ? THREE.MathUtils.lerp(-2.7, 0.5, (k - 0.4) / 0.15) : THREE.MathUtils.lerp(0.5, -0.5, (k - 0.55) / 0.45);
      this.armR.rotation.set(arm, 0, 0.15);
      this.body.rotation.x += k > 0.4 && k < 0.7 ? 0.25 : 0;
      if (k >= 1) this.attack = -1;
    } else {
      this.armR.rotation.set(swing * 0.8 - 0.5, 0, 0.15);
    }

    this.tail.forEach((seg, i) => {
      seg.rotation.y = Math.sin(this.t * (3 + s * 4) - i * 0.8) * (0.2 + s * 0.15);
    });
  }

  dispose(): void {}
}

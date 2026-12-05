import * as THREE from 'three';

export class MouseKing {
  readonly root = new THREE.Group();
  private readonly body = new THREE.Group();
  private readonly head = new THREE.Group();
  private readonly armL = new THREE.Group();
  private readonly armR = new THREE.Group();
  private readonly legL = new THREE.Group();
  private readonly legR = new THREE.Group();
  private readonly tail = new THREE.Group();
  private readonly cape: THREE.Mesh;
  private readonly gem: THREE.MeshStandardMaterial;
  private phase = 0;
  private t = 0;

  constructor() {
    const mat = (color: number, roughness = 0.7, extra: THREE.MeshStandardMaterialParameters = {}) =>
      new THREE.MeshStandardMaterial({ color, roughness, ...extra });
    const m = {
      fur: mat(0x7d7570, 0.9),
      furDark: mat(0x564e4a, 0.9),
      belly: mat(0xb7aca2, 0.9),
      pink: mat(0xd99096, 0.6),
      nose: mat(0x2a1a1c, 0.3),
      eye: mat(0xff2a1a, 0.2, { emissive: 0xc01008, emissiveIntensity: 1.2 }),
      robe: mat(0x4b1d5e, 0.55),
      robeIn: mat(0x8c1424, 0.6, { side: THREE.DoubleSide }),
      ermine: mat(0xf3eee4, 0.95),
      spot: mat(0x151214, 0.8),
      gold: mat(0xe2b24c, 0.28, { metalness: 0.9 }),
      steel: mat(0xd6dbe3, 0.2, { metalness: 0.95 }),
      ruby: mat(0xc81a2c, 0.1, { metalness: 0.3, emissive: 0x5a0610, emissiveIntensity: 0.6 }),
      whisker: mat(0x1c1818, 0.5),
      tooth: mat(0xf4ead2, 0.4),
    };
    this.gem = mat(0xffc93a, 0.2, { emissive: 0xffa018, emissiveIntensity: 0.8 });
    const add = (parent: THREE.Object3D, g: THREE.BufferGeometry, mt: THREE.Material, x = 0, y = 0, z = 0) => {
      const o = new THREE.Mesh(g, mt);
      o.position.set(x, y, z);
      o.castShadow = true;
      parent.add(o);
      return o;
    };
    const lathe = (pts: [number, number][], seg = 24) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

    for (const [leg, side] of [[this.legL, -1], [this.legR, 1]] as const) {
      leg.position.set(side * 0.17, 0.62, 0);
      add(leg, lathe([[0, 0.02], [0.13, 0], [0.12, -0.25], [0.09, -0.36], [0, -0.38]], 14), m.fur);
      add(leg, lathe([[0, -0.3], [0.11, -0.3], [0.1, -0.56], [0.12, -0.6], [0, -0.62]], 14), m.nose);
      const cuff = add(leg, new THREE.TorusGeometry(0.115, 0.03, 6, 16), m.gold, 0, -0.31, 0);
      cuff.rotation.x = Math.PI / 2;
      const foot = add(leg, new THREE.CapsuleGeometry(0.075, 0.18, 4, 10), m.nose, 0, -0.58, 0.1);
      foot.rotation.x = Math.PI / 2;
      for (const k of [-1, 0, 1]) add(leg, new THREE.ConeGeometry(0.02, 0.06, 6), m.tooth, k * 0.04, -0.6, 0.27).rotation.x = Math.PI / 2;
      this.root.add(leg);
    }

    this.body.position.y = 0.62;
    this.root.add(this.body);
    const b = this.body;

    add(b, lathe([[0, 0], [0.3, 0.04], [0.37, 0.25], [0.34, 0.52], [0.24, 0.74], [0.14, 0.82], [0, 0.84]], 28), m.robe);
    const belly = add(b, new THREE.SphereGeometry(0.27, 20, 16), m.belly, 0, 0.3, 0.12);
    belly.scale.set(1, 1.15, 0.8);
    const sash = add(b, new THREE.TorusGeometry(0.33, 0.035, 8, 30), m.robeIn, 0, 0.36, 0);
    sash.rotation.set(Math.PI / 2 - 0.15, 0.5, 0);
    for (let i = 0; i < 4; i++) add(b, new THREE.SphereGeometry(0.022, 8, 6), m.gold, 0, 0.5 + i * 0.07, 0.25 - i * 0.03);
    const belt = add(b, new THREE.TorusGeometry(0.355, 0.03, 6, 30), m.gold, 0, 0.12, 0);
    belt.rotation.x = Math.PI / 2;
    add(b, new THREE.BoxGeometry(0.1, 0.08, 0.04), m.gold, 0, 0.12, 0.36);

    const capeGeo = new THREE.CylinderGeometry(0.28, 0.6, 1.3, 24, 6, true, Math.PI * 0.55, Math.PI * 0.9);
    this.cape = add(b, capeGeo, m.robe, 0, 0.15, -0.02);
    add(this.cape, capeGeo, m.robeIn).scale.setScalar(0.97);
    const collar = add(b, new THREE.TorusGeometry(0.25, 0.08, 10, 26), m.ermine, 0, 0.78, 0);
    collar.rotation.x = Math.PI / 2;
    collar.scale.set(1, 1, 0.8);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      add(b, new THREE.CapsuleGeometry(0.012, 0.03, 3, 6), m.spot, Math.cos(a) * 0.27, 0.8, Math.sin(a) * 0.27);
    }

    this.head.position.set(0, 0.98, 0.04);
    b.add(this.head);
    const h = this.head;
    const skull = add(h, new THREE.SphereGeometry(0.21, 22, 18), m.fur);
    skull.scale.set(1, 0.95, 1.05);
    const snout = add(h, lathe([[0.17, 0], [0.15, 0.1], [0.1, 0.2], [0.05, 0.27], [0, 0.29]], 18), m.fur, 0, -0.04, 0.08);
    snout.rotation.x = Math.PI / 2;
    snout.scale.set(1, 1, 0.85);
    add(h, new THREE.SphereGeometry(0.035, 10, 8), m.nose, 0, -0.04, 0.38);
    const chin = add(h, new THREE.SphereGeometry(0.09, 12, 10), m.belly, 0, -0.12, 0.2);
    chin.scale.set(1, 0.6, 1.2);
    for (const side of [-1, 1]) add(h, new THREE.BoxGeometry(0.025, 0.05, 0.012), m.tooth, side * 0.014, -0.11, 0.34);
    for (const side of [-1, 1]) {
      const ear = new THREE.Group();
      ear.position.set(side * 0.17, 0.17, -0.04);
      ear.rotation.set(-0.1, side * -0.35, side * -0.35);
      add(ear, new THREE.CylinderGeometry(0.15, 0.15, 0.03, 22), m.fur).rotation.x = Math.PI / 2;
      add(ear, new THREE.CylinderGeometry(0.115, 0.115, 0.032, 22), m.pink, 0, 0, 0.004).rotation.x = Math.PI / 2;
      h.add(ear);
      const eye = add(h, new THREE.SphereGeometry(0.038, 12, 10), m.eye, side * 0.085, 0.04, 0.17);
      eye.scale.set(1, 0.8, 0.6);
      const brow = add(h, new THREE.CapsuleGeometry(0.016, 0.07, 3, 8), m.furDark, side * 0.09, 0.09, 0.18);
      brow.rotation.z = Math.PI / 2 + side * 0.4;
      for (let k = 0; k < 3; k++) {
        const w = add(h, new THREE.CylinderGeometry(0.003, 0.002, 0.26, 4), m.whisker, side * 0.15, -0.05 + (k - 1) * 0.022, 0.3);
        w.rotation.z = Math.PI / 2 + side * (k - 1) * 0.18;
        w.rotation.y = side * -0.3;
      }
    }

    const crown = new THREE.Group();
    crown.position.set(0.02, 0.19, -0.02);
    crown.rotation.set(-0.12, 0, -0.14);
    h.add(crown);
    add(crown, new THREE.CylinderGeometry(0.13, 0.12, 0.08, 24, 1, true), m.gold);
    add(crown, new THREE.SphereGeometry(0.115, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), m.robeIn, 0, 0.03, 0);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const x = Math.sin(a) * 0.13;
      const z = Math.cos(a) * 0.13;
      add(crown, new THREE.ConeGeometry(0.03, 0.1, 6), m.gold, x, 0.09, z);
      add(crown, new THREE.SphereGeometry(0.016, 8, 6), m.gold, x * 1.02, 0.15, z * 1.02);
      add(crown, new THREE.OctahedronGeometry(0.017), m.ruby, x * 1.06, 0.0, z * 1.06);
    }

    for (const [arm, side] of [[this.armL, -1], [this.armR, 1]] as const) {
      arm.position.set(side * 0.33, 0.7, 0);
      add(arm, lathe([[0, 0.04], [0.1, 0.02], [0.11, -0.2], [0.13, -0.38], [0, -0.4]], 14), m.robe);
      const cuffA = add(arm, new THREE.TorusGeometry(0.11, 0.035, 8, 18), m.ermine, 0, -0.4, 0);
      cuffA.rotation.x = Math.PI / 2;
      const paw = add(arm, new THREE.SphereGeometry(0.065, 12, 10), m.pink, 0, -0.48, 0.01);
      paw.scale.set(1, 1.15, 0.8);
      for (const k of [-1, 0, 1]) add(arm, new THREE.ConeGeometry(0.012, 0.05, 5), m.tooth, k * 0.03, -0.56, 0.03).rotation.x = Math.PI;
      b.add(arm);
    }

    const sabre = new THREE.Group();
    sabre.position.set(0, -0.5, 0.03);
    sabre.rotation.x = -1.2;
    add(sabre, new THREE.CylinderGeometry(0.02, 0.02, 0.14, 8), m.nose, 0, 0, 0);
    add(sabre, new THREE.TorusGeometry(0.05, 0.008, 5, 12, Math.PI), m.gold, 0, 0.06, 0.02).rotation.y = Math.PI / 2;
    const bladeGeo = new THREE.BoxGeometry(0.05, 0.85, 0.012, 1, 12, 1);
    const bp = bladeGeo.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const y = bp.getY(i) + 0.425;
      bp.setX(i, bp.getX(i) + y * y * 0.12 - (bp.getX(i) > 0 ? y * 0.03 : 0));
    }
    bladeGeo.computeVertexNormals();
    add(sabre, bladeGeo, m.steel, 0, 0.5, 0);
    this.armR.add(sabre);

    const sceptre = new THREE.Group();
    sceptre.position.set(0, -0.5, 0.04);
    add(sceptre, new THREE.CylinderGeometry(0.018, 0.022, 1.1, 8), m.gold, 0, 0.2, 0);
    add(sceptre, new THREE.SphereGeometry(0.04, 10, 8), m.gold, 0, 0.75, 0);
    const cheese = add(sceptre, new THREE.CylinderGeometry(0.1, 0.1, 0.08, 3, 1, false, 0, Math.PI / 1.6), this.gem, 0, 0.84, 0);
    cheese.rotation.set(Math.PI / 2, 0, 0.4);
    this.armL.add(sceptre);

    this.tail.position.set(0, 0.06, -0.3);
    b.add(this.tail);
    let parent: THREE.Object3D = this.tail;
    for (let i = 0; i < 10; i++) {
      const seg = new THREE.Group();
      seg.position.z = i === 0 ? 0 : -0.11;
      seg.rotation.x = 0.12;
      add(seg, new THREE.CapsuleGeometry(0.035 - i * 0.003, 0.08, 3, 8), m.pink, 0, 0, -0.05).rotation.x = Math.PI / 2;
      parent.add(seg);
      parent = seg;
    }

    this.root.scale.setScalar(1.05);
  }

  animate(dt: number, speed01 = 0, attack01 = 0, cast01 = 0): void {
    this.t += dt;
    this.phase += dt * (2.2 + speed01 * 7);
    const swing = Math.sin(this.phase) * 0.6 * speed01;
    this.legL.rotation.x = swing;
    this.legR.rotation.x = -swing;
    this.body.position.y = 0.62 + Math.abs(Math.cos(this.phase)) * 0.04 * speed01;
    this.body.rotation.z = Math.sin(this.phase) * (0.03 + 0.07 * speed01);
    this.body.rotation.x = 0.05 + speed01 * 0.12;
    this.head.rotation.y = Math.sin(this.t * 0.7) * 0.25 * (1 - speed01);
    this.head.rotation.z = -this.body.rotation.z * 0.6;
    this.cape.rotation.x = -0.05 - speed01 * 0.25 - Math.sin(this.phase * 2) * 0.03 * speed01;

    if (attack01 > 0) {
      const raise = attack01 < 0.35 ? attack01 / 0.35 : 1 - (attack01 - 0.35) / 0.65;
      this.armR.rotation.set(-2.5 * raise, 0, 0.4 * raise);
    } else {
      this.armR.rotation.set(-swing * 0.7 - 0.25, 0, 0.18);
    }
    if (cast01 > 0) {
      const up = Math.sin(Math.min(cast01, 1) * Math.PI);
      this.armL.rotation.set(-2.2 * up, 0, -0.3 * up);
      this.gem.emissiveIntensity = 0.8 + up * 3;
    } else {
      this.armL.rotation.set(swing * 0.7 - 0.2, 0, -0.18);
      this.gem.emissiveIntensity = 0.8 + Math.sin(this.t * 3) * 0.25;
    }

    let seg = this.tail.children[0];
    let i = 0;
    while (seg) {
      seg.rotation.y = Math.sin(this.t * 2.5 - i * 0.7) * 0.18;
      seg = seg.children.find((c) => c instanceof THREE.Group) as THREE.Object3D;
      i++;
    }
  }
}

import * as THREE from 'three';

// Мягкое пятно румянца: плоский круг с резким краем смотрелся как наклейка
function softDot(color: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, color);
  r.addColorStop(1, 'rgba(242, 138, 154, 0)');
  g.globalAlpha = 0.7;
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class BallerinaMarie {
  readonly root = new THREE.Group();
  private readonly body = new THREE.Group();
  private readonly head = new THREE.Group();
  private readonly armL = new THREE.Group();
  private readonly armR = new THREE.Group();
  private readonly elbows: THREE.Group[] = [];
  private t = Math.random() * 10;

  constructor() {
    const mat = (color: number, roughness = 0.6, extra: THREE.MeshStandardMaterialParameters = {}) =>
      new THREE.MeshStandardMaterial({ color, roughness, ...extra });
    const m = {
      skin: mat(0xf3cfb3, 0.55),
      blush: mat(0xf08a96, 0.6),
      hair: mat(0x7a4223, 0.45),
      bodice: mat(0xe07a95, 0.45),
      tulle: mat(0xf6bccd, 0.85, { side: THREE.DoubleSide, emissive: 0x3a1420, emissiveIntensity: 0.15 }),
      tulleLight: mat(0xfde2ea, 0.9, { side: THREE.DoubleSide, emissive: 0x3a1c24, emissiveIntensity: 0.12 }),
      satin: mat(0xf5b3c4, 0.3),
      tights: mat(0xf7d7d0, 0.5),
      gold: mat(0xe8bf62, 0.3, { metalness: 0.85 }),
      gem: mat(0x9fd8ff, 0.1, { metalness: 0.3, emissive: 0x245a80, emissiveIntensity: 0.4 }),
      eyeWhite: mat(0xfffaf4, 0.4),
      iris: mat(0x4a7ac8, 0.2),
      pupil: mat(0x1a1420, 0.2),
      lips: mat(0xd2566c, 0.45),
      brow: mat(0x9a5a34, 0.6),
    };
    const add = (parent: THREE.Object3D, g: THREE.BufferGeometry, mt: THREE.Material, x = 0, y = 0, z = 0) => {
      const o = new THREE.Mesh(g, mt);
      o.position.set(x, y, z);
      o.castShadow = true;
      parent.add(o);
      return o;
    };
    const lathe = (pts: [number, number][], seg = 28) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

    for (const side of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.078, 0.74, 0);
      leg.rotation.z = side * 0.03;
      add(leg, lathe([[0, 0], [0.078, -0.02], [0.074, -0.14], [0.06, -0.3], [0.05, -0.36], [0.057, -0.44], [0.053, -0.52], [0.036, -0.63], [0.031, -0.69], [0, -0.71]], 18), m.tights);
      const shoe = add(leg, new THREE.CapsuleGeometry(0.037, 0.07, 4, 12), m.satin, 0, -0.71, 0.014);
      shoe.rotation.x = 0.25;
      for (const k of [0, 1]) {
        const ribbon = add(leg, new THREE.TorusGeometry(0.037, 0.006, 4, 16), m.satin, 0, -0.64 + k * 0.045, 0);
        ribbon.rotation.set(Math.PI / 2 + (k ? 0.35 : -0.35), 0, 0);
      }
      this.root.add(leg);
    }

    this.body.position.y = 0.74;
    this.root.add(this.body);
    const b = this.body;

    const tutu = (radius: number, y: number, mt: THREE.Material, waves: number) => {
      const shape = new THREE.Shape();
      const steps = 96;
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const r = radius * (1 + 0.045 * Math.sin(a * waves) ** 2);
        if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      const hole = new THREE.Path();
      hole.absarc(0, 0, 0.1, 0, Math.PI * 2, true);
      shape.holes.push(hole);
      const g = new THREE.ShapeGeometry(shape, 1);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const yy = pos.getY(i);
        pos.setZ(i, -0.11 * Math.pow(Math.hypot(x, yy) / radius, 1.6));
      }
      g.computeVertexNormals();
      const o = add(b, g, mt, 0, y, 0);
      o.rotation.x = -Math.PI / 2;
      return o;
    };
    tutu(0.4, -0.01, m.tulle, 14);
    tutu(0.38, 0.012, m.tulleLight, 14).rotation.z = 0.11;
    tutu(0.35, 0.034, m.tulle, 13).rotation.z = 0.23;
    tutu(0.31, 0.056, m.tulleLight, 12).rotation.z = 0.37;
    tutu(0.25, 0.076, m.tulle, 10).rotation.z = 0.5;
    add(b, lathe([[0, -0.06], [0.11, -0.05], [0.1, 0.08], [0, 0.08]], 24), m.bodice).scale.z = 0.85;

    // Корсаж с талией, сверху открытые плечи; в сечении овал, а не цилиндр
    add(b, lathe([[0, 0.07], [0.1, 0.07], [0.083, 0.16], [0.094, 0.25], [0.104, 0.31], [0.1, 0.355], [0, 0.355]], 32), m.bodice).scale.z = 0.8;
    add(b, lathe([[0, 0.35], [0.094, 0.35], [0.08, 0.375], [0.055, 0.395], [0.04, 0.405], [0, 0.405]], 28), m.skin).scale.z = 0.8;
    const trim = add(b, new THREE.TorusGeometry(0.1, 0.008, 6, 32), m.gold, 0, 0.075, 0);
    trim.rotation.x = Math.PI / 2;
    trim.scale.y = 0.8;
    const neckline = add(b, new THREE.TorusGeometry(0.1, 0.007, 6, 32), m.gold, 0, 0.354, 0);
    neckline.rotation.x = Math.PI / 2;
    neckline.scale.y = 0.8;
    for (let i = 0; i < 3; i++) add(b, new THREE.SphereGeometry(0.0075, 8, 6), m.gold, 0, 0.12 + i * 0.055, 0.071 + i * 0.005);
    add(b, new THREE.OctahedronGeometry(0.016), m.gem, 0, 0.33, 0.082).scale.set(1, 1.3, 0.6);
    add(b, lathe([[0, 0.39], [0.046, 0.392], [0.036, 0.43], [0.034, 0.5], [0, 0.5]], 18), m.skin);

    // Руки опущены и мягко согнуты, кисти сходятся перед пачкой, как в балетной позиции bras bas
    for (const [arm, side] of [[this.armL, -1], [this.armR, 1]] as const) {
      arm.position.set(side * 0.112, 0.335, 0);
      const sleeve = add(arm, new THREE.SphereGeometry(0.05, 16, 12), m.tulleLight, side * 0.012, -0.005, 0);
      sleeve.scale.set(1, 0.8, 0.95);
      add(arm, lathe([[0, 0.01], [0.032, -0.01], [0.029, -0.12], [0.025, -0.2], [0, -0.21]], 14), m.skin);
      const elbow = new THREE.Group();
      elbow.position.y = -0.2;
      arm.add(elbow);
      this.elbows.push(elbow);
      add(elbow, lathe([[0, 0.01], [0.025, 0], [0.024, -0.1], [0.018, -0.19], [0, -0.2]], 14), m.skin);
      const hand = add(elbow, new THREE.SphereGeometry(0.024, 12, 10), m.skin, 0, -0.215, 0.004);
      hand.scale.set(0.75, 1.25, 0.5);
      const bracelet = add(elbow, new THREE.TorusGeometry(0.02, 0.004, 5, 16), m.gold, 0, -0.18, 0);
      bracelet.rotation.x = Math.PI / 2;
      arm.rotation.set(-0.2, 0, side * 0.2);
      elbow.rotation.set(-0.5, 0, -side * 0.42);
      b.add(arm);
    }

    this.head.position.y = 0.56;
    this.head.scale.setScalar(1.26);
    b.add(this.head);
    const h = this.head;
    const blush = new THREE.MeshBasicMaterial({ map: softDot('#f28a9a'), transparent: true, depthWrite: false });
    add(h, new THREE.SphereGeometry(0.105, 28, 20), m.skin).scale.set(0.96, 1.06, 0.95);
    add(h, new THREE.SphereGeometry(0.075, 20, 14), m.skin, 0, -0.04, 0.028).scale.set(1.05, 0.9, 0.95);
    for (const side of [-1, 1]) {
      const eye = new THREE.Group();
      eye.position.set(side * 0.042, -0.006, 0.088);
      eye.rotation.y = side * 0.3;
      add(eye, new THREE.SphereGeometry(0.031, 18, 12), m.eyeWhite).scale.set(0.9, 1.15, 0.45);
      add(eye, new THREE.CircleGeometry(0.022, 24), m.iris, 0, -0.003, 0.0141);
      add(eye, new THREE.CircleGeometry(0.011, 16), m.pupil, 0, -0.003, 0.0144);
      add(eye, new THREE.CircleGeometry(0.0072, 12), m.eyeWhite, side * -0.007, 0.006, 0.0147);
      add(eye, new THREE.CircleGeometry(0.0034, 8), m.eyeWhite, side * 0.006, -0.011, 0.0147);
      const lash = add(eye, new THREE.TorusGeometry(0.03, 0.0055, 5, 18, Math.PI * 0.8), m.pupil, 0, 0.002, 0.008);
      lash.rotation.z = Math.PI * 0.1;
      for (const k of [0, 1]) {
        add(eye, new THREE.CapsuleGeometry(0.0028, 0.011, 3, 5), m.pupil, side * (0.027 + k * 0.007), 0.017 - k * 0.008, 0.005).rotation.z = side * (-0.7 - k * 0.5);
      }
      h.add(eye);
      const brow = add(h, new THREE.TorusGeometry(0.022, 0.0018, 4, 12, Math.PI * 0.55), m.brow, side * 0.044, 0.052, 0.094);
      brow.rotation.set(-0.2, side * 0.3, Math.PI * 0.22);
      const cheek = add(h, new THREE.CircleGeometry(0.026, 20), blush, side * 0.06, -0.04, 0.083);
      cheek.rotation.y = side * 0.55;
    }
    add(h, new THREE.SphereGeometry(0.0045, 8, 6), m.blush, 0, -0.024, 0.101).scale.set(1, 0.8, 0.7);
    const smile = add(h, new THREE.TorusGeometry(0.011, 0.0026, 5, 14, Math.PI * 0.85), m.lips, 0, -0.053, 0.093);
    smile.rotation.z = Math.PI * 1.075;

    add(h, new THREE.SphereGeometry(0.118, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.5), m.hair, 0, 0.01, -0.008).scale.set(1.05, 1.12, 1.06);
    add(h, new THREE.SphereGeometry(0.118, 28, 20), m.hair, 0, -0.005, -0.028).scale.set(1.05, 1.05, 0.95);
    const strand = (from: THREE.Vector3, to: THREE.Vector3, bend: THREE.Vector3, width: number, waves = 0) => {
      const pts = Array.from({ length: 9 }, (_, i) => {
        const t = i / 8;
        const pt = new THREE.Vector3().lerpVectors(from, to, t).addScaledVector(bend, Math.sin(t * Math.PI));
        pt.x += Math.sin(t * Math.PI * waves) * 0.012;
        return pt;
      });
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, width, 8);
      const pos = g.attributes.position;
      const c = new THREE.Vector3();
      const curve = new THREE.CatmullRomCurve3(pts);
      for (let i = 0; i < pos.count; i++) {
        const t = Math.floor(i / 9) / 24;
        curve.getPoint(t, c);
        const k = 1 - t * 0.6;
        pos.setXYZ(i, c.x + (pos.getX(i) - c.x) * k, c.y + (pos.getY(i) - c.y) * k, c.z + (pos.getZ(i) - c.z) * k);
      }
      g.computeVertexNormals();
      return add(h, g, m.hair);
    };
    const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    for (let i = 0; i < 6; i++) {
      const x = -0.03 + i * 0.016;
      strand(v(-0.03, 0.12, 0.03), v(x + 0.03, 0.082 - Math.abs(i - 2.5) * 0.004, 0.102), v(0, 0.01, 0.025), 0.013);
    }
    for (const side of [-1, 1]) {
      strand(v(side * 0.07, 0.09, 0.06), v(side * 0.1, -0.2, 0.04), v(side * 0.04, 0, 0.01), 0.024, 3);
      strand(v(side * 0.095, 0.07, 0.0), v(side * 0.13, -0.3, -0.03), v(side * 0.04, 0, 0), 0.028, 4);
    }
    for (let i = 0; i < 7; i++) {
      const a = (i / 6 - 0.5) * 2.2;
      const x = Math.sin(a) * 0.1;
      const z = -Math.cos(a) * 0.1 - 0.02;
      strand(v(x * 0.8, 0.08, z * 0.6), v(x * 1.3, -0.42 - (i % 2) * 0.05, z * 1.4 - 0.03), v(x * 0.3, 0, -0.04), 0.03, 4 + (i % 2));
    }
    const bow = new THREE.Group();
    bow.position.set(0.085, 0.1, 0.02);
    bow.rotation.set(0, 0.9, -0.5);
    h.add(bow);
    for (const side of [-1, 1]) {
      const loop = add(bow, new THREE.TorusGeometry(0.03, 0.012, 8, 16), m.satin, side * 0.034, 0, 0);
      loop.scale.set(1.2, 0.8, 0.6);
      loop.rotation.y = side * 0.3;
      add(bow, new THREE.BoxGeometry(0.018, 0.09, 0.005), m.satin, side * 0.02, -0.05, 0).rotation.z = side * 0.25;
    }
    add(bow, new THREE.SphereGeometry(0.015, 10, 8), m.bodice);

    this.root.scale.setScalar(1.45 / 1.42);
  }

  idle(dt: number): void {
    this.t += dt;
    this.body.rotation.z = Math.sin(this.t * 0.9) * 0.025;
    this.body.scale.y = 1 + Math.sin(this.t * 1.8) * 0.006;
    this.head.rotation.z = Math.sin(this.t * 0.9 + 0.6) * 0.06;
    this.armL.rotation.z = -0.2 - Math.sin(this.t * 0.9) * 0.03;
    this.armR.rotation.z = 0.2 - Math.sin(this.t * 0.9) * 0.03;
  }
}

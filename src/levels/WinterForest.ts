import * as THREE from 'three';
import type { Level, LevelContext, LevelExit, Usable } from './Level';
import { irbis, signpost } from './secrets';
import { KeyTrials } from './KeyTrials';
import { disposeObject } from '../core/AssetLoader';
import { assetUrl, FOREST_SLOTS, FORTRESS_MODEL, hasAsset, type FitRule, type ForestSlot } from '../config/assets';
import { mergeModel } from './mergeModel';
import { instanceModels, loadKit, pick, placeCopy, type Kit } from '../core/EnvironmentKit';


type Mood = 'day' | 'night';
const MOOD: Mood = 'day';

const PALETTES = {
  day: {
    skyTop: 0x5d7286, skyMid: 0x8ea1b3, skyBottom: 0xc9d3dc,
    fog: 0xaebbc7, fogDensity: 0.0115,
    hemiSky: 0xe8f0f7, hemiGround: 0x8e97a2, hemi: 1.75,
    sun: 0xfff3e6, sunI: 1.45, sunOffset: new THREE.Vector3(22, 38, 16),
    snow: 0xf3f6f9, stars: false, lampLights: false,
  },
  night: {
    skyTop: 0x070b24, skyMid: 0x232a5c, skyBottom: 0x8a6a9c,
    fog: 0x2c3156, fogDensity: 0.016,
    hemiSky: 0x8fa3ff, hemiGround: 0x40305a, hemi: 1.1,
    sun: 0xc9d8ff, sunI: 2.2, sunOffset: new THREE.Vector3(18, 30, 10),
    snow: 0xeef4ff, stars: true, lampLights: true,
  },
};
const P = PALETTES[MOOD];

const STREAM: [number, number][] = [
  [-31, -19.5], [-26, -15.5], [-20, -12.5], [-14, -11], [-8, -10.2], [-2, -9.8], [6, -10], [14, -10.3],
  [20, -8.6], [26, -7.6], [32, -9.2], [40, -12], [52, -13],
];
const FOOTBRIDGE = new THREE.Vector3(6, 0, -10);
const LOG_BRIDGE = new THREE.Vector3(-14, 0, -11);
const WATERFALL = new THREE.Vector3(-33, 0, -26.5);
const CHRISTMAS_TREE = new THREE.Vector3(0, 0, -26);
const SPAWN = new THREE.Vector3(0, 0, 12);
const CAMP = new THREE.Vector3(-10.5, 0, 16);
const KARAGANDA_SIGN = new THREE.Vector3(-3.2, 0, 1.5);
const TERRICON_SIGN = new THREE.Vector3(-35, 0, -50);
const IRBIS_AT = new THREE.Vector3(-38, 0, -20);
const AREA = { minX: -44, maxX: 44, minZ: -160, maxZ: 44 };
const FORTRESS = new THREE.Vector3(0, -4.5, -105);
const FORTRESS_SCALE = 3;
const FORTRESS_GROUND = 'Circle_4(Clone)';
const FORTRESS_GATE = new THREE.Vector3(3, 0, -125.5);
const FORTRESS_ZONE = { minX: -38, maxX: 38, minZ: -158, maxZ: -56 };
const FORTRESS_CLEAR = [
  new THREE.Box2(new THREE.Vector2(-5, -88), new THREE.Vector2(7, -62)),
  new THREE.Box2(new THREE.Vector2(-1, -126), new THREE.Vector2(7, -119)),
];
const HOUSE_ROT = Math.PI;
const HOUSE_SCALE = 1.4;
const HOUSE = new THREE.Vector3(SPAWN.x - 1.45 * HOUSE_SCALE, 0, SPAWN.z + 1.47 + 3.23 * HOUSE_SCALE);
const HOUSE_DOOR = new THREE.Vector3(SPAWN.x, 0, SPAWN.z + 1.5);
const CHRISTMAS_TREE_VARIANT = 'MAT_PBR_2';
const HILLS: [number, number, number, number][] = [
  [24, 22, 0, 0.4], [-33, 22, 0, 1.2], [36, -27, 0, 2.1], [14, 28, 1, 0.3], [-22, 31, 1, 2.6], [38, 7, 1, 1.1], [-39, 1, 1, 0.2],
];
const GROVES: [number, number, number][] = [
  [-33, -34, 17], [-24, -1, 8], [24, -23, 10], [21, 13, 8], [-27, 25, 9], [-40, -12, 7],
  [0, -41, 12], [15, -36, 9], [-13, -39, 8], [33, -6, 8], [6, 33, 9], [-36, 10, 7],
];

export class WinterForest implements Level {
  readonly name = 'Рождественский лес';
  readonly spawn = SPAWN.clone();
  readonly spawnYaw = 0;
  readonly snow = true;
  readonly exits: LevelExit[] = [];
  readonly usables: Usable[] = [];
  readonly arrivals = {
    room: { position: SPAWN.clone(), yaw: 0 },
    castle: { position: new THREE.Vector3(5, 0, -123), yaw: Math.PI },
  };
  readonly points = { tree: CHRISTMAS_TREE.clone(), fortress: new THREE.Vector3(6, 0, -132) };

  private readonly root = new THREE.Group();
  private sun!: THREE.DirectionalLight;
  private ornaments: THREE.InstancedMesh | null = null;
  private readonly rng = mulberry32(1225);
  private kit!: Kit<ForestSlot>;
  private streamPts: THREE.Vector2[] = [];
  private trials: KeyTrials | null = null;

  private readonly mat = {
    snow: new THREE.MeshStandardMaterial({ color: P.snow, roughness: 0.95 }),
    ice: new THREE.MeshStandardMaterial({ color: 0xa9d6ee, roughness: 0.12, metalness: 0.05 }),
    iceRim: new THREE.MeshStandardMaterial({ color: 0x6f98b4, roughness: 0.4 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x6b4426, roughness: 0.85 }),
    darkWood: new THREE.MeshStandardMaterial({ color: 0x3f2716, roughness: 0.9 }),
    stone: new THREE.MeshStandardMaterial({ color: 0x5d6880, roughness: 0.85, flatShading: true }),
    pine: new THREE.MeshStandardMaterial({ color: 0x1f5a45, roughness: 0.8, flatShading: true }),
    pineDark: new THREE.MeshStandardMaterial({ color: 0x174434, roughness: 0.8, flatShading: true }),
    lampGlow: new THREE.MeshStandardMaterial({ color: 0xffd28a, emissive: 0xffa640, emissiveIntensity: 3 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x2b2b33, roughness: 0.5, metalness: 0.6 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xffd36b, emissive: 0xffb520, emissiveIntensity: 1.2, metalness: 0.6, roughness: 0.3 }),
    coal: new THREE.MeshStandardMaterial({ color: 0x3b3f4a, roughness: 0.95, flatShading: true }),
  };

  async build(ctx: LevelContext): Promise<void> {
    const { scene, collision, quality } = ctx;
    this.kit = await loadKit(ctx.loader, FOREST_SLOTS, 'Рождественский лес');
    scene.add(this.root);
    collision.bounds.set(new THREE.Vector2(AREA.minX, AREA.minZ), new THREE.Vector2(AREA.maxX, AREA.maxZ));

    this.buildSky(scene);
    this.buildLights(quality);
    this.buildGround(collision, ctx.snow);
    this.buildStream();
    this.buildBridges(collision);
    this.buildWaterfall(collision);
    this.buildHillsAndRocks(collision);
    this.buildTrees(collision, quality === 'high' ? 310 : 200);
    this.buildChristmasTree(collision);
    this.buildHouse(collision);
    this.buildLanterns(collision);
    this.buildDecor(collision);
    this.buildTerricon();
    await this.buildFortress(ctx);
    const k = this.kit;
    this.trials = new KeyTrials(ctx, this.root, { log: k.log, fire: k.camp[0] ?? null, lantern: k.lantern[0] ?? null });
    this.buildSecrets(ctx);
  }

  private buildSecrets(ctx: LevelContext): void {
    this.usables.push(
      signpost(ctx, this.root, KARAGANDA_SIGN, 0.3, 'karaganda', ['ҚАРАҒАНДЫ  2 км', 'Караганда'], 'Караганда — 2 км? Сначала звезда, а в гости — потом.'),
      signpost(ctx, this.root, TERRICON_SIGN, Math.PI / 2, 'terricon', ['ТЕРРИКОН', 'шахта · Қарағанды'], 'Террикон — гора из шахтной породы, совсем как под Карагандой.'),
    );
    if (!ctx.flags.has('secret:irbis')) this.usables.push(irbis(ctx, this.root, IRBIS_AT, 2.2));
  }

  private async buildFortress({ loader, collision }: LevelContext): Promise<void> {
    const inst = hasAsset(FORTRESS_MODEL) ? await loader.instantiate(assetUrl(FORTRESS_MODEL)) : null;
    if (!inst) return;
    const model = inst.root;
    model.getObjectByName(FORTRESS_GROUND)?.removeFromParent();
    model.position.copy(FORTRESS);
    model.rotation.y = Math.PI;
    model.scale.setScalar(FORTRESS_SCALE);
    clearProps(model);
    const fortress = mergeModel(model);
    disposeObject(model);
    this.root.add(fortress);
    collision.addFootprint(fortress, true, 0.6, 0.45, true);
    this.exits.push({
      position: FORTRESS_GATE.clone(),
      radius: 2.4,
      prompt: 'E — войти в замок',
      to: 'castle',
      requires: 'gateOpen',
      locked: 'Ворота заперты — нужен магический ключ',
    });
  }

  update(dt: number, time: number, playerPos: THREE.Vector3): void {
    this.trials?.update(dt, time);
    this.sun.position.copy(playerPos).add(P.sunOffset);
    this.sun.target.position.copy(playerPos);
    this.sun.target.updateMatrixWorld();
    if (this.ornaments) {
      (this.ornaments.material as THREE.MeshBasicMaterial).color.setScalar(1.6 + Math.sin(time * 2.2) * 0.5);
    }
  }

  dispose(): void {
    this.trials?.dispose();
    this.root.removeFromParent();
    disposeObject(this.root);
    for (const m of Object.values(this.mat)) m.dispose();
  }


  private buildSky(scene: THREE.Scene): void {
    scene.fog = new THREE.FogExp2(P.fog, P.fogDensity);
    scene.background = new THREE.Color(P.skyBottom);

    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        top: { value: new THREE.Color(P.skyTop) },
        mid: { value: new THREE.Color(P.skyMid) },
        bottom: { value: new THREE.Color(P.skyBottom) },
      },
      vertexShader: `varying vec3 vPos; void main(){ vPos = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform vec3 top, mid, bottom; varying vec3 vPos;
        void main(){ float h = vPos.y;
          vec3 c = mix(bottom, mid, smoothstep(-0.05, 0.25, h));
          c = mix(c, top, smoothstep(0.25, 0.8, h));
          gl_FragColor = vec4(c, 1.0); }`,
    });
    this.root.add(new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), skyMat));
    if (!P.stars) return;

    const starCount = 900;
    const pos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = this.rng() * Math.PI * 2;
      const y = 0.12 + this.rng() * 0.88;
      const r = Math.sqrt(1 - y * y);
      pos.set([Math.cos(theta) * r * 280, y * 280, Math.sin(theta) * r * 280], i * 3);
    }
    const starsGeo = new THREE.BufferGeometry();
    starsGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.root.add(new THREE.Points(starsGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.3, sizeAttenuation: false, fog: false })));
    const moon = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshBasicMaterial({ color: 0xfff6dd, fog: false }));
    moon.position.set(120, 150, -190);
    moon.lookAt(0, 0, 0);
    this.root.add(moon);
  }

  private buildLights(quality: 'low' | 'high'): void {
    this.root.add(new THREE.HemisphereLight(P.hemiSky, P.hemiGround, P.hemi));
    this.sun = new THREE.DirectionalLight(P.sun, P.sunI);
    this.sun.castShadow = true;
    const size = quality === 'high' ? 2048 : 1024;
    this.sun.shadow.mapSize.set(size, size);
    const cam = this.sun.shadow.camera;
    cam.left = cam.bottom = -26;
    cam.right = cam.top = 26;
    cam.near = 1;
    cam.far = 100;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.root.add(this.sun, this.sun.target);
  }


  private buildGround(collision: LevelContext['collision'], snow: LevelContext['snow']): void {
    const geo = new THREE.PlaneGeometry(220, 340, 110, 170);
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, 0, -60);
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const out = Math.max(Math.abs(x) - AREA.maxX, z - AREA.maxZ, AREA.minZ - z);
      const edge = THREE.MathUtils.smoothstep(out, -2, 16);
      p.setY(i, edge * (Math.sin(x * 0.15) * Math.cos(z * 0.13) * 2.5 + 2.5));
    }
    geo.computeVertexNormals();
    const ground = new THREE.Mesh(geo, this.mat.snow);
    ground.receiveShadow = true;
    this.root.add(ground);

    const driftGeo = new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    const drifts: [number, number, number][] = [
      [-5, 6, 1.6], [7, 14, 1.3], [-14, -2, 2], [15, 3, 1.8], [3, -22, 1.5], [-8, -24, 2.2], [20, -20, 1.6], [-22, 14, 2.4],
    ];
    for (const [x, z, s] of drifts) {
      let d: THREE.Object3D;
      if (this.kit.snowdrift.length) {
        d = placeCopy(pick(this.kit.snowdrift, this.rng));
        d.scale.setScalar(s * 0.9);
      } else {
        d = new THREE.Mesh(driftGeo, this.mat.snow);
        d.scale.set(s * 1.6, s * 0.45, s);
        d.receiveShadow = true;
      }
      d.position.set(x, 0, z);
      d.rotation.y = this.rng() * Math.PI;
      this.root.add(d);
      collision.addFootprint(d, false, 0.4, 0.4);
      snow.addDrift(d.position, 1.35 * s + 0.9);
    }
  }

  private buildStream(): void {
    const curve = new THREE.CatmullRomCurve3(STREAM.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
    const n = 220;
    const pts = curve.getSpacedPoints(n);
    this.streamPts = pts.map((p) => new THREE.Vector2(p.x, p.z));

    const ribbon = (half: (i: number) => number, y: number, mat: THREE.Material) => {
      const pos = new Float32Array((n + 1) * 2 * 3);
      const nor = new Float32Array((n + 1) * 2 * 3);
      const idx: number[] = [];
      for (let i = 0; i <= n; i++) {
        const t = curve.getTangentAt(i / n);
        const side = new THREE.Vector2(-t.z, t.x).normalize();
        const w = half(i);
        const c = pts[i];
        pos.set([c.x + side.x * w, y, c.z + side.y * w, c.x - side.x * w, y, c.z - side.y * w], i * 6);
        nor.set([0, 1, 0, 0, 1, 0], i * 6);
        if (i < n) {
          const a = i * 2;
          idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      g.setIndex(idx);
      const mesh = new THREE.Mesh(g, mat);
      mesh.receiveShadow = true;
      this.root.add(mesh);
    };
    this.mat.ice.side = THREE.DoubleSide;
    this.mat.iceRim.side = THREE.DoubleSide;
    ribbon((i) => 2.9 + Math.sin(i * 0.21 + 0.8) * 0.45, 0.02, this.mat.iceRim);
    ribbon((i) => 2.2 + Math.sin(i * 0.21) * 0.4, 0.035, this.mat.ice);
  }

  private distToStream(x: number, z: number): number {
    let best = Infinity;
    for (const p of this.streamPts) best = Math.min(best, (p.x - x) ** 2 + (p.y - z) ** 2);
    return Math.sqrt(best);
  }

  private buildBridges(collision: LevelContext['collision']): void {
    if (this.kit.bridge.length) this.placeBridgeModel(collision, this.kit.bridge[0], FOOTBRIDGE);
    else this.buildProceduralBridge(collision, FOOTBRIDGE);
    if (this.kit.logBridge.length) this.placeBridgeModel(collision, this.kit.logBridge[0], LOG_BRIDGE);
  }

  private buildProceduralBridge(collision: LevelContext['collision'], at: THREE.Vector3): void {
    const bridge = new THREE.Group();
    bridge.position.copy(at);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3, 0.3, 8), this.mat.wood);
    deck.position.y = 0.15;
    bridge.add(deck);
    for (let i = -3.5; i <= 3.5; i += 1) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 0.8), this.mat.darkWood);
      plank.position.set(0, 0.32, i);
      bridge.add(plank);
    }
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 7.6), this.mat.wood);
      rail.position.set(side * 1.45, 1.3, 0);
      bridge.add(rail);
    }
    bridge.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    this.root.add(bridge);
    collision.addObject(deck, false);
    for (const side of [-1, 1]) {
      const x = at.x + side * 1.45;
      collision.addBox(new THREE.Box3(new THREE.Vector3(x - 0.1, 0.3, at.z - 3.8), new THREE.Vector3(x + 0.1, 1.4, at.z + 3.8)));
    }
  }

  private placeBridgeModel(collision: LevelContext['collision'], tpl: THREE.Object3D, at: THREE.Vector3): void {
    const bridge = placeCopy(tpl);
    bridge.position.copy(at);
    this.root.add(bridge);
    bridge.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(bridge);
    const ray = new THREE.Raycaster();
    const down = new THREE.Vector3(0, -1, 0);
    const halfW = Math.max(0.6, (box.max.x - box.min.x) / 2 - 0.35);
    for (let z = box.min.z; z < box.max.z; z += 0.5) {
      ray.set(new THREE.Vector3(at.x, box.max.y + 1, z + 0.25), down);
      const hit = ray.intersectObject(bridge, true)[0];
      if (!hit || hit.point.y < 0.05) continue;
      collision.addBox(
        new THREE.Box3(new THREE.Vector3(at.x - halfW, 0, z), new THREE.Vector3(at.x + halfW, hit.point.y, z + 0.5)),
      );
    }
    for (const side of [-1, 1]) {
      const x = at.x + side * (halfW + 0.15);
      collision.addBox(new THREE.Box3(new THREE.Vector3(x - 0.1, 0.3, box.min.z), new THREE.Vector3(x + 0.1, box.max.y, box.max.z)));
    }
  }


  private buildWaterfall(collision: LevelContext['collision']): void {
    const k = this.kit;
    this.put(k.pond, collision, WATERFALL.x + 1.5, WATERFALL.z + 6, 0.3, false, 1.1);
    this.put(k.waterfall, collision, WATERFALL.x, WATERFALL.z, 0.3, true, 1.5);
    if (k.cliff.length >= 3) {
      const [large, medium, icy] = k.cliff;
      this.put([large], collision, WATERFALL.x - 12, WATERFALL.z - 1, 0.6, true, 1.1);
      this.put([medium], collision, WATERFALL.x + 11, WATERFALL.z - 3, -0.35, true, 1.2);
      this.put([icy], collision, WATERFALL.x - 5, WATERFALL.z - 9, 0.15, true, 1.3);
      this.put([large], collision, WATERFALL.x + 6, WATERFALL.z - 11, -0.1, true, 1.2);
    }
  }

  private buildHillsAndRocks(collision: LevelContext['collision']): void {
    const k = this.kit;
    for (const [x, z, v, ry] of HILLS) {
      if (k.hill.length) this.put([k.hill[Math.min(v, k.hill.length - 1)]], collision, x, z, ry, true);
    }

    if (k.cliff.length >= 4) {
      const [, medium, , flat] = k.cliff;
      this.put([medium], collision, -18, 6.5, 1.5, true, 0.9);
      this.put([flat], collision, -12.5, 5, 0.4, true, 0.7);
      this.put([flat], collision, -14.5, 8.8, 1.9, true, 1.15);
    }

    const rockGeo = new THREE.DodecahedronGeometry(1, 0);
    const spots: [number, number, number][] = [
      [12, 8, 1.4], [18, -2, 2], [-6, -18, 1.6], [24, 12, 2.4], [-26, -6, 2.2], [10, -26, 1.8], [-20, 22, 1.5], [28, -16, 2.6],
    ];
    for (const [x, z, s] of spots) {
      let r: THREE.Object3D;
      if (k.rock.length) {
        r = placeCopy(pick(k.rock, this.rng));
        r.scale.setScalar(s);
        r.position.set(x, -0.1 * s, z);
        r.rotation.y = this.rng() * Math.PI * 2;
      } else {
        r = new THREE.Mesh(rockGeo, this.mat.stone);
        r.position.set(x, s * 0.45, z);
        r.scale.set(s, s * 0.8, s * 1.1);
        r.rotation.set(this.rng(), this.rng() * 3, this.rng());
        r.castShadow = r.receiveShadow = true;
      }
      this.root.add(r);
      collision.addFootprint(r, true);
    }

    if (k.snowbank.length) {
      for (let i = 12; i < this.streamPts.length - 12; i += 17) {
        const a = this.streamPts[i];
        const b = this.streamPts[i + 1];
        if (a.distanceTo(new THREE.Vector2(FOOTBRIDGE.x, FOOTBRIDGE.z)) < 7) continue;
        if (a.distanceTo(new THREE.Vector2(LOG_BRIDGE.x, LOG_BRIDGE.z)) < 7) continue;
        const dir = new THREE.Vector2(b.x - a.x, b.y - a.y).normalize();
        const side = (i / 17) % 2 < 1 ? 1 : -1;
        const off = 3.9 + this.rng() * 0.8;
        const x = a.x - dir.y * off * side;
        const z = a.y + dir.x * off * side;
        this.put(k.snowbank, collision, x, z, -Math.atan2(dir.y, dir.x), true, 0.8 + this.rng() * 0.4);
      }
    }
  }


  private buildTrees(collision: LevelContext['collision'], count: number): void {
    const tiers = [
      { r: 2.2, h: 2.6, y: 1.6 },
      { r: 1.7, h: 2.3, y: 3.0 },
      { r: 1.1, h: 2.0, y: 4.3 },
    ];
    const pineGeos = tiers.map((t) => new THREE.ConeGeometry(t.r, t.h, 8).translate(0, t.y, 0));
    const merged = mergeGeometries(pineGeos);
    const snowGeo = mergeGeometries(
      tiers.map((t) => new THREE.ConeGeometry(t.r * 0.82, t.h * 0.42, 8).translate(0, t.y + t.h * 0.32, 0)),
    );
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.32, 1.4, 6).translate(0, 0.7, 0);

    const pineFit: FitRule = FOREST_SLOTS.pine.fit;
    const nativePines = this.kit.pine.length > 0 && !pineFit.height && !pineFit.size;
    const dummy = new THREE.Object3D();
    const placements: THREE.Matrix4[] = [];
    const variants: number[] = [];
    const near: boolean[] = [];
    const placed: THREE.Vector2[] = [];
    const keepClear: [number, number, number][] = [
      [SPAWN.x, SPAWN.z, 8], [SPAWN.x, SPAWN.z + 9, 6],
      [LOG_BRIDGE.x, LOG_BRIDGE.z, 6], [WATERFALL.x + 1.5, WATERFALL.z + 4, 9], [CAMP.x, CAMP.z, 5.5], [-15, 7, 6],
      [0, -34, 5], [1, -42, 6], [2, -50, 6.5], [3, -58, 7],
      ...HILLS.map(([x, z, v]) => [x, z, v === 0 ? 5.5 : 3.5] as [number, number, number]),
    ];
    let i = 0;
    let guard = 0;
    const fz = FORTRESS_ZONE;
    while (i < count && guard++ < count * 60) {
      const x = (this.rng() * 2 - 1) * 58;
      const z = -56 + (this.rng() * 2 - 1) * 114;
      if (x > fz.minX && x < fz.maxX && z > fz.minZ && z < fz.maxZ) continue;
      if (this.distToStream(x, z) < 4.6) continue;
      if (keepClear.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r)) continue;
      const inner = Math.abs(x) < 40 && z < 40 && z > AREA.minZ + 4;
      const grove = GROVES.some(([gx, gz, r]) => Math.hypot(x - gx, z - gz) < r);
      if (inner && this.rng() > (grove ? 0.9 : 0.24)) continue;
      const v = new THREE.Vector2(x, z);
      if (placed.some((p) => p.distanceToSquared(v) < (grove ? 6.5 : 9))) continue;
      placed.push(v);

      const s = nativePines ? 0.8 + this.rng() * 0.45 : 0.8 + this.rng() * 0.9;
      dummy.position.set(x, 0, z);
      dummy.rotation.y = this.rng() * Math.PI * 2;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      placements.push(dummy.matrix.clone());
      variants.push(Math.floor(this.rng() * 1000));
      near.push(Math.max(Math.abs(x), Math.abs(z)) < 30);
      if (Math.abs(x) < AREA.maxX + 2 && z < AREA.maxZ + 2 && z > AREA.minZ - 2) {
        const r = 0.45 * s;
        collision.addBox(new THREE.Box3(new THREE.Vector3(x - r, 0, z - r), new THREE.Vector3(x + r, 6 * s, z + r)));
      }
      i++;
    }

    if (this.kit.pine.length) {
      const bare = this.kit.bareTree;
      const far = this.kit.pineFar.length === this.kit.pine.length ? this.kit.pineFar : this.kit.pine;
      const isBare = (k: number) => bare.length > 0 && variants[k] % 9 === 0;
      const all = placements.map((_, k) => k);
      const groups: [THREE.Object3D[], number[], boolean][] = [
        [this.kit.pine, all.filter((k) => !isBare(k) && near[k]), true],
        [far, all.filter((k) => !isBare(k) && !near[k]), false],
        [bare, all.filter((k) => isBare(k)), true],
      ];
      for (const [templates, idx, shadow] of groups) {
        if (!templates.length || !idx.length) continue;
        const n = templates.length;
        const meshes = instanceModels(templates, idx.map((k) => placements[k]), (j) => variants[idx[j]] % n, shadow);
        for (const m of meshes) this.root.add(m);
      }
      pineGeos.forEach((g) => g.dispose());
      merged.dispose();
      snowGeo.dispose();
      trunkGeo.dispose();
      return;
    }
    const pines = new THREE.InstancedMesh(merged, this.mat.pine, placements.length);
    const snow = new THREE.InstancedMesh(snowGeo, this.mat.snow, placements.length);
    const trunks = new THREE.InstancedMesh(trunkGeo, this.mat.darkWood, placements.length);
    for (const m of [pines, snow, trunks]) {
      placements.forEach((p, k) => m.setMatrixAt(k, p));
      m.instanceMatrix.needsUpdate = true;
      m.castShadow = true;
      m.receiveShadow = true;
      m.computeBoundingSphere();
      this.root.add(m);
    }
  }

  private buildHouse(collision: LevelContext['collision']): void {
    const tpl = this.kit.hut[0];
    if (!tpl) return;
    const house = placeCopy(tpl);
    house.position.copy(HOUSE);
    house.rotation.y = HOUSE_ROT;
    house.scale.setScalar(HOUSE_SCALE);
    this.root.add(house);
    house.updateMatrixWorld(true);
    collision.addFootprint(house, true, 0.4, 0.3);
    this.exits.push({ position: HOUSE_DOOR.clone(), radius: 1.2, prompt: 'E — войти в дом', to: 'room' });
  }

  private buildChristmasTree(collision: LevelContext['collision']): void {
    const g = new THREE.Group();
    g.position.copy(CHRISTMAS_TREE);
    const light = new THREE.PointLight(0xffb070, MOOD === 'day' ? 12 : 30, 14, 2);
    light.position.set(0, 4, 3);
    g.add(light);
    this.root.add(g);
    const c = CHRISTMAS_TREE;
    if (this.kit.christmasTree.length) {
      const tree = placeCopy(this.kit.christmasTree[0]);
      isolateVariant(tree, CHRISTMAS_TREE_VARIANT);
      const holder = new THREE.Group();
      holder.add(tree);
      const box = new THREE.Box3().setFromObject(tree);
      const center = box.getCenter(new THREE.Vector3());
      tree.position.x -= center.x;
      tree.position.z -= center.z;
      tree.position.y -= box.min.y;
      holder.scale.setScalar(11 / Math.max(box.max.y - box.min.y, 1e-3));
      g.add(holder);
      const size = new THREE.Box3().setFromObject(holder).getSize(new THREE.Vector3());
      const r = Math.max(size.x, size.z) * 0.22;
      collision.addBox(new THREE.Box3(new THREE.Vector3(c.x - r, 0, c.z - r), new THREE.Vector3(c.x + r, size.y, c.z + r)));
      return;
    }
    collision.addBox(new THREE.Box3(new THREE.Vector3(c.x - 2.6, 0, c.z - 2.6), new THREE.Vector3(c.x + 2.6, 10, c.z + 2.6)));

    const tiers = [
      { r: 4.2, h: 4.5, y: 2.6 },
      { r: 3.3, h: 4.0, y: 5.0 },
      { r: 2.3, h: 3.4, y: 7.2 },
      { r: 1.3, h: 2.6, y: 9.0 },
    ];
    for (const t of tiers) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 12), this.mat.pineDark);
      cone.position.y = t.y;
      cone.castShadow = cone.receiveShadow = true;
      g.add(cone);
    }
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 1.5, 8), this.mat.darkWood);
    trunk.position.y = 0.75;
    g.add(trunk);

    const holder = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), this.mat.gold);
    holder.position.y = 10.5;
    g.add(holder);

    const count = 70;
    const balls = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.22, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      count,
    );
    const palette = [0xff3b4a, 0xffd34d, 0x4ad0ff, 0xff7de9, 0x7dff9a];
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const t = tiers[i % tiers.length];
      const a = this.rng() * Math.PI * 2;
      const k = this.rng();
      const y = t.y - t.h / 2 + k * t.h * 0.85;
      const r = t.r * (1 - k * 0.85) + 0.05;
      dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      dummy.updateMatrix();
      balls.setMatrixAt(i, dummy.matrix);
      balls.setColorAt(i, color.setHex(palette[i % palette.length]));
    }
    g.add(balls);
    this.ornaments = balls;
  }

  private buildLanterns(collision: LevelContext['collision']): void {
    const spots: [number, number, boolean][] = [
      [9.5, -4.5, true],
      [2.5, -15.5, false],
      [-11, -5.5, false],
      [-3, 18, false],
      [-3.5, -38, false],
      [5, -50, false],
      [-2, -62, false],
    ];
    for (const [x, z, lit] of spots) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      if (this.kit.lantern.length) {
        const model = placeCopy(pick(this.kit.lantern, this.rng));
        model.rotation.y = this.rng() * Math.PI * 2;
        g.add(model);
      } else {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3, 6), this.mat.iron);
        pole.position.y = 1.5;
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.6, 0.45), this.mat.lampGlow);
        lamp.position.y = 3.2;
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.35, 4), this.mat.iron);
        cap.position.y = 3.65;
        cap.rotation.y = Math.PI / 4;
        g.add(pole, lamp, cap);
        pole.castShadow = true;
      }
      if (lit && P.lampLights) {
        const l = new THREE.PointLight(0xffa64d, 18, 14, 2);
        l.position.y = 3.1;
        g.add(l);
      }
      this.root.add(g);
      collision.addBox(new THREE.Box3(new THREE.Vector3(x - 0.15, 0, z - 0.15), new THREE.Vector3(x + 0.15, 3.5, z + 0.15)));
    }
  }

  private buildDecor(collision: LevelContext['collision']): void {
    const k = this.kit;

    if (k.camp.length >= 3) {
      const [fire, wood, shelter] = k.camp;
      this.put([fire], collision, CAMP.x + 1, CAMP.z - 0.5, 0, false);
      this.put([wood], collision, CAMP.x - 1.7, CAMP.z - 1.8, 0.6, true);
      this.put([shelter], collision, CAMP.x - 2, CAMP.z + 2.5, 0.4, true, 1, false);
      if (P.lampLights) {
        const glow = new THREE.PointLight(0xff8a3d, 10, 9, 2);
        glow.position.set(CAMP.x + 1, 0.8, CAMP.z - 0.5);
        this.root.add(glow);
      }
    }

    const logs: [number, number][] = [[11, 4], [-24, -16], [21, -28], [-12, 24], [30, 2], [-36, -14]];
    for (const [x, z] of logs) this.put(k.log, collision, x, z, this.rng() * Math.PI * 2, true);

    let placedBushes = 0;
    for (let i = 0; i < 80 && placedBushes < 28; i++) {
      const x = (this.rng() * 2 - 1) * 38;
      const z = (this.rng() * 2 - 1) * 38;
      if (this.distToStream(x, z) < 4 || Math.hypot(x - SPAWN.x, z - SPAWN.z) < 5) continue;
      if (Math.hypot(x - CHRISTMAS_TREE.x, z - CHRISTMAS_TREE.z) < 6) continue;
      this.put(k.bush, collision, x, z, this.rng() * Math.PI * 2, false, 0.8 + this.rng() * 0.5);
      placedBushes++;
    }

    if (k.fence.length) {
      for (const side of [-1, 1]) {
        for (const dx of [-5.4, 5.4]) this.put(k.fence, collision, FOOTBRIDGE.x + dx, FOOTBRIDGE.z + side * 4.4, 0, true);
      }
    }
  }

  private buildTerricon(): void {
    const t = new THREE.Mesh(new THREE.ConeGeometry(22, 16, 9, 1), this.mat.coal);
    t.position.set(-62, 8, -66);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(12.5, 9, 9, 1), this.mat.snow);
    cap.position.set(-62, 11.6, -66);
    this.root.add(t, cap);
  }

  private put(
    list: THREE.Object3D[],
    collision: LevelContext['collision'],
    x: number,
    z: number,
    ry: number,
    blocks: boolean,
    scale = 1,
    solid = true,
  ): THREE.Object3D | null {
    if (!list.length) return null;
    const o = placeCopy(pick(list, this.rng));
    o.position.set(x, 0, z);
    o.rotation.y = ry;
    o.scale.setScalar(scale);
    this.root.add(o);
    if (blocks) collision.addFootprint(o, true, 0.4, 0.25, solid);
    return o;
  }
}

function isolateVariant(model: THREE.Object3D, bodyMaterial: string, pad = 0.8): void {
  model.updateMatrixWorld(true);
  const meshes: THREE.Mesh[] = [];
  model.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh);
  });
  const body = meshes.find((m) => (m.material as THREE.Material).name === bodyMaterial);
  if (!body) {
    console.warn(`[Ёлка] нет варианта с материалом ${bodyMaterial}`);
    return;
  }
  const tris = (m: THREE.Mesh) => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
  const bodies = meshes.filter((m) => tris(m) === tris(body));
  const centers = bodies.map((m) => new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3()));
  const mine = centers[bodies.indexOf(body)];
  const area = new THREE.Box3().setFromObject(body).expandByVector(new THREE.Vector3(pad, 0, pad));
  const inside = (x: number, z: number) => {
    if (x < area.min.x || x > area.max.x || z < area.min.z || z > area.max.z) return false;
    const d = (c: THREE.Vector3) => (x - c.x) ** 2 + (z - c.z) ** 2;
    return centers.every((c) => c === mine || d(mine) <= d(c));
  };
  const v = new THREE.Vector3();
  for (const m of meshes) {
    if (m === body) continue;
    if (bodies.includes(m)) {
      m.removeFromParent();
      continue;
    }
    const src = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    const pos = src.attributes.position;
    const keep: number[] = [];
    for (let t = 0; t < pos.count; t += 3) {
      let cx = 0;
      let cz = 0;
      for (let k = 0; k < 3; k++) {
        v.fromBufferAttribute(pos, t + k).applyMatrix4(m.matrixWorld);
        cx += v.x / 3;
        cz += v.z / 3;
      }
      if (inside(cx, cz)) keep.push(t);
    }
    if (!keep.length) {
      m.removeFromParent();
      src.dispose();
      continue;
    }
    const geo = new THREE.BufferGeometry();
    for (const [name, attr] of Object.entries(src.attributes)) {
      const a = attr as THREE.BufferAttribute;
      const out = new (a.array.constructor as Float32ArrayConstructor)(keep.length * 3 * a.itemSize);
      keep.forEach((t, i) => out.set(a.array.subarray(t * a.itemSize, (t + 3) * a.itemSize), i * 3 * a.itemSize));
      geo.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize, a.normalized));
    }
    src.dispose();
    m.geometry = geo;
  }
}

function clearProps(model: THREE.Object3D): void {
  model.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const size = new THREE.Vector3();
  const c = new THREE.Vector3();
  const props: THREE.Object3D[] = [];
  model.traverse((o) => {
    if (!(o as THREE.Mesh).isMesh) return;
    box.setFromObject(o).getCenter(c);
    box.getSize(size);
    const at = new THREE.Vector2(c.x, c.z);
    if (Math.max(size.x, size.z) < 8 && FORTRESS_CLEAR.some((b) => b.containsPoint(at))) props.push(o);
  });
  for (const o of props) o.removeFromParent();
}

function mergeGeometries(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const parts = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  const total = parts.reduce((n, g) => n + g.attributes.position.count, 0);
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  let o = 0;
  for (const g of parts) {
    g.computeVertexNormals();
    pos.set(g.attributes.position.array as Float32Array, o * 3);
    nor.set(g.attributes.normal.array as Float32Array, o * 3);
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return out;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

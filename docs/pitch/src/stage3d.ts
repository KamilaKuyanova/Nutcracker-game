import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ToyNutcracker } from './toys';

type Who = 'soldier' | 'hussar' | 'king';
type Pose = { x: number; z: number; yaw: number; on: number; delay: number; spin?: boolean };
type Shot = Partial<Record<Who, Pose>> & { balls?: number };

const SHOTS: Record<string, Shot> = {
  cover: {
    soldier: { x: -2.15, z: -0.2, yaw: 0.35, on: 1, delay: 0.2 },
    hussar: { x: -1.05, z: 0.5, yaw: 0.12, on: 1, delay: 0.55 },
    king: { x: -0.05, z: -0.1, yaw: -0.3, on: 1, delay: 0.9 },
    balls: 1,
  },
  about: { soldier: { x: -1.75, z: 0.6, yaw: 0, on: 1, delay: 0.2, spin: true } },
  finale: {
    soldier: { x: 0.95, z: 0.2, yaw: -0.2, on: 1, delay: 0.3 },
    king: { x: 2.05, z: 0, yaw: -0.4, on: 1, delay: 0.6 },
    balls: 1,
  },
};
const HEIGHT: Record<Who, number> = { soldier: 2.15, hussar: 2.35, king: 2.1 };

function glitter(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#8e0f1f';
  g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 9000; i++) {
    const v = Math.random();
    g.fillStyle = v > 0.97 ? '#ffe7b0' : v > 0.6 ? '#c2223a' : '#5a0612';
    g.fillRect(Math.random() * 512, Math.random() * 256, 2, 2);
  }
  g.strokeStyle = '#f1c56b';
  g.lineWidth = 5;
  for (let k = 0; k < 3; k++) {
    g.beginPath();
    for (let x = 0; x <= 512; x += 4) g.lineTo(x, 128 + Math.sin(x / 40 + k * 2) * 60 + (k - 1) * 30);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function dot(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,248,220,1)');
  r.addColorStop(0.25, 'rgba(255,210,120,.8)');
  r.addColorStop(1, 'rgba(255,190,90,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function mount(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(1.5, devicePixelRatio));
  renderer.setSize(1920, 1080, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xffe9d0, 0x3a0a10, 0.9));
  const key = new THREE.DirectionalLight(0xffe0b0, 2.6);
  key.position.set(3, 4, 5);
  const rim = new THREE.DirectionalLight(0xff4a50, 2.2);
  rim.position.set(-4, 3, -3);
  const fill = new THREE.PointLight(0xffc27a, 6, 9);
  fill.position.set(0, 1.5, 2.5);
  scene.add(key, rim, fill);

  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 60);
  const look = new THREE.Vector3(0, 1.05, 0);

  const toys: Record<Who, ToyNutcracker> = { soldier: new ToyNutcracker('soldier'), hussar: new ToyNutcracker('hussar'), king: new ToyNutcracker('king') };
  const roots: Record<Who, THREE.Group> = { soldier: new THREE.Group(), hussar: new THREE.Group(), king: new THREE.Group() };
  for (const who of Object.keys(roots) as Who[]) {
    const m = toys[who].root;
    const box = new THREE.Box3().setFromObject(m);
    m.scale.setScalar(HEIGHT[who] / (box.max.y - box.min.y));
    m.position.y = -box.min.y * m.scale.y;
    roots[who].add(m);
    roots[who].visible = false;
    scene.add(roots[who]);
  }
  const state: Record<Who, { x: number; z: number; yaw: number; on: number }> = {
    soldier: { x: -2, z: 0, yaw: 0, on: 0 },
    hussar: { x: -1, z: 0, yaw: 0, on: 0 },
    king: { x: 0, z: 0, yaw: 0, on: 0 },
  };

  const balls = new THREE.Group();
  const ballMat = new THREE.MeshStandardMaterial({ map: glitter(), metalness: 0.55, roughness: 0.38 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xe8bf6a, metalness: 1, roughness: 0.25 });
  const SPOTS = [[-3.8, 2.7, -2.5, 0.5], [-0.9, 3.3, -4, 0.55], [1, 3.1, -5, 0.5], [4.3, -0.2, -3, 0.7], [-4.5, 0.1, -3.5, 0.55], [2.2, -0.6, -1.2, 0.38], [-2.9, -0.5, 1.2, 0.35]];
  const sphere = new THREE.SphereGeometry(1, 48, 32);
  const cap = new THREE.CylinderGeometry(0.18, 0.18, 0.2, 24);
  for (const [x, y, z, r] of SPOTS) {
    const b = new THREE.Group();
    b.add(new THREE.Mesh(sphere, ballMat));
    const c = new THREE.Mesh(cap, capMat);
    c.position.y = 1;
    b.add(c);
    b.position.set(x, y, z);
    b.scale.setScalar(r);
    b.userData = { y, ph: Math.random() * 6 };
    balls.add(b);
  }
  scene.add(balls);

  const N = 260;
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) pos.set([(Math.random() - 0.5) * 10, Math.random() * 4.5 - 0.5, (Math.random() - 0.5) * 6], i * 3);
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dustMat = new THREE.PointsMaterial({ map: dot(), size: 0.09, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const dust = new THREE.Points(dustGeo, dustMat);
  scene.add(dust);

  let shot: Shot = {};
  let since = 0;
  let ballsOn = 0;
  const mouse = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => {
    mouse.x = e.clientX / innerWidth - 0.5;
    mouse.y = e.clientY / innerHeight - 0.5;
  });

  const clock = new THREE.Clock();
  const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
  const ease = (k: number) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3;

  let t = 0;
  const tick = (dt: number) => {
    t += dt;
    since += dt;

    for (const who of Object.keys(roots) as Who[]) {
      const p = shot[who];
      const s = state[who];
      const target = p ? ease((since - p.delay) / 1.4) : 0;
      s.on = p ? target : damp(s.on, 0, 6, dt);
      if (p) {
        s.x = damp(s.x, p.x, 4, dt);
        s.z = damp(s.z, p.z, 4, dt);
        s.yaw = p.spin ? s.yaw + dt * 0.6 : damp(s.yaw, p.yaw, 4, dt);
      }
      const r = roots[who];
      r.visible = s.on > 0.01;
      r.position.set(s.x, (s.on - 1) * 2.6, s.z);
      r.rotation.y = s.yaw + (1 - s.on) * 1.6;
      r.scale.setScalar(0.6 + s.on * 0.4);
    }
    for (const toy of Object.values(toys)) toy.update(dt);

    ballsOn = damp(ballsOn, shot.balls ?? 0, 3, dt);
    balls.visible = ballsOn > 0.01;
    balls.children.forEach((b, i) => {
      b.position.y = b.userData.y + Math.sin(t * 0.7 + b.userData.ph) * 0.15 - (1 - ballsOn) * 6;
      b.rotation.y = t * (0.2 + i * 0.03);
    });
    dustMat.opacity = 0.35 + ballsOn * 0.65;
    dust.rotation.y = t * 0.03;
    const a = dustGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < N; i++) {
      let y = a.getY(i) + dt * 0.12;
      if (y > 4) y = -0.5;
      a.setY(i, y);
    }
    a.needsUpdate = true;

    camera.position.set(mouse.x * 0.6, 1.25 - mouse.y * 0.3, 6.4);
    camera.lookAt(look);
    renderer.render(scene, camera);
  };
  renderer.setAnimationLoop(() => tick(Math.min(clock.getDelta(), 0.05)));

  return {
    show(name: string) {
      shot = SHOTS[name] ?? {};
      since = 0;
    },
    skip(sec: number) {
      for (let i = 0; i < sec * 30; i++) tick(1 / 30);
    },
  };
}

import * as THREE from 'three';
import { COMBAT } from '../config/balance';
import { t } from '../i18n';
import type { LevelContext, Usable } from './Level';

export const SECRETS = ['baursak', 'dombra', 'irbis', 'karaganda', 'terricon'] as const;
type SecretId = (typeof SECRETS)[number];

const KUI = [0, 7, 12, 7, 10, 7, 5, 7, NaN, 0, 7, 12, 14, 12, 10, 7, 5, 3, 0];

const mat = (color: number, roughness = 0.7) => new THREE.MeshStandardMaterial({ color, roughness });

function found(ctx: LevelContext, id: SecretId, line: string): void {
  const first = !ctx.flags.has(`secret:${id}`);
  ctx.flags.add(`secret:${id}`);
  const n = SECRETS.filter((s) => ctx.flags.has(`secret:${s}`)).length;
  ctx.say(first ? `${t(line)} ${t('Секрет {n} из {total}.', { n, total: SECRETS.length })}` : line);
}

function place(parent: THREE.Object3D, obj: THREE.Object3D, at: THREE.Vector3, yaw: number): void {
  obj.position.copy(at);
  obj.rotation.y = yaw;
  parent.add(obj);
}

export function baursaks(ctx: LevelContext, parent: THREE.Object3D, at: THREE.Vector3): Usable {
  const g = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.04, 24), mat(0xf4f1ea, 0.4));
  plate.position.y = 0.02;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.012, 6, 32), mat(0x2f6fb5, 0.4));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.04;
  g.add(plate, rim);
  const dough = mat(0xc98a3c, 0.85);
  const piece = new THREE.SphereGeometry(0.05, 10, 8);
  const pile = new THREE.Group();
  for (let i = 0; i < 11; i++) {
    const m = new THREE.Mesh(piece, dough);
    const a = i * 2.4;
    const r = i < 7 ? 0.13 : i < 10 ? 0.06 : 0;
    m.position.set(Math.cos(a) * r, 0.08 + (i >= 7 ? 0.06 : 0) + (i === 10 ? 0.06 : 0), Math.sin(a) * r);
    m.scale.set(1.1, 0.85, 1);
    m.rotation.set(a, a * 0.7, 0);
    pile.add(m);
  }
  g.add(pile);
  g.scale.setScalar(2.4);
  place(parent, g, at, 0);
  const usable: Usable = {
    position: at,
    radius: 1.8,
    prompt: 'E — съесть бауырсаки',
    use: () => {
      pile.removeFromParent();
      ctx.player.hp = Math.min(COMBAT.maxHp, ctx.player.hp + 30);
      usable.prompt = '';
      found(ctx, 'baursak', 'Бауырсаки! Горячие, как у бабушки в Караганде. Сил прибавилось!');
    },
  };
  return usable;
}

export function dombra(ctx: LevelContext, parent: THREE.Object3D, at: THREE.Vector3, yaw: number): Usable {
  const g = new THREE.Group();
  const wood = mat(0x7a3f1a, 0.5);
  const top = mat(0xc9925a, 0.6);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), wood);
  body.scale.set(1, 1.35, 0.45);
  const deck = new THREE.Mesh(new THREE.CircleGeometry(0.165, 24), top);
  deck.scale.set(1, 1.35, 1);
  deck.position.z = 0.077;
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.72, 0.035), wood);
  neck.position.set(0, 0.55, 0.03);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.04), wood);
  head.position.set(0, 0.96, 0.02);
  head.rotation.x = -0.25;
  g.add(body, deck, neck, head);
  for (const x of [-0.008, 0.008]) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 1.05, 3), mat(0xe9e2cf, 0.3));
    s.position.set(x, 0.4, 0.085);
    g.add(s);
  }
  for (const x of [-0.035, 0.035]) {
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 6), wood);
    peg.rotation.z = Math.PI / 2;
    peg.position.set(x, 0.97, 0.02);
    g.add(peg);
  }
  g.children.forEach((c) => (c.position.y += 0.24));
  g.scale.setScalar(1.8);
  g.rotation.order = 'YXZ';
  place(parent, g, at, yaw);
  g.rotation.x = -0.22;
  return {
    position: at,
    radius: 1.8,
    prompt: 'E — сыграть на домбре',
    use: () => {
      ctx.sound.pluck(KUI, 0.17);
      found(ctx, 'dombra', 'Домбра! Две струны, а звенит на всю комнату.');
    },
  };
}

export function irbis(ctx: LevelContext, parent: THREE.Object3D, at: THREE.Vector3, yaw: number): Usable {
  const g = new THREE.Group();
  const fur = mat(0xe6e2d8, 0.9);
  const spot = mat(0x3b3631, 0.9);
  const ball = new THREE.SphereGeometry(1, 16, 12);
  const part = (m: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
    const p = new THREE.Mesh(ball, m);
    p.position.set(x, y, z);
    p.scale.set(sx, sy, sz);
    p.castShadow = true;
    g.add(p);
    return p;
  };
  part(fur, 0, 0.26, 0, 0.17, 0.15, 0.3);
  part(fur, 0, 0.4, 0.3, 0.13, 0.12, 0.12);
  part(fur, 0, 0.37, 0.4, 0.06, 0.05, 0.05);
  part(spot, 0, 0.38, 0.45, 0.018, 0.014, 0.01);
  for (const x of [-0.085, 0.085]) {
    part(fur, x, 0.51, 0.27, 0.04, 0.045, 0.02);
    part(spot, x * 0.55, 0.43, 0.41, 0.016, 0.016, 0.01);
    for (const z of [-0.18, 0.18]) part(fur, x * 1.1, 0.1, z, 0.055, 0.11, 0.06);
  }
  for (let i = 0; i < 14; i++) {
    const a = i * 2.2;
    const z = -0.22 + (i / 14) * 0.42;
    part(spot, Math.cos(a) * 0.16, 0.26 + Math.sin(a) * 0.13, z, 0.03, 0.03, 0.02).lookAt(0, 0.26, z);
  }
  const tail = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(0, 0.28, -0.26), v(0.08, 0.2, -0.5), v(0.22, 0.12, -0.62), v(0.36, 0.14, -0.52)]), 16, 0.055, 8),
    fur,
  );
  g.add(tail);
  g.scale.setScalar(1.4);
  place(parent, g, at, yaw);
  const usable: Usable = {
    position: at,
    radius: 1.6,
    prompt: 'E — поднять игрушку',
    use: () => {
      g.removeFromParent();
      usable.prompt = '';
      found(ctx, 'irbis', 'Игрушечный ирбис — снежный барс! Подарю его Мари.');
    },
  };
  return usable;
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function signpost(
  ctx: LevelContext,
  parent: THREE.Object3D,
  at: THREE.Vector3,
  yaw: number,
  id: 'karaganda' | 'terricon',
  lines: [string, string],
  line: string,
): Usable {
  const g = new THREE.Group();
  const wood = mat(0x6b4425, 0.9);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2, 8), wood);
  post.position.y = 1;
  post.castShadow = true;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#8a5a30';
  c.fillRect(0, 0, 512, 160);
  c.strokeStyle = '#5a3518';
  c.lineWidth = 10;
  c.strokeRect(5, 5, 502, 150);
  c.fillStyle = '#fbeccb';
  c.textAlign = 'center';
  c.font = 'bold 58px Oranienbaum, Georgia, serif';
  c.fillText(lines[0], 256, 78);
  c.font = '34px Oranienbaum, Georgia, serif';
  c.fillText(lines[1], 256, 130);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.42, 0.05), [wood, wood, wood, wood, face, face]);
  board.position.set(0, 1.65, 0.07);
  board.castShadow = true;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.06, 0.12), mat(0xffffff, 0.9));
  cap.position.set(0, 1.89, 0.07);
  g.add(post, board, cap);
  place(parent, g, at, yaw);
  ctx.collision.addBox(new THREE.Box3().setFromCenterAndSize(at.clone().setY(1), new THREE.Vector3(0.2, 2, 0.2)));
  return {
    position: at,
    radius: 1.8,
    prompt: id === 'karaganda' ? 'E — прочитать указатель' : 'E — прочитать табличку',
    use: () => found(ctx, id, line),
  };
}

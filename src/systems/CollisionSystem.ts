import * as THREE from 'three';

export class CollisionSystem {
  private readonly boxes: THREE.Box3[] = [];
  readonly blockers: THREE.Object3D[] = [];
  bounds = new THREE.Box2(new THREE.Vector2(-60, -60), new THREE.Vector2(60, 60));

  private readonly raycaster = new THREE.Raycaster();

  addObject(obj: THREE.Object3D, blocksView = true): THREE.Box3 {
    obj.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(obj);
    this.boxes.push(box);
    this.gridDirty = true;
    if (blocksView) this.blockers.push(obj);
    return box;
  }

  addBox(box: THREE.Box3): void {
    this.boxes.push(box);
    this.gridDirty = true;
  }

  removeBox(box: THREE.Box3): void {
    const i = this.boxes.indexOf(box);
    if (i < 0) return;
    this.boxes.splice(i, 1);
    this.gridDirty = true;
  }

  clear(): void {
    this.boxes.length = 0;
    this.blockers.length = 0;
    this.gridDirty = true;
  }

  addFootprint(obj: THREE.Object3D, blocksView = true, cell = 0.4, minY = 0.25, solid = false): void {
    obj.updateWorldMatrix(true, true);
    const heights = new Map<string, [number, number]>();
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const c = new THREE.Vector3();
    const mark = (ix: number, iz: number, lo: number, hi: number) => {
      const key = `${ix},${iz}`;
      const cur = heights.get(key);
      if (!cur) heights.set(key, [lo, hi]);
      else {
        cur[0] = Math.min(cur[0], lo);
        cur[1] = Math.max(cur[1], hi);
      }
    };
    obj.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const pos = mesh.geometry.attributes.position;
      const index = mesh.geometry.index;
      const n = index ? index.count : pos.count;
      const m = mesh.matrixWorld;
      for (let t = 0; t + 2 < n; t += 3) {
        const i0 = index ? index.getX(t) : t;
        const i1 = index ? index.getX(t + 1) : t + 1;
        const i2 = index ? index.getX(t + 2) : t + 2;
        a.fromBufferAttribute(pos, i0).applyMatrix4(m);
        b.fromBufferAttribute(pos, i1).applyMatrix4(m);
        c.fromBufferAttribute(pos, i2).applyMatrix4(m);
        const top = Math.max(a.y, b.y, c.y);
        if (top < minY) continue;
        const bottom = Math.max(0, Math.min(a.y, b.y, c.y));
        const x0 = Math.floor(Math.min(a.x, b.x, c.x) / cell);
        const x1 = Math.floor(Math.max(a.x, b.x, c.x) / cell);
        const z0 = Math.floor(Math.min(a.z, b.z, c.z) / cell);
        const z1 = Math.floor(Math.max(a.z, b.z, c.z) / cell);
        for (const v of [a, b, c]) if (v.y >= minY) mark(Math.floor(v.x / cell), Math.floor(v.z / cell), bottom, top);
        for (let ix = x0; ix <= x1; ix++) {
          for (let iz = z0; iz <= z1; iz++) {
            if (insideTri((ix + 0.5) * cell, (iz + 0.5) * cell, a, b, c)) mark(ix, iz, bottom, top);
          }
        }
      }
    });
    const rows = new Map<number, [number, number, number][]>();
    for (const [key, [lo, hi]] of heights) {
      const [ix, iz] = key.split(',').map(Number);
      if (!rows.has(iz)) rows.set(iz, []);
      rows.get(iz)!.push([ix, solid || lo < minY ? 0 : lo, hi]);
    }
    for (const [iz, cells] of rows) {
      cells.sort((p, q) => p[0] - q[0]);
      let [start, lo, hi] = cells[0];
      let prev = start;
      const flush = () =>
        this.addBox(new THREE.Box3(new THREE.Vector3(start * cell, lo, iz * cell), new THREE.Vector3((prev + 1) * cell, hi, (iz + 1) * cell)));
      for (let k = 1; k < cells.length; k++) {
        const [ix, cl, ch] = cells[k];
        if (ix === prev + 1 && Math.abs(ch - hi) < 0.35 && Math.abs(cl - lo) < 0.35) {
          prev = ix;
          hi = Math.max(hi, ch);
          lo = Math.min(lo, cl);
        } else {
          flush();
          start = prev = ix;
          lo = cl;
          hi = ch;
        }
      }
      flush();
    }
    if (blocksView) this.blockers.push(obj);
  }

  private static readonly GRID = 4;
  private grid = new Map<number, THREE.Box3[]>();
  private gridDirty = true;

  private gridKey(ix: number, iz: number): number {
    return (ix + 512) * 1024 + (iz + 512);
  }

  private rebuildGrid(): void {
    const G = CollisionSystem.GRID;
    const pad = 1.5;
    this.grid.clear();
    for (const box of this.boxes) {
      for (let ix = Math.floor((box.min.x - pad) / G); ix <= Math.floor((box.max.x + pad) / G); ix++) {
        for (let iz = Math.floor((box.min.z - pad) / G); iz <= Math.floor((box.max.z + pad) / G); iz++) {
          const k = this.gridKey(ix, iz);
          let list = this.grid.get(k);
          if (!list) this.grid.set(k, (list = []));
          list.push(box);
        }
      }
    }
    this.gridDirty = false;
  }

  resolve(pos: THREE.Vector3, radius: number, height: number, stepUp: number): number {
    if (this.gridDirty) this.rebuildGrid();
    const G = CollisionSystem.GRID;
    const near = this.grid.get(this.gridKey(Math.floor(pos.x / G), Math.floor(pos.z / G))) ?? [];
    let ground = 0;
    for (const b of near) {
      const cx = THREE.MathUtils.clamp(pos.x, b.min.x, b.max.x);
      const cz = THREE.MathUtils.clamp(pos.z, b.min.z, b.max.z);
      const dx = pos.x - cx;
      const dz = pos.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= radius * radius) continue;

      if (pos.y >= b.max.y - stepUp) {
        ground = Math.max(ground, b.max.y);
        continue;
      }
      if (pos.y + height <= b.min.y) continue;

      if (d2 > 1e-8) {
        const d = Math.sqrt(d2);
        const push = radius - d;
        pos.x += (dx / d) * push;
        pos.z += (dz / d) * push;
      } else {
        const left = pos.x - b.min.x + radius;
        const right = b.max.x - pos.x + radius;
        const back = pos.z - b.min.z + radius;
        const front = b.max.z - pos.z + radius;
        const m = Math.min(left, right, back, front);
        if (m === left) pos.x -= left;
        else if (m === right) pos.x += right;
        else if (m === back) pos.z -= back;
        else pos.z += front;
      }
    }
    pos.x = THREE.MathUtils.clamp(pos.x, this.bounds.min.x, this.bounds.max.x);
    pos.z = THREE.MathUtils.clamp(pos.z, this.bounds.min.y, this.bounds.max.y);
    return ground;
  }

  raycast(from: THREE.Vector3, dir: THREE.Vector3, maxDist: number): number {
    this.raycaster.set(from, dir);
    this.raycaster.near = 0;
    this.raycaster.far = maxDist;
    const hit = this.raycaster.intersectObjects(this.blockers, true)[0];
    return hit ? hit.distance : maxDist;
  }

  lineOfSight(a: THREE.Vector3, b: THREE.Vector3): boolean {
    const dir = new THREE.Vector3().subVectors(b, a);
    const dist = dir.length();
    if (dist < 1e-4) return true;
    return this.raycast(a, dir.divideScalar(dist), dist) >= dist - 1e-3;
  }

  get count(): number {
    return this.boxes.length;
  }
}

function insideTri(x: number, z: number, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3): boolean {
  const d1 = (x - b.x) * (a.z - b.z) - (a.x - b.x) * (z - b.z);
  const d2 = (x - c.x) * (b.z - c.z) - (b.x - c.x) * (z - c.z);
  const d3 = (x - a.x) * (c.z - a.z) - (c.x - a.x) * (z - a.z);
  const neg = d1 < 0 || d2 < 0 || d3 < 0;
  const pos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(neg && pos);
}

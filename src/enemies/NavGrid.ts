import * as THREE from 'three';
import type { CollisionSystem } from '../systems/CollisionSystem';

const MAX_CELLS = 20000;
const probe = new THREE.Vector3();

export class NavGrid {
  private readonly cell: number;
  private readonly cols: number;
  private readonly rows: number;
  private readonly x0: number;
  private readonly z0: number;
  private readonly blocked: Uint8Array;

  constructor(collision: CollisionSystem, radius: number, closed?: (x: number, z: number) => boolean) {
    const { min, max } = collision.bounds;
    this.cell = Math.max(0.5, Math.sqrt(((max.x - min.x) * (max.y - min.y)) / MAX_CELLS));
    this.x0 = min.x;
    this.z0 = min.y;
    this.cols = Math.ceil((max.x - min.x) / this.cell);
    this.rows = Math.ceil((max.y - min.y) / this.cell);
    this.blocked = new Uint8Array(this.cols * this.rows);
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const x = this.x0 + (c + 0.5) * this.cell;
        const z = this.z0 + (r + 0.5) * this.cell;
        probe.set(x, 0, z);
        const ground = collision.resolve(probe, radius, 0.8, 0.3);
        if (Math.hypot(probe.x - x, probe.z - z) > 0.05 || ground > 0.3 || closed?.(x, z)) this.blocked[r * this.cols + c] = 1;
      }
    }
  }

  path(from: THREE.Vector3, to: THREE.Vector3): THREE.Vector3[] {
    const start = this.nearestOpen(this.index(from));
    const goal = this.nearestOpen(this.index(to));
    if (start < 0 || goal < 0) return [];
    const n = this.cols * this.rows;
    const cost = new Float32Array(n).fill(Infinity);
    const came = new Int32Array(n).fill(-1);
    const open: number[] = [start];
    cost[start] = 0;
    const h = (i: number) => Math.hypot((i % this.cols) - (goal % this.cols), Math.floor(i / this.cols) - Math.floor(goal / this.cols));

    while (open.length) {
      let best = 0;
      for (let k = 1; k < open.length; k++) if (cost[open[k]] + h(open[k]) < cost[open[best]] + h(open[best])) best = k;
      const cur = open[best];
      open[best] = open[open.length - 1];
      open.pop();
      if (cur === goal) break;
      const cx = cur % this.cols;
      const cz = Math.floor(cur / this.cols);
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dz) continue;
          const x = cx + dx;
          const z = cz + dz;
          if (x < 0 || z < 0 || x >= this.cols || z >= this.rows) continue;
          const next = z * this.cols + x;
          if (this.blocked[next] || (dx && dz && (this.blocked[cz * this.cols + x] || this.blocked[z * this.cols + cx]))) continue;
          const c = cost[cur] + (dx && dz ? Math.SQRT2 : 1);
          if (c >= cost[next]) continue;
          if (cost[next] === Infinity) open.push(next);
          cost[next] = c;
          came[next] = cur;
        }
      }
    }
    if (came[goal] < 0 && goal !== start) return [];

    const cells: number[] = [];
    for (let i = goal; i !== start; i = came[i]) cells.push(i);
    cells.reverse();
    return cells.map((i) => this.center(i));
  }

  clear(a: THREE.Vector3, b: THREE.Vector3): boolean {
    const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (this.cell * 0.5));
    for (let s = 1; s < steps; s++) {
      probe.lerpVectors(a, b, s / steps);
      const i = this.index(probe);
      if (i >= 0 && this.blocked[i]) return false;
    }
    return true;
  }

  private index(p: THREE.Vector3): number {
    const c = Math.floor((p.x - this.x0) / this.cell);
    const r = Math.floor((p.z - this.z0) / this.cell);
    if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) return -1;
    return r * this.cols + c;
  }

  private center(i: number): THREE.Vector3 {
    return new THREE.Vector3(this.x0 + ((i % this.cols) + 0.5) * this.cell, 0, this.z0 + (Math.floor(i / this.cols) + 0.5) * this.cell);
  }

  private nearestOpen(i: number): number {
    if (i < 0) return -1;
    if (!this.blocked[i]) return i;
    const cx = i % this.cols;
    const cz = Math.floor(i / this.cols);
    for (let r = 1; r < 6; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          const x = cx + dx;
          const z = cz + dz;
          if (x < 0 || z < 0 || x >= this.cols || z >= this.rows) continue;
          if (!this.blocked[z * this.cols + x]) return z * this.cols + x;
        }
      }
    }
    return -1;
  }
}

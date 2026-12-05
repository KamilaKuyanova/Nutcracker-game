import * as THREE from 'three';

export class SnowParticles {
  readonly points: THREE.Points;
  private readonly material: THREE.ShaderMaterial;
  private static readonly AREA = 40;
  private static readonly HEIGHT = 22;

  constructor(count: number) {
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = Math.random() * SnowParticles.AREA;
      positions[i * 3 + 1] = Math.random() * SnowParticles.HEIGHT;
      positions[i * 3 + 2] = Math.random() * SnowParticles.AREA;
      seeds[i] = Math.random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('seed', new THREE.BufferAttribute(seeds, 1));

    this.material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uCenter: { value: new THREE.Vector3() },
        uArea: { value: SnowParticles.AREA },
        uHeight: { value: SnowParticles.HEIGHT },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      },
      vertexShader: `
        attribute float seed;
        uniform float uTime, uArea, uHeight, uPixelRatio;
        uniform vec3 uCenter;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          float speed = 0.8 + seed * 1.2;
          p.y = mod(p.y - uTime * speed, uHeight);
          p.x += sin(uTime * 0.6 + seed * 40.0) * 0.6;
          p.z += cos(uTime * 0.5 + seed * 30.0) * 0.6;
          vec3 origin = uCenter - vec3(uArea * 0.5, 4.0, uArea * 0.5);
          p.x = origin.x + mod(p.x - origin.x, uArea);
          p.z = origin.z + mod(p.z - origin.z, uArea);
          p.y += origin.y;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = (2.0 + seed * 3.0) * uPixelRatio * (12.0 / -mv.z);
          float dist = length(mv.xyz);
          vAlpha = (1.0 - smoothstep(uArea * 0.3, uArea * 0.5, dist)) * smoothstep(0.4, 1.5, dist) * 0.9;
        }`,
      fragmentShader: `
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          gl_FragColor = vec4(vec3(0.95, 0.97, 1.0), (1.0 - d * 2.0) * vAlpha);
        }`,
    });

    this.points = new THREE.Points(geo, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 10;
  }

  update(time: number, center: THREE.Vector3): void {
    this.material.uniforms.uTime.value = time;
    (this.material.uniforms.uCenter.value as THREE.Vector3).copy(center);
  }

  dispose(): void {
    this.points.geometry.dispose();
    this.material.dispose();
  }
}

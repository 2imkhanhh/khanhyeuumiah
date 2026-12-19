import * as THREE from 'three';
import snowVert from '../shaders/snow.vert';
import snowFrag from '../shaders/snow.frag';
import floorVert from '../shaders/magicFloor.vert';
import floorFrag from '../shaders/magicFloor.frag';
import { TREE_BASE_Y } from './shapeGenerators';

export class SnowEnvironment {
  public readonly group = new THREE.Group();

  private readonly snowMaterial: THREE.ShaderMaterial;
  private readonly snowTexture: THREE.DataTexture;
  private readonly floorMaterial: THREE.ShaderMaterial;
  private readonly floorMesh: THREE.Mesh;
  private readonly snowPoints: THREE.Points;
  private readonly bgStars: THREE.Points;

  constructor() {
    // 1. Tuyết rơi 3D màu trắng dày hơn
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
    const snowCount = isMobile ? 4800 : 6500;
    const positions = new Float32Array(snowCount * 3);
    const scales = new Float32Array(snowCount);
    const phases = new Float32Array(snowCount);
    const speeds = new Float32Array(snowCount);

    for (let i = 0; i < snowCount; i++) {
      const i3 = i * 3;
      // 70% tập trung vùng gần/quanh cây thông để tuyết nhìn dày rõ rệt, 30% trải rộng hậu cảnh
      const spread = i < snowCount * 0.7 ? 20 : 28;
      positions[i3] = (Math.random() - 0.5) * spread;
      positions[i3 + 1] = Math.random() * 17 - 7.5;
      positions[i3 + 2] = (Math.random() - 0.5) * spread;
      scales[i] = 0.65 + Math.random() * 1.65;
      phases[i] = Math.random() * Math.PI * 2;
      speeds[i] = 0.6 + Math.random() * 1.15;
    }

    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    snowGeo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    snowGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    snowGeo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

    this.snowTexture = this.createSnowSpriteTexture();

    this.snowMaterial = new THREE.ShaderMaterial({
      vertexShader: snowVert,
      fragmentShader: snowFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uSnowTex: { value: this.snowTexture },
      },
    });

    this.snowPoints = new THREE.Points(snowGeo, this.snowMaterial);
    this.group.add(this.snowPoints);

    // 2. Bầu trời sao xa lấp lánh
    const starCount = 900;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const c1 = new THREE.Color('#e2e8f0');
    const c2 = new THREE.Color('#fde68a');
    const c3 = new THREE.Color('#93c5fd');

    for (let i = 0; i < starCount; i++) {
      const i3 = i * 3;
      const radius = 24 + Math.random() * 28;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 1.6 - 0.6); // tập trung nửa cầu trên & ngang
      starPositions[i3] = radius * Math.sin(phi) * Math.cos(theta);
      starPositions[i3 + 1] = radius * Math.cos(phi);
      starPositions[i3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

      const pick = Math.random();
      const c = pick < 0.6 ? c1 : pick < 0.85 ? c2 : c3;
      starColors[i3] = c.r;
      starColors[i3 + 1] = c.g;
      starColors[i3 + 2] = c.b;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));

    const starMat = new THREE.PointsMaterial({
      size: 0.14,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    this.bgStars = new THREE.Points(starGeo, starMat);
    this.group.add(this.bgStars);

    // 3. Vòng tròn phép thuật dưới gốc cây
    const floorGeo = new THREE.PlaneGeometry(11.5, 11.5);
    this.floorMaterial = new THREE.ShaderMaterial({
      vertexShader: floorVert,
      fragmentShader: floorFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0.9 },
      },
    });
    this.floorMesh = new THREE.Mesh(floorGeo, this.floorMaterial);
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.position.y = TREE_BASE_Y - 0.25;
    this.group.add(this.floorMesh);
  }

  private createSnowSpriteTexture(): THREE.DataTexture {
    const size = 64;
    const data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      const v = (y + 0.5) / size - 0.5;
      for (let x = 0; x < size; x++) {
        const u = (x + 0.5) / size - 0.5;
        const d = Math.hypot(u, v);
        const idx = (y * size + x) * 4;
        const soft = d > 0.5 ? 0 : Math.pow(Math.max(0, 1.0 - d * 2.0), 1.45) * 0.92;
        data[idx] = 255;
        data[idx + 1] = 255;
        data[idx + 2] = 255;
        data[idx + 3] = Math.min(255, Math.round(soft * 255));
      }
    }
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  }

  public setPixelRatio(ratio: number): void {
    this.snowMaterial.uniforms.uPixelRatio.value = ratio;
  }

  public update(elapsedTime: number): void {
    this.snowMaterial.uniforms.uTime.value = elapsedTime;
    this.floorMaterial.uniforms.uTime.value = elapsedTime;
    this.bgStars.rotation.y = elapsedTime * 0.012;
  }

  public dispose(): void {
    this.snowPoints.geometry.dispose();
    this.snowMaterial.dispose();
    this.snowTexture.dispose();
    this.bgStars.geometry.dispose();
    (this.bgStars.material as THREE.Material).dispose();
    this.floorMesh.geometry.dispose();
    this.floorMaterial.dispose();
  }
}


import * as THREE from 'three';
import gsap from 'gsap';
import treeVert from '../shaders/treeParticles.vert';
import treeFrag from '../shaders/treeParticles.frag';
import {
  generateMorphBuffers,
  MorphShapeMode,
  TREE_BASE_Y,
  TREE_HEIGHT,
} from './shapeGenerators';

export class ParticleWishTree {
  public readonly group = new THREE.Group();
  public readonly points: THREE.Points;
  public readonly starTopperGroup = new THREE.Group();

  private readonly material: THREE.ShaderMaterial;
  private readonly spriteTexture: THREE.DataTexture;
  private readonly starGeo: THREE.ExtrudeGeometry;
  private readonly starCoreMaterial: THREE.MeshStandardMaterial;
  private readonly starHaloTexture: THREE.CanvasTexture;
  private readonly starHaloMaterial: THREE.SpriteMaterial;
  private readonly starHaloSprite: THREE.Sprite;
  private currentMode: MorphShapeMode = 'tree';
  private activeTween: gsap.core.Timeline | null = null;

  constructor(particleCount = 45000) {
    const buffers = generateMorphBuffers(particleCount);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(buffers.treePos, 3));
    geometry.setAttribute('aHeartPos', new THREE.BufferAttribute(buffers.heartPos, 3));

    geometry.setAttribute('aTreeColor', new THREE.BufferAttribute(buffers.treeColor, 3));
    geometry.setAttribute('aHeartColor', new THREE.BufferAttribute(buffers.heartColor, 3));

    geometry.setAttribute('aScale', new THREE.BufferAttribute(buffers.scales, 1));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(buffers.phases, 1));
    geometry.setAttribute('aRandom', new THREE.BufferAttribute(buffers.randoms, 1));

    this.spriteTexture = this.createParticleSpriteTexture();

    this.material = new THREE.ShaderMaterial({
      vertexShader: treeVert,
      fragmentShader: treeFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uWeightTree: { value: 1 },
        uWeightHeart: { value: 0 },
        uSwirl: { value: 0 },
        uAssemble: { value: 0 },
        uSpriteTex: { value: this.spriteTexture },
      },
    });

    this.points = new THREE.Points(geometry, this.material);
    this.group.add(this.points);

    // Ngôi sao vàng 3D trên đỉnh cây thông
    const starShape = this.createStarShape(0.34, 0.145, 5);
    this.starGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.07,
      bevelEnabled: true,
      bevelThickness: 0.032,
      bevelSize: 0.024,
      bevelSegments: 2,
    });
    this.starGeo.center();

    this.starCoreMaterial = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#d97706',
      emissiveIntensity: 0.85,
      roughness: 0.28,
      metalness: 0.55,
    });

    const starMesh = new THREE.Mesh(this.starGeo, this.starCoreMaterial);
    this.starTopperGroup.add(starMesh);

    this.starHaloTexture = this.createRadialGlowTexture();
    this.starHaloMaterial = new THREE.SpriteMaterial({
      map: this.starHaloTexture,
      color: '#fbbf24',
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.starHaloSprite = new THREE.Sprite(this.starHaloMaterial);
    this.starHaloSprite.scale.set(1.05, 1.05, 1);
    this.starTopperGroup.add(this.starHaloSprite);

    this.starTopperGroup.position.set(0, TREE_BASE_Y + TREE_HEIGHT + 0.28, 0);
    this.starTopperGroup.scale.setScalar(0.001);
    this.group.add(this.starTopperGroup);
  }

  private createStarShape(outerRadius: number, innerRadius: number, pointsCount: number): THREE.Shape {
    const shape = new THREE.Shape();
    const step = Math.PI / pointsCount;
    for (let i = 0; i < pointsCount * 2; i++) {
      const r = i % 2 === 0 ? outerRadius : innerRadius;
      const angle = i * step - Math.PI / 2;
      const x = Math.cos(angle) * r;
      const y = -Math.sin(angle) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    return shape;
  }

  private createParticleSpriteTexture(): THREE.DataTexture {
    const size = 64;
    const data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      const v = (y + 0.5) / size - 0.5;
      for (let x = 0; x < size; x++) {
        const u = (x + 0.5) / size - 0.5;
        const dist = Math.hypot(u, v);
        const idx = (y * size + x) * 4;
        if (dist > 0.5) {
          data[idx] = 0;
          data[idx + 1] = 0;
          data[idx + 2] = 0;
          data[idx + 3] = 0;
          continue;
        }
        const core = Math.exp(-dist * 11.0);
        const halo = Math.pow(Math.max(0, 1.0 - dist * 2.0), 2.4);
        const crossSpark =
          Math.exp(-Math.abs(u) * 18.0 - Math.abs(v) * 5.0) +
          Math.exp(-Math.abs(v) * 18.0 - Math.abs(u) * 5.0);

        const baseGlow = core * 0.92 + halo * 0.3;
        const spark = crossSpark * 0.14;
        const coreMix = core * 0.3;

        data[idx] = Math.min(255, Math.round((baseGlow / 1.25) * 255));
        data[idx + 1] = Math.min(255, Math.round((spark / 0.3) * 255));
        data[idx + 2] = Math.min(255, Math.round(coreMix * 255));
        data[idx + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  }

  private createRadialGlowTexture(): THREE.CanvasTexture {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 250, 220, 1)');
    grad.addColorStop(0.25, 'rgba(251, 191, 36, 0.7)');
    grad.addColorStop(0.65, 'rgba(251, 191, 36, 0.15)');
    grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  public playAssembleIntro(): void {
    gsap.to(this.material.uniforms.uAssemble, {
      value: 1,
      duration: 2.3,
      ease: 'power3.out',
    });
    gsap.to(this.starTopperGroup.scale, {
      x: 1,
      y: 1,
      z: 1,
      duration: 1.4,
      delay: 1.0,
      ease: 'elastic.out(1, 0.65)',
    });
  }

  public morphTo(mode: MorphShapeMode): void {
    if (this.currentMode === mode) return;
    this.currentMode = mode;

    this.activeTween?.kill();
    const u = this.material.uniforms;

    const targetWeights = {
      tree: mode === 'tree' ? 1 : 0,
      heart: mode === 'heart' ? 1 : 0,
    };

    const tl = gsap.timeline();
    this.activeTween = tl;

    tl.to(
      u.uWeightTree,
      { value: targetWeights.tree, duration: 1.65, ease: 'power2.inOut' },
      0
    )
      .to(
        u.uWeightHeart,
        { value: targetWeights.heart, duration: 1.65, ease: 'power2.inOut' },
        0
      )
      .to(
        u.uSwirl,
        { value: 1, duration: 0.72, ease: 'power2.out' },
        0
      )
      .to(
        u.uSwirl,
        { value: 0, duration: 0.95, ease: 'power2.in' },
        0.72
      );

    const topperScale = mode === 'tree' ? 1 : 0.001;
    gsap.to(this.starTopperGroup.scale, {
      x: topperScale,
      y: topperScale,
      z: topperScale,
      duration: 0.7,
      ease: mode === 'tree' ? 'back.out(1.6)' : 'power2.in',
    });
  }

  public getMode(): MorphShapeMode {
    return this.currentMode;
  }

  public setPixelRatio(ratio: number): void {
    this.material.uniforms.uPixelRatio.value = ratio;
  }

  public update(elapsedTime: number): void {
    this.material.uniforms.uTime.value = elapsedTime;

    this.starTopperGroup.rotation.y = elapsedTime * 0.75;
    this.starTopperGroup.position.y =
      TREE_BASE_Y + TREE_HEIGHT + 0.28 + Math.sin(elapsedTime * 2.0) * 0.05;

    const targetIntensity = 0.8 + Math.sin(elapsedTime * 3.0) * 0.14;
    this.starCoreMaterial.emissiveIntensity = THREE.MathUtils.lerp(
      this.starCoreMaterial.emissiveIntensity,
      targetIntensity,
      0.12
    );
    const haloScale = 1.05 + Math.sin(elapsedTime * 2.5) * 0.06;
    this.starHaloSprite.scale.set(haloScale, haloScale, 1);
  }

  public dispose(): void {
    this.activeTween?.kill();
    this.points.geometry.dispose();
    this.material.dispose();
    this.spriteTexture.dispose();
    this.starGeo.dispose();
    this.starCoreMaterial.dispose();
    this.starHaloTexture.dispose();
    this.starHaloMaterial.dispose();
  }
}

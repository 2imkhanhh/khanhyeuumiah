import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import gsap from 'gsap';
import { ParticleWishTree } from './ParticleWishTree';
import { SnowEnvironment } from './SnowEnvironment';
import { SantaReindeer } from './SantaReindeer';
import { MorphShapeMode } from './shapeGenerators';

export class ChristmasExperience {
  public readonly isWebGL2: boolean;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly composer: EffectComposer;
  private readonly bloomPass: UnrealBloomPass;

  private readonly tree: ParticleWishTree;
  private readonly snowEnv: SnowEnvironment;
  private readonly santaReindeer: SantaReindeer;

  private readonly defaultTarget = new THREE.Vector3(0, 0.15, 0);

  private rafId = 0;
  private startTime = performance.now();
  private isUnlocked = false;

  private isMobileViewport(): boolean {
    return window.innerWidth < 640;
  }

  private getMaxPixelRatio(): number {
    return Math.min(window.devicePixelRatio, this.isMobileViewport() ? 1.35 : 1.5);
  }

  private getResponsiveCameraPos(): THREE.Vector3 {
    const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    if (aspect < 0.72) {
      // Màn hình điện thoại dọc: lùi camera ra vừa vặn toàn cây thông & ngôi sao
      const z = THREE.MathUtils.clamp(9.6 / aspect, 13.8, 16.0);
      return new THREE.Vector3(0, 1.15, z);
    }
    return new THREE.Vector3(0, 1.35, 11.4);
  }

  constructor(private readonly canvas: HTMLCanvasElement) {
    // Khởi tạo ngữ cảnh WebGL2 tường minh (MSAA do renderTarget đảm nhiệm)
    const gl2 = canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.isWebGL2 = Boolean(gl2);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      context: gl2 ?? undefined,
      antialias: false,
      powerPreference: 'high-performance',
    });
    const pr = this.getMaxPixelRatio();
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#040712');
    this.scene.fog = new THREE.FogExp2('#040712', 0.026);

    this.camera = new THREE.PerspectiveCamera(
      46,
      window.innerWidth / window.innerHeight,
      0.1,
      120
    );
    this.camera.position.copy(this.getResponsiveCameraPos());

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.target.copy(this.defaultTarget);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.enablePan = false;
    this.controls.minDistance = 4.2;
    this.controls.maxDistance = 19.5;
    this.controls.minPolarAngle = Math.PI * 0.18;
    this.controls.maxPolarAngle = Math.PI * 0.62;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.55;

    // Ánh sáng cho ngôi sao đỉnh, quả châu và ông già Noel cưỡi tuần lộc
    const ambient = new THREE.AmbientLight('#dbeafe', 0.85);
    const dirLight = new THREE.DirectionalLight('#fff7ed', 0.95);
    dirLight.position.set(5, 8, 6);
    const warmKey = new THREE.PointLight('#fbbf24', 3.6, 20);
    warmKey.position.set(2.5, 4.0, 4.5);
    const coolRim = new THREE.PointLight('#38bdf8', 2.8, 22);
    coolRim.position.set(-4, 2, -4);
    this.scene.add(ambient, dirLight, warmKey, coolRim);

    // Các thành phần 3D chính
    this.snowEnv = new SnowEnvironment();
    this.snowEnv.setPixelRatio(pr);
    this.scene.add(this.snowEnv.group);

    this.tree = new ParticleWishTree(this.isMobileViewport() ? 32000 : 45000);
    this.tree.setPixelRatio(pr);
    this.scene.add(this.tree.group);

    this.santaReindeer = new SantaReindeer();
    this.scene.add(this.santaReindeer.group);

    // Post-processing WebGL2 với MSAA render target + Bloom ở độ phân giải CSS 1x
    const renderTarget = new THREE.WebGLRenderTarget(
      window.innerWidth,
      window.innerHeight,
      {
        type: THREE.HalfFloatType,
        samples: this.isWebGL2 ? (this.isMobileViewport() ? 0 : 2) : 0,
      }
    );
    this.composer = new EffectComposer(this.renderer, renderTarget);
    this.composer.setPixelRatio(pr);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.38,
      0.42,
      0.55
    );
    this.composer.addPass(this.bloomPass);
    this.bloomPass.setSize(window.innerWidth, window.innerHeight);
    this.composer.addPass(new OutputPass());

    this.bindEvents();
    this.animate();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
  }

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    } else if (!this.rafId) {
      this.animate();
    }
  };

  private handleResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const pr = this.getMaxPixelRatio();

    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();

    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h);
    this.composer.setPixelRatio(pr);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(w, h);

    this.tree.setPixelRatio(pr);
    this.snowEnv.setPixelRatio(pr);
  };

  public unlockAndAssemble(): void {
    if (this.isUnlocked) return;
    this.isUnlocked = true;
    this.tree.playAssembleIntro();
    window.setTimeout(() => {
      if (this.tree.getMode() === 'tree') {
        this.santaReindeer.setVisible(true);
      }
    }, 900);
  }

  public morphTo(mode: MorphShapeMode): void {
    this.tree.morphTo(mode);
    this.santaReindeer.setVisible(mode === 'tree');
    this.resetCamera();
  }

  public resetCamera(): void {
    this.controls.autoRotate = true;

    const responsivePos = this.getResponsiveCameraPos();

    gsap.to(this.camera.position, {
      x: responsivePos.x,
      y: responsivePos.y,
      z: responsivePos.z,
      duration: 1.2,
      ease: 'power3.inOut',
    });
    gsap.to(this.controls.target, {
      x: this.defaultTarget.x,
      y: this.defaultTarget.y,
      z: this.defaultTarget.z,
      duration: 1.2,
      ease: 'power3.inOut',
    });
  }

  private animate = (): void => {
    this.rafId = requestAnimationFrame(this.animate);

    const elapsed = (performance.now() - this.startTime) * 0.001;
    this.controls.update();

    this.tree.update(elapsed);
    this.snowEnv.update(elapsed);
    this.santaReindeer.update(elapsed);

    this.composer.render();
  };

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);

    this.controls.dispose();
    this.tree.dispose();
    this.snowEnv.dispose();
    this.santaReindeer.dispose();
    this.composer.dispose();
    this.renderer.dispose();
  }
}


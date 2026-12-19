import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import gsap from 'gsap';
import { TREE_BASE_Y } from './shapeGenerators';

interface ArticulatedLeg {
  hip: THREE.Group;
  knee: THREE.Group;
}

/**
 * Tuần lộc kéo xe trượt tuyết chở Ông già Noel (cùng quà, người tuyết nhỏ và kẹo gậy)
 * chạy vòng quanh cây thông, theo sau là Hello Kitty.
 */
export class SantaReindeer {
  public readonly group = new THREE.Group();

  private readonly riderPivot = new THREE.Group();
  private readonly ensembleGroup = new THREE.Group();
  private readonly reindeerGroup = new THREE.Group();
  private readonly sleighGroup = new THREE.Group();

  private readonly frontLeftLeg: ArticulatedLeg = { hip: new THREE.Group(), knee: new THREE.Group() };
  private readonly frontRightLeg: ArticulatedLeg = { hip: new THREE.Group(), knee: new THREE.Group() };
  private readonly backLeftLeg: ArticulatedLeg = { hip: new THREE.Group(), knee: new THREE.Group() };
  private readonly backRightLeg: ArticulatedLeg = { hip: new THREE.Group(), knee: new THREE.Group() };
  private readonly headGroup = new THREE.Group();
  private readonly santaTorso = new THREE.Group();

  private readonly kittyPivot = new THREE.Group();
  private readonly kittyGroup = new THREE.Group();
  private readonly kittyLeftArm = new THREE.Group();
  private readonly kittyRightArm = new THREE.Group();
  private readonly kittyLeftLeg = new THREE.Group();
  private readonly kittyRightLeg = new THREE.Group();
  private readonly kittyHead = new THREE.Group();

  private readonly pathRadius = 2.68;
  private readonly pathBaseY = TREE_BASE_Y - 0.22;
  private readonly orbitSpeed = 0.4;

  private readonly disposableGeometries: THREE.BufferGeometry[] = [];
  private readonly disposableMaterials: THREE.Material[] = [];

  constructor() {
    this.buildReindeerAndSleigh();
    this.buildHelloKitty();

    this.riderPivot.scale.setScalar(0.001);
    this.kittyPivot.scale.setScalar(0.001);
    this.group.visible = false;
    this.group.add(this.riderPivot, this.kittyPivot);
  }

  private bakeStaticGroup(
    rootGroup: THREE.Group,
    dynamicChildren: Set<THREE.Object3D> = new Set()
  ): void {
    rootGroup.updateMatrixWorld(true);
    const invRoot = new THREE.Matrix4().copy(rootGroup.matrixWorld).invert();
    const byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>();
    const staticTopChildren = rootGroup.children.filter((c) => !dynamicChildren.has(c));

    const collect = (obj: THREE.Object3D) => {
      if (dynamicChildren.has(obj)) return;
      if (obj instanceof THREE.Mesh) {
        const src = obj.geometry;
        const geo = src.index ? src.clone().toNonIndexed() : src.clone();
        for (const key of Object.keys(geo.attributes)) {
          if (key !== 'position' && key !== 'normal') {
            geo.deleteAttribute(key);
          }
        }
        if (!geo.hasAttribute('normal')) {
          geo.computeVertexNormals();
        }
        const relMatrix = new THREE.Matrix4().multiplyMatrices(invRoot, obj.matrixWorld);
        geo.applyMatrix4(relMatrix);

        const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        const list = byMaterial.get(mat) ?? [];
        list.push(geo);
        byMaterial.set(mat, list);
      }
      for (const child of obj.children) {
        collect(child);
      }
    };

    for (const child of staticTopChildren) {
      collect(child);
    }

    for (const child of staticTopChildren) {
      rootGroup.remove(child);
    }

    byMaterial.forEach((geos, mat) => {
      const merged = mergeGeometries(geos, false);
      geos.forEach((g) => g.dispose());
      if (merged) {
        this.trackGeo(merged);
        rootGroup.add(new THREE.Mesh(merged, mat));
      }
    });
  }

  private trackGeo<T extends THREE.BufferGeometry>(geo: T): T {
    this.disposableGeometries.push(geo);
    return geo;
  }

  private trackMat<T extends THREE.Material>(mat: T): T {
    this.disposableMaterials.push(mat);
    return mat;
  }

  private buildReindeerAndSleigh(): void {
    // Vật liệu dùng chung
    const matFur = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#b46934',
        emissive: '#451a03',
        emissiveIntensity: 0.14,
        roughness: 0.68,
        metalness: 0.05,
      })
    );
    const matFurLight = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f3dfc1',
        emissive: '#78350f',
        emissiveIntensity: 0.08,
        roughness: 0.72,
      })
    );
    const matHoof = this.trackMat(
      new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.48, metalness: 0.18 })
    );
    const matAntler = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#edd4ad',
        emissive: '#78350f',
        emissiveIntensity: 0.1,
        roughness: 0.52,
        metalness: 0.12,
      })
    );
    const matRedSuit = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#dc2626',
        emissive: '#7f1d1d',
        emissiveIntensity: 0.14,
        roughness: 0.48,
        metalness: 0.1,
      })
    );
    const matSleighRed = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#b91c1c',
        emissive: '#7f1d1d',
        emissiveIntensity: 0.16,
        roughness: 0.35,
        metalness: 0.18,
      })
    );
    const matWhiteTrim = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        emissive: '#cbd5e1',
        emissiveIntensity: 0.18,
        roughness: 0.6,
      })
    );
    const matSkin = this.trackMat(
      new THREE.MeshStandardMaterial({ color: '#fed7aa', roughness: 0.65 })
    );
    const matGold = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#fbbf24',
        emissive: '#b45309',
        emissiveIntensity: 0.36,
        roughness: 0.25,
        metalness: 0.78,
      })
    );
    const matLeather = this.trackMat(
      new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.6 })
    );
    const matGreenGift = this.trackMat(
      new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.45, metalness: 0.15 })
    );
    const matYellowGift = this.trackMat(
      new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.42, metalness: 0.18 })
    );
    const matOrangeCarrot = this.trackMat(
      new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.5 })
    );

    // =========================================================================
    // 1. TUẦN LỘC PHÍA TRƯỚC (tâm đặt tại z = +0.56, hướng mặt về +Z)
    // =========================================================================
    this.reindeerGroup.position.set(0, 0, 0.56);

    const bodyGeo = this.trackGeo(new THREE.CapsuleGeometry(0.14, 0.42, 10, 16));
    const bodyMesh = new THREE.Mesh(bodyGeo, matFur);
    bodyMesh.rotation.x = Math.PI / 2;
    bodyMesh.scale.set(0.92, 1.12, 0.96);
    bodyMesh.position.set(0, 0.5, 0);
    this.reindeerGroup.add(bodyMesh);

    const rumpGeo = this.trackGeo(new THREE.SphereGeometry(0.13, 12, 12));
    const rumpMesh = new THREE.Mesh(rumpGeo, matFur);
    rumpMesh.scale.set(0.95, 1.0, 1.08);
    rumpMesh.position.set(0, 0.5, -0.2);
    this.reindeerGroup.add(rumpMesh);

    const chestGeo = this.trackGeo(new THREE.SphereGeometry(0.125, 12, 12));
    const chestMesh = new THREE.Mesh(chestGeo, matFurLight);
    chestMesh.scale.set(0.88, 1.06, 1.05);
    chestMesh.position.set(0, 0.49, 0.22);
    this.reindeerGroup.add(chestMesh);

    // Đuôi trắng nhỏ dựng nhẹ
    const tailGeo = this.trackGeo(new THREE.ConeGeometry(0.042, 0.11, 8));
    const tailMesh = new THREE.Mesh(tailGeo, matWhiteTrim);
    tailMesh.position.set(0, 0.59, -0.35);
    tailMesh.rotation.x = -0.85;
    this.reindeerGroup.add(tailMesh);

    // 4 chân khớp hông + gối chạy chéo tự nhiên
    const buildLeg = (leg: ArticulatedLeg, x: number, z: number) => {
      leg.hip.position.set(x, 0.44, z);
      const upperGeo = this.trackGeo(new THREE.CylinderGeometry(0.04, 0.026, 0.195, 10));
      const upper = new THREE.Mesh(upperGeo, matFur);
      upper.position.y = -0.098;
      leg.hip.add(upper);

      leg.knee.position.set(0, -0.195, 0);
      const lowerGeo = this.trackGeo(new THREE.CylinderGeometry(0.024, 0.019, 0.185, 10));
      const lower = new THREE.Mesh(lowerGeo, matFur);
      lower.position.y = -0.092;
      leg.knee.add(lower);

      const tuftGeo = this.trackGeo(new THREE.SphereGeometry(0.025, 8, 8));
      const tuft = new THREE.Mesh(tuftGeo, matFurLight);
      tuft.position.y = -0.175;
      leg.knee.add(tuft);

      const hoofGeo = this.trackGeo(new THREE.CylinderGeometry(0.021, 0.027, 0.05, 10));
      const hoof = new THREE.Mesh(hoofGeo, matHoof);
      hoof.position.y = -0.205;
      leg.knee.add(hoof);

      leg.hip.add(leg.knee);
      this.reindeerGroup.add(leg.hip);
    };

    buildLeg(this.frontLeftLeg, 0.088, 0.24);
    buildLeg(this.frontRightLeg, -0.088, 0.24);
    buildLeg(this.backLeftLeg, 0.092, -0.24);
    buildLeg(this.backRightLeg, -0.092, -0.24);

    // Cổ, vòng cổ đỏ + chuông vàng (giống ảnh mẫu)
    const neckGeo = this.trackGeo(new THREE.CylinderGeometry(0.068, 0.112, 0.33, 12));
    const neckMesh = new THREE.Mesh(neckGeo, matFur);
    neckMesh.position.set(0, 0.69, 0.26);
    neckMesh.rotation.x = 0.3;
    this.reindeerGroup.add(neckMesh);

    const collarGeo = this.trackGeo(new THREE.TorusGeometry(0.105, 0.022, 8, 18));
    const collarMesh = new THREE.Mesh(collarGeo, matRedSuit);
    collarMesh.position.set(0, 0.63, 0.24);
    collarMesh.rotation.x = Math.PI / 2 + 0.32;
    this.reindeerGroup.add(collarMesh);

    const bellGeo = this.trackGeo(new THREE.ConeGeometry(0.044, 0.075, 10));
    const bellMesh = new THREE.Mesh(bellGeo, matGold);
    bellMesh.position.set(0, 0.545, 0.345);
    this.reindeerGroup.add(bellMesh);

    // Dây đai lưng kéo xe
    const harnessGeo = this.trackGeo(new THREE.TorusGeometry(0.138, 0.015, 8, 18));
    const harnessMesh = new THREE.Mesh(harnessGeo, matLeather);
    harnessMesh.position.set(0, 0.5, 0.05);
    this.reindeerGroup.add(harnessMesh);

    // Nhóm đầu tuần lộc
    this.headGroup.position.set(0, 0.87, 0.32);
    const headGeo = this.trackGeo(new THREE.SphereGeometry(0.108, 14, 14));
    const headMesh = new THREE.Mesh(headGeo, matFur);
    headMesh.scale.set(0.95, 0.96, 1.08);
    this.headGroup.add(headMesh);

    const snoutGeo = this.trackGeo(new THREE.SphereGeometry(0.07, 12, 12));
    const snoutMesh = new THREE.Mesh(snoutGeo, matFurLight);
    snoutMesh.scale.set(0.88, 0.78, 1.28);
    snoutMesh.position.set(0, -0.026, 0.11);
    this.headGroup.add(snoutMesh);

    // Mũi nâu đen bóng giống ảnh images.jpg
    const noseGeo = this.trackGeo(new THREE.SphereGeometry(0.03, 10, 10));
    const noseMesh = new THREE.Mesh(noseGeo, matHoof);
    noseMesh.scale.set(1.15, 0.85, 1.0);
    noseMesh.position.set(0, -0.008, 0.198);
    this.headGroup.add(noseMesh);

    // Đôi mắt long lanh
    const eyeGeo = this.trackGeo(new THREE.SphereGeometry(0.021, 10, 10));
    const glintGeo = this.trackGeo(new THREE.SphereGeometry(0.0075, 6, 6));
    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(eyeGeo, matHoof);
      eye.position.set(side * 0.072, 0.03, 0.078);
      this.headGroup.add(eye);

      const glint = new THREE.Mesh(glintGeo, matWhiteTrim);
      glint.position.set(side * 0.078, 0.038, 0.095);
      this.headGroup.add(glint);
    });

    // Tai & Gạc uốn cong
    const earGeo = this.trackGeo(new THREE.SphereGeometry(0.052, 10, 10));
    const innerEarGeo = this.trackGeo(new THREE.SphereGeometry(0.034, 8, 8));

    [-1, 1].forEach((side) => {
      const earPivot = new THREE.Group();
      earPivot.position.set(side * 0.096, 0.065, -0.015);
      earPivot.rotation.z = -side * 0.68;
      earPivot.rotation.x = -0.18;

      const ear = new THREE.Mesh(earGeo, matFur);
      ear.scale.set(0.48, 1.25, 0.28);
      ear.position.y = 0.042;
      earPivot.add(ear);

      const innerEar = new THREE.Mesh(innerEarGeo, matFurLight);
      innerEar.scale.set(0.42, 1.05, 0.2);
      innerEar.position.set(0, 0.04, 0.012);
      earPivot.add(innerEar);
      this.headGroup.add(earPivot);

      const addAntlerCurve = (pts: THREE.Vector3[], radius: number) => {
        const curve = new THREE.CatmullRomCurve3(pts);
        const tubeGeo = this.trackGeo(new THREE.TubeGeometry(curve, 12, radius, 6, false));
        this.headGroup.add(new THREE.Mesh(tubeGeo, matAntler));
      };

      addAntlerCurve(
        [
          new THREE.Vector3(side * 0.042, 0.08, 0.0),
          new THREE.Vector3(side * 0.078, 0.185, -0.025),
          new THREE.Vector3(side * 0.13, 0.29, -0.055),
          new THREE.Vector3(side * 0.15, 0.39, -0.015),
        ],
        0.014
      );
      addAntlerCurve(
        [
          new THREE.Vector3(side * 0.06, 0.14, -0.01),
          new THREE.Vector3(side * 0.072, 0.18, 0.052),
          new THREE.Vector3(side * 0.062, 0.225, 0.092),
        ],
        0.01
      );
      addAntlerCurve(
        [
          new THREE.Vector3(side * 0.104, 0.238, -0.042),
          new THREE.Vector3(side * 0.12, 0.298, 0.018),
          new THREE.Vector3(side * 0.11, 0.348, 0.062),
        ],
        0.0095
      );
      addAntlerCurve(
        [
          new THREE.Vector3(side * 0.13, 0.29, -0.055),
          new THREE.Vector3(side * 0.175, 0.345, -0.085),
        ],
        0.009
      );
    });

    this.reindeerGroup.add(this.headGroup);
    this.ensembleGroup.add(this.reindeerGroup);

    // =========================================================================
    // 2. XE TRƯỢT TUYẾT ĐỎ VIỀN VÀNG PHÍA SAU (tâm đặt tại z = -0.34)
    // =========================================================================
    this.sleighGroup.position.set(0, 0, -0.34);

    // Thành xe cong chữ S bằng Shape + ExtrudeGeometry (trục X của Shape sẽ xoay thành +Z)
    const sideShape = new THREE.Shape();
    sideShape.moveTo(-0.34, 0.16);
    sideShape.quadraticCurveTo(0.0, 0.14, 0.34, 0.18);
    sideShape.quadraticCurveTo(0.4, 0.3, 0.35, 0.42);
    sideShape.quadraticCurveTo(0.24, 0.34, 0.08, 0.34);
    sideShape.quadraticCurveTo(-0.14, 0.34, -0.38, 0.56);
    sideShape.quadraticCurveTo(-0.44, 0.4, -0.34, 0.16);

    const sideWallGeo = this.trackGeo(
      new THREE.ExtrudeGeometry(sideShape, {
        depth: 0.032,
        bevelEnabled: true,
        bevelSize: 0.008,
        bevelThickness: 0.008,
        bevelSegments: 2,
      })
    );

    [-0.16, 0.19].forEach((xPos) => {
      const wall = new THREE.Mesh(sideWallGeo, matSleighRed);
      wall.rotation.y = -Math.PI / 2;
      wall.position.x = xPos;
      this.sleighGroup.add(wall);
    });

    // Sàn xe, tấm chắn mũi trước & lưng tựa sau
    const floorGeo = this.trackGeo(new THREE.BoxGeometry(0.36, 0.045, 0.66));
    const floorMesh = new THREE.Mesh(floorGeo, matSleighRed);
    floorMesh.position.set(0, 0.18, 0);
    this.sleighGroup.add(floorMesh);

    const frontPanelGeo = this.trackGeo(new THREE.BoxGeometry(0.36, 0.24, 0.045));
    const frontPanel = new THREE.Mesh(frontPanelGeo, matSleighRed);
    frontPanel.position.set(0, 0.29, 0.33);
    frontPanel.rotation.x = 0.22;
    this.sleighGroup.add(frontPanel);

    const backPanelGeo = this.trackGeo(new THREE.BoxGeometry(0.36, 0.34, 0.045));
    const backPanel = new THREE.Mesh(backPanelGeo, matSleighRed);
    backPanel.position.set(0, 0.35, -0.34);
    backPanel.rotation.x = -0.3;
    this.sleighGroup.add(backPanel);

    // Viền vàng trên mép 2 thành xe & càng trượt vàng uốn cong phía dưới
    const strutGeo = this.trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 6));
    [-0.175, 0.175].forEach((xSide) => {
      const rimCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(xSide, 0.56, -0.38),
        new THREE.Vector3(xSide, 0.39, -0.18),
        new THREE.Vector3(xSide, 0.34, 0.08),
        new THREE.Vector3(xSide, 0.42, 0.35),
      ]);
      const rimGeo = this.trackGeo(new THREE.TubeGeometry(rimCurve, 20, 0.016, 6, false));
      this.sleighGroup.add(new THREE.Mesh(rimGeo, matGold));

      // Càng trượt tuyết vàng uốn xoắn ở mũi trước
      const runnerCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(xSide, 0.05, -0.44),
        new THREE.Vector3(xSide, 0.04, 0.0),
        new THREE.Vector3(xSide, 0.06, 0.34),
        new THREE.Vector3(xSide, 0.16, 0.48),
        new THREE.Vector3(xSide, 0.25, 0.43),
        new THREE.Vector3(xSide, 0.21, 0.37),
      ]);
      const runnerGeo = this.trackGeo(new THREE.TubeGeometry(runnerCurve, 24, 0.016, 6, false));
      this.sleighGroup.add(new THREE.Mesh(runnerGeo, matGold));

      [-0.2, 0.18].forEach((zStrut) => {
        const strut = new THREE.Mesh(strutGeo, matGold);
        strut.position.set(xSide, 0.12, zStrut);
        this.sleighGroup.add(strut);
      });
    });

    // Thanh ngang mũi xe nối càng
    const frontBarGeo = this.trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 6));
    const frontBar = new THREE.Mesh(frontBarGeo, matGold);
    frontBar.rotation.z = Math.PI / 2;
    frontBar.position.set(0, 0.16, 0.45);
    this.sleighGroup.add(frontBar);

    // =========================================================================
    // 3. ÔNG GIÀ NOEL NGỒI LÁI XE (giống ảnh images.jpg)
    // =========================================================================
    this.santaTorso.position.set(0, 0.3, 0.04);

    // Thân áo đỏ tròn ấm áp
    const coatGeo = this.trackGeo(new THREE.SphereGeometry(0.155, 14, 14));
    const coatMesh = new THREE.Mesh(coatGeo, matRedSuit);
    coatMesh.scale.set(1.02, 1.1, 0.94);
    coatMesh.position.set(0, 0.12, 0);
    this.santaTorso.add(coatMesh);

    // Viền trắng gấu áo, thắt lưng đen & khóa vàng
    const coatHemGeo = this.trackGeo(new THREE.TorusGeometry(0.145, 0.026, 8, 16));
    const coatHem = new THREE.Mesh(coatHemGeo, matWhiteTrim);
    coatHem.rotation.x = Math.PI / 2;
    coatHem.position.set(0, 0.01, 0);
    this.santaTorso.add(coatHem);

    const beltGeo = this.trackGeo(new THREE.CylinderGeometry(0.154, 0.154, 0.042, 14));
    const beltMesh = new THREE.Mesh(beltGeo, matHoof);
    beltMesh.position.set(0, 0.1, 0);
    this.santaTorso.add(beltMesh);

    const buckleGeo = this.trackGeo(new THREE.BoxGeometry(0.06, 0.052, 0.028));
    const buckleMesh = new THREE.Mesh(buckleGeo, matGold);
    buckleMesh.position.set(0, 0.1, 0.145);
    this.santaTorso.add(buckleMesh);

    // Cổ áo lông trắng
    const santaCollarGeo = this.trackGeo(new THREE.TorusGeometry(0.105, 0.028, 8, 16));
    const santaCollar = new THREE.Mesh(santaCollarGeo, matWhiteTrim);
    santaCollar.rotation.x = Math.PI / 2;
    santaCollar.position.set(0, 0.26, 0);
    this.santaTorso.add(santaCollar);

    // Đầu, râu trắng xù & mũ Noel
    const santaHeadGeo = this.trackGeo(new THREE.SphereGeometry(0.1, 12, 12));
    const santaHead = new THREE.Mesh(santaHeadGeo, matSkin);
    santaHead.position.set(0, 0.35, 0.01);
    this.santaTorso.add(santaHead);

    const beardGeo = this.trackGeo(new THREE.SphereGeometry(0.095, 10, 10));
    const beard = new THREE.Mesh(beardGeo, matWhiteTrim);
    beard.scale.set(1.0, 1.15, 0.72);
    beard.position.set(0, 0.275, 0.075);
    this.santaTorso.add(beard);

    const hatBrimGeo = this.trackGeo(new THREE.TorusGeometry(0.096, 0.026, 8, 16));
    const hatBrim = new THREE.Mesh(hatBrimGeo, matWhiteTrim);
    hatBrim.rotation.x = Math.PI / 2 - 0.15;
    hatBrim.position.set(0, 0.415, 0);
    this.santaTorso.add(hatBrim);

    const hatConeGeo = this.trackGeo(new THREE.ConeGeometry(0.094, 0.22, 12));
    const hatCone = new THREE.Mesh(hatConeGeo, matRedSuit);
    hatCone.position.set(0, 0.515, -0.042);
    hatCone.rotation.x = -0.38;
    this.santaTorso.add(hatCone);

    const pomGeo = this.trackGeo(new THREE.SphereGeometry(0.034, 8, 8));
    const pom = new THREE.Mesh(pomGeo, matWhiteTrim);
    pom.position.set(0, 0.6, -0.1);
    this.santaTorso.add(pom);

    // Tay áo đỏ, viền trắng & găng tay đen cầm dây cương (giống ảnh images.jpg)
    const armGeo = this.trackGeo(new THREE.CapsuleGeometry(0.04, 0.15, 6, 8));
    const cuffGeo = this.trackGeo(new THREE.SphereGeometry(0.044, 8, 8));
    const gloveGeo = this.trackGeo(new THREE.SphereGeometry(0.043, 8, 8));

    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(armGeo, matRedSuit);
      arm.position.set(side * 0.145, 0.19, 0.09);
      arm.rotation.x = Math.PI / 2 - 0.25;
      arm.rotation.z = side * 0.24;
      this.santaTorso.add(arm);

      const cuff = new THREE.Mesh(cuffGeo, matWhiteTrim);
      cuff.position.set(side * 0.12, 0.17, 0.18);
      this.santaTorso.add(cuff);

      const glove = new THREE.Mesh(gloveGeo, matHoof);
      glove.position.set(side * 0.105, 0.165, 0.22);
      this.santaTorso.add(glove);
    });

    this.sleighGroup.add(this.santaTorso);

    // =========================================================================
    // 4. ĐỒ TRANG TRÍ TRÊN THÙNG XE SAU LƯNG ÔNG GIÀ NOEL (Quà, Người tuyết, Kẹo gậy)
    // =========================================================================
    const matBlueGift = this.trackMat(
      new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.44, metalness: 0.16 })
    );
    const matPinkGift = this.trackMat(
      new THREE.MeshStandardMaterial({ color: '#ec4899', roughness: 0.44, metalness: 0.14 })
    );

    const addGiftInSleigh = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      boxMat: THREE.Material,
      ribMat: THREE.Material,
      rotY = 0
    ) => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(w, h, d)), boxMat));
      g.add(new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(w + 0.012, h + 0.01, 0.026)), ribMat));
      g.add(new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.026, h + 0.01, d + 0.012)), ribMat));
      const bow = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.022, 6, 6)), ribMat);
      bow.position.y = h * 0.5 + 0.01;
      g.add(bow);
      g.position.set(x, y, z);
      g.rotation.y = rotY;
      this.sleighGroup.add(g);
    };

    // Chất đầy nhiều hộp quà đủ màu phía sau xe ông già Noel
    addGiftInSleigh(0.06, 0.28, -0.21, 0.16, 0.15, 0.15, matYellowGift, matGreenGift, 0.25);
    addGiftInSleigh(-0.08, 0.28, -0.24, 0.15, 0.14, 0.14, matBlueGift, matGold, -0.2);
    addGiftInSleigh(-0.07, 0.41, -0.23, 0.13, 0.13, 0.13, matRedSuit, matGold, -0.35);
    addGiftInSleigh(0.07, 0.42, -0.22, 0.13, 0.13, 0.13, matGreenGift, matGold, 0.45);
    addGiftInSleigh(0.0, 0.31, -0.13, 0.12, 0.11, 0.12, matPinkGift, matWhiteTrim, 0.15);
    addGiftInSleigh(0.09, 0.27, -0.09, 0.12, 0.12, 0.12, matRedSuit, matWhiteTrim, -0.4);
    addGiftInSleigh(-0.01, 0.53, -0.24, 0.11, 0.11, 0.11, matYellowGift, matRedSuit, 0.55);
    addGiftInSleigh(0.08, 0.52, -0.17, 0.1, 0.1, 0.1, matBlueGift, matWhiteTrim, -0.25);

    // Người tuyết nhỏ đội mũ đen, khăn đỏ ở cạnh bên xe
    const snowman = new THREE.Group();
    snowman.position.set(-0.09, 0.32, -0.14);
    const smBody = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.068, 10, 10)), matWhiteTrim);
    const smHead = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.052, 10, 10)), matWhiteTrim);
    smHead.position.y = 0.098;
    const smScarf = new THREE.Mesh(this.trackGeo(new THREE.TorusGeometry(0.045, 0.014, 6, 12)), matRedSuit);
    smScarf.rotation.x = Math.PI / 2;
    smScarf.position.y = 0.055;
    const smHatBrim = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.012, 10)), matHoof);
    smHatBrim.position.y = 0.145;
    const smHatTop = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.036, 0.038, 0.05, 10)), matHoof);
    smHatTop.position.y = 0.172;
    const smNose = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.011, 0.04, 6)), matOrangeCarrot);
    smNose.rotation.x = Math.PI / 2;
    smNose.position.set(0, 0.1, 0.06);
    snowman.add(smBody, smHead, smScarf, smHatBrim, smHatTop, smNose);
    this.sleighGroup.add(snowman);

    // Hai chiếc kẹo gậy Giáng Sinh nhô lên phía sau
    [-0.03, 0.05].forEach((cx, idx) => {
      const caneCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cx, 0.38, -0.25),
        new THREE.Vector3(cx, 0.64, -0.26),
        new THREE.Vector3(cx + (idx === 0 ? -0.04 : 0.04), 0.7, -0.26),
        new THREE.Vector3(cx + (idx === 0 ? -0.075 : 0.075), 0.65, -0.26),
      ]);
      const caneGeo = this.trackGeo(new THREE.TubeGeometry(caneCurve, 16, 0.016, 6, false));
      const caneMesh = new THREE.Mesh(caneGeo, idx === 0 ? matRedSuit : matWhiteTrim);
      this.sleighGroup.add(caneMesh);
    });

    this.ensembleGroup.add(this.sleighGroup);

    // =========================================================================
    // 5. DÂY CƯƠNG NỐI TỪ TAY ÔNG GIÀ NOEL & MŨI XE ĐẾN TUẦN LỘC
    // =========================================================================
    [-1, 1].forEach((side) => {
      // Dây cương trên từ tay ông già Noel (z = -0.08) tới vòng cổ tuần lộc (z = +0.78)
      const reinCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.1, 0.46, -0.08),
        new THREE.Vector3(side * 0.15, 0.38, 0.34),
        new THREE.Vector3(side * 0.1, 0.62, 0.78),
      ]);
      const reinGeo = this.trackGeo(new THREE.TubeGeometry(reinCurve, 16, 0.008, 5, false));
      this.ensembleGroup.add(new THREE.Mesh(reinGeo, matLeather));

      // Dây kéo dưới từ đầu xe tới đai lưng tuần lộc
      const traceCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.17, 0.24, 0.04),
        new THREE.Vector3(side * 0.16, 0.35, 0.32),
        new THREE.Vector3(side * 0.13, 0.48, 0.6),
      ]);
      const traceGeo = this.trackGeo(new THREE.TubeGeometry(traceCurve, 14, 0.009, 5, false));
      this.ensembleGroup.add(new THREE.Mesh(traceGeo, matLeather));
    });

    this.bakeStaticGroup(this.headGroup);
    this.bakeStaticGroup(
      this.reindeerGroup,
      new Set<THREE.Object3D>([
        this.headGroup,
        this.frontLeftLeg.hip,
        this.frontRightLeg.hip,
        this.backLeftLeg.hip,
        this.backRightLeg.hip,
      ])
    );
    this.bakeStaticGroup(this.santaTorso);
    this.bakeStaticGroup(this.sleighGroup, new Set<THREE.Object3D>([this.santaTorso]));

    this.ensembleGroup.scale.setScalar(0.86);
    this.riderPivot.add(this.ensembleGroup);
    this.bakeStaticGroup(
      this.ensembleGroup,
      new Set<THREE.Object3D>([this.reindeerGroup, this.sleighGroup])
    );
  }

  private buildHelloKitty(): void {
    const matKittyWhite = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#e2e8f0',
        emissiveIntensity: 0.16,
        roughness: 0.55,
      })
    );
    const matPinkDress = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f43f5e',
        emissive: '#be123c',
        emissiveIntensity: 0.12,
        roughness: 0.5,
      })
    );
    const matBowRed = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#e11d48',
        emissive: '#9f1239',
        emissiveIntensity: 0.18,
        roughness: 0.4,
      })
    );
    const matBlack = this.trackMat(
      new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.35 })
    );
    const matYellowNose = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#fbbf24',
        emissive: '#d97706',
        emissiveIntensity: 0.25,
        roughness: 0.35,
      })
    );

    const dressGeo = this.trackGeo(new THREE.CylinderGeometry(0.11, 0.165, 0.24, 14));
    const dress = new THREE.Mesh(dressGeo, matPinkDress);
    dress.position.set(0, 0.26, 0);
    this.kittyGroup.add(dress);

    const hemGeo = this.trackGeo(new THREE.TorusGeometry(0.162, 0.022, 8, 18));
    const hem = new THREE.Mesh(hemGeo, matKittyWhite);
    hem.rotation.x = Math.PI / 2;
    hem.position.set(0, 0.145, 0);
    this.kittyGroup.add(hem);

    const collarGeo = this.trackGeo(new THREE.TorusGeometry(0.105, 0.02, 8, 16));
    const collar = new THREE.Mesh(collarGeo, matKittyWhite);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.375, 0);
    this.kittyGroup.add(collar);

    const tailGeo = this.trackGeo(new THREE.SphereGeometry(0.042, 8, 8));
    const tail = new THREE.Mesh(tailGeo, matKittyWhite);
    tail.position.set(0, 0.19, -0.16);
    this.kittyGroup.add(tail);

    const legGeo = this.trackGeo(new THREE.CapsuleGeometry(0.042, 0.075, 6, 8));
    const shoeGeo = this.trackGeo(new THREE.SphereGeometry(0.048, 8, 8));

    const setupLeg = (pivot: THREE.Group, x: number) => {
      pivot.position.set(x, 0.16, 0);
      const legMesh = new THREE.Mesh(legGeo, matKittyWhite);
      legMesh.position.y = -0.055;
      pivot.add(legMesh);

      const shoeMesh = new THREE.Mesh(shoeGeo, matPinkDress);
      shoeMesh.scale.set(0.95, 0.75, 1.25);
      shoeMesh.position.set(0, -0.12, 0.015);
      pivot.add(shoeMesh);
      this.kittyGroup.add(pivot);
    };
    setupLeg(this.kittyLeftLeg, 0.068);
    setupLeg(this.kittyRightLeg, -0.068);

    const armGeo = this.trackGeo(new THREE.CapsuleGeometry(0.036, 0.1, 6, 8));
    const setupArm = (pivot: THREE.Group, side: number) => {
      pivot.position.set(side * 0.135, 0.34, 0);
      const armMesh = new THREE.Mesh(armGeo, matKittyWhite);
      armMesh.position.set(side * 0.025, -0.075, 0);
      armMesh.rotation.z = side * 0.32;
      pivot.add(armMesh);
      this.kittyGroup.add(pivot);
    };
    setupArm(this.kittyLeftArm, 1);
    setupArm(this.kittyRightArm, -1);

    this.kittyHead.position.set(0, 0.52, 0);

    const headGeo = this.trackGeo(new THREE.SphereGeometry(0.185, 16, 14));
    const headMesh = new THREE.Mesh(headGeo, matKittyWhite);
    headMesh.scale.set(1.22, 0.96, 0.95);
    this.kittyHead.add(headMesh);

    const earGeo = this.trackGeo(new THREE.ConeGeometry(0.065, 0.125, 10));
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(earGeo, matKittyWhite);
      ear.position.set(side * 0.145, 0.165, 0);
      ear.rotation.z = -side * 0.42;
      this.kittyHead.add(ear);
    });

    const bowGroup = new THREE.Group();
    bowGroup.position.set(0.145, 0.165, 0.065);
    bowGroup.rotation.z = -0.35;
    bowGroup.rotation.y = 0.25;

    const bowLoopGeo = this.trackGeo(new THREE.SphereGeometry(0.045, 10, 10));
    [-1, 1].forEach((side) => {
      const loop = new THREE.Mesh(bowLoopGeo, matBowRed);
      loop.scale.set(1.15, 0.88, 0.65);
      loop.position.x = side * 0.042;
      bowGroup.add(loop);
    });
    const bowKnotGeo = this.trackGeo(new THREE.SphereGeometry(0.028, 8, 8));
    bowGroup.add(new THREE.Mesh(bowKnotGeo, matBowRed));
    this.kittyHead.add(bowGroup);

    const eyeGeo = this.trackGeo(new THREE.SphereGeometry(0.021, 8, 8));
    [-0.082, 0.082].forEach((ex) => {
      const eye = new THREE.Mesh(eyeGeo, matBlack);
      eye.scale.set(0.85, 1.32, 0.7);
      eye.position.set(ex, -0.015, 0.165);
      this.kittyHead.add(eye);
    });

    const noseGeo = this.trackGeo(new THREE.SphereGeometry(0.02, 8, 8));
    const nose = new THREE.Mesh(noseGeo, matYellowNose);
    nose.scale.set(1.35, 0.9, 0.75);
    nose.position.set(0, -0.048, 0.174);
    this.kittyHead.add(nose);

    const whiskerGeo = this.trackGeo(new THREE.CylinderGeometry(0.004, 0.004, 0.095, 5));
    [-1, 1].forEach((side) => {
      [-0.22, 0.0, 0.22].forEach((tilt, idx) => {
        const w = new THREE.Mesh(whiskerGeo, matBlack);
        w.position.set(side * 0.175, -0.02 - idx * 0.026, 0.115);
        w.rotation.z = Math.PI / 2 + side * tilt;
        w.rotation.y = -side * 0.35;
        this.kittyHead.add(w);
      });
    });

    this.kittyGroup.add(this.kittyHead);
    this.bakeStaticGroup(this.kittyHead);
    this.bakeStaticGroup(
      this.kittyGroup,
      new Set<THREE.Object3D>([
        this.kittyHead,
        this.kittyLeftArm,
        this.kittyRightArm,
        this.kittyLeftLeg,
        this.kittyRightLeg,
      ])
    );
    this.kittyGroup.scale.setScalar(0.9);
    this.kittyPivot.add(this.kittyGroup);
  }

  public setVisible(visible: boolean): void {
    gsap.killTweensOf(this.riderPivot.scale);
    gsap.killTweensOf(this.kittyPivot.scale);

    if (visible) {
      this.group.visible = true;
    }

    const target = visible ? 1 : 0.001;
    gsap.to(this.riderPivot.scale, {
      x: target,
      y: target,
      z: target,
      duration: visible ? 0.9 : 0.45,
      ease: visible ? 'back.out(1.4)' : 'power2.in',
      onComplete: () => {
        if (!visible) {
          this.group.visible = false;
        }
      },
    });
    gsap.to(this.kittyPivot.scale, {
      x: target,
      y: target,
      z: target,
      duration: visible ? 0.9 : 0.45,
      delay: visible ? 0.12 : 0,
      ease: visible ? 'back.out(1.4)' : 'power2.in',
    });
  }

  public update(elapsedTime: number): void {
    if (!this.group.visible) return;
    const angle = elapsedTime * this.orbitSpeed;
    const stridePhase = elapsedTime * 7.6;
    const reindeerBounce = Math.abs(Math.sin(stridePhase)) * 0.032;

    // Đặt tổ hợp tuần lộc + xe trượt tuyết chạy quanh gốc cây, hướng mặt theo tiếp tuyến (+Z)
    this.riderPivot.position.set(
      Math.cos(angle) * this.pathRadius,
      this.pathBaseY,
      Math.sin(angle) * this.pathRadius
    );
    this.riderPivot.rotation.y = -angle;

    // Tuần lộc nhún theo nhịp chạy, xe trượt tuyết lướt êm phía sau
    this.reindeerGroup.position.y = reindeerBounce;
    this.sleighGroup.position.y = Math.sin(stridePhase) * 0.01;
    this.headGroup.rotation.x = Math.sin(stridePhase * 2.0) * 0.03;
    this.santaTorso.rotation.x = -Math.cos(stridePhase * 2.0) * 0.02;

    // Hello Kitty chạy nối đuôi phía sau xe trượt tuyết
    const kittyAngle = angle - 0.88;
    const kittyWalkPhase = elapsedTime * 7.4;
    const kittyBounce = Math.abs(Math.sin(kittyWalkPhase)) * 0.036;
    this.kittyPivot.position.set(
      Math.cos(kittyAngle) * this.pathRadius,
      this.pathBaseY + 0.01 + kittyBounce,
      Math.sin(kittyAngle) * this.pathRadius
    );
    this.kittyPivot.rotation.y = -kittyAngle;

    this.kittyLeftLeg.rotation.x = Math.sin(kittyWalkPhase) * 0.52;
    this.kittyRightLeg.rotation.x = Math.sin(kittyWalkPhase + Math.PI) * 0.52;
    this.kittyLeftArm.rotation.x = Math.sin(kittyWalkPhase + Math.PI) * 0.42;
    this.kittyRightArm.rotation.x = Math.sin(kittyWalkPhase) * 0.42;
    this.kittyHead.rotation.z = Math.sin(kittyWalkPhase * 0.5) * 0.07;

    // Dáng chạy chéo đồng bộ (biên độ vừa phải để chân trước và chân sau không chạm vào nhau)
    const flPhase = stridePhase;
    const frPhase = stridePhase + Math.PI;
    const blPhase = stridePhase + Math.PI;
    const brPhase = stridePhase;

    this.frontLeftLeg.hip.rotation.x = Math.sin(flPhase) * 0.38;
    this.frontLeftLeg.knee.rotation.x = Math.max(0, -Math.sin(flPhase)) * 0.54;

    this.frontRightLeg.hip.rotation.x = Math.sin(frPhase) * 0.38;
    this.frontRightLeg.knee.rotation.x = Math.max(0, -Math.sin(frPhase)) * 0.54;

    this.backLeftLeg.hip.rotation.x = Math.sin(blPhase) * 0.36;
    this.backLeftLeg.knee.rotation.x = -Math.max(0, -Math.sin(blPhase)) * 0.34;

    this.backRightLeg.hip.rotation.x = Math.sin(brPhase) * 0.36;
    this.backRightLeg.knee.rotation.x = -Math.max(0, -Math.sin(brPhase)) * 0.34;
  }

  public dispose(): void {
    this.disposableGeometries.forEach((g) => g.dispose());
    this.disposableMaterials.forEach((m) => m.dispose());
  }
}

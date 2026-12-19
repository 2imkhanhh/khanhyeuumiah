import * as THREE from 'three';

export type MorphShapeMode = 'tree' | 'heart';

export interface ParticleMorphBuffers {
  count: number;
  treePos: Float32Array;
  heartPos: Float32Array;
  treeColor: Float32Array;
  heartColor: Float32Array;
  scales: Float32Array;
  phases: Float32Array;
  randoms: Float32Array;
}

export const TREE_HEIGHT = 5.0;
export const TREE_BASE_Y = -2.0;
export const TREE_MAX_RADIUS = 2.18;

function createRng(seed = 20261225): () => number {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function generateMorphBuffers(count = 45000): ParticleMorphBuffers {
  const rand = createRng(25122026);

  const treePos = new Float32Array(count * 3);
  const heartPos = new Float32Array(count * 3);

  const treeColor = new Float32Array(count * 3);
  const heartColor = new Float32Array(count * 3);

  const scales = new Float32Array(count);
  const phases = new Float32Array(count);
  const randoms = new Float32Array(count);

  const cEmerald = new THREE.Color('#10b981');
  const cDeepPine = new THREE.Color('#065f46');
  const cWarmGold = new THREE.Color('#fbbf24');
  const cChampagne = new THREE.Color('#fef3c7');
  const cCoralRed = new THREE.Color('#fb7185');
  const cRuby = new THREE.Color('#e11d48');
  const cIceBlue = new THREE.Color('#7dd3fc');
  const tmpColor = new THREE.Color();

  const getTreeRadius = (h: number, waveAmp = 0.08): number => {
    const tierWave = 1.0 + waveAmp * Math.sin(h * Math.PI * 10.0);
    const skirtFlare = 1.0 + 0.06 * Math.pow(1.0 - h, 2.2);
    return TREE_MAX_RADIUS * Math.pow(1.0 - h, 0.95) * skirtFlare * tierWave;
  };

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const r = rand();
    scales[i] = 0.42 + rand() * 0.88;
    phases[i] = rand() * Math.PI * 2;
    randoms[i] = rand();

    // =========================================================================
    // 1. CÂY THÔNG GIÁNG SINH HẠT ÁNH SAO NHỎ GỌN (Tree)
    // =========================================================================
    if (r < 0.67) {
      // Đẩy nhiều hạt hơn xuống phần đáy tán cây (h gần 0)
      const h = Math.pow(rand(), 1.82);
      const y = TREE_BASE_Y + h * TREE_HEIGHT;
      const maxR = getTreeRadius(h, 0.1);
      const radialShell = 0.55 + 0.45 * Math.pow(rand(), 0.28);
      const radius = maxR * radialShell;
      const angle = rand() * Math.PI * 2 + h * 4.0;

      treePos[i3] = Math.cos(angle) * radius;
      treePos[i3 + 1] = y + (rand() - 0.5) * 0.05;
      treePos[i3 + 2] = Math.sin(angle) * radius;

      tmpColor.copy(cDeepPine).lerp(cEmerald, 0.25 + radialShell * 0.75);
      if (rand() < 0.12) {
        tmpColor.lerp(cChampagne, 0.75);
      }
      treeColor[i3] = tmpColor.r;
      treeColor[i3 + 1] = tmpColor.g;
      treeColor[i3 + 2] = tmpColor.b;
    } else if (r < 0.81) {
      const t = Math.pow(rand(), 1.38);
      const y = TREE_BASE_Y + 0.1 + t * (TREE_HEIGHT - 0.26);
      const turns = 6.5;
      const angle = t * Math.PI * 2 * turns + (rand() - 0.5) * 0.14;
      const radius = getTreeRadius(t, 0.08) + 0.085 + (rand() - 0.5) * 0.06;

      treePos[i3] = Math.cos(angle) * radius;
      treePos[i3 + 1] = y + (rand() - 0.5) * 0.06;
      treePos[i3 + 2] = Math.sin(angle) * radius;

      tmpColor.copy(cWarmGold).lerp(cChampagne, rand() * 0.55);
      treeColor[i3] = tmpColor.r;
      treeColor[i3 + 1] = tmpColor.g;
      treeColor[i3 + 2] = tmpColor.b;
      scales[i] *= 1.25;
    } else if (r < 0.87) {
      const h = Math.pow(rand(), 1.42) * 0.92;
      const y = TREE_BASE_Y + h * TREE_HEIGHT;
      const radius = getTreeRadius(h, 0.0) * 0.98 + 0.05;
      const angle = rand() * Math.PI * 2;
      treePos[i3] = Math.cos(angle) * radius;
      treePos[i3 + 1] = y;
      treePos[i3 + 2] = Math.sin(angle) * radius;

      const pick = rand();
      tmpColor.copy(pick < 0.45 ? cCoralRed : pick < 0.8 ? cWarmGold : cIceBlue);
      treeColor[i3] = tmpColor.r;
      treeColor[i3 + 1] = tmpColor.g;
      treeColor[i3 + 2] = tmpColor.b;
      scales[i] *= 1.4;
    } else {
      // Tăng dày phần tán đáy, gốc cây và vòng bụi sao dưới chân đế (13% hạt)
      const t = rand();
      const angle = rand() * Math.PI * 2;
      const pickZone = rand();
      if (pickZone < 0.45) {
        // Viền tán đáy dưới cùng dày rậm
        const hLow = Math.pow(rand(), 1.6) * 0.18;
        const maxR = getTreeRadius(hLow, 0.08);
        const radius = maxR * (0.45 + 0.55 * Math.sqrt(rand()));
        treePos[i3] = Math.cos(angle) * radius;
        treePos[i3 + 1] = TREE_BASE_Y + hLow * TREE_HEIGHT + (rand() - 0.5) * 0.08;
        treePos[i3 + 2] = Math.sin(angle) * radius;
        tmpColor.copy(cDeepPine).lerp(cEmerald, 0.35 + rand() * 0.55);
      } else if (pickZone < 0.72) {
        // Gốc thân trung tâm dày dặn
        const trunkR = 0.14 + Math.sqrt(rand()) * 0.65;
        treePos[i3] = Math.cos(angle) * trunkR;
        treePos[i3 + 1] = TREE_BASE_Y - 0.2 + rand() * 0.45;
        treePos[i3 + 2] = Math.sin(angle) * trunkR;
        tmpColor.copy(cDeepPine).lerp(cWarmGold, rand() * 0.65);
      } else {
        const radius = 0.35 + Math.pow(t, 0.72) * 1.92;
        treePos[i3] = Math.cos(angle) * radius;
        treePos[i3 + 1] = TREE_BASE_Y - 0.12 + (rand() - 0.5) * 0.18;
        treePos[i3 + 2] = Math.sin(angle) * radius;
        tmpColor.copy(cWarmGold).lerp(cIceBlue, t * 0.5);
      }
      treeColor[i3] = tmpColor.r;
      treeColor[i3 + 1] = tmpColor.g;
      treeColor[i3 + 2] = tmpColor.b;
    }

    // =========================================================================
    // 2. TRÁI TIM 3D (Heart)
    // =========================================================================
    {
      const t = rand() * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      const shell = 0.58 + 0.42 * Math.pow(rand(), 0.35);
      const depth = (rand() - 0.5) * 2.0 * Math.sqrt(Math.max(0.05, 1.0 - (shell - 0.5) * 0.7));

      const scaleFactor = 0.145;
      heartPos[i3] = hx * scaleFactor * shell;
      heartPos[i3 + 1] = hy * scaleFactor * shell + 0.65;
      heartPos[i3 + 2] = depth * (1.15 - Math.abs(hy) / 28);

      tmpColor.copy(cRuby).lerp(cCoralRed, rand() * 0.75);
      if (shell > 0.92 && rand() < 0.3) {
        tmpColor.lerp(cWarmGold, 0.7);
      }
      heartColor[i3] = tmpColor.r;
      heartColor[i3 + 1] = tmpColor.g;
      heartColor[i3 + 2] = tmpColor.b;
    }
  }

  return {
    count,
    treePos,
    heartPos,
    treeColor,
    heartColor,
    scales,
    phases,
    randoms,
  };
}

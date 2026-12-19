uniform float uTime;
uniform float uPixelRatio;
uniform float uWeightTree;
uniform float uWeightHeart;
uniform float uSwirl;
uniform float uAssemble;

attribute vec3 aHeartPos;
attribute vec3 aTreeColor;
attribute vec3 aHeartColor;
attribute float aScale;
attribute float aPhase;
attribute float aRandom;

varying vec3 vColor;
varying float vAlpha;
varying float vTwinkle;

vec3 rotateY(vec3 p, float angle) {
  float s = sin(angle);
  float c = cos(angle);
  return vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c);
}

void main() {
  // Blend target positions only when transitioning
  vec3 targetPos = uWeightHeart < 0.001
    ? position
    : (uWeightTree < 0.001 ? aHeartPos : position * uWeightTree + aHeartPos * uWeightHeart);

  vec3 targetColor = uWeightHeart < 0.001
    ? aTreeColor
    : (uWeightTree < 0.001 ? aHeartColor : aTreeColor * uWeightTree + aHeartColor * uWeightHeart);

  vec3 pos = targetPos;

  // Intro assembly from floating stardust sphere (skipped once assembled)
  if (uAssemble < 0.999) {
    vec3 introScatter = vec3(
      sin(aPhase * 3.1 + aRandom * 6.28) * 10.0,
      cos(aPhase * 2.3 + aRandom * 4.1) * 7.0 + 2.0,
      cos(aPhase * 4.7 + aRandom * 6.28) * 10.0
    );
    pos = mix(introScatter, targetPos, uAssemble);
  }

  // Subtle organic breathing & heartbeat when in heart mode
  if (uWeightHeart > 0.001) {
    float heartbeat = 1.0 + uWeightHeart * 0.055 * (sin(uTime * 3.2) * 0.6 + sin(uTime * 6.4) * 0.4);
    pos *= heartbeat;
  }

  // Helical swirl during shape transitions
  if (uSwirl > 0.001) {
    float swirlAngle = uSwirl * (1.8 + aRandom * 2.4) * (1.0 - smoothstep(0.0, 6.0, length(pos.xz)));
    pos = rotateY(pos, swirlAngle);
    pos.xz += normalize(pos.xz + vec2(0.0001)) * uSwirl * (0.6 + aRandom * 1.1);
    pos.y += sin(aPhase + uTime * 3.0) * uSwirl * 0.55;
  }

  // Gentle floating shimmer
  pos.x += sin(uTime * 0.9 + aPhase) * 0.03 * (0.4 + aRandom);
  pos.y += cos(uTime * 1.1 + aPhase * 1.3) * 0.03 * (0.4 + aRandom);
  pos.z += sin(uTime * 0.8 + aPhase * 0.7) * 0.03 * (0.4 + aRandom);

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  float twinkle = 0.62 + 0.38 * sin(uTime * (1.8 + aRandom * 2.8) + aPhase * 6.2831);
  vTwinkle = twinkle;
  vColor = targetColor * (0.48 + 0.22 * twinkle);

  // Fade out slightly when scattered before unlock
  vAlpha = mix(0.35, 1.0, uAssemble);

  float baseSize = (16.5 + aScale * 23.0) * uPixelRatio;
  gl_PointSize = clamp(baseSize * (0.78 + 0.35 * twinkle) / max(-mvPosition.z, 1.2), 1.5, 38.0);
}

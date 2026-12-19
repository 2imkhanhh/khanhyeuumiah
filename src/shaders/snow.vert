uniform float uTime;
uniform float uPixelRatio;

attribute float aScale;
attribute float aPhase;
attribute float aSpeed;

varying float vAlpha;

void main() {
  vec3 pos = position;

  // Continuous falling snow loop in range [-7.5, 9.5]
  float fallRange = 17.0;
  float y = mod(pos.y - uTime * aSpeed + 7.5, fallRange) - 7.5;
  pos.y = y;

  // Gentle wind drift
  pos.x += sin(uTime * 0.5 + aPhase) * 0.65;
  pos.z += cos(uTime * 0.42 + aPhase * 1.4) * 0.65;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  // Fade near top & ground
  float heightFade = smoothstep(-7.5, -4.5, y) * (1.0 - smoothstep(6.5, 9.5, y));
  vAlpha = heightFade * (0.58 + 0.32 * sin(uTime * 1.2 + aPhase));

  gl_PointSize = clamp((22.0 * aScale * uPixelRatio) / max(-mvPosition.z, 1.0), 1.8, 28.0);
}

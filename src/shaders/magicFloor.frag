uniform float uTime;
uniform float uIntensity;

varying vec2 vUv;

void main() {
  vec2 centered = (vUv - 0.5) * 2.0;
  float r = length(centered);
  if (r > 1.0) discard;

  float angle = atan(centered.y, centered.x);

  // Soft golden radial pool + animated concentric rings
  float centerGlow = exp(-r * 3.8) * 0.65;
  float ring1 = smoothstep(0.018, 0.0, abs(r - 0.52 + sin(angle * 6.0 + uTime * 0.6) * 0.006)) * 0.55;
  float ring2 = smoothstep(0.014, 0.0, abs(r - 0.74 + cos(angle * 10.0 - uTime * 0.45) * 0.005)) * 0.4;
  float dashes = step(0.25, sin(angle * 24.0 + uTime * 0.4)) * smoothstep(0.01, 0.0, abs(r - 0.63)) * 0.35;

  float edgeFade = 1.0 - smoothstep(0.55, 1.0, r);
  float alpha = (centerGlow + ring1 + ring2 + dashes) * edgeFade * uIntensity;

  vec3 warmGold = vec3(1.0, 0.78, 0.36);
  vec3 coolMint = vec3(0.28, 0.78, 0.72);
  vec3 color = mix(warmGold, coolMint, smoothstep(0.25, 0.85, r) * 0.45);

  gl_FragColor = vec4(color * (0.9 + centerGlow), clamp(alpha, 0.0, 0.85));
}


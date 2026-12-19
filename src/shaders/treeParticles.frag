uniform sampler2D uSpriteTex;

varying vec3 vColor;
varying float vAlpha;
varying float vTwinkle;

void main() {
  vec4 tex = texture2D(uSpriteTex, gl_PointCoord);
  float intensity = tex.r * 1.25 + tex.g * 0.30 * vTwinkle;
  if (intensity < 0.004) discard;

  vec3 finalColor = mix(vColor, vec3(1.0, 0.97, 0.88), tex.b);
  gl_FragColor = vec4(finalColor * intensity, min(intensity * vAlpha, 1.0));
}

uniform sampler2D uSnowTex;

varying float vAlpha;

void main() {
  float soft = texture2D(uSnowTex, gl_PointCoord).a;
  if (soft < 0.004) discard;

  gl_FragColor = vec4(vec3(0.98, 0.99, 1.0), soft * vAlpha);
}

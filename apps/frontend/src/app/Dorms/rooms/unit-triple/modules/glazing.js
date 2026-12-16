import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

// Rays start on the glass, with +x pointing across the window, +y up, and
// depth measured outwards. Intersect the two faces of an extruded steel
// diagonal. The same calculation masks the directional light shadow map.
const section = /* glsl */`
  uniform vec4 section;
  varying vec2 pane;
  vec3 steel(vec2 ray) {
    vec2 front = pane + ray * section.z;
    vec2 back = front + ray * section.w;
    vec2 n = vec2(sin(section.x), cos(section.x));
    float a = dot(vec2(abs(front.x), front.y), n);
    float b = dot(vec2(abs(back.x), back.y), n);
    float aa = max(0.0002, fwidth(a));
    float face = 1.0 - smoothstep(section.y-aa, section.y+aa, abs(a));
    float side = 1.0 - smoothstep(section.y-aa, section.y+aa,
      max(min(a,b), -max(a,b)));
    float bevel = smoothstep(section.y - 0.009, section.y, abs(a));
    return vec3(face, side, bevel);
  }
`;

const view = /* glsl */`
  uniform mat4 textureMatrix;
  uniform float apex;
  varying vec4 projection;
  varying vec3 towardGlass;
  varying vec2 pane;
  void main() {
    projection = textureMatrix * vec4(position, 1.);
    vec3 v = (modelMatrix * vec4(position,1.)).xyz - cameraPosition;
    towardGlass = v.zyx;
    pane = position.xy - vec2(0., apex);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

const exterior = /* glsl */`
  uniform sampler2D panorama;
  uniform sampler2D tDiffuse;
  uniform float night;
  uniform float ready;
  varying vec4 projection;
  varying vec3 towardGlass;
  ${section}
  float grain(vec2 uv) {
    return fract(52.982 * fract(dot(uv,vec2(0.06711056,0.00583715))));
  }
  void main() {
    vec3 dir = normalize(towardGlass);
    vec2 ray = dir.xy / max(dir.z, .001);
    // A distant hillside panorama at infinity, much slower than the steel
    // in the foreground when walking up to the sash.
    float elevation = asin(dir.y) * .82;
    // Compress grazing views towards the limits of the photograph. The
    // horizon stays level and looking down never wraps back to sky.
    if (elevation < -.28) elevation = -.28 - .25 * (1.-exp(4.*(elevation+.28)));
    float azimuth = atan(ray.x) * .53;
    if (abs(azimuth) > .37) azimuth = sign(azimuth)*(.37+.115*(1.-exp(-8.7*(abs(azimuth)-.37))));
    vec2 uv = vec2(.49 + azimuth,.533 + elevation);
    vec3 photo = texture2D(panorama, uv).rgb;
    vec3 sky = vec3(.54,.76,.97);
    vec3 distanceColor = mix(sky, photo, ready);
    vec3 day = pow(distanceColor,vec3(.69)) * 2.85 + vec3(.112,.124,.13);
    day = mix(day, sky * 2.0, smoothstep(.93,1.2,uv.y));
    float windows = smoothstep(.012,.15,photo.r) * step(uv.y,.52) *
      smoothstep(.993,1.,grain(floor(uv*vec2(850.,480.))));
    vec3 dark = photo * vec3(.022,.047,.102) + .8 * windows * vec3(1.,.62,.26);
    vec3 outside = mix(day,dark,night);
    vec3 brace = steel(ray);
    vec3 edge = mix(vec3(.34,.39,.45), vec3(.92,.99,1.04), step(ray.y,-.15));
    vec3 paint = mix(vec3(.74,.79,.79),vec3(1.4),brace.z);
    vec3 finish = mix(edge,paint,brace.x) * mix(vec3(1.),vec3(.012,.02,.035),night);
    outside = mix(outside,finish,brace.y);

    vec3 reflection = texture2DProj(tDiffuse,projection).rgb;
    float fresnel = pow(1.-clamp(dir.z,0.,1.),4.);
    float speckle = grain(floor(pane * 1250.));
    vec3 color = mix(outside,reflection,mix(.055,.265,night)+.45*fresnel);
    color += (.002 + .048 * smoothstep(.995,1.,speckle)) * (1. - night);
    gl_FragColor = vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function buildGlazing({ THREE, spec }, width, height) {
  const { BRACE: b, WINDOW: w } = spec;
  const uniforms = {
    section: { value: new THREE.Vector4(THREE.MathUtils.degToRad(b.angleDeg), b.w / 2, b.standoff, b.t) },
    apex: { value: b.apexY - w.y0 - w.h / 2 },
  };
  const glass = new Reflector(new THREE.PlaneGeometry(width, height), {
    textureWidth: 1024, textureHeight: 640, multisample: 0, clipBias: 0.001,
    shader: {
      name: 'Unit 1 glazing',
      uniforms: {
        ...Reflector.ReflectorShader.uniforms, ...uniforms,
        night: { value: 0 }, ready: { value: 0 }, panorama: { value: null },
      },
      vertexShader: view, fragmentShader: exterior,
    },
  });
  glass.name = 'window-integrated-view';
  const u = glass.material.uniforms;
  if (typeof document !== 'undefined') {
    // Firstcultural's CC0 view of the Units. See SPEC-UNIT-TRIPLE.md.
    const url = new URL('../berkeley.webp', import.meta.url);
    const map = new THREE.TextureLoader().load(url.href, () => { u.ready.value = 1; });
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    u.panorama.value = map;
  }
  glass.castShadow = true;
  glass.material.shadowSide = THREE.DoubleSide;
  glass.customDepthMaterial = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */`
      uniform float apex;
      varying vec2 pane;
      varying vec2 ray;
      void main() {
        pane = position.xy - vec2(0.,apex);
        ray = vec2(modelViewMatrix[0].z, modelViewMatrix[1].z) / max(.001,-modelViewMatrix[2].z);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: /* glsl */`
      #include <packing>
      varying vec2 ray;
      ${section}
      void main() {
        if (steel(ray).y < 0.5) discard;
        gl_FragColor = packDepthToRGBA(gl_FragCoord.z);
      }`,
  });
  return glass;
}

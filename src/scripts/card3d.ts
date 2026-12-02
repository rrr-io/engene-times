/**
 * Photocard 3D stage (three.js): one card at a time, with thickness, a glossy
 * front and back, an optional raised (embossed) print and a foil effect.
 * Drag to turn, flip() to show the other side, gentle idle sway.
 *
 * Ported from rrr-io/e1-social-race (static/license.js, createView): same
 * studio lighting, clear-coat faces, relief normal maps and foil shader.
 * Loaded only when the viewer opens (dynamic import), so three.js never
 * weighs on the rest of the site.
 */
import * as THREE from 'three';
import { CARD_H, CARD_RADIUS, CARD_W } from '../lib/photocard-art';

/** Foil effects (the shader's modes). Each photocard picks one in data/inclusions.ts. */
export const EFFECTS = {
  none: { mode: 3, strength: 0.25 },
  holo: { mode: 0, strength: 0.5 },
  prism: { mode: 1, strength: 0.6 },
  gold: { mode: 2, strength: 0.55 },
  galaxy: { mode: 4, strength: 1.0 },
  stardust: { mode: 5, strength: 1.6 },
  aurora: { mode: 6, strength: 0.55 },
  sparkle: { mode: 7, strength: 0.8 },
  cosmos: { mode: 8, strength: 0.45 },
} as const;
export type Effect = keyof typeof EFFECTS;

export interface CardFaces {
  front: HTMLCanvasElement;
  back: HTMLCanvasElement;
  /** Normal maps for raised print (optional). */
  frontRelief?: HTMLCanvasElement;
  backRelief?: HTMLCanvasElement;
  effect: Effect;
}

const VERTEX = `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
  void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;

// Foil shader, verbatim from e1-social-race (modes listed in EFFECTS).
const FOIL = `uniform float uStrength; uniform float uTime; uniform int uMode; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      vec3 rainbow(float t){ return .5 + .5 * cos(6.28318 * (t + vec3(0.0, .33, .67))); }
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0.0, a = .5; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= .5; } return v; }
      float stars(vec2 p, float th){ vec2 c = floor(p), f = fract(p) - .5; float h = hash(c);
        if (h < th) return 0.0; vec2 o = vec2(hash(c + 1.7), hash(c + 3.1)) - .5; return smoothstep(.12, .0, length(f - o * .6)) * (h - th) / (1.0 - th) * 2.0; }
      void main(){
        float f = dot(vN, vV);
        vec2 tilt = vec2(vV.x - vN.x, vV.y - vN.y);
        float rim = pow(1.0 - f, 1.3);
        vec3 col; float a;
        if (uMode == 0) {          // holographic: rainbow bands + glitter that twinkles with the angle
          float t = vUv.x * .8 + vUv.y * .5 + tilt.x * 2.6 - tilt.y * 2.0;
          float band = smoothstep(.15, .85, sin(t * 6.28318 * .9) * .5 + .5);
          vec2 cell = floor(vUv * vec2(160.0, 234.0));
          float sp = step(.985, hash(cell)) * pow(max(0.0, sin(hash(cell + 3.1) * 40.0 + tilt.x * 30.0 + tilt.y * 22.0)), 8.0);
          col = rainbow(t) ; a = uStrength * ((.15 + .85 * rim) * (.35 + .65 * band)) + sp * .9;
        } else if (uMode == 1) {   // prism: fine diffraction grating split into spectra
          float g = sin((vUv.x + vUv.y) * 900.0) * .5 + .5;
          float t = (vUv.x - vUv.y) * 1.5 + tilt.x * 4.0 + tilt.y * 3.0;
          col = rainbow(t + g * .15); a = uStrength * (.25 + .75 * rim) * (.4 + .6 * g) * smoothstep(.0, .5, abs(sin(t * 3.14159)));
        } else if (uMode == 2) {   // gold foil: a warm specular sweep
          float s = exp(-pow((vUv.x * .7 + vUv.y * .5 - .6 - tilt.x * 1.6 + tilt.y * 1.2) * 4.0, 2.0));
          col = mix(vec3(.89, .70, .29), vec3(1.0, .95, .78), s); a = uStrength * (.12 + .88 * s);
        } else if (uMode == 4) {   // galaxy: a nebula that drifts with the angle, with stars
          vec2 q = vUv * vec2(1.0, 1.46) * 2.4 + tilt * 1.4;
          float n = fbm(q + fbm(q * 1.7 + uTime * .03));
          // MAMA 2026 night sky: deep navy to cobalt, with icy blue highlights (black stays black: additive).
          vec3 neb = mix(vec3(.02, .05, .20), vec3(.08, .28, .95), smoothstep(.35, .75, n));
          neb = mix(neb, vec3(.55, .82, 1.0), smoothstep(.64, .92, fbm(q * 2.3 - 4.0)));
          float st = stars(vUv * vec2(120.0, 175.0) + tilt * 8.0, .975);
          col = neb + st; a = uStrength * (.3 + .7 * smoothstep(.25, .75, n)) + st;
        } else if (uMode == 5) {   // stardust: three layers of stars at different depths (parallax)
          float st = 0.0;
          for (int l = 0; l < 3; l++) {
            float d = float(l + 1);
            st += stars(vUv * vec2(55.0, 80.0) * d + tilt * 14.0 / d + d * 7.0, .975 - .006 * d) * (1.2 / d)
                  * (.6 + .4 * sin(uTime * (1.5 + d) + d * 3.0 + vUv.x * 40.0));
          }
          col = vec3(.85, .9, 1.0); a = uStrength * st + .05 * rim;
        } else if (uMode == 6) {   // aurora: soft flowing curtains of green and violet
          float y = vUv.y + .08 * sin(vUv.x * 6.0 + uTime * .4 + tilt.x * 4.0) + tilt.y * .6;
          float c1 = exp(-pow((y - .72) * 7.0, 2.0)), c2 = exp(-pow((y - .48 + .05 * sin(vUv.x * 9.0 - uTime * .3)) * 9.0, 2.0));
          float rays = .6 + .4 * fbm(vec2(vUv.x * 18.0 + tilt.x * 6.0, uTime * .1));
          col = vec3(.2, 1.0, .65) * c1 + vec3(.65, .35, 1.0) * c2; a = uStrength * (c1 + c2) * rays;
        } else if (uMode == 7) {   // sparkle: dense glitter that twinkles with every move, plus star glints
          vec2 g = vUv * vec2(230.0, 336.0), c = floor(g), f = fract(g) - .5;
          float h = hash(c);
          float sp = step(.78, h) * pow(max(0.0, sin(h * 80.0 + tilt.x * 42.0 + tilt.y * 33.0 + uTime * 1.8)), 14.0) * smoothstep(.5, .0, length(f));
          vec2 g2 = vUv * vec2(34.0, 50.0), c2 = floor(g2), f2 = fract(g2) - .5;
          float h2 = hash(c2 + 9.1);
          f2 -= (vec2(hash(c2 + 2.3), hash(c2 + 5.1)) - .5) * .5;
          float tw = step(.88, h2) * pow(max(0.0, sin(h2 * 50.0 + tilt.x * 24.0 - tilt.y * 18.0 + uTime * 1.2)), 18.0);
          float cr = tw * (smoothstep(.05, .0, abs(f2.y)) * smoothstep(.5, .0, abs(f2.x)) + smoothstep(.05, .0, abs(f2.x)) * smoothstep(.5, .0, abs(f2.y)) + smoothstep(.15, .0, length(f2)));
          col = mix(vec3(1.0), rainbow(h * 3.0 + tilt.x * 2.0), .45); a = uStrength * (sp * 1.6 + cr * 2.2) + .05 * rim;
        } else if (uMode == 8) {   // cosmos: the trading-card holo, bubbles of every size with rainbow rims
          float ring = 0.0;
          for (int l = 0; l < 3; l++) {
            float sc = 5.0 + float(l) * 6.0;
            vec2 g = vUv * vec2(sc, sc * 1.46) + float(l) * 3.7, c = floor(g), f = fract(g) - .5;
            vec2 o = (vec2(hash(c + 1.3), hash(c + 7.7)) - .5) * .4;
            float r = .14 + .22 * hash(c + 4.2), d = length(f - o);
            ring += smoothstep(.035, .0, abs(d - r)) * .9 + smoothstep(r, r * .2, d) * .22;
          }
          float t = vUv.x * .6 + vUv.y * .4 + tilt.x * 2.4 - tilt.y * 1.8;
          col = rainbow(t + ring * .25); a = uStrength * (.14 * (.4 + rim) + ring * .7);
        } else {                   // none: only a soft sheen
          float s = exp(-pow((vUv.x - .5 - tilt.x * 1.5) * 3.0, 2.0)); col = vec3(1.0); a = uStrength * .35 * s;
        }
        gl_FragColor = vec4(col * a, a);
      }`;

function roundedShape(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function faceGeometry(shape: THREE.Shape, w: number, h: number) {
  const g = new THREE.ShapeGeometry(shape, 12);
  const pos = g.attributes.position!;
  const uv = g.attributes.uv!;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  return g;
}

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export function createCardStage(stage: HTMLElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  stage.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  // A small studio for reflections: softboxes the glossy laminate and the edges reflect.
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0x07080a);
  const box = (w: number, h: number, x: number, y: number, z: number, color: number, k: number) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(k),
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    studio.add(m);
  };
  box(6, 1.2, 0, 5, 3, 0xffffff, 3);
  box(1.2, 5, -6, 0, 2, 0xffffff, 1.6);
  box(1.2, 5, 6, 1, 2, 0xffe8d0, 1.4);
  box(8, 1, 0, -5, 4, 0x9fb4ff, 0.6);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio, 0.04).texture;
  scene.add(new THREE.AmbientLight(0xffffff, 0.45));
  const key = new THREE.DirectionalLight(0xffffff, 1.1);
  key.position.set(2, 3, 6);
  scene.add(key);
  // A soft moving highlight that follows the pointer (kept low so the photo never washes out).
  const glint = new THREE.PointLight(0xffffff, 1.6, 12, 1.5);
  glint.position.set(1.4, 1.2, 3);
  scene.add(glint);

  // Photocard: 55 × 85 mm, thin laminated card with softly rounded edges.
  const W = 1.6;
  const H = (W * CARD_H) / CARD_W;
  const D = 0.012;
  const B = 0.004;
  const R = (W * CARD_RADIUS) / CARD_W;
  const shape = roundedShape(W, H, R);
  const card = new THREE.Group();
  scene.add(card);
  const sideGeo = new THREE.ExtrudeGeometry(roundedShape(W - 2 * B, H - 2 * B, R - B), {
    depth: D,
    bevelEnabled: true,
    bevelThickness: B,
    bevelSize: B,
    bevelSegments: 4,
    curveSegments: 16,
  });
  sideGeo.translate(0, 0, -D / 2);
  const edge = new THREE.MeshPhysicalMaterial({
    color: 0xe9e4da,
    metalness: 0.1,
    roughness: 0.3,
    clearcoat: 1,
    clearcoatRoughness: 0.1,
  });
  card.add(new THREE.Mesh(sideGeo, [new THREE.MeshBasicMaterial({ visible: false }), edge]));

  const face = faceGeometry(shape, W, H);
  const faceZ = D / 2 + B + 0.0006;
  // Printed faces under a glossy clear coat (reflects the studio when the card turns).
  const faceMat = () =>
    new THREE.MeshPhysicalMaterial({
      roughness: 0.45,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      envMapIntensity: 0.7,
    });
  const frontMat = faceMat();
  const backMat = faceMat();
  // The night-sky back reflects less, so its black stays deep.
  backMat.envMapIntensity = 0.35;
  const frontMesh = new THREE.Mesh(face, frontMat);
  frontMesh.position.z = faceZ;
  card.add(frontMesh);
  const backMesh = new THREE.Mesh(face, backMat);
  backMesh.rotation.y = Math.PI;
  backMesh.position.z = -faceZ;
  card.add(backMesh);

  const foil = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uStrength: { value: 0.5 }, uTime: { value: 0 }, uMode: { value: 3 } },
    vertexShader: VERTEX,
    fragmentShader: FOIL,
  });
  const foilFront = new THREE.Mesh(face, foil);
  foilFront.position.z = faceZ + 0.0006;
  card.add(foilFront);
  const foilBack = new THREE.Mesh(face, foil);
  foilBack.rotation.y = Math.PI;
  foilBack.position.z = -faceZ - 0.0006;
  card.add(foilBack);

  // Soft shadow behind the card: it shifts and narrows as the card turns.
  const sh = document.createElement('canvas');
  sh.width = sh.height = 256;
  const shx = sh.getContext('2d')!;
  const sg = shx.createRadialGradient(128, 128, 0, 128, 128, 128);
  sg.addColorStop(0, 'rgba(20,20,20,.28)');
  sg.addColorStop(0.6, 'rgba(20,20,20,.08)');
  sg.addColorStop(1, 'rgba(0,0,0,0)');
  shx.fillStyle = sg;
  shx.fillRect(0, 0, 256, 256);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 1.5, H * 1.2),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(sh),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.position.set(0, -0.12, -0.9);
  scene.add(shadow);

  const textures: THREE.Texture[] = [];
  const tex = (c: HTMLCanvasElement, color = true) => {
    const t = new THREE.CanvasTexture(c);
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    textures.push(t);
    return t;
  };

  // Interaction: drag to turn (with a little throw), flip, idle sway.
  const state = {
    ry: 0.25,
    rx: 0.06,
    try: 0.25,
    trx: 0.06,
    base: 0,
    dragging: false,
    last: 0,
    vx: 0,
  };
  let px = 0;
  let py = 0;
  const el = renderer.domElement;
  el.style.touchAction = 'pan-y';
  el.addEventListener('pointerdown', (e) => {
    state.dragging = true;
    px = e.clientX;
    py = e.clientY;
    state.last = performance.now();
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    glint.position.set(
      ((e.clientX - r.left) / r.width - 0.5) * 5,
      -((e.clientY - r.top) / r.height - 0.5) * 3,
      3,
    );
    if (!state.dragging) return;
    const dx = e.clientX - px;
    const dy = e.clientY - py;
    px = e.clientX;
    py = e.clientY;
    state.try += dx * 0.01;
    state.trx = Math.max(-0.6, Math.min(0.6, state.trx + dy * 0.006));
    state.vx = dx * 0.01;
    state.last = performance.now();
  });
  const end = () => {
    if (!state.dragging) return;
    state.dragging = false;
    state.try += state.vx * 8;
    // Settle on the nearest side, so a card never stops edge-on.
    state.base = Math.round(state.try / Math.PI) * Math.PI;
    state.vx = 0;
    state.last = performance.now();
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);

  function resize() {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const fitW = 2.2 / camera.aspect;
    const fitH = 3.0;
    camera.position.set(0, 0, Math.max(fitW, fitH) / (2 * Math.tan(THREE.MathUtils.degToRad(15))));
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  resize();

  const clock = new THREE.Clock();
  let raf = 0;
  let onShown: (() => void) | undefined;
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    foil.uniforms.uTime!.value = reduced ? 0 : t;
    const idle = !state.dragging && performance.now() - state.last > 2500 && !reduced;
    if (idle) {
      state.try += (state.base + 0.25 + Math.sin(t * 0.6) * 0.3 - state.try) * dt * 1.2;
      state.trx += (0.06 + Math.sin(t * 0.9) * 0.06 - state.trx) * dt * 1.2;
    } else if (!state.dragging && performance.now() - state.last > 400) {
      state.try += (state.base - state.try) * Math.min(dt * 4, 1);
    }
    state.ry += (state.try - state.ry) * Math.min(dt * 8, 1);
    state.rx += (state.trx - state.rx) * Math.min(dt * 8, 1);
    card.rotation.set(state.rx, state.ry, 0);
    card.position.y = reduced ? 0 : Math.sin(t * 1.3) * 0.02;
    const turn = Math.abs(Math.cos(card.rotation.y));
    shadow.position.x = -Math.sin(card.rotation.y) * 0.35;
    shadow.position.y = -0.14 - card.position.y * 1.5 + card.rotation.x * 0.2;
    shadow.scale.set(0.35 + 0.65 * turn, 1, 1);
    renderer.render(scene, camera);
    if (onShown && document.visibilityState === 'visible') {
      const notify = onShown;
      onShown = undefined;
      notify();
    }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  return {
    /** Show a card (front facing, unless keepSide). */
    show(faces: CardFaces, onRendered?: () => void) {
      onShown = onRendered;
      textures.splice(0).forEach((t) => t.dispose());
      frontMat.map = tex(faces.front);
      backMat.map = tex(faces.back);
      for (const [mat, relief] of [
        [frontMat, faces.frontRelief],
        [backMat, faces.backRelief],
      ] as const) {
        const n = relief ? tex(relief, false) : null;
        mat.normalMap = n;
        mat.clearcoatNormalMap = n;
        mat.normalScale.set(1.4, 1.4);
        mat.clearcoatNormalScale.set(0.8, 0.8);
        mat.needsUpdate = true;
      }
      const fx = EFFECTS[faces.effect] ?? EFFECTS.none;
      foil.uniforms.uMode!.value = fx.mode;
      foil.uniforms.uStrength!.value = fx.strength;
      state.base = 0;
      state.try = 0.25;
      state.ry = -0.9;
      state.last = performance.now();
    },
    flip() {
      state.base += Math.PI;
      state.try = state.base;
      state.last = performance.now();
    },
    dispose() {
      onShown = undefined;
      cancelAnimationFrame(raf);
      ro.disconnect();
      textures.forEach((t) => t.dispose());
      pmrem.dispose();
      renderer.dispose();
      el.remove();
    },
  };
}

export type CardStage = ReturnType<typeof createCardStage>;

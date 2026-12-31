import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { GammaCorrectionShader } from 'three/examples/jsm/shaders/GammaCorrectionShader.js';
import { CopyShader } from 'three/examples/jsm/shaders/CopyShader.js';

const LAYERS = {
  NONE: 0,
  TORUS_SCENE: 1,
  BLOOM_SCENE: 2,
  ENTIRE_SCENE: 3,
};

const CONFIG = {
  bgColor: '#1a0418',
  flameColor: '#ff2d6b',
  flameColor2: '#ffd36b',
  flameAmt: 0.2,
  atmoColor: '#ff7ab0',
  atmoCount: 300,
  atmoSize: 24,
  atmoSpeed: 1.0,
  coreColor: '#6a0a2a',
  midColor: '#ff2d6b',
  rimColor: '#ffd36b',
  opacity: 2,
  pointSize: 80,
  brightness: 1.6,
  spin: 0.03,
  blowUp: 0,
  repelRadius: 1.4,
  repelStrength: 4,
  scrollDive: 3,
  scrollGrow: 0.5,
  scrollSpin: 0.6,
  parallax: 0.7,
};

function hexToVec3(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return new THREE.Vector3(
    ((n >> 16) & 255) / 255,
    ((n >> 8) & 255) / 255,
    (n & 255) / 255
  );
}

const STORM_VERTEX_SHADER = `
uniform float uTime; uniform float uSize; uniform float uBlowUp;
uniform vec3 uCursor; uniform float uRepelRadius; uniform float uRepelStrength; uniform float uActivity;
uniform vec3 uCore; uniform vec3 uMid; uniform vec3 uRim;
attribute float aScale; attribute float aNoise; attribute float aRadialPush; attribute float aMix;
varying vec3 vColor; varying float vBlowUp;
void main() {
  vec3 pos = position;

  // Per-particle in/out wobble.
  float t = uTime * 1.4 + aNoise * 6.2831;
  float wobble = sin(t) * 0.1 * aRadialPush;
  pos *= 1.0 + wobble;

  // Slow secondary swirl on xz.
  float swirlAngle = uTime * 0.05 + aNoise * 6.2831;
  mat2 swirl = mat2(cos(swirlAngle), -sin(swirlAngle), sin(swirlAngle), cos(swirlAngle));
  pos.xz = swirl * pos.xz;

  // Blow-up — radial explosion with a squared falloff.
  vec3 outward = normalize(pos + vec3(0.0001));
  float blow = uBlowUp * uBlowUp;
  pos += outward * blow * (10.0 + aNoise * 18.0) * aRadialPush;

  vec4 modelPosition = modelMatrix * vec4(pos, 1.0);

  vec3 toParticle = modelPosition.xyz - uCursor;
  float dist = length(toParticle);
  float falloff = smoothstep(uRepelRadius, 0.0, dist);
  modelPosition.xyz += normalize(toParticle + vec3(0.0001)) * falloff * uRepelStrength * uActivity;

  vec4 viewPosition = viewMatrix * modelPosition;
  gl_Position = projectionMatrix * viewPosition;
  gl_PointSize = uSize * aScale;
  gl_PointSize *= (1.0 / -viewPosition.z);

  // Three-stop radial gradient (aMix = biased radius 0..1).
  float t1 = smoothstep(0.25, 0.85, aMix);
  vec3 mix1 = mix(uCore, uMid, t1);
  float t2 = clamp((aMix - 0.7) * 3.0, 0.0, 1.0);
  vColor = mix(mix1, uRim, t2);
  vBlowUp = uBlowUp;
}
`;

const STORM_FRAGMENT_SHADER = `
uniform float uOpacity; uniform float uBrightness;
varying vec3 vColor; varying float vBlowUp;
void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  if (d > 0.5) discard;
  float strength = pow(1.0 - d * 2.0, 4.5);
  vec3 color = mix(vec3(0.0), vColor, strength);
  float blowFade = 1.0 - smoothstep(0.15, 1.0, vBlowUp);
  gl_FragColor = vec4(color * uBrightness, strength * uOpacity * blowFade);
}
`;

const FINAL_VERTEX_SHADER = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position, 1.0); }`;

const FINAL_FRAGMENT_SHADER = `
uniform float iTime; uniform sampler2D tDiffuse; uniform sampler2D bloomTexture; uniform sampler2D torusTexture; uniform sampler2D haloTexture;
uniform vec3 uBg; uniform vec3 uFlameA; uniform vec3 uFlameB; uniform float uFlameAmt;
varying vec2 vUv;
vec3 warp3d(vec3 pos, float t){ float curv=.8,a=1.9,b=0.7; pos*=2.;
  pos.x+=curv*sin(t+a*pos.y)+t*b; pos.y+=curv*cos(t+a*pos.x);
  pos.y+=curv*sin(t+a*pos.z)+t*b; pos.z+=curv*cos(t+a*pos.y);
  pos.z+=curv*sin(t+a*pos.x)+t*b; pos.x+=curv*cos(t+a*pos.z);
  return 0.5+0.5*cos(pos.xyz+vec3(1,2,4)); }
void main(){
  vec2 uv = 2.*vUv - 1.;
  vec3 w = pow(warp3d(vec3(uv.x, sin(uv.y), uv.y), iTime*1.5), vec3(1.5));
  vec3 flame = 1.5*uFlameA*w.x; flame*=w.y; flame += uFlameB*w.z;
  flame *= smoothstep(0.25, 1., abs(uv.y));
  float md = smoothstep(-0.7, 1., -uv.y*uv.x); flame *= md*md;
  vec3 bg = uBg * (1.0 - 0.4 * length(uv));
  vec3 halo = texture2D(haloTexture, vUv).xyz;
  gl_FragColor = vec4(bg + flame*uFlameAmt + texture2D(bloomTexture, vUv).xyz + texture2D(torusTexture, vUv).xyz + texture2D(tDiffuse, vUv).xyz + halo, 1.);
}
`;

const ATMO_VERTEX_SHADER = `
attribute float size; attribute float seed; uniform float uTime; uniform vec2 uRes;
varying float vA;
vec3 warp(vec3 p, float t){ float c=0.9,a=1.9,b=0.02,s=0.05; p*=2.;
  p.x+=c*sin(s*t+a*p.y)+t*b; p.y+=c*cos(s*t+a*p.x); p.y+=c*sin(s*t+a*p.z)+t*b;
  p.z+=c*cos(s*t+a*p.y); p.z+=c*sin(s*t+a*p.x)+t*b; p.x+=c*cos(s*t+a*p.z);
  return cos(p+vec3(1,2,4)); }
void main(){
  vec3 v = position*4.0 + warp(position, uTime)*1.2;
  vec4 mv = modelViewMatrix * vec4(v, 1.0);
  float r = length(v); float farF = 1.0 - smoothstep(5.0, 6.5, r); float nearF = smoothstep(0.0, 0.5, -mv.z);
  vA = farF * nearF;
  gl_PointSize = size * uRes.y / 900.0 / -mv.z; gl_PointSize = max(gl_PointSize, 1.0);
  gl_Position = projectionMatrix * mv;
}
`;

const ATMO_FRAGMENT_SHADER = `
uniform vec3 uColor; varying float vA;
void main(){ vec2 p = gl_PointCoord - 0.5; float l = length(p); if (l > 0.5) discard;
  float tex = smoothstep(0.5, 0.0, l); gl_FragColor = vec4(uColor * tex, tex * vA * 0.6); }
`;

export default function StormBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const reducedMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reducedMotion) {
      setFallback(true);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let renderer: any = null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let torusComposer: any = null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let bloomComposer: any = null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let finalComposer: any = null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let stormGeo: any = null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let stormMat: any = null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let atmoGeo: any = null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let atmoMat: any = null;
    let rafId = 0;

    try {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const isMobile =
        width < 768 || (window.matchMedia?.('(pointer: coarse)').matches ?? false);

      renderer = new THREE.WebGL1Renderer({ canvas, antialias: true });
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.VSMShadowMap;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x000000);
      scene.fog = new THREE.Fog(0x000000, 0, 15);

      const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 80);
      camera.position.set(0, 0, 7);
      camera.layers.enable(LAYERS.TORUS_SCENE);
      camera.layers.enable(LAYERS.BLOOM_SCENE);
      camera.layers.enable(LAYERS.ENTIRE_SCENE);
      scene.add(camera);

      // Postprocessing
      const renderScene = new RenderPass(scene, camera);

      const FinalPass = {
        uniforms: {
          iTime: { value: 0 },
          tDiffuse: { value: null },
          torusTexture: { value: null },
          bloomTexture: { value: null },
          haloTexture: { value: null },
          uBg: { value: hexToVec3(CONFIG.bgColor) },
          uFlameA: { value: hexToVec3(CONFIG.flameColor) },
          uFlameB: { value: hexToVec3(CONFIG.flameColor2) },
          uFlameAmt: { value: CONFIG.flameAmt },
        },
        vertexShader: FINAL_VERTEX_SHADER,
        fragmentShader: FINAL_FRAGMENT_SHADER,
      };
      const finalPass = new ShaderPass(FinalPass);

      if (!isMobile) {
        torusComposer = new EffectComposer(renderer);
        torusComposer.renderToScreen = false;
        torusComposer.setPixelRatio(dpr);
        torusComposer.setSize(width, height);
        torusComposer.addPass(renderScene);
        torusComposer.addPass(new ShaderPass(GammaCorrectionShader));
        torusComposer.addPass(
          new UnrealBloomPass(new THREE.Vector2(width, height), 0.22, 0.2, 0)
        );
        torusComposer.addPass(new ShaderPass(CopyShader));

        bloomComposer = new EffectComposer(renderer);
        bloomComposer.renderToScreen = false;
        bloomComposer.setPixelRatio(dpr);
        bloomComposer.setSize(width, height);
        bloomComposer.addPass(renderScene);
        bloomComposer.addPass(
          new UnrealBloomPass(new THREE.Vector2(width, height), 0.4, 0.55, 0)
        );
        bloomComposer.addPass(new ShaderPass(GammaCorrectionShader));

        finalPass.uniforms.bloomTexture.value = bloomComposer.renderTarget1.texture;
        finalPass.uniforms.torusTexture.value = torusComposer.renderTarget1.texture;
      }

      finalComposer = new EffectComposer(renderer);
      finalComposer.setPixelRatio(dpr);
      finalComposer.setSize(width, height);
      finalComposer.addPass(renderScene);
      finalComposer.addPass(finalPass);

      // Storm Geometry (50,000 desktop, 12,000 mobile)
      const count = isMobile ? 12000 : 50000;
      const radius = 2.5;
      const positions = new Float32Array(count * 3);
      const scales = new Float32Array(count);
      const noises = new Float32Array(count);
      const radialPush = new Float32Array(count);
      const mixv = new Float32Array(count);

      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        let u: number;
        let v: number;
        let s: number;
        do {
          u = Math.random() * 2 - 1;
          v = Math.random() * 2 - 1;
          s = u * u + v * v;
        } while (s >= 1 || s === 0);
        const factor = 2 * Math.sqrt(1 - s);
        const dx = u * factor;
        const dy = v * factor;
        const dz = 1 - 2 * s;
        const rN = Math.pow(Math.random(), 0.4);
        const r = radius * (0.55 + rN * 0.45);
        positions[i3] = dx * r;
        positions[i3 + 1] = dy * r;
        positions[i3 + 2] = dz * r;
        mixv[i] = rN;
        scales[i] = 0.45 + Math.random() * 0.8;
        noises[i] = Math.random();
        radialPush[i] = 0.4 + rN * 1.1;
      }

      stormGeo = new THREE.BufferGeometry();
      stormGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      stormGeo.setAttribute('aScale', new THREE.Float32BufferAttribute(scales, 1));
      stormGeo.setAttribute('aNoise', new THREE.Float32BufferAttribute(noises, 1));
      stormGeo.setAttribute('aRadialPush', new THREE.Float32BufferAttribute(radialPush, 1));
      stormGeo.setAttribute('aMix', new THREE.Float32BufferAttribute(mixv, 1));

      const stormUniforms = {
        uTime: { value: 0 },
        uSize: { value: CONFIG.pointSize },
        uOpacity: { value: 0 },
        uBlowUp: { value: CONFIG.blowUp },
        uCursor: { value: new THREE.Vector3() },
        uRepelRadius: { value: CONFIG.repelRadius },
        uRepelStrength: { value: CONFIG.repelStrength },
        uActivity: { value: 0 },
        uCore: { value: hexToVec3(CONFIG.coreColor) },
        uMid: { value: hexToVec3(CONFIG.midColor) },
        uRim: { value: hexToVec3(CONFIG.rimColor) },
        uBrightness: { value: CONFIG.brightness },
      };

      stormMat = new THREE.ShaderMaterial({
        uniforms: stormUniforms,
        vertexShader: STORM_VERTEX_SHADER,
        fragmentShader: STORM_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      const stormPoints = new THREE.Points(stormGeo, stormMat);
      stormPoints.layers.enable(LAYERS.ENTIRE_SCENE);
      const stormGroup = new THREE.Group();
      stormGroup.add(stormPoints);
      scene.add(stormGroup);

      // Ambient atmosphere motes
      const N = Math.round(CONFIG.atmoCount);
      const atmoPos = new Float32Array(N * 3);
      const atmoSizes = new Float32Array(N);
      const atmoSeeds = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        atmoPos[i * 3] = 2 * Math.random() - 1;
        atmoPos[i * 3 + 1] = 2 * Math.random() - 1;
        atmoPos[i * 3 + 2] = 2 * Math.random() - 1;
        atmoSizes[i] = CONFIG.atmoSize * (0.4 + Math.random());
        atmoSeeds[i] = Math.random();
      }

      atmoGeo = new THREE.BufferGeometry();
      atmoGeo.setAttribute('position', new THREE.Float32BufferAttribute(atmoPos, 3));
      atmoGeo.setAttribute('size', new THREE.Float32BufferAttribute(atmoSizes, 1));
      atmoGeo.setAttribute('seed', new THREE.Float32BufferAttribute(atmoSeeds, 1));

      atmoMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: hexToVec3(CONFIG.atmoColor) },
          uRes: { value: new THREE.Vector2(width * dpr, height * dpr) },
        },
        vertexShader: ATMO_VERTEX_SHADER,
        fragmentShader: ATMO_FRAGMENT_SHADER,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: false,
      });

      const atmoPts = new THREE.Points(atmoGeo, atmoMat);
      atmoPts.frustumCulled = false;
      atmoPts.layers.enable(LAYERS.ENTIRE_SCENE);
      atmoPts.onBeforeRender = () => {
        const t = performance.now() / 1000;
        atmoMat.uniforms.uTime.value = t * CONFIG.atmoSpeed * 8.0;
        atmoPts.position.copy(camera.position);
        finalPass.uniforms.iTime.value = t;
      };
      scene.add(atmoPts);

      // Scroll & Pointer state
      const Lerp = (a: number, b: number, t: number) => a + (b - a) * t;
      const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
      let scrollTarget = 0;
      let scrollSmooth = 0;
      let scrollCurrent = 0;
      const mouseSmooth = { x: 0, y: 0 };

      const updateScroll = () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        // Clamped to 0..0.75 so the dive stays visually balanced behind readable text
        scrollTarget = max > 0 ? clamp(window.scrollY / max, 0, 0.75) : 0;
      };
      window.addEventListener('scroll', updateScroll, { passive: true });
      updateScroll();

      const POINTER = {
        ndc: new THREE.Vector2(0, 0),
        world: new THREE.Vector3(),
        activity: 0,
        active: false,
        lastMove: performance.now(),
      };
      const onMouseMove = (e: MouseEvent) => {
        POINTER.ndc.x = (e.clientX / window.innerWidth) * 2 - 1;
        POINTER.ndc.y = -((e.clientY / window.innerHeight) * 2 - 1);
        POINTER.active = true;
        POINTER.lastMove = performance.now();
      };
      const onMouseOut = () => {
        POINTER.active = false;
      };
      window.addEventListener('mousemove', onMouseMove, { passive: true });
      window.addEventListener('mouseout', onMouseOut, { passive: true });

      const _ndc = new THREE.Vector3();
      const _dir = new THREE.Vector3();
      const _target = new THREE.Vector3();
      const updatePointer = () => {
        _target.set(0, 0, 0);
        if (POINTER.active) {
          _ndc.set(POINTER.ndc.x, POINTER.ndc.y, 0.5).unproject(camera);
          _dir.copy(_ndc).sub(camera.position).normalize();
          const denom = _dir.z;
          if (Math.abs(denom) > 1e-4) {
            const t = -camera.position.z / denom;
            if (t > 0 && Number.isFinite(t)) {
              _target.copy(camera.position).addScaledVector(_dir, t);
            }
          }
        }
        POINTER.world.lerp(_target, 0.12);
        const idle = (performance.now() - POINTER.lastMove) / 1000;
        const want = POINTER.active && idle < 3 ? 1 : 0;
        POINTER.activity += (want - POINTER.activity) * 0.06;
      };

      const onResize = () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const nextDpr = Math.min(window.devicePixelRatio || 1, 1.5);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(nextDpr);
        renderer.setSize(w, h);
        torusComposer?.setPixelRatio(nextDpr);
        torusComposer?.setSize(w, h);
        bloomComposer?.setPixelRatio(nextDpr);
        bloomComposer?.setSize(w, h);
        finalComposer?.setPixelRatio(nextDpr);
        finalComposer?.setSize(w, h);
        atmoMat.uniforms.uRes.value.set(w * nextDpr, h * nextDpr);
        updateScroll();
      };
      window.addEventListener('resize', onResize);

      let paused = document.visibilityState === 'hidden';
      const onVisibility = () => {
        paused = document.visibilityState === 'hidden';
      };
      document.addEventListener('visibilitychange', onVisibility);

      const appearStart = performance.now();
      let t0 = performance.now() / 1000;

      const render = () => {
        rafId = requestAnimationFrame(render);
        if (paused) return;

        scrollSmooth = Lerp(scrollSmooth, scrollTarget, 0.1);
        scrollCurrent = Lerp(scrollCurrent, scrollSmooth, 0.06);
        mouseSmooth.x = Lerp(mouseSmooth.x, POINTER.ndc.x, 0.06);
        mouseSmooth.y = Lerp(mouseSmooth.y, POINTER.ndc.y, 0.06);
        updatePointer();

        const t = performance.now() / 1000;
        const dt = Math.min(0.05, t - t0);
        t0 = t;
        stormUniforms.uTime.value = t;
        camera.position.set(
          mouseSmooth.x * CONFIG.parallax,
          mouseSmooth.y * CONFIG.parallax,
          7 - scrollCurrent * CONFIG.scrollDive
        );
        camera.lookAt(0, 0, 0);
        stormGroup.scale.setScalar(1 + scrollCurrent * CONFIG.scrollGrow);
        const elapsed = performance.now() - appearStart;
        const fade = Math.max(0, Math.min(1, (elapsed - 300) / 1400));
        stormUniforms.uOpacity.value = fade * CONFIG.opacity;
        stormUniforms.uBlowUp.value = CONFIG.blowUp;
        stormUniforms.uCursor.value.copy(POINTER.world);
        stormUniforms.uActivity.value = POINTER.activity;
        stormGroup.rotation.y += dt * (CONFIG.spin + scrollCurrent * CONFIG.scrollSpin);
        stormGroup.rotation.x += dt * CONFIG.spin * 0.33;

        if (!isMobile && torusComposer && bloomComposer) {
          camera.layers.set(LAYERS.TORUS_SCENE);
          torusComposer.render();
          camera.layers.set(LAYERS.BLOOM_SCENE);
          bloomComposer.render();
        }
        camera.layers.set(LAYERS.ENTIRE_SCENE);
        finalComposer.render();
      };

      render();

      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener('scroll', updateScroll);
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseout', onMouseOut);
        window.removeEventListener('resize', onResize);
        document.removeEventListener('visibilitychange', onVisibility);
        stormGeo?.dispose();
        stormMat?.dispose();
        atmoGeo?.dispose();
        atmoMat?.dispose();
        torusComposer?.dispose();
        bloomComposer?.dispose();
        finalComposer?.dispose();
        renderer?.dispose();
      };
    } catch {
      setFallback(true);
    }
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#1a0418]"
    >
      {fallback ? (
        <div
          className="w-full h-full"
          style={{
            background:
              'radial-gradient(circle at 75% 20%, rgba(255,45,107,0.28), transparent 45%), radial-gradient(circle at 20% 80%, rgba(255,211,107,0.18), transparent 45%), #1a0418',
          }}
        />
      ) : (
        <canvas ref={canvasRef} className="block w-full h-full" />
      )}
      <div className="absolute inset-0 bg-[#0d020c]/45" />
    </div>
  );
}

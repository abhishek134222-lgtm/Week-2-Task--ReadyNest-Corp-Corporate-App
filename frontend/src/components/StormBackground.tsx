import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

const VERTEX_SHADER = `
  uniform float uTime;
  uniform float uDive;
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    vec3 pos = position;

    // Gentle orbital swirl + scroll-driven dive
    float angle = uTime * 0.08 + aPhase + uDive * 1.4;
    float radius = length(pos.xz);
    pos.x = cos(angle) * radius;
    pos.z = sin(angle) * radius;
    pos.y += sin(uTime * 0.35 + aPhase * 2.0) * 1.6 + uDive * 14.0;

    // Wrap vertical band smoothly
    pos.y = mod(pos.y + 40.0, 80.0) - 40.0;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float dist = max(1.0, -mvPosition.z);
    gl_PointSize = clamp(aSize * (160.0 / dist), 1.0, 6.5);
    vAlpha = smoothstep(90.0, 12.0, dist) * (0.45 + 0.35 * sin(uTime * 0.9 + aPhase));
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FRAGMENT_SHADER = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.05, d);
    gl_FragColor = vec4(vColor, soft * vAlpha);
  }
`;

export default function StormBackground() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const reducedMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reducedMotion) {
      setFallback(true);
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let renderer: any = null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let composer: any = null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let geometry: any = null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let material: any = null;
    let rafId = 0;

    try {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const isMobile =
        width < 768 || (window.matchMedia?.('(pointer: coarse)').matches ?? false);
      const count = isMobile ? 12000 : 50000;

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x06070c, 0.015);

      const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 200);
      camera.position.set(0, 4, 34);

      renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: 'high-performance',
        alpha: true,
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(width, height);
      renderer.setClearColor(0x06070c, 1);
      container.appendChild(renderer.domElement);

      if (!isMobile) {
        composer = new EffectComposer(renderer);
        composer.addPass(new RenderPass(scene, camera));
        const bloom = new UnrealBloomPass(
          new THREE.Vector2(width, height),
          0.55,
          0.45,
          0.25
        );
        composer.addPass(bloom);
      }

      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      const sizes = new Float32Array(count);
      const phases = new Float32Array(count);

      const palette = [
        new THREE.Color('#4f46e5'),
        new THREE.Color('#6366f1'),
        new THREE.Color('#38bdf8'),
        new THREE.Color('#c7d2fe'),
      ];

      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const r = 4 + Math.pow(Math.random(), 0.7) * 44;
        const theta = Math.random() * Math.PI * 2;
        positions[i3] = Math.cos(theta) * r;
        positions[i3 + 1] = (Math.random() - 0.5) * 80;
        positions[i3 + 2] = Math.sin(theta) * r;

        const c = palette[i % palette.length];
        colors[i3] = c.r;
        colors[i3 + 1] = c.g;
        colors[i3 + 2] = c.b;

        sizes[i] = 0.7 + Math.random() * 1.9;
        phases[i] = Math.random() * Math.PI * 2;
      }

      geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
      geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
      geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

      material = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uDive: { value: 0 },
        },
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      const points = new THREE.Points(geometry, material);
      scene.add(points);

      let targetDive = 0;
      let currentDive = 0;

      const onScroll = () => {
        const maxScroll = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight
        );
        targetDive = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      };

      const onResize = () => {
        if (!renderer) return;
        const w = window.innerWidth;
        const h = window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(w, h);
        composer?.setSize(w, h);
      };

      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onResize);

      let paused = document.visibilityState === 'hidden';
      const onVisibility = () => {
        paused = document.visibilityState === 'hidden';
      };
      document.addEventListener('visibilitychange', onVisibility);

      const clock = new THREE.Clock();

      const animate = () => {
        rafId = requestAnimationFrame(animate);
        if (paused || !material || !renderer) return;

        const elapsed = clock.getElapsedTime();
        currentDive += (targetDive - currentDive) * 0.06;

        material.uniforms.uTime.value = elapsed;
        material.uniforms.uDive.value = currentDive;

        camera.position.z = 34 - currentDive * 10;
        camera.position.y = 4 - currentDive * 3;
        camera.lookAt(0, 0, 0);

        if (composer) {
          composer.render();
        } else {
          renderer.render(scene, camera);
        }
      };

      animate();

      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onResize);
        document.removeEventListener('visibilitychange', onVisibility);
        geometry?.dispose();
        material?.dispose();
        composer?.dispose();
        if (renderer) {
          renderer.dispose();
          if (renderer.domElement.parentNode === container) {
            container.removeChild(renderer.domElement);
          }
        }
      };
    } catch {
      setFallback(true);
    }
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#06070c]"
    >
      {fallback ? (
        <div className="w-full h-full bg-[radial-gradient(ellipse_at_top,_rgba(79,70,229,0.28),_#06070c_65%)]" />
      ) : (
        <div ref={containerRef} className="w-full h-full" />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-[#06070c]/55 via-[#06070c]/60 to-[#06070c]/85" />
    </div>
  );
}

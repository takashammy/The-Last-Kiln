import { useEffect, useRef, useState } from 'react';
import type { CampaignEra, PillarTier } from '@last-kiln/sim';
import {
  getAllBackdropUrls,
  getBackdropPair,
  type SceneBackdropKey,
} from '../assets/assetManifest';

const IMAGE_CACHE = new Map<string, HTMLImageElement>();

function getOrLoadImage(url: string): HTMLImageElement {
  const existing = IMAGE_CACHE.get(url);
  if (existing) return existing;
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  IMAGE_CACHE.set(url, img);
  return img;
}

if (typeof Image !== 'undefined') {
  for (const url of getAllBackdropUrls()) {
    getOrLoadImage(url);
  }
}

const VERT_SRC = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 outColor;

uniform sampler2D uDiffuse;
uniform sampler2D uNormal;
uniform float uHasNormal;
uniform vec2 uViewport;
uniform vec2 uTexSize;
uniform vec2 uParallax;
uniform float uTime;
uniform float uCollapse;
uniform float uDecay;
uniform float uRebirth;
uniform float uKilnFlash;
uniform float uLockProj;

vec2 coverUv(vec2 uv, vec2 vp, vec2 tex) {
  float vpAspect = vp.x / max(1.0, vp.y);
  float texAspect = tex.x / max(1.0, tex.y);
  vec2 scale = vec2(1.0);
  if (vpAspect > texAspect) {
    scale.y = texAspect / vpAspect;
  } else {
    scale.x = vpAspect / texAspect;
  }
  return (uv - 0.5) * scale + 0.5;
}

void main() {
  // Subtle damped mouse parallax + cover scaling (or 1:1 locked projection for full-screen Relief Map)
  vec2 zoomed = mix((vUv - 0.5) * 0.982 + 0.5 + uParallax, vUv, step(0.5, uLockProj));
  vec2 uv = coverUv(zoomed, uViewport, uTexSize);
  uv = clamp(uv, vec2(0.002), vec2(0.998));
  // Flip Y for standard image coordinate space
  vec2 sampleUv = vec2(uv.x, 1.0 - uv.y);

  vec3 baseColor = texture(uDiffuse, sampleUv).rgb;
  vec3 N = vec3(0.0, 0.0, 1.0);
  if (uHasNormal > 0.5) {
    vec3 nm = texture(uNormal, sampleUv).rgb * 2.0 - 1.0;
    N = normalize(vec3(nm.x * 1.15, -nm.y * 1.15, max(0.25, nm.z)));
  }

  // Light 1: Warm 45-degree top-left museum clerestory sunlight
  vec3 sunDir = normalize(vec3(-0.52 + uParallax.x * 4.5, 0.55 - uParallax.y * 4.5, 0.78));
  float sunDiff = max(dot(N, sunDir), 0.0);
  vec3 sunTint = mix(vec3(1.03, 0.99, 0.93), vec3(1.08, 0.98, 0.84), uRebirth);

  // Light 2: Organic flickering right-wing Royal Kiln / oil-brazier point light
  float flicker = 0.88
    + 0.07 * sin(uTime * 4.3)
    + 0.04 * sin(uTime * 11.7 + 1.4)
    + 0.025 * cos(uTime * 17.1);
  vec2 kilnPos = vec2(0.90, 0.54);
  vec2 toKiln = kilnPos - vUv;
  toKiln.x *= uViewport.x / max(1.0, uViewport.y);
  float dist = length(toKiln);
  float atten = 1.0 / (1.0 + dist * dist * 3.1);
  vec3 kilnDir = normalize(vec3(toKiln, 0.36));
  float kilnDiff = max(dot(N, kilnDir), 0.0);
  float kilnStrength = (0.28 + uCollapse * 0.24 + uDecay * 0.22 + uKilnFlash * 0.65) * flicker;
  vec3 kilnColor = vec3(1.0, 0.49, 0.19) * kilnDiff * atten * kilnStrength;

  // Combine ambient + sun relief + kiln bounce light
  vec3 lit = baseColor * (0.76 + 0.30 * sunDiff) * sunTint + baseColor * kilnColor * 1.45;

  // Gentle edge vignette + ash/soot darkening as Literacy degrades
  vec2 centered = vUv - 0.5;
  float edge = dot(centered, centered);
  float vigStrength = 0.22 + uDecay * 0.42 + uCollapse * 0.12;
  lit *= clamp(1.0 - edge * vigStrength, 0.38, 1.0);

  // Subtle kiln-flash golden surge
  lit += vec3(0.28, 0.13, 0.04) * uKilnFlash * (0.45 + 0.55 * atten);

  outColor = vec4(clamp(lit, 0.0, 1.0), 1.0);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, source);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

function createPlaceholderTexture(
  gl: WebGL2RenderingContext,
  rgba: [number, number, number, number],
): WebGLTexture | null {
  const tex = gl.createTexture();
  if (!tex) return null;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array(rgba),
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
}

export interface TabletopStage25DProps {
  scene: SceneBackdropKey;
  globalCollapseIndex: number;
  literacyTier: PillarTier;
  era: CampaignEra;
  kilnFlashing: boolean;
  enabled?: boolean;
  lockProjection?: boolean;
}

export function TabletopStage25D({
  scene,
  globalCollapseIndex,
  literacyTier,
  era,
  kilnFlashing,
  enabled = true,
  lockProjection = false,
}: TabletopStage25DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const pair = getBackdropPair(scene);
  const pairRef = useRef(pair);
  pairRef.current = pair;

  const applySceneRef = useRef<((diffuseUrl: string, normalUrl: string | null) => void) | null>(
    null,
  );

  useEffect(() => {
    if (pair && applySceneRef.current) {
      applySceneRef.current(pair.diffuse, pair.normal);
    }
  }, [pair?.diffuse, pair?.normal]);

  // Live reactive uniforms ref so we never recreate the WebGL context on turn changes
  const uniformsRef = useRef({
    collapse: globalCollapseIndex / 100,
    decay: (4 - literacyTier) / 3,
    rebirth: era === 'iron_rebirth' ? 1 : 0,
    kilnFlash: kilnFlashing ? 1 : 0,
    lockProj: lockProjection ? 1 : 0,
  });

  useEffect(() => {
    uniformsRef.current = {
      collapse: globalCollapseIndex / 100,
      decay: (4 - literacyTier) / 3,
      rebirth: era === 'iron_rebirth' ? 1 : 0,
      kilnFlash: kilnFlashing ? 1 : 0,
      lockProj: lockProjection ? 1 : 0,
    };
  }, [globalCollapseIndex, literacyTier, era, kilnFlashing, lockProjection]);

  useEffect(() => {
    if (!enabled || webglFailed || !pair) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let gl: WebGL2RenderingContext | null = null;
    try {
      gl = canvas.getContext('webgl2', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'low-power',
      });
    } catch {
      gl = null;
    }

    if (!gl) {
      setWebglFailed(true);
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      setWebglFailed(true);
      return;
    }

    const prog = gl.createProgram();
    if (!prog) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      setWebglFailed(true);
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      setWebglFailed(true);
      return;
    }

    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const aPos = gl.getAttribLocation(prog, 'aPos');
    const uDiffuse = gl.getUniformLocation(prog, 'uDiffuse');
    const uNormal = gl.getUniformLocation(prog, 'uNormal');
    const uHasNormal = gl.getUniformLocation(prog, 'uHasNormal');
    const uViewport = gl.getUniformLocation(prog, 'uViewport');
    const uTexSize = gl.getUniformLocation(prog, 'uTexSize');
    const uParallax = gl.getUniformLocation(prog, 'uParallax');
    const uTime = gl.getUniformLocation(prog, 'uTime');
    const uCollapse = gl.getUniformLocation(prog, 'uCollapse');
    const uDecay = gl.getUniformLocation(prog, 'uDecay');
    const uRebirth = gl.getUniformLocation(prog, 'uRebirth');
    const uKilnFlash = gl.getUniformLocation(prog, 'uKilnFlash');
    const uLockProj = gl.getUniformLocation(prog, 'uLockProj');

    const diffTex = createPlaceholderTexture(gl, [234, 226, 209, 255]);
    const normTex = createPlaceholderTexture(gl, [128, 128, 255, 255]);
    let texWidth = 2560;
    let texHeight = 1440;
    let hasNormal = 0;
    let disposed = false;
    let activeLoadSeq = 0;

    const uploadImg = (img: HTMLImageElement, tex: WebGLTexture | null, isNormal: boolean) => {
      if (disposed || !gl || !tex || img.naturalWidth === 0) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (isNormal) {
        hasNormal = 1;
      } else {
        texWidth = img.naturalWidth || 2560;
        texHeight = img.naturalHeight || 1440;
      }
    };

    const loadTex = (url: string, tex: WebGLTexture | null, isNormal: boolean, seq: number) => {
      if (!tex || !gl) return;
      const img = getOrLoadImage(url);
      if (img.complete && img.naturalWidth > 0) {
        uploadImg(img, tex, isNormal);
        return;
      }
      const onLoad = () => {
        if (disposed || seq !== activeLoadSeq) return;
        uploadImg(img, tex, isNormal);
      };
      img.addEventListener('load', onLoad, { once: true });
    };

    const applyScenePair = (diffuseUrl: string, normalUrl: string | null) => {
      activeLoadSeq += 1;
      const seq = activeLoadSeq;
      hasNormal = 0;
      loadTex(diffuseUrl, diffTex, false, seq);
      if (normalUrl) {
        loadTex(normalUrl, normTex, true, seq);
      }
    };

    applySceneRef.current = applyScenePair;
    if (pairRef.current) {
      applyScenePair(pairRef.current.diffuse, pairRef.current.normal);
    }

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let targetPx = 0;
    let targetPy = 0;
    let currPx = 0;
    let currPy = 0;

    const onPointerMove = (e: PointerEvent) => {
      if (reduceMotion) return;
      const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      const ny = e.clientY / Math.max(1, window.innerHeight) - 0.5;
      targetPx = nx * 0.014;
      targetPy = ny * 0.012;
    };

    const resize = () => {
      if (!gl) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.floor(window.innerWidth * dpr));
      const h = Math.max(1, Math.floor(window.innerHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    let rafId = 0;
    const t0 = performance.now();

    const render = (now: number) => {
      if (disposed || !gl) return;
      const elapsed = reduceMotion ? 0 : (now - t0) * 0.001;
      currPx += (targetPx - currPx) * 0.07;
      currPy += (targetPy - currPy) * 0.07;

      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, diffTex);
      gl.uniform1i(uDiffuse, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, normTex);
      gl.uniform1i(uNormal, 1);

      gl.uniform1f(uHasNormal, hasNormal);
      gl.uniform2f(uViewport, canvas.width, canvas.height);
      gl.uniform2f(uTexSize, texWidth, texHeight);
      gl.uniform2f(uParallax, currPx, currPy);
      gl.uniform1f(uTime, elapsed);
      gl.uniform1f(uCollapse, uniformsRef.current.collapse);
      gl.uniform1f(uDecay, uniformsRef.current.decay);
      gl.uniform1f(uRebirth, uniformsRef.current.rebirth);
      gl.uniform1f(uKilnFlash, uniformsRef.current.kilnFlash);
      gl.uniform1f(uLockProj, uniformsRef.current.lockProj);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      disposed = true;
      applySceneRef.current = null;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      if (diffTex) gl.deleteTexture(diffTex);
      if (normTex) gl.deleteTexture(normTex);
      if (quadBuf) gl.deleteBuffer(quadBuf);
      gl.deleteProgram(prog);
    };
  }, [enabled, webglFailed]);

  if (!pair) return null;

  const useCssFallback = !enabled || webglFailed;

  return (
    <div
      className="tabletop-stage-25d"
      data-scene={pair.key}
      data-mode={useCssFallback ? 'css-fallback' : 'webgl2'}
      aria-hidden="true"
      style={
        useCssFallback
          ? {
              backgroundImage: `url(${pair.diffuse})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }
          : undefined
      }
    >
      {!useCssFallback && <canvas ref={canvasRef} className="tabletop-stage-canvas" />}
    </div>
  );
}

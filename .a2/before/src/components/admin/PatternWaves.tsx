"use client";

// Adapted from React Bits Pattern Waves by David Haz (MIT + Commons Clause).
// See THIRD_PARTY_NOTICES.md. Only the silk surface and dot marks are needed.
// One vertex per cell avoids full-screen field, ripple and glyph passes.
import { Geometry, Mesh, Program, Renderer } from "ogl";
import { useEffect, useRef } from "react";

const light = 90;
const depth = 0.2;
const heading = 20 * Math.PI / 180;
const angle = heading + Math.PI + light * Math.PI / 180;

const vertex = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uSize;
uniform vec2 uGrid;
uniform float uPitch;
uniform float uDpr;
uniform float uDepth;
uniform float uTime;
uniform vec2 uHeading;
uniform vec3 uLight;
out float diameter;
out float opacity;

const float uUnit = 520.0;
const float uShine = 0.8;
const float uContrast = 1.2;
const float FOLDS = 5.5;

uvec3 scramble(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z;
  v.y += v.z * v.x;
  v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z;
  v.y += v.z * v.x;
  v.z += v.x * v.y;
  return v;
}

vec3 lattice(vec3 corner) {
  uvec3 h = scramble(uvec3(ivec3(corner) + 4096));
  return vec3(h & 65535u) / 32767.5 - 1.0;
}

float gradientNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = p - i;
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float n000 = dot(lattice(i), f);
  float n100 = dot(lattice(i + vec3(1.0, 0.0, 0.0)), f - vec3(1.0, 0.0, 0.0));
  float n010 = dot(lattice(i + vec3(0.0, 1.0, 0.0)), f - vec3(0.0, 1.0, 0.0));
  float n110 = dot(lattice(i + vec3(1.0, 1.0, 0.0)), f - vec3(1.0, 1.0, 0.0));
  float n001 = dot(lattice(i + vec3(0.0, 0.0, 1.0)), f - vec3(0.0, 0.0, 1.0));
  float n101 = dot(lattice(i + vec3(1.0, 0.0, 1.0)), f - vec3(1.0, 0.0, 1.0));
  float n011 = dot(lattice(i + vec3(0.0, 1.0, 1.0)), f - vec3(0.0, 1.0, 1.0));
  float n111 = dot(lattice(i + vec3(1.0, 1.0, 1.0)), f - vec3(1.0, 1.0, 1.0));
  return mix(
    mix(mix(n000, n100, u.x), mix(n010, n110, u.x), u.y),
    mix(mix(n001, n101, u.x), mix(n011, n111, u.x), u.y),
    u.z
  );
}

float heightAt(vec2 css) {
  vec2 p = (css - 0.5 * uSize) / uUnit;
  float t = uTime;
  vec2 side = vec2(-uHeading.y, uHeading.x);
  float u = dot(p, uHeading);
  float v = dot(p, side);
  float bend = gradientNoise(vec3(v * 0.85, u * 0.3, t * 0.05)) * 1.7 + 0.4 * sin(v * 1.6 + t * 0.2);
  float phase = u * FOLDS + bend - t * 0.45;
  float swell = 0.6 + 0.4 * gradientNoise(vec3(u * 0.55 + 3.0, v * 0.45, t * 0.04));
  float fold = sin(phase) + 0.32 * sin(2.0 * phase + 1.3);
  float ripple = 0.16 * sin(u * FOLDS * 2.5 + bend * 1.9 - t * 0.9 + 2.1);
  return (fold + ripple) * swell;
}

void main() {
  int columns = int(uGrid.x);
  vec2 cell = vec2(gl_VertexID % columns, gl_VertexID / columns);
  vec2 css = (cell + 0.5 - uGrid * 0.5) * uPitch + uSize * 0.5;
  float e = uPitch;
  float h = heightAt(css);
  float hx = (heightAt(css + vec2(e, 0.0)) - heightAt(css - vec2(e, 0.0))) / (2.0 * e);
  float hy = (heightAt(css + vec2(0.0, e)) - heightAt(css - vec2(0.0, e))) / (2.0 * e);
  vec2 grad = vec2(hx, hy) * uUnit * uDepth * 0.4;
  vec3 n = normalize(vec3(-grad, 1.0));

  float diffuse = clamp(dot(n, uLight), 0.0, 1.0);
  vec3 halfway = normalize(uLight + vec3(0.0, 0.0, 1.0));
  float spec = pow(clamp(dot(n, halfway), 0.0, 1.0), 160.0) * uShine * 1.15;
  float hollow = 0.7 + 0.3 * clamp(h * 0.5 + 0.5, 0.0, 1.0);
  float tone = clamp(diffuse * hollow * 0.78 + spec, 0.0, 1.0);
  tone = clamp((tone - 0.42) * uContrast + 0.42, 0.0, 1.0);


  float level = pow(tone, 2.2);
  float lift = clamp(h * uDepth * 0.42, -0.48, 0.48);
  vec2 point = css + vec2(0.0, lift * uPitch);
  vec2 clip = point / uSize * 2.0 - 1.0;
  float fade = 0.45 + 0.55 * smoothstep(0.1, 1.0, length(clip));
  opacity = fade * (0.22 + 0.78 * level);
  diameter = uPitch * uDpr * 0.95 * max(sqrt(level), 0.14);
  gl_PointSize = ceil(diameter + 1.0);
  gl_Position = vec4(clip, 0.0, 1.0);
}
`;

const fragment = `#version 300 es
precision highp float;
in float diameter;
in float opacity;
out vec4 fragColor;
void main() {
  float radius = length(gl_PointCoord - 0.5) * ceil(diameter + 1.0);
  float coverage = clamp(0.5 + diameter * 0.5 - radius, 0.0, 1.0);
  float alpha = coverage * opacity;
  fragColor = vec4(vec3(0.46, 0.61, 0.80) * alpha, alpha);
}
`;

function mount(host: HTMLDivElement) {
  const canvas = document.createElement("canvas");
  const events = new AbortController();
  const options = { signal: events.signal, passive: true };
  let gl: WebGL2RenderingContext | null = null;
  let program: Program | undefined;
  let geometry: Geometry | undefined;
  let resize: ResizeObserver | undefined;
  let motion: MutationObserver | undefined;
  let timer = 0;
  let raf = 0;

  function stop() {
    window.clearTimeout(timer);
    cancelAnimationFrame(raf);
    timer = raf = 0;
  }

  function dispose() {
    if (events.signal.aborted) return;
    events.abort();
    stop();
    resize?.disconnect();
    motion?.disconnect();
    canvas.remove();
    try {
      geometry?.remove();
      program?.remove();
    } catch {
      // Context loss can invalidate resources before cleanup runs.
    }
    try {
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      // Cleanup must never interfere with navigation.
    }
  }

  try {
    gl = canvas.getContext("webgl2", {
      alpha: true, premultipliedAlpha: true, antialias: false, depth: false,
      powerPreference: "low-power",
    });
    if (!gl) return dispose;
    canvas.addEventListener("webglcontextlost", dispose, options);
    const renderer = new Renderer({ canvas, alpha: true, depth: false, premultipliedAlpha: true });
    const uniforms = {
      uSize: { value: [1, 1] }, uGrid: { value: [1, 1] },
      uDpr: { value: 1 }, uPitch: { value: 9 },
      uTime: { value: 0 }, uDepth: { value: depth },
      uHeading: { value: [Math.cos(heading), Math.sin(heading)] },
      uLight: { value: [Math.cos(angle) * 0.78, Math.sin(angle) * 0.78, 0.62] },
    };
    program = new Program(renderer.gl, { vertex, fragment, uniforms, depthTest: false, depthWrite: false });
    if (!gl.getProgramParameter(program.program, gl.LINK_STATUS)) {
      dispose();
      return;
    }
    const points = new Geometry(renderer.gl);
    geometry = points;
    const scene = new Mesh(renderer.gl, { geometry: points, program, mode: gl.POINTS });
    const system = window.matchMedia("(prefers-reduced-motion: reduce)");
    const root = document.documentElement;
    let reduced = false;
    let previous = 0;
    let activeUntil = 0;
    let dirty = true;
    let interval = 50;

    function schedule() {
      if (!raf && !timer && !document.hidden && !events.signal.aborted) raf = requestAnimationFrame(draw);
    }

    function draw(now: number) {
      raf = 0;
      if (document.hidden || events.signal.aborted) return;
      const moving = !reduced && document.hasFocus() && now < activeUntil;
      if (!moving && !dirty) return;
      try {
        if (dirty) {
          const width = Math.max(1, host.clientWidth);
          const height = Math.max(1, host.clientHeight);
          const dpr = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(2_500_000 / (width * height)));
          // ResizeObserver also fires at mount. A static canvas only needs one draw.
          const [oldWidth, oldHeight] = uniforms.uSize.value;
          if (canvas.parentNode && width === oldWidth && height === oldHeight && renderer.dpr === dpr) {
            dirty = false;
            if (!moving) return;
          }
          renderer.dpr = dpr;
          renderer.setSize(width, height);
          const pitch = Math.max(9, Math.sqrt(width * height / 32_000));
          const cols = Math.ceil(width / pitch) + 2;
          const rows = Math.ceil(height / pitch) + 2;
          points.setDrawRange(0, cols * rows);
          uniforms.uGrid.value = [cols, rows];
          uniforms.uPitch.value = pitch;
          uniforms.uSize.value = [width, height];
          uniforms.uDpr.value = dpr;
          interval = width < 820 ? 83 : 50;
        }
        if (moving && previous) uniforms.uTime.value += Math.min(120, now - previous) * 0.00035;
        previous = now;
        renderer.render({ scene });
        if (dirty && renderer.gl.getError() !== renderer.gl.NO_ERROR) {
          dispose();
          return;
        }
        if (!canvas.parentNode) host.appendChild(canvas);
        dirty = false;
        if (moving) timer = window.setTimeout(() => {
          timer = 0;
          schedule();
        }, interval);
      } catch {
        dispose();
      }
    }

    function pause() {
      previous = 0;
      stop();
    }

    function activity() {
      activeUntil = performance.now() + 60_000;
      if (!reduced) schedule();
    }

    function preference() {
      let saved = false;
      try {
        saved = localStorage.getItem("jojo-usafi.reduce-motion") === "true";
      } catch {
        // System motion settings still apply when storage is unavailable.
      }
      reduced = system.matches || saved || root.hasAttribute("data-showroom-reduced");
      pause();
      activity();
      if (dirty) schedule();
    }

    function invalidate() {
      dirty = true;
      schedule();
    }

    resize = new ResizeObserver(invalidate);
    resize.observe(host);
    motion = new MutationObserver(preference);
    motion.observe(root, { attributes: true, attributeFilter: ["data-showroom-reduced"] });
    system.addEventListener("change", preference, options);
    window.addEventListener("storage", preference, options);
    window.addEventListener("resize", invalidate, options);
    window.addEventListener("blur", pause, options);
    window.addEventListener("pagehide", pause, options);
    // Activity only wakes the ambient animation. No cursor coordinates or ripple buffers.
    for (const event of ["focus", "pageshow", "keydown", "pointerdown", "wheel"]) {
      window.addEventListener(event, activity, options);
    }
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      window.addEventListener("pointermove", activity, options);
    }
    document.addEventListener("visibilitychange", () => document.hidden ? pause() : preference(), options);
    preference();
  } catch {
    dispose();
  }
  return dispose;
}

export default function PatternWaves() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (host.current) return mount(host.current);
  }, []);
  return <div ref={host} aria-hidden="true" className="admin-waves" />;
}

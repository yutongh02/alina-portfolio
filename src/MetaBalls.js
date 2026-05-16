import { React } from "./lib.js";
import {
  Renderer,
  Program,
  Mesh,
  Triangle,
  Transform,
  Vec3,
  Camera,
} from "https://esm.sh/ogl@1.0.11";

const { createElement, useEffect, useRef } = React;

function parseHexColor(hex) {
  const cleanHex = hex.replace("#", "");
  const r = parseInt(cleanHex.substring(0, 2), 16) / 255;
  const g = parseInt(cleanHex.substring(2, 4), 16) / 255;
  const b = parseInt(cleanHex.substring(4, 6), 16) / 255;
  return [r, g, b];
}

function fract(value) {
  return value - Math.floor(value);
}

function hash31(seed) {
  const values = [seed * 0.1031, seed * 0.103, seed * 0.0973].map(fract);
  const rotated = [values[1], values[2], values[0]];
  const dotValue =
    values[0] * (rotated[0] + 33.33) +
    values[1] * (rotated[1] + 33.33) +
    values[2] * (rotated[2] + 33.33);

  for (let index = 0; index < 3; index += 1) {
    values[index] = fract(values[index] + dotValue);
  }

  return values;
}

function hash33(vector) {
  const values = [
    vector[0] * 0.1031,
    vector[1] * 0.103,
    vector[2] * 0.0973,
  ].map(fract);
  const rotated = [values[1], values[0], values[2]];
  const dotValue =
    values[0] * (rotated[0] + 33.33) +
    values[1] * (rotated[1] + 33.33) +
    values[2] * (rotated[2] + 33.33);

  for (let index = 0; index < 3; index += 1) {
    values[index] = fract(values[index] + dotValue);
  }

  const xxy = [values[0], values[0], values[1]];
  const yxx = [values[1], values[0], values[0]];
  const zyx = [values[2], values[1], values[0]];

  return xxy.map((value, index) => fract((value + yxx[index]) * zyx[index]));
}

const vertex = `#version 300 es
precision highp float;
layout(location = 0) in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const fragment = `#version 300 es
precision highp float;
uniform vec3 iResolution;
uniform float iTime;
uniform vec3 iMouse;
uniform vec3 iColor;
uniform vec3 iCursorColor;
uniform float iAnimationSize;
uniform int iBallCount;
uniform float iCursorBallSize;
uniform vec3 iMetaBalls[50];
uniform float iClumpFactor;
uniform bool enableTransparency;
out vec4 outColor;

float getMetaBallValue(vec2 center, float radius, vec2 point) {
  vec2 delta = point - center;
  float distanceSquared = dot(delta, delta);
  return (radius * radius) / distanceSquared;
}

void main() {
  vec2 pixel = gl_FragCoord.xy;
  float scale = iAnimationSize / iResolution.y;
  vec2 coord = (pixel - iResolution.xy * 0.5) * scale;
  vec2 mouseWorld = (iMouse.xy - iResolution.xy * 0.5) * scale;
  float metaField = 0.0;

  for (int index = 0; index < 50; index++) {
    if (index >= iBallCount) break;
    metaField += getMetaBallValue(iMetaBalls[index].xy, iMetaBalls[index].z, coord);
  }

  float cursorField = getMetaBallValue(mouseWorld, iCursorBallSize, coord);
  float total = metaField + cursorField;
  float fieldAlpha = smoothstep(-1.0, 1.0, (total - 1.3) / min(1.0, fwidth(total)));
  vec3 finalColor = vec3(0.0);

  if (total > 0.0) {
    float metaMix = metaField / total;
    float cursorMix = cursorField / total;
    finalColor = iColor * metaMix + iCursorColor * cursorMix;
  }

  outColor = vec4(finalColor * fieldAlpha, enableTransparency ? fieldAlpha : 1.0);
}
`;

function MetaBalls({
  className = "",
  color = "#ffffff",
  speed = 0.3,
  enableMouseInteraction = true,
  hoverSmoothness = 0.05,
  animationSize = 30,
  ballCount = 15,
  clumpFactor = 1,
  cursorBallSize = 3,
  cursorBallColor = "#ffffff",
  enableTransparency = true,
}) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const renderer = new Renderer({
      dpr: 1,
      alpha: true,
      premultipliedAlpha: false,
    });
    const { gl } = renderer;
    gl.clearColor(0, 0, 0, enableTransparency ? 0 : 1);
    container.appendChild(gl.canvas);

    const camera = new Camera(gl, {
      left: -1,
      right: 1,
      top: 1,
      bottom: -1,
      near: 0.1,
      far: 10,
    });
    camera.position.z = 1;

    const geometry = new Triangle(gl);
    const [r1, g1, b1] = parseHexColor(color);
    const [r2, g2, b2] = parseHexColor(cursorBallColor);
    const metaBallsUniform = Array.from({ length: 50 }, () => new Vec3(0, 0, 0));

    const program = new Program(gl, {
      vertex,
      fragment,
      uniforms: {
        iTime: { value: 0 },
        iResolution: { value: new Vec3(0, 0, 0) },
        iMouse: { value: new Vec3(0, 0, 0) },
        iColor: { value: new Vec3(r1, g1, b1) },
        iCursorColor: { value: new Vec3(r2, g2, b2) },
        iAnimationSize: { value: animationSize },
        iBallCount: { value: Math.min(ballCount, 50) },
        iCursorBallSize: { value: cursorBallSize },
        iMetaBalls: { value: metaBallsUniform },
        iClumpFactor: { value: clumpFactor },
        enableTransparency: { value: enableTransparency },
      },
    });

    const mesh = new Mesh(gl, { geometry, program });
    const scene = new Transform();
    mesh.setParent(scene);

    const effectiveBallCount = Math.min(ballCount, 50);
    const ballParams = [];
    for (let index = 0; index < effectiveBallCount; index += 1) {
      const seed = index + 1;
      const h1 = hash31(seed);
      const startTheta = h1[0] * (2 * Math.PI);
      const deltaTheta =
        0.1 * Math.PI + h1[1] * (0.4 * Math.PI - 0.1 * Math.PI);
      const baseScale = 5 + h1[1] * 5;
      const h2 = hash33(h1);
      const toggle = Math.floor(h2[0] * 2);
      const radius = 0.5 + h2[2] * 1.5;
      ballParams.push({ startTheta, deltaTheta, baseScale, toggle, radius });
    }

    const mouseBall = { x: 0, y: 0 };
    let pointerInside = false;
    let pointerX = 0;
    let pointerY = 0;

    const resize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      renderer.setSize(width, height);
      gl.canvas.style.width = `${width}px`;
      gl.canvas.style.height = `${height}px`;
      program.uniforms.iResolution.value.set(gl.canvas.width, gl.canvas.height, 0);
    };

    const onPointerMove = (event) => {
      if (!enableMouseInteraction) return;
      const rect = container.getBoundingClientRect();
      const px = event.clientX - rect.left;
      const py = event.clientY - rect.top;
      pointerX = (px / rect.width) * gl.canvas.width;
      pointerY = (1 - py / rect.height) * gl.canvas.height;
    };

    const onPointerEnter = () => {
      if (!enableMouseInteraction) return;
      pointerInside = true;
    };

    const onPointerLeave = () => {
      if (!enableMouseInteraction) return;
      pointerInside = false;
    };

    window.addEventListener("resize", resize);
    container.addEventListener("pointermove", onPointerMove);
    container.addEventListener("pointerenter", onPointerEnter);
    container.addEventListener("pointerleave", onPointerLeave);
    resize();

    const startTime = performance.now();
    let frameId = 0;

    const update = (time) => {
      frameId = window.requestAnimationFrame(update);

      const elapsed = (time - startTime) * 0.001;
      program.uniforms.iTime.value = elapsed;

      for (let index = 0; index < effectiveBallCount; index += 1) {
        const params = ballParams[index];
        const delta = elapsed * speed * params.deltaTheta;
        const theta = params.startTheta + delta;
        const x = Math.cos(theta);
        const y = Math.sin(theta + delta * params.toggle);
        const posX = x * params.baseScale * clumpFactor;
        const posY = y * params.baseScale * clumpFactor;
        metaBallsUniform[index].set(posX, posY, params.radius);
      }

      let targetX;
      let targetY;

      if (pointerInside) {
        targetX = pointerX;
        targetY = pointerY;
      } else {
        const centerX = gl.canvas.width * 0.5;
        const centerY = gl.canvas.height * 0.5;
        const radiusX = gl.canvas.width * 0.12;
        const radiusY = gl.canvas.height * 0.12;
        targetX = centerX + Math.cos(elapsed * speed) * radiusX;
        targetY = centerY + Math.sin(elapsed * speed) * radiusY;
      }

      mouseBall.x += (targetX - mouseBall.x) * hoverSmoothness;
      mouseBall.y += (targetY - mouseBall.y) * hoverSmoothness;
      program.uniforms.iMouse.value.set(mouseBall.x, mouseBall.y, 0);

      renderer.render({ scene, camera });
    };

    frameId = window.requestAnimationFrame(update);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", resize);
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerenter", onPointerEnter);
      container.removeEventListener("pointerleave", onPointerLeave);
      if (gl.canvas.parentNode === container) {
        container.removeChild(gl.canvas);
      }
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [
    animationSize,
    ballCount,
    clumpFactor,
    color,
    cursorBallColor,
    cursorBallSize,
    enableMouseInteraction,
    enableTransparency,
    hoverSmoothness,
    speed,
  ]);

  return createElement("div", {
    ref: containerRef,
    className: `metaballs-container ${className}`.trim(),
  });
}

export default MetaBalls;

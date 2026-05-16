import { React, html } from "./lib.js";

const { useEffect, useMemo, useRef, useState } = React;

function normalizeDimension(value) {
  return typeof value === "number" ? `${value}px` : value;
}

function generateEllipsePath(centerX, centerY, orbitRadiusX, orbitRadiusY) {
  return `M ${centerX - orbitRadiusX} ${centerY} A ${orbitRadiusX} ${orbitRadiusY} 0 1 0 ${centerX + orbitRadiusX} ${centerY} A ${orbitRadiusX} ${orbitRadiusY} 0 1 0 ${centerX - orbitRadiusX} ${centerY}`;
}

function generateCirclePath(centerX, centerY, orbitRadius) {
  return generateEllipsePath(centerX, centerY, orbitRadius, orbitRadius);
}

function getPathDefinition({
  shape,
  center,
  radiusX,
  radiusY,
  radius,
}) {
  if (shape === "circle") {
    return generateCirclePath(center, center, radius);
  }

  return generateEllipsePath(center, center, radiusX, radiusY);
}

function getPathStyle({ shape, radiusX, radiusY, radius, pathColor, pathWidth }) {
  if (shape === "circle") {
    return {
      width: `${radius * 2}px`,
      height: `${radius * 2}px`,
      stroke: pathColor,
      strokeWidth: pathWidth,
    };
  }

  return {
    width: `${radiusX * 2}px`,
    height: `${radiusY * 2}px`,
    stroke: pathColor,
    strokeWidth: pathWidth,
  };
}

export default function OrbitImages({
  images = [],
  altPrefix = "Orbiting image",
  shape = "ellipse",
  baseWidth = 1400,
  radiusX = 700,
  radiusY = 170,
  radius = 300,
  rotation = -8,
  duration = 40,
  itemSize = 64,
  direction = "normal",
  fill = true,
  width = "100%",
  height = "auto",
  className = "",
  showPath = false,
  pathColor = "rgba(0, 0, 0, 0.1)",
  pathWidth = 2,
  paused = false,
  centerContent,
  responsive = false,
}) {
  const containerRef = useRef(null);
  const [scale, setScale] = useState(1);

  const normalizedImages = useMemo(
    () =>
      images.map((image, index) => {
        if (typeof image === "string") {
          return {
            src: image,
            alt: `${altPrefix} ${index + 1}`,
            fit: "cover",
            position: "center center",
          };
        }

        return {
          alt: `${altPrefix} ${index + 1}`,
          fit: "cover",
          position: "center center",
          ...image,
        };
      }),
    [altPrefix, images]
  );

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return undefined;

    const updateScale = () => {
      const rect = node.getBoundingClientRect();
      if (!rect.width) return;

      const referenceHeight = rect.height || rect.width;
      setScale(Math.min(rect.width / baseWidth, referenceHeight / baseWidth));
    };

    updateScale();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(updateScale);
      observer.observe(node);
      return () => observer.disconnect();
    }

    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, [baseWidth]);

  const totalItems = normalizedImages.length || 1;
  const center = baseWidth / 2;
  const pathDefinition = getPathDefinition({
    shape,
    center,
    radiusX,
    radiusY,
    radius,
  });
  const orbitPathStyle = getPathStyle({
    shape,
    radiusX,
    radiusY,
    radius,
    pathColor,
    pathWidth,
  });
  const resolvedWidth = normalizeDimension(width);
  const resolvedHeight = responsive
    ? undefined
    : height === "auto"
      ? resolvedWidth
      : normalizeDimension(height);

  return html`
    <div
      ref=${containerRef}
      className=${`orbit-container ${className}`.trim()}
      style=${{
        width: resolvedWidth,
        height: resolvedHeight,
        aspectRatio: responsive ? "1 / 1" : undefined,
        "--orbit-duration": `${duration}s`,
        "--orbit-play-state": paused ? "paused" : "running",
        "--orbit-direction": direction === "reverse" ? "reverse" : "normal",
        "--orbit-counter-direction":
          direction === "reverse" ? "normal" : "reverse",
        "--orbit-base-rotation": `${rotation}deg`,
      }}
    >
      <div
        className=${`orbit-scaling-container ${responsive
          ? "orbit-scaling-container--responsive"
          : ""}`.trim()}
        style=${{
          width: `${baseWidth}px`,
          height: `${baseWidth}px`,
          transform: `translate(-50%, -50%) scale(${scale})`,
        }}
      >
        <div className="orbit-rotation-wrapper">
          ${showPath
            ? html`
                <svg
                  className="orbit-path-ghost"
                  viewBox=${`0 0 ${baseWidth} ${baseWidth}`}
                  preserveAspectRatio="xMidYMid meet"
                >
                  <path
                    d=${pathDefinition}
                    fill="none"
                    stroke=${orbitPathStyle.stroke}
                    stroke-width=${orbitPathStyle.strokeWidth}
                  />
                </svg>
              `
            : null}
          <div className="orbit-motion-layer">
            ${normalizedImages.map((image, index) => {
              const orbitOffset = fill ? (index / totalItems) * duration : 0;

              return html`
                <div
                  key=${image.src}
                  className="orbit-item"
                  style=${{
                    width: `${itemSize}px`,
                    height: `${itemSize}px`,
                    offsetPath: `path("${pathDefinition}")`,
                    offsetRotate: "0deg",
                    animationDuration: `${duration}s`,
                    animationDelay: `-${orbitOffset}s`,
                    animationDirection:
                      direction === "reverse" ? "reverse" : "normal",
                    animationPlayState: paused ? "paused" : "running",
                  }}
                >
                  <figure className="orbit-frame">
                    <img
                      src=${image.src}
                      alt=${image.alt}
                      draggable="false"
                      className="orbit-image"
                      style=${{
                        objectFit: image.fit,
                        objectPosition: image.position,
                      }}
                    />
                  </figure>
                </div>
              `;
            })}
          </div>
        </div>
      </div>
      ${centerContent
        ? html`<div className="orbit-center-content">${centerContent}</div>`
        : null}
    </div>
  `;
}

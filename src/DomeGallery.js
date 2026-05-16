import { React, html } from "./lib.js";
import { useGesture } from "https://esm.sh/@use-gesture/react@10.3.1?deps=react@18.3.1";

const { useCallback, useEffect, useMemo, useRef } = React;

const DEFAULT_IMAGES = [];

const DEFAULTS = {
  maxVerticalRotationDeg: 5,
  dragSensitivity: 20,
  enlargeTransitionMs: 300,
  segments: 35,
};

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const normalizeAngle = (degrees) => ((degrees % 360) + 360) % 360;
const wrapAngleSigned = (degrees) => {
  const angle = (((degrees + 180) % 360) + 360) % 360;
  return angle - 180;
};

const getDataNumber = (element, name, fallback) => {
  const attribute =
    element.dataset[name] ?? element.getAttribute(`data-${name}`);
  const value = attribute == null ? Number.NaN : parseFloat(attribute);

  return Number.isFinite(value) ? value : fallback;
};

function buildItems(pool, segments) {
  const xColumns = Array.from({ length: segments }, (_, index) => -37 + index * 2);
  const evenRows = [-4, -2, 0, 2, 4];
  const oddRows = [-3, -1, 1, 3, 5];

  const coordinates = xColumns.flatMap((x, columnIndex) => {
    const rows = columnIndex % 2 === 0 ? evenRows : oddRows;

    return rows.map((y) => ({
      x,
      y,
      sizeX: 2,
      sizeY: 2,
    }));
  });

  const totalSlots = coordinates.length;

  if (pool.length === 0) {
    return coordinates.map((coordinate) => ({
      ...coordinate,
      src: "",
      alt: "",
    }));
  }

  const normalizedImages = pool.map((image) => {
    if (typeof image === "string") {
      return { src: image, alt: "" };
    }

    return {
      src: image.src || "",
      alt: image.alt || "",
    };
  });

  const usedImages = Array.from(
    { length: totalSlots },
    (_, index) => normalizedImages[index % normalizedImages.length]
  );

  for (let index = 1; index < usedImages.length; index += 1) {
    if (usedImages[index].src === usedImages[index - 1].src) {
      for (let swapIndex = index + 1; swapIndex < usedImages.length; swapIndex += 1) {
        if (usedImages[swapIndex].src !== usedImages[index].src) {
          const currentImage = usedImages[index];
          usedImages[index] = usedImages[swapIndex];
          usedImages[swapIndex] = currentImage;
          break;
        }
      }
    }
  }

  return coordinates.map((coordinate, index) => ({
    ...coordinate,
    src: usedImages[index].src,
    alt: usedImages[index].alt,
  }));
}

function computeItemBaseRotation(offsetX, offsetY, sizeX, sizeY, segments) {
  const unit = 360 / segments / 2;
  const rotateY = unit * (offsetX + (sizeX - 1) / 2);
  const rotateX = unit * (offsetY - (sizeY - 1) / 2);

  return { rotateX, rotateY };
}

function getExpandedLayout(frameRect, aspectRatio) {
  const safeAspect = Number.isFinite(aspectRatio) && aspectRatio > 0
    ? aspectRatio
    : frameRect.width / frameRect.height || 1;
  const availableWidth = frameRect.width * 0.84;
  const availableHeight = frameRect.height * 0.84;

  let width = availableWidth;
  let height = width / safeAspect;

  if (height > availableHeight) {
    height = availableHeight;
    width = height * safeAspect;
  }

  return {
    width,
    height,
    left: (frameRect.width - width) / 2,
    top: (frameRect.height - height) / 2,
  };
}

export default function DomeGallery({
  images = DEFAULT_IMAGES,
  fit = 0.5,
  fitBasis = "auto",
  minRadius = 600,
  maxRadius = Infinity,
  padFactor = 0.25,
  overlayBlurColor = "#120F17",
  maxVerticalRotationDeg = DEFAULTS.maxVerticalRotationDeg,
  dragSensitivity = DEFAULTS.dragSensitivity,
  enlargeTransitionMs = DEFAULTS.enlargeTransitionMs,
  segments = DEFAULTS.segments,
  dragDampening = 0.9,
  imageBorderRadius = "30px",
  openedImageBorderRadius = "30px",
  grayscale = true,
  className = "",
}) {
  const rootRef = useRef(null);
  const mainRef = useRef(null);
  const sphereRef = useRef(null);
  const frameRef = useRef(null);
  const viewerRef = useRef(null);
  const scrimRef = useRef(null);
  const focusedElementRef = useRef(null);
  const originalTilePositionRef = useRef(null);

  const rotationRef = useRef({ x: 0, y: 0 });
  const startRotationRef = useRef({ x: 0, y: 0 });
  const startPositionRef = useRef(null);
  const draggingRef = useRef(false);
  const movedRef = useRef(false);
  const inertiaFrameRef = useRef(null);
  const openingRef = useRef(false);
  const openStartedAtRef = useRef(0);
  const lastDragEndAtRef = useRef(0);
  const scrollLockedRef = useRef(false);

  const items = useMemo(() => buildItems(images, segments), [images, segments]);

  const lockScroll = useCallback(() => {
    if (scrollLockedRef.current) return;
    scrollLockedRef.current = true;
    document.body.classList.add("dg-scroll-lock");
  }, []);

  const unlockScroll = useCallback(() => {
    if (!scrollLockedRef.current) return;
    if (rootRef.current?.getAttribute("data-enlarging") === "true") return;
    scrollLockedRef.current = false;
    document.body.classList.remove("dg-scroll-lock");
  }, []);

  const applyTransform = useCallback((xDegrees, yDegrees) => {
    const sphere = sphereRef.current;
    if (!sphere) return;

    sphere.style.transform = `translateZ(calc(var(--radius) * -1)) rotateX(${xDegrees}deg) rotateY(${yDegrees}deg)`;
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const resizeObserver = new ResizeObserver((entries) => {
      const contentRect = entries[0].contentRect;
      const width = Math.max(1, contentRect.width);
      const height = Math.max(1, contentRect.height);
      const minDimension = Math.min(width, height);
      const maxDimension = Math.max(width, height);
      const aspect = width / height;
      let basis;

      switch (fitBasis) {
        case "min":
          basis = minDimension;
          break;
        case "max":
          basis = maxDimension;
          break;
        case "width":
          basis = width;
          break;
        case "height":
          basis = height;
          break;
        default:
          basis = aspect >= 1.3 ? width : minDimension;
      }

      let radius = basis * fit;
      radius = Math.min(radius, height * 1.35);
      radius = clamp(radius, minRadius, maxRadius);

      const viewerPadding = Math.max(8, Math.round(minDimension * padFactor));
      root.style.setProperty("--radius", `${Math.round(radius)}px`);
      root.style.setProperty("--viewer-pad", `${viewerPadding}px`);
      root.style.setProperty("--overlay-blur-color", overlayBlurColor);
      root.style.setProperty("--tile-radius", imageBorderRadius);
      root.style.setProperty("--enlarge-radius", openedImageBorderRadius);
      root.style.setProperty("--image-filter", grayscale ? "grayscale(1)" : "none");
      applyTransform(rotationRef.current.x, rotationRef.current.y);

      const enlargedOverlay = viewerRef.current?.querySelector(".enlarge");
      if (enlargedOverlay && frameRef.current && mainRef.current) {
        const frameRect = frameRef.current.getBoundingClientRect();
        const mainRect = mainRef.current.getBoundingClientRect();
        const aspectRatio = parseFloat(enlargedOverlay.dataset.aspect || "1");
        const layout = getExpandedLayout(frameRect, aspectRatio);

        enlargedOverlay.style.left = `${frameRect.left - mainRect.left + layout.left}px`;
        enlargedOverlay.style.top = `${frameRect.top - mainRect.top + layout.top}px`;
        enlargedOverlay.style.width = `${layout.width}px`;
        enlargedOverlay.style.height = `${layout.height}px`;
      }
    });

    resizeObserver.observe(root);
    return () => resizeObserver.disconnect();
  }, [
    applyTransform,
    fit,
    fitBasis,
    grayscale,
    imageBorderRadius,
    maxRadius,
    minRadius,
    openedImageBorderRadius,
    overlayBlurColor,
    padFactor,
  ]);

  useEffect(() => {
    applyTransform(rotationRef.current.x, rotationRef.current.y);
  }, [applyTransform]);

  const stopInertia = useCallback(() => {
    if (!inertiaFrameRef.current) return;
    window.cancelAnimationFrame(inertiaFrameRef.current);
    inertiaFrameRef.current = null;
  }, []);

  const startInertia = useCallback(
    (velocityX, velocityY) => {
      const maxVelocity = 1.4;
      let nextVelocityX = clamp(velocityX, -maxVelocity, maxVelocity) * 80;
      let nextVelocityY = clamp(velocityY, -maxVelocity, maxVelocity) * 80;
      let frames = 0;
      const damping = clamp(dragDampening ?? 0.9, 0, 1);
      const frictionMultiplier = 0.94 + 0.055 * damping;
      const stopThreshold = 0.015 - 0.01 * damping;
      const maxFrames = Math.round(90 + 270 * damping);

      const step = () => {
        nextVelocityX *= frictionMultiplier;
        nextVelocityY *= frictionMultiplier;

        if (Math.abs(nextVelocityX) < stopThreshold && Math.abs(nextVelocityY) < stopThreshold) {
          inertiaFrameRef.current = null;
          return;
        }

        if ((frames += 1) > maxFrames) {
          inertiaFrameRef.current = null;
          return;
        }

        const rotationX = clamp(
          rotationRef.current.x - nextVelocityY / 200,
          -maxVerticalRotationDeg,
          maxVerticalRotationDeg
        );
        const rotationY = wrapAngleSigned(rotationRef.current.y + nextVelocityX / 200);

        rotationRef.current = { x: rotationX, y: rotationY };
        applyTransform(rotationX, rotationY);
        inertiaFrameRef.current = window.requestAnimationFrame(step);
      };

      stopInertia();
      inertiaFrameRef.current = window.requestAnimationFrame(step);
    },
    [applyTransform, dragDampening, maxVerticalRotationDeg, stopInertia]
  );

  useGesture(
    {
      onDragStart: ({ event }) => {
        if (focusedElementRef.current) return;
        stopInertia();
        draggingRef.current = true;
        movedRef.current = false;
        startRotationRef.current = { ...rotationRef.current };
        startPositionRef.current = { x: event.clientX, y: event.clientY };
      },
      onDrag: ({ event, last, velocity = [0, 0], direction = [0, 0], movement }) => {
        if (focusedElementRef.current || !draggingRef.current || !startPositionRef.current) {
          return;
        }

        const totalX = event.clientX - startPositionRef.current.x;
        const totalY = event.clientY - startPositionRef.current.y;

        if (!movedRef.current) {
          const distanceSquared = totalX * totalX + totalY * totalY;
          if (distanceSquared > 16) movedRef.current = true;
        }

        const rotationX = clamp(
          startRotationRef.current.x - totalY / dragSensitivity,
          -maxVerticalRotationDeg,
          maxVerticalRotationDeg
        );
        const rotationY = wrapAngleSigned(
          startRotationRef.current.y + totalX / dragSensitivity
        );

        if (rotationRef.current.x !== rotationX || rotationRef.current.y !== rotationY) {
          rotationRef.current = { x: rotationX, y: rotationY };
          applyTransform(rotationX, rotationY);
        }

        if (!last) return;

        draggingRef.current = false;
        let [velocityX, velocityY] = velocity;
        const [directionX, directionY] = direction;
        velocityX *= directionX;
        velocityY *= directionY;

        if (
          Math.abs(velocityX) < 0.001 &&
          Math.abs(velocityY) < 0.001 &&
          Array.isArray(movement)
        ) {
          const [movementX, movementY] = movement;
          velocityX = clamp((movementX / dragSensitivity) * 0.02, -1.2, 1.2);
          velocityY = clamp((movementY / dragSensitivity) * 0.02, -1.2, 1.2);
        }

        if (Math.abs(velocityX) > 0.005 || Math.abs(velocityY) > 0.005) {
          startInertia(velocityX, velocityY);
        }

        if (movedRef.current) {
          lastDragEndAtRef.current = performance.now();
        }

        movedRef.current = false;
      },
    },
    { target: mainRef, eventOptions: { passive: true } }
  );

  useEffect(() => {
    const scrim = scrimRef.current;
    if (!scrim) return undefined;

    const close = () => {
      if (performance.now() - openStartedAtRef.current < 250) return;

      const element = focusedElementRef.current;
      if (!element) return;

      const parent = element.parentElement;
      const overlay = viewerRef.current?.querySelector(".enlarge");
      if (!overlay) return;

      const reference = parent.querySelector(".item__image--reference");
      const originalPosition = originalTilePositionRef.current;

      if (!originalPosition) {
        overlay.remove();
        if (reference) reference.remove();
        parent.style.setProperty("--rot-y-delta", "0deg");
        parent.style.setProperty("--rot-x-delta", "0deg");
        element.style.visibility = "";
        element.style.zIndex = 0;
        focusedElementRef.current = null;
        rootRef.current?.removeAttribute("data-enlarging");
        openingRef.current = false;
        unlockScroll();
        return;
      }

      const currentRect = overlay.getBoundingClientRect();
      const rootRect = rootRef.current.getBoundingClientRect();
      const originalRelative = {
        left: originalPosition.left - rootRect.left,
        top: originalPosition.top - rootRect.top,
        width: originalPosition.width,
        height: originalPosition.height,
      };
      const overlayRelative = {
        left: currentRect.left - rootRect.left,
        top: currentRect.top - rootRect.top,
        width: currentRect.width,
        height: currentRect.height,
      };

      const animatingOverlay = document.createElement("div");
      animatingOverlay.className = "enlarge-closing";
      animatingOverlay.style.cssText = `position:absolute;left:${overlayRelative.left}px;top:${overlayRelative.top}px;width:${overlayRelative.width}px;height:${overlayRelative.height}px;z-index:9999;border-radius:var(--enlarge-radius,32px);overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.35);transition:all ${enlargeTransitionMs}ms ease-out;pointer-events:none;margin:0;transform:none;`;

      const originalImage = overlay.querySelector("img");
      if (originalImage) {
        const clone = originalImage.cloneNode();
        clone.style.cssText = "width:100%;height:100%;object-fit:contain;object-position:center;";
        animatingOverlay.appendChild(clone);
      }

      overlay.remove();
      rootRef.current.appendChild(animatingOverlay);
      void animatingOverlay.getBoundingClientRect();

      window.requestAnimationFrame(() => {
        animatingOverlay.style.left = `${originalRelative.left}px`;
        animatingOverlay.style.top = `${originalRelative.top}px`;
        animatingOverlay.style.width = `${originalRelative.width}px`;
        animatingOverlay.style.height = `${originalRelative.height}px`;
        animatingOverlay.style.opacity = "0";
      });

      const cleanup = () => {
        animatingOverlay.remove();
        originalTilePositionRef.current = null;
        if (reference) reference.remove();
        parent.style.transition = "none";
        element.style.transition = "none";
        parent.style.setProperty("--rot-y-delta", "0deg");
        parent.style.setProperty("--rot-x-delta", "0deg");

        window.requestAnimationFrame(() => {
          element.style.visibility = "";
          element.style.opacity = "0";
          element.style.zIndex = 0;
          focusedElementRef.current = null;
          rootRef.current?.removeAttribute("data-enlarging");

          window.requestAnimationFrame(() => {
            parent.style.transition = "";
            element.style.transition = "opacity 300ms ease-out";

            window.requestAnimationFrame(() => {
              element.style.opacity = "1";
              window.setTimeout(() => {
                element.style.transition = "";
                element.style.opacity = "";
                openingRef.current = false;
                if (
                  !draggingRef.current &&
                  rootRef.current?.getAttribute("data-enlarging") !== "true"
                ) {
                  document.body.classList.remove("dg-scroll-lock");
                }
              }, 300);
            });
          });
        });
      };

      animatingOverlay.addEventListener("transitionend", cleanup, { once: true });
    };

    scrim.addEventListener("click", close);

    const handleKeyDown = (event) => {
      if (event.key === "Escape") close();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      scrim.removeEventListener("click", close);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [enlargeTransitionMs, unlockScroll]);

  const openItemFromElement = useCallback(
    (element) => {
      if (openingRef.current) return;
      openingRef.current = true;
      openStartedAtRef.current = performance.now();
      lockScroll();

      const parent = element.parentElement;
      focusedElementRef.current = element;
      element.setAttribute("data-focused", "true");

      const offsetX = getDataNumber(parent, "offsetX", 0);
      const offsetY = getDataNumber(parent, "offsetY", 0);
      const sizeX = getDataNumber(parent, "sizeX", 2);
      const sizeY = getDataNumber(parent, "sizeY", 2);
      const parentRotation = computeItemBaseRotation(offsetX, offsetY, sizeX, sizeY, segments);
      const parentY = normalizeAngle(parentRotation.rotateY);
      const globalY = normalizeAngle(rotationRef.current.y);
      let rotationY = -(parentY + globalY) % 360;

      if (rotationY < -180) rotationY += 360;

      const rotationX = -parentRotation.rotateX - rotationRef.current.x;
      parent.style.setProperty("--rot-y-delta", `${rotationY}deg`);
      parent.style.setProperty("--rot-x-delta", `${rotationX}deg`);

      const referenceImage = document.createElement("div");
      referenceImage.className = "item__image item__image--reference";
      referenceImage.style.opacity = "0";
      referenceImage.style.transform = `rotateX(${-parentRotation.rotateX}deg) rotateY(${-parentRotation.rotateY}deg)`;
      parent.appendChild(referenceImage);
      void referenceImage.offsetHeight;

      const tileRect = referenceImage.getBoundingClientRect();
      const mainRect = mainRef.current?.getBoundingClientRect();
      const frameRect = frameRef.current?.getBoundingClientRect();

      if (!mainRect || !frameRect || tileRect.width <= 0 || tileRect.height <= 0) {
        openingRef.current = false;
        focusedElementRef.current = null;
        parent.removeChild(referenceImage);
        unlockScroll();
        return;
      }

      originalTilePositionRef.current = {
        left: tileRect.left,
        top: tileRect.top,
        width: tileRect.width,
        height: tileRect.height,
      };

      element.style.visibility = "hidden";
      element.style.zIndex = 0;

      const overlay = document.createElement("div");
      overlay.className = "enlarge";
      overlay.style.position = "absolute";
      overlay.style.left = `${frameRect.left - mainRect.left}px`;
      overlay.style.top = `${frameRect.top - mainRect.top}px`;
      overlay.style.width = `${frameRect.width}px`;
      overlay.style.height = `${frameRect.height}px`;
      overlay.style.opacity = "0";
      overlay.style.zIndex = "30";
      overlay.style.willChange = "transform, opacity";
      overlay.style.transformOrigin = "top left";
      overlay.style.transition = `transform ${enlargeTransitionMs}ms ease, opacity ${enlargeTransitionMs}ms ease`;

      const rawSrc = parent.dataset.src || element.querySelector("img")?.src || "";
      const image = document.createElement("img");
      image.src = rawSrc;
      image.style.objectFit = "contain";
      image.style.objectPosition = "center";
      overlay.appendChild(image);
      viewerRef.current.appendChild(overlay);

      const translateX = tileRect.left - frameRect.left;
      const translateY = tileRect.top - frameRect.top;
      const scaleX = tileRect.width / frameRect.width;
      const scaleY = tileRect.height / frameRect.height;
      const validScaleX = Number.isFinite(scaleX) && scaleX > 0 ? scaleX : 1;
      const validScaleY = Number.isFinite(scaleY) && scaleY > 0 ? scaleY : 1;

      overlay.style.transform = `translate(${translateX}px, ${translateY}px) scale(${validScaleX}, ${validScaleY})`;

      window.setTimeout(() => {
        if (!overlay.parentElement) return;
        overlay.style.opacity = "1";
        overlay.style.transform = "translate(0px, 0px) scale(1, 1)";
        rootRef.current?.setAttribute("data-enlarging", "true");
      }, 16);

      const handleFirstTransitionEnd = (event) => {
        if (event.propertyName !== "transform") return;

        overlay.removeEventListener("transitionend", handleFirstTransitionEnd);
        const sourceImage = element.querySelector("img");
        const aspectRatio =
          sourceImage && sourceImage.naturalWidth > 0 && sourceImage.naturalHeight > 0
            ? sourceImage.naturalWidth / sourceImage.naturalHeight
            : tileRect.width / tileRect.height;
        const layout = getExpandedLayout(frameRect, aspectRatio);

        overlay.dataset.aspect = String(aspectRatio);
        overlay.style.transition = `left ${enlargeTransitionMs}ms ease, top ${enlargeTransitionMs}ms ease, width ${enlargeTransitionMs}ms ease, height ${enlargeTransitionMs}ms ease`;

        window.requestAnimationFrame(() => {
          overlay.style.left = `${frameRect.left - mainRect.left + layout.left}px`;
          overlay.style.top = `${frameRect.top - mainRect.top + layout.top}px`;
          overlay.style.width = `${layout.width}px`;
          overlay.style.height = `${layout.height}px`;
        });
      };

      overlay.addEventListener("transitionend", handleFirstTransitionEnd);
    },
    [
      enlargeTransitionMs,
      lockScroll,
      segments,
      unlockScroll,
    ]
  );

  const onTileClick = useCallback(
    (event) => {
      if (draggingRef.current) return;
      if (movedRef.current) return;
      if (performance.now() - lastDragEndAtRef.current < 80) return;
      if (openingRef.current) return;
      openItemFromElement(event.currentTarget);
    },
    [openItemFromElement]
  );

  const onTilePointerUp = useCallback(
    (event) => {
      if (event.pointerType !== "touch") return;
      if (draggingRef.current) return;
      if (movedRef.current) return;
      if (performance.now() - lastDragEndAtRef.current < 80) return;
      if (openingRef.current) return;
      openItemFromElement(event.currentTarget);
    },
    [openItemFromElement]
  );

  useEffect(
    () => () => {
      document.body.classList.remove("dg-scroll-lock");
      stopInertia();
    },
    [stopInertia]
  );

  return html`
    <div
      ref=${rootRef}
      className=${`sphere-root ${className}`.trim()}
      style=${{
        "--segments-x": segments,
        "--segments-y": segments,
        "--overlay-blur-color": overlayBlurColor,
        "--tile-radius": imageBorderRadius,
        "--enlarge-radius": openedImageBorderRadius,
        "--image-filter": grayscale ? "grayscale(1)" : "none",
      }}
    >
      <main ref=${mainRef} className="sphere-main">
        <div className="stage">
          <div ref=${sphereRef} className="sphere">
            ${items.map(
              (item, index) => html`
                <div
                  key=${`${item.x},${item.y},${index}`}
                  className="item"
                  data-src=${item.src}
                  data-offset-x=${item.x}
                  data-offset-y=${item.y}
                  data-size-x=${item.sizeX}
                  data-size-y=${item.sizeY}
                  style=${{
                    "--offset-x": item.x,
                    "--offset-y": item.y,
                    "--item-size-x": item.sizeX,
                    "--item-size-y": item.sizeY,
                  }}
                >
                  <div
                    className="item__image"
                    role="button"
                    tabIndex="0"
                    aria-label=${item.alt || "Open image"}
                    onClick=${onTileClick}
                    onPointerUp=${onTilePointerUp}
                  >
                    <img src=${item.src} draggable="false" alt=${item.alt} />
                  </div>
                </div>
              `
            )}
          </div>
        </div>

        <div className="overlay"></div>
        <div className="overlay overlay--blur"></div>
        <div className="edge-fade edge-fade--top"></div>
        <div className="edge-fade edge-fade--bottom"></div>

        <div className="viewer" ref=${viewerRef}>
          <div ref=${scrimRef} className="scrim"></div>
          <div ref=${frameRef} className="frame"></div>
        </div>
      </main>
    </div>
  `;
}

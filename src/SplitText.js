import { React } from "./lib.js";
import { gsap } from "https://esm.sh/gsap@3.12.5";

const { createElement, useEffect, useMemo, useRef, useState } = React;

function buildTransformString(config) {
  const transforms = [];

  if (config.x != null || config.y != null || config.z != null) {
    transforms.push(
      `translate3d(${config.x ?? 0}px, ${config.y ?? 0}px, ${config.z ?? 0}px)`
    );
  }

  if (config.rotate != null) {
    transforms.push(`rotate(${config.rotate}deg)`);
  }

  if (config.rotateX != null) {
    transforms.push(`rotateX(${config.rotateX}deg)`);
  }

  if (config.rotateY != null) {
    transforms.push(`rotateY(${config.rotateY}deg)`);
  }

  if (config.scale != null) {
    transforms.push(`scale(${config.scale})`);
  }

  return transforms.join(" ");
}

function buildInitialUnitStyle(from) {
  const style = {};
  const transform = buildTransformString(from);

  if (from.opacity != null) {
    style.opacity = from.opacity;
  }

  if (transform) {
    style.transform = transform;
    style.transformOrigin = "50% 100%";
  }

  if (from.filter != null) {
    style.filter = from.filter;
  }

  return style;
}

function normalizeTextUnits(text, splitType) {
  if (!text) return [];

  if (splitType.includes("words") && !splitType.includes("chars")) {
    return text.split(/(\s+)/).map((part, index) => ({
      key: `${part}-${index}`,
      value: part === " " ? "\u00A0" : part,
      animate: part.trim().length > 0,
    }));
  }

  return Array.from(text).map((char, index) => ({
    key: `${char}-${index}`,
    value: char === " " ? "\u00A0" : char,
    animate: char.trim().length > 0,
  }));
}

export default function SplitText({
  text = "",
  className = "",
  delay = 50,
  duration = 1.25,
  ease = "power3.out",
  splitType = "chars",
  from = { opacity: 0, y: 40 },
  to = { opacity: 1, y: 0 },
  threshold = 0.1,
  rootMargin = "-100px",
  textAlign = "left",
  tag = "p",
  initialDelay = 0,
  respectReducedMotion = true,
  onLetterAnimationComplete,
}) {
  const ref = useRef(null);
  const animationCompletedRef = useRef(false);
  const onCompleteRef = useRef(onLetterAnimationComplete);
  const [fontsLoaded, setFontsLoaded] = useState(false);

  const units = useMemo(
    () => normalizeTextUnits(text, splitType),
    [splitType, text]
  );

  useEffect(() => {
    onCompleteRef.current = onLetterAnimationComplete;
  }, [onLetterAnimationComplete]);

  useEffect(() => {
    if (!document.fonts || document.fonts.status === "loaded") {
      setFontsLoaded(true);
      return undefined;
    }

    let cancelled = false;

    document.fonts.ready.then(() => {
      if (!cancelled) setFontsLoaded(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const node = ref.current;
    if (!node || !fontsLoaded || !text || animationCompletedRef.current) {
      return undefined;
    }

    const reduceMotion =
      respectReducedMotion &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const targets = Array.from(node.querySelectorAll("[data-split-animate='true']"));

    if (!targets.length) return undefined;

    if (reduceMotion) {
      gsap.set(targets, {
        opacity: 1,
        x: 0,
        y: 0,
        clearProps: "transform,filter,opacity",
      });
      animationCompletedRef.current = true;
      onCompleteRef.current?.();
      return undefined;
    }

    const animateTargets = () =>
      gsap.fromTo(
        targets,
        { ...from },
        {
          ...to,
          duration,
          ease,
          delay: initialDelay / 1000,
          stagger: delay / 1000,
          onComplete: () => {
            animationCompletedRef.current = true;
            onCompleteRef.current?.();
          },
          clearProps: "transform,filter,opacity",
        }
      );

    let observer;
    let timeoutId;
    let tween;

    if (threshold <= 0) {
      timeoutId = window.setTimeout(() => {
        tween = animateTargets();
      }, 24);
    } else {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;

            observer.disconnect();
            tween = animateTargets();
          });
        },
        { threshold, rootMargin }
      );

      observer.observe(node);
    }

    return () => {
      if (observer) observer.disconnect();
      if (timeoutId) window.clearTimeout(timeoutId);
      if (tween) tween.kill();
      gsap.killTweensOf(targets);
    };
  }, [
    delay,
    duration,
    ease,
    fontsLoaded,
    from,
    initialDelay,
    rootMargin,
    respectReducedMotion,
    text,
    threshold,
    to,
  ]);

  return createElement(
    tag || "p",
    {
      ref,
      className: `split-parent ${className}`.trim(),
      style: {
        textAlign,
        overflow: "hidden",
        display: "inline-block",
        whiteSpace: "pre-wrap",
        wordBreak: "normal",
        willChange: "transform, opacity",
      },
      "aria-label": text,
    },
    createElement(
      "span",
      {
        className: "split-text-content",
        "aria-hidden": "true",
      },
      units.map((unit) =>
        createElement(
          "span",
          {
            key: unit.key,
            className: unit.animate ? "split-unit" : "split-whitespace",
            "data-split-animate": unit.animate ? "true" : "false",
            style: unit.animate ? buildInitialUnitStyle(from) : undefined,
          },
          unit.value
        )
      )
    )
  );
}

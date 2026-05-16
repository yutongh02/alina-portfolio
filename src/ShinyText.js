import { React, html } from "./lib.js";

const { useEffect, useRef, useState } = React;

export default function ShinyText({
  text,
  disabled = false,
  speed = 2,
  className = "",
  color = "#b5b5b5",
  shineColor = "#ffffff",
  spread = 120,
  yoyo = false,
  pauseOnHover = false,
  direction = "left",
  delay = 0,
}) {
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(direction === "left" ? 0 : 100);
  const elapsedRef = useRef(0);
  const lastTimeRef = useRef(null);
  const directionRef = useRef(direction === "left" ? 1 : -1);

  useEffect(() => {
    directionRef.current = direction === "left" ? 1 : -1;
    elapsedRef.current = 0;
    lastTimeRef.current = null;
    setProgress(direction === "left" ? 0 : 100);
  }, [direction]);

  useEffect(() => {
    if (disabled) return undefined;

    const animationDuration = speed * 1000;
    const delayDuration = delay * 1000;
    let frameId = 0;

    const update = (time) => {
      if (isPaused) {
        lastTimeRef.current = null;
        frameId = window.requestAnimationFrame(update);
        return;
      }

      if (lastTimeRef.current === null) {
        lastTimeRef.current = time;
        frameId = window.requestAnimationFrame(update);
        return;
      }

      const deltaTime = time - lastTimeRef.current;
      lastTimeRef.current = time;
      elapsedRef.current += deltaTime;

      let nextProgress = progress;

      if (yoyo) {
        const cycleDuration = animationDuration + delayDuration;
        const fullCycle = cycleDuration * 2;
        const cycleTime = elapsedRef.current % fullCycle;

        if (cycleTime < animationDuration) {
          const phase = (cycleTime / animationDuration) * 100;
          nextProgress = directionRef.current === 1 ? phase : 100 - phase;
        } else if (cycleTime < cycleDuration) {
          nextProgress = directionRef.current === 1 ? 100 : 0;
        } else if (cycleTime < cycleDuration + animationDuration) {
          const reverseTime = cycleTime - cycleDuration;
          const phase = 100 - (reverseTime / animationDuration) * 100;
          nextProgress = directionRef.current === 1 ? phase : 100 - phase;
        } else {
          nextProgress = directionRef.current === 1 ? 0 : 100;
        }
      } else {
        const cycleDuration = animationDuration + delayDuration;
        const cycleTime = elapsedRef.current % cycleDuration;

        if (cycleTime < animationDuration) {
          const phase = (cycleTime / animationDuration) * 100;
          nextProgress = directionRef.current === 1 ? phase : 100 - phase;
        } else {
          nextProgress = directionRef.current === 1 ? 100 : 0;
        }
      }

      setProgress(nextProgress);
      frameId = window.requestAnimationFrame(update);
    };

    frameId = window.requestAnimationFrame(update);
    return () => window.cancelAnimationFrame(frameId);
  }, [delay, disabled, isPaused, progress, speed, yoyo]);

  const backgroundPosition = `${150 - progress * 2}% center`;
  const style = disabled
    ? { color }
    : {
        backgroundImage: `linear-gradient(${spread}deg, ${color} 0%, ${color} 35%, ${shineColor} 50%, ${color} 65%, ${color} 100%)`,
        backgroundSize: "200% auto",
        backgroundPosition,
        WebkitBackgroundClip: "text",
        backgroundClip: "text",
        WebkitTextFillColor: "transparent",
        color: "transparent",
      };

  const handleMouseEnter = () => {
    if (pauseOnHover) setIsPaused(true);
  };

  const handleMouseLeave = () => {
    if (pauseOnHover) setIsPaused(false);
  };

  return html`
    <span
      className=${`shiny-text ${className}`.trim()}
      style=${style}
      onMouseEnter=${handleMouseEnter}
      onMouseLeave=${handleMouseLeave}
    >
      ${text}
    </span>
  `;
}

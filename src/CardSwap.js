import { React, html } from "./lib.js";
import { gsap } from "https://esm.sh/gsap@3.12.5";

const {
  Children,
  cloneElement,
  createRef,
  createElement,
  forwardRef,
  isValidElement,
  useEffect,
  useMemo,
  useRef,
} = React;

export const Card = forwardRef(
  ({ customClass, className = "", children, ...rest }, ref) =>
    createElement(
      "div",
      {
        ...rest,
        ref,
        className: `card-swap-card ${customClass ?? ""} ${className}`.trim(),
      },
      children
    )
);

Card.displayName = "Card";

const makeSlot = (index, distanceX, distanceY, total) => ({
  x: index * distanceX,
  y: -index * distanceY,
  z: -index * distanceX * 1.5,
  zIndex: total - index,
});

const placeNow = (element, slot, skewAmount) =>
  gsap.set(element, {
    x: slot.x,
    y: slot.y,
    z: slot.z,
    xPercent: -50,
    yPercent: -50,
    skewY: skewAmount,
    transformOrigin: "center center",
    zIndex: slot.zIndex,
    force3D: true,
  });

export default function CardSwap({
  width = 500,
  height = 400,
  cardDistance = 60,
  verticalDistance = 70,
  delay = 5000,
  pauseOnHover = false,
  onCardClick,
  skewAmount = 6,
  easing = "elastic",
  children,
}) {
  const config =
    easing === "elastic"
      ? {
          ease: "elastic.out(0.6,0.9)",
          durationDrop: 2,
          durationMove: 2,
          durationReturn: 2,
          promoteOverlap: 0.9,
          returnDelay: 0.05,
        }
      : {
          ease: "power1.inOut",
          durationDrop: 0.8,
          durationMove: 0.8,
          durationReturn: 0.8,
          promoteOverlap: 0.45,
          returnDelay: 0.2,
        };

  const childArray = useMemo(() => Children.toArray(children), [children]);
  const refs = useMemo(
    () => childArray.map(() => createRef()),
    [childArray.length]
  );
  const orderRef = useRef(Array.from({ length: childArray.length }, (_, index) => index));
  const timelineRef = useRef(null);
  const intervalRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    const total = refs.length;
    refs.forEach((ref, index) =>
      placeNow(ref.current, makeSlot(index, cardDistance, verticalDistance, total), skewAmount)
    );

    const swap = () => {
      if (orderRef.current.length < 2) return;

      const [front, ...rest] = orderRef.current;
      const frontElement = refs[front].current;
      const timeline = gsap.timeline();
      timelineRef.current = timeline;

      timeline.to(frontElement, {
        y: "+=500",
        duration: config.durationDrop,
        ease: config.ease,
      });

      timeline.addLabel("promote", `-=${config.durationDrop * config.promoteOverlap}`);

      rest.forEach((itemIndex, index) => {
        const element = refs[itemIndex].current;
        const slot = makeSlot(index, cardDistance, verticalDistance, refs.length);

        timeline.set(element, { zIndex: slot.zIndex }, "promote");
        timeline.to(
          element,
          {
            x: slot.x,
            y: slot.y,
            z: slot.z,
            duration: config.durationMove,
            ease: config.ease,
          },
          `promote+=${index * 0.15}`
        );
      });

      const backSlot = makeSlot(
        refs.length - 1,
        cardDistance,
        verticalDistance,
        refs.length
      );

      timeline.addLabel("return", `promote+=${config.durationMove * config.returnDelay}`);
      timeline.call(
        () => {
          gsap.set(frontElement, { zIndex: backSlot.zIndex });
        },
        undefined,
        "return"
      );
      timeline.to(
        frontElement,
        {
          x: backSlot.x,
          y: backSlot.y,
          z: backSlot.z,
          duration: config.durationReturn,
          ease: config.ease,
        },
        "return"
      );
      timeline.call(() => {
        orderRef.current = [...rest, front];
      });
    };

    swap();
    intervalRef.current = window.setInterval(swap, delay);

    if (pauseOnHover) {
      const node = containerRef.current;
      const pause = () => {
        timelineRef.current?.pause();
        window.clearInterval(intervalRef.current);
      };
      const resume = () => {
        timelineRef.current?.play();
        intervalRef.current = window.setInterval(swap, delay);
      };

      node.addEventListener("mouseenter", pause);
      node.addEventListener("mouseleave", resume);

      return () => {
        node.removeEventListener("mouseenter", pause);
        node.removeEventListener("mouseleave", resume);
        window.clearInterval(intervalRef.current);
      };
    }

    return () => window.clearInterval(intervalRef.current);
  }, [
    cardDistance,
    verticalDistance,
    delay,
    pauseOnHover,
    skewAmount,
    easing,
    refs,
    config.durationDrop,
    config.durationMove,
    config.durationReturn,
    config.ease,
    config.promoteOverlap,
    config.returnDelay,
  ]);

  const renderedChildren = childArray.map((child, index) => {
    if (!isValidElement(child)) return child;

    return cloneElement(child, {
      key: index,
      ref: refs[index],
      style: { width, height, ...(child.props.style ?? {}) },
      onClick: (event) => {
        child.props.onClick?.(event);
        onCardClick?.(index);
      },
    });
  });

  return html`
    <div
      ref=${containerRef}
      className="card-swap-container"
      style=${{ width, height }}
    >
      ${renderedChildren}
    </div>
  `;
}

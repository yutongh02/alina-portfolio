import { React, html } from "./lib.js";
import {
  navItems,
  timelineItems,
  skillRows,
  fragments,
  xhsNotes,
  contactLinks,
} from "./content.js";
import { Reveal, SectionHeading, SectionTag } from "./components.js";
import TextType from "./TextType.js";
import SplitText from "./SplitText.js";
import MetaBalls from "./MetaBalls.js";
import OrbitImages from "./OrbitImages.js";
import DomeGallery from "./DomeGallery.js";
import CardSwap, { Card } from "./CardSwap.js";
import CircularGallery from "./CircularGallery.js";
import ShinyText from "./ShinyText.js";

const { useEffect, useRef, useState } = React;

const THEME_STORAGE_KEY = "alina-archive-theme-v2";
const heroBallLayouts = [
  { x: "20%", y: "18%", size: "6.15rem" },
  { x: "73%", y: "16%", size: "8.05rem" },
  { x: "44%", y: "35%", size: "5.85rem" },
  { x: "79%", y: "49%", size: "6.45rem" },
  { x: "23%", y: "67%", size: "7.05rem" },
  { x: "64%", y: "79%", size: "6.3rem" },
];
const contactBallLayouts = [
  { x: "26%", y: "23%", size: "6rem" },
  { x: "73%", y: "21%", size: "6.7rem" },
  { x: "28%", y: "71%", size: "6.15rem" },
  { x: "74%", y: "74%", size: "6.45rem" },
];
const xhsNotesLight = [
  {
    label: "Shanghai Food Note",
    images: [
      "./assets/xhs/light/l1.webp",
      "./assets/xhs/light/l2.webp",
      "./assets/xhs/light/l3.webp",
    ],
  },
  {
    label: "DMV Dessert List",
    images: ["./assets/xhs/light/l4.webp", "./assets/xhs/light/l5.webp"],
  },
  {
    label: "Austin Travel Guide",
    images: ["./assets/xhs/light/l6.webp", "./assets/xhs/light/l7.webp"],
  },
];
const aboutCurrentSegments = [
  { text: "Currently, I am studying Applied Data Science at the " },
  { text: "University of Chicago", className: "about-current-keyword" },
  {
    text:
      " and working on a capstone project with UChicago Medicine, building an NLP/LLM-based workflow for semi-automated out-of-hospital cardiac arrest (OHCA) registry data extraction.\n\nFrom research labs to industry teams, and from startup environments to ",
  },
  { text: "Apple", className: "about-current-keyword" },
  {
    text:
      "’s global operations, my work has moved across clinical data, automotive data, customer service tickets, digital payments, and ",
  },
  { text: "AI-driven workflows", className: "about-current-keyword" },
  {
    text:
      ". A shared curiosity guided me along the way: How does this system work? What should we measure? How can AI improve the process? Over time, these questions began to connect. I’ve learned to translate messy problems into structured data questions, connect technical solutions with business goals, and build automated pipelines that help systems move better.\n\nI’m still exploring what’s next.",
  },
];
const experienceOrbitImages = [
  {
    src: "./assets/experience-photos/chenlab-source.webp",
    alt: "Research badge from the Center of Excellence in Molecular Cell Science",
    position: "50% 46%",
  },
  {
    src: "./assets/experience-photos/wisco2.webp",
    alt: "University of Wisconsin graduation portrait",
    position: "50% 42%",
  },
  {
    src: "./assets/experience-photos/spanlab.webp",
    alt: "SPAN Lab workstation",
    position: "50% 28%",
  },
  {
    src: "./assets/experience-photos/wisco-source.webp",
    alt: "University of Wisconsin graduation evening",
    position: "47% 34%",
  },
  {
    src: "./assets/experience-photos/apple-converted.webp",
    alt: "Apple desk and badge",
    position: "58% 46%",
  },
  {
    src: "./assets/experience-photos/uchi-converted.webp",
    alt: "University of Chicago campus sign",
    position: "54% 44%",
  },
];
const momentFallbackFiles = {
  27: "27.JPG.webp",
  28: "28.HEIC.webp",
  30: "30.jpg.webp",
  31: "31.HEIC.webp",
  32: "32.JPG.webp",
  33: "33.HEIC.webp",
  44: "44.JPG.webp",
  45: "45.jpg.webp",
  46: "46.HEIC.webp",
  47: "47.JPG.webp",
  48: "48.HEIC.webp",
  49: "49.HEIC.webp",
  50: "50.HEIC.webp",
  51: "51.JPG.webp",
  52: "52.HEIC.webp",
  53: "53.HEIC.webp",
  54: "54.JPG.webp",
  56: "56.HEIC.webp",
  57: "57.JPG.webp",
  58: "58.JPG.webp",
  64: "64.jpeg.webp",
  65: "65.jpeg.webp",
  66: "66.JPG.webp",
  67: "67.jpeg.webp",
  68: "68.jpeg.webp",
  69: "69.JPG.webp",
  70: "70.jpg.webp",
  71: "71.JPG.webp",
  72: "72.JPG.webp",
  74: "74.JPG.webp",
};

const momentDomeImages = Array.from({ length: 74 }, (_value, index) => index + 1)
  .filter((imageNumber) => imageNumber !== 73)
  .map((imageNumber) => {
    const paddedNumber = String(imageNumber).padStart(2, "0");

    return {
      src: momentFallbackFiles[imageNumber]
        ? `./assets/moments-dome/${momentFallbackFiles[imageNumber]}`
        : `./assets/moments-dome/${paddedNumber}.webp`,
      alt: `Moment ${imageNumber}`,
    };
  });

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function buildSmoothPath(points) {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let path = `M ${points[0].x} ${points[0].y}`;

  for (let index = 1; index < points.length - 1; index += 1) {
    const currentPoint = points[index];
    const nextPoint = points[index + 1];
    const midpointX = (currentPoint.x + nextPoint.x) / 2;
    const midpointY = (currentPoint.y + nextPoint.y) / 2;

    path += ` Q ${currentPoint.x} ${currentPoint.y}, ${midpointX} ${midpointY}`;
  }

  const lastPoint = points[points.length - 1];
  path += ` T ${lastPoint.x} ${lastPoint.y}`;

  return path;
}

function buildExperienceRipplePath(pointerX, amplitude, direction, isActive) {
  const width = 1000;
  const baseline = 17;
  const spread = 158;
  const clampedX = clamp(pointerX, spread * 1.4, width - spread * 1.4);

  if (!isActive) {
    return `M 0 ${baseline} L ${width} ${baseline}`;
  }

  const points = [];
  const segments = 34;

  for (let index = 0; index <= segments; index += 1) {
    const x = (width / segments) * index;
    const normalized = (x - clampedX) / spread;
    const fishEye =
      (1 - normalized * normalized) * Math.exp(-0.92 * normalized * normalized);
    const springTail =
      normalized * Math.exp(-1.45 * normalized * normalized) * 0.26;
    const y =
      baseline +
      direction * amplitude * fishEye +
      direction * amplitude * springTail;

    points.push({
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(2)),
    });
  }

  return buildSmoothPath(points);
}

function useRippleLineInteraction() {
  const [ripple, setRipple] = useState({
    active: false,
    x: 500,
    y: 0.3,
    intensity: 0,
  });
  const containerRef = useRef(null);
  const targetRef = useRef({
    active: false,
    x: 500,
    y: 0.3,
    intensity: 0,
  });
  const springRef = useRef({
    x: 500,
    y: 0.3,
    intensity: 0,
    velocityX: 0,
    velocityY: 0,
    velocityIntensity: 0,
  });

  useEffect(() => {
    let frameId = 0;

    const updateSpring = () => {
      const target = targetRef.current;
      const spring = springRef.current;
      const tension = 0.14;
      const damping = 0.78;

      spring.velocityX =
        (spring.velocityX + (target.x - spring.x) * tension) * damping;
      spring.velocityY =
        (spring.velocityY + (target.y - spring.y) * tension) * damping;
      spring.velocityIntensity =
        (spring.velocityIntensity + (target.intensity - spring.intensity) * 0.13) *
        0.8;

      spring.x += spring.velocityX;
      spring.y += spring.velocityY;
      spring.intensity += spring.velocityIntensity;

      const isActive = target.active || spring.intensity > 0.2;

      setRipple({
        active: isActive,
        x: spring.x,
        y: spring.y,
        intensity: spring.intensity,
      });

      frameId = window.requestAnimationFrame(updateSpring);
    };

    frameId = window.requestAnimationFrame(updateSpring);
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  const handlePointerMove = (event) => {
    const node = containerRef.current;
    if (!node) return;

    const rect = node.getBoundingClientRect();
    const nextX = ((event.clientX - rect.left) / rect.width) * 1000;
    const nextY = (event.clientY - rect.top) / rect.height;

    targetRef.current = {
      active: true,
      x: nextX,
      y: clamp(nextY, 0, 1),
      intensity: 17 + (1 - clamp(nextY * 1.08, 0, 1)) * 18,
    };
  };

  const handlePointerLeave = () => {
    targetRef.current = {
      ...targetRef.current,
      active: false,
      intensity: 0,
    };
  };

  return {
    containerRef,
    ripple,
    handlePointerMove,
    handlePointerLeave,
  };
}

function RippleDivider({
  className = "",
  drawDuration = 950,
  drawDelay = 0,
  startOnVisible = false,
}) {
  const {
    containerRef,
    ripple,
    handlePointerMove,
    handlePointerLeave,
  } = useRippleLineInteraction();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (!startOnVisible) {
      const timeoutId = window.setTimeout(() => setIsVisible(true), 42);
      return () => window.clearTimeout(timeoutId);
    }

    const node = containerRef.current;
    if (!node) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.28 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [containerRef, startOnVisible]);

  const direction = ripple.y < 0.36 ? -1 : 1;
  const path = buildExperienceRipplePath(
    ripple.x,
    ripple.intensity,
    direction,
    ripple.active
  );

  return html`
    <div
      ref=${containerRef}
      className=${`ripple-divider ${isVisible ? "is-visible" : ""} ${className}`.trim()}
      style=${{
        "--divider-draw-duration": `${drawDuration}ms`,
        "--divider-draw-delay": `${drawDelay}ms`,
      }}
      onPointerMove=${handlePointerMove}
      onPointerEnter=${handlePointerMove}
      onPointerLeave=${handlePointerLeave}
    >
      <svg
        className="ripple-divider-line"
        viewBox="0 0 1000 34"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d=${path} pathLength="1"></path>
      </svg>
    </div>
  `;
}

function ExperienceRow({ item }) {
  const {
    containerRef,
    ripple,
    handlePointerMove,
    handlePointerLeave,
  } = useRippleLineInteraction();

  const direction = ripple.y < 0.36 ? -1 : 1;
  const path = buildExperienceRipplePath(
    ripple.x,
    ripple.intensity,
    direction,
    ripple.active
  );

  return html`
    <div
      ref=${containerRef}
      className="experience-row"
      onPointerMove=${handlePointerMove}
      onPointerEnter=${handlePointerMove}
      onPointerLeave=${handlePointerLeave}
    >
      <svg
        className="experience-line"
        viewBox="0 0 1000 34"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d=${path} pathLength="1"></path>
      </svg>
      <div className="experience-row-copy">
        <span className="experience-date">${item.date}</span>
        <span className="experience-role">${item.title}</span>
        <span className="experience-place">${item.detail}</span>
      </div>
    </div>
  `;
}

function getInitialTheme() {
  if (typeof window === "undefined") return "dark";

  let initialTheme = "dark";

  try {
    const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (storedTheme === "dark" || storedTheme === "light") {
      initialTheme = storedTheme;
    }
  } catch (_error) {
    // Ignore storage access issues and fall back to the default theme.
  }

  document.documentElement.dataset.theme = initialTheme;

  return initialTheme;
}

function Navigation({ theme, onToggleTheme }) {
  return html`
    <header className="site-header">
      <button
        type="button"
        className=${`theme-toggle ${theme === "light" ? "is-light" : "is-dark"}`}
        onClick=${onToggleTheme}
        role="switch"
        aria-checked=${theme === "light"}
        aria-label=${theme === "dark"
          ? "Switch to light theme"
          : "Switch to dark theme"}
      >
        <span className="theme-toggle-shell" aria-hidden="true">
          <span className="theme-toggle-thumb"></span>
          <span className="theme-toggle-glyph theme-toggle-glyph-sun"></span>
          <span className="theme-toggle-glyph theme-toggle-glyph-moon"></span>
        </span>
      </button>
      <${RippleDivider}
        className="site-header-divider"
        drawDuration=${1580}
        drawDelay=${180}
      />
    </header>
  `;
}

function HeroSection({ theme }) {
  const metaBallColor = theme === "dark" ? "#b9c9ff" : "#93a4ed";
  const cursorBallColor = theme === "dark" ? "#eef2ff" : "#c3cffd";
  const [showHeroSubtitle, setShowHeroSubtitle] = useState(false);

  return html`
    <section className="hero section" id="top">
      <div className="hero-liquid-field" aria-hidden="true">
        <${MetaBalls}
          className="hero-metaballs"
          color=${metaBallColor}
          cursorBallColor=${cursorBallColor}
          cursorBallSize=${2.25}
          ballCount=${18}
          animationSize=${28}
          enableMouseInteraction=${false}
          enableTransparency=${true}
          hoverSmoothness=${0.06}
          clumpFactor=${1.52}
          speed=${0.23}
        />
      </div>
      <div className="hero-copy">
        <h1 className="hero-title">
          <${SplitText}
            tag="span"
            text="Hello World!"
            className="hero-title-primary"
            delay=${58}
            duration=${1.02}
            ease="power3.out"
            splitType="chars"
            from=${{ opacity: 0, y: 58, rotateX: -88, scale: 0.94, filter: "blur(8px)" }}
            to=${{ opacity: 1, y: 0, rotateX: 0, scale: 1, filter: "blur(0px)" }}
            threshold=${0}
            rootMargin="0px"
            textAlign="left"
            initialDelay=${900}
            respectReducedMotion=${false}
          />
          <${SplitText}
            tag="span"
            text="I am Alina."
            className="hero-title-accent"
            delay=${60}
            duration=${1.05}
            ease="power3.out"
            splitType="chars"
            from=${{ opacity: 0, y: 58, rotateX: -88, scale: 0.94, filter: "blur(8px)" }}
            to=${{ opacity: 1, y: 0, rotateX: 0, scale: 1, filter: "blur(0px)" }}
            threshold=${0}
            rootMargin="0px"
            textAlign="left"
            initialDelay=${1680}
            respectReducedMotion=${false}
            onLetterAnimationComplete=${() => setShowHeroSubtitle(true)}
          />
        </h1>
        ${showHeroSubtitle
          ? html`
              <${TextType}
                key="hero-subtitle"
                as="p"
                className="hero-subtitle"
                text=${`I take shape in between.\n\nI observe, build, and keep becoming — turning messy signals into useful tools, and quiet moments into something worth remembering.`}
                typingSpeed=${48}
                initialDelay=${160}
                pauseDuration=${1800}
                deletingSpeed=${30}
                loop=${false}
                showCursor=${true}
                cursorCharacter="|"
                cursorClassName="hero-subtitle-cursor"
                variableSpeed=${{ min: 34, max: 78 }}
              />
            `
          : null}
      </div>
      <nav className="hero-side-nav" aria-label="Primary">
        ${navItems.map(
          (item, index) => {
            const layout = heroBallLayouts[index];

            return html`
              <a
                key=${item.href}
                href=${item.href}
                className="hero-ball-link"
                style=${{
                  "--ball-x": layout.x,
                  "--ball-y": layout.y,
                  "--ball-size": layout.size,
                }}
              >
                <span>${item.label}</span>
              </a>
            `;
          }
        )}
      </nav>
    </section>
  `;
}

function SkillGlyph({ type }) {
  const props = {
    className: "skill-glyph",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.7",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
  };

  const glyphs = {
    Python: [
      html`<path d="M8 7.5h4.5a2.5 2.5 0 0 1 2.5 2.5v1.5H9.5A2.5 2.5 0 0 0 7 14v1.5A2.5 2.5 0 0 0 9.5 18H14" />`,
      html`<path d="M16 16.5h-4.5A2.5 2.5 0 0 1 9 14v-1.5h5.5A2.5 2.5 0 0 0 17 10V8.5A2.5 2.5 0 0 0 14.5 6H10" />`,
      html`<circle cx="10.1" cy="9.1" r="0.65" fill="currentColor" stroke="none" />`,
      html`<circle cx="13.9" cy="14.9" r="0.65" fill="currentColor" stroke="none" />`,
    ],
    R: [
      html`<path d="M6.5 15.5c-1.4-2.5-.7-5.7 1.8-7.3 3.1-2 8.3-1.4 10.6.2 1.5 1 1.4 2.7-.2 3.5-2 1.1-5.9 1.4-9.6 1.1" />`,
      html`<path d="M12 13l4.7 5" />`,
      html`<path d="M9 8.5l.2 7.5" />`,
    ],
    SQL: [
      html`<ellipse cx="12" cy="6.5" rx="6" ry="2.6" />`,
      html`<path d="M6 6.5v4.5c0 1.4 2.7 2.6 6 2.6s6-1.2 6-2.6V6.5" />`,
      html`<path d="M6 11v4.5c0 1.4 2.7 2.6 6 2.6s6-1.2 6-2.6V11" />`,
    ],
    EDA: [
      html`<circle cx="10" cy="10" r="4.2" />`,
      html`<path d="M13.2 13.2 18 18" />`,
      html`<path d="M8.3 10h3.4" />`,
      html`<path d="M10 8.3v3.4" />`,
    ],
    "Machine Learning": [
      html`<circle cx="7" cy="8" r="1.4" />`,
      html`<circle cx="17" cy="7" r="1.4" />`,
      html`<circle cx="12" cy="12" r="1.4" />`,
      html`<circle cx="8" cy="17" r="1.4" />`,
      html`<circle cx="17" cy="17" r="1.4" />`,
      html`<path d="M8.2 8.8 10.8 11" />`,
      html`<path d="M15.8 7.8 13.3 10.9" />`,
      html`<path d="M12 13.4 8.8 15.8" />`,
      html`<path d="M13.2 13.3 16 15.7" />`,
    ],
    "Time Series": [
      html`<path d="M5 17.5h14" />`,
      html`<path d="M6 15 10 11l3 2 5-6" />`,
      html`<path d="M18 7v3h-3" />`,
    ],
    BI: [
      html`<path d="M6 17V11" />`,
      html`<path d="M11 17V7" />`,
      html`<path d="M16 17v-5" />`,
      html`<path d="M19 17V9" />`,
    ],
    NLP: [
      html`<path d="M6.5 7.5h11a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-6l-3.6 2.2.8-2.2h-2.2a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2Z" />`,
      html`<path d="M8.7 11.2h6.6" />`,
      html`<path d="M8.7 13.9h4.8" />`,
    ],
    LLMs: [
      html`<path d="M7 8.5h6.5A2.5 2.5 0 0 1 16 11v1.5H9.5A2.5 2.5 0 0 0 7 15v.5A2.5 2.5 0 0 0 9.5 18H12" />`,
      html`<path d="M17 8v8" />`,
      html`<path d="M17 12h3" />`,
      html`<path d="M18.4 9.6 21 12l-2.6 2.4" />`,
    ],
    RAG: [
      html`<path d="M8 7.5h6l2 2V17a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 17V9A1.5 1.5 0 0 1 8 7.5Z" />`,
      html`<path d="M14 7.5V10h2.5" />`,
      html`<path d="M10.2 12.3h3.6" />`,
      html`<path d="M10.2 14.8h3.6" />`,
      html`<path d="M18.2 8.6 19 10.3l1.7.8-1.7.8-.8 1.7-.8-1.7-1.7-.8 1.7-.8Z" />`,
    ],
    "Prompt Engineering": [
      html`<path d="M7.5 7.5h8a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-4.3L8 19l1-2.5H7.5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2Z" />`,
      html`<path d="M12.2 9.2 13 11l1.8.8-1.8.8-.8 1.8-.8-1.8-1.8-.8 1.8-.8Z" />`,
    ],
    GCP: [
      html`<path d="M8.5 16.8H17a3 3 0 0 0 .4-6 4.6 4.6 0 0 0-8.7-1.4 3.3 3.3 0 0 0-.2 6.6Z" />`,
      html`<path d="M10.4 13.8h3.2" />`,
    ],
    "Cloud Storage": [
      html`<path d="M8.5 14.5H17a3 3 0 0 0 .4-6 4.6 4.6 0 0 0-8.7-1.4 3.3 3.3 0 0 0-.2 6.6Z" />`,
      html`<path d="M9.5 15.5h6v2.8h-6z" />`,
    ],
    Parquet: [
      html`<rect x="6.5" y="6.5" width="11" height="11" rx="1.6" />`,
      html`<path d="M10.2 6.5v11" />`,
      html`<path d="M13.8 6.5v11" />`,
      html`<path d="M6.5 10.2h11" />`,
      html`<path d="M6.5 13.8h11" />`,
    ],
  };

  return html`<svg ...${props}>${glyphs[type] || glyphs.BI}</svg>`;
}

function AboutSection({ theme }) {
  const portraitSrc =
    theme === "dark"
      ? "./assets/alina-portrait-dark.webp"
      : "./assets/alina-portrait-transparent.webp";

  return html`
    <section className="section about-section" id="about">
      <${Reveal} className="about-grid">
        <div className="about-copy">
          <${SectionTag}>About</${SectionTag}>
          <h2>Finally, it "clicks"</h2>
          <div className="descriptor-line">
            <span>Data translator</span>
            <span>Strategy minded</span>
            <span>AI curious</span>
            <span>Problem framer</span>
          </div>
          <div className="about-current">
            <${TextType}
              as="div"
              className="about-current-copy"
              segments=${aboutCurrentSegments}
              typingSpeed=${22}
              initialDelay=${260}
              pauseDuration=${1800}
              deletingSpeed=${22}
              loop=${false}
              showCursor=${true}
              cursorCharacter="|"
              cursorClassName="about-current-cursor"
              variableSpeed=${{ min: 18, max: 30 }}
              startOnVisible=${true}
            />
          </div>
        </div>
        <div className="about-visual">
          <img
            className="about-portrait"
            src=${portraitSrc}
            alt="Portrait of Alina"
          />
        </div>
      </${Reveal}>
    </section>
  `;
}

function TimelineSection() {
  return html`
    <section className="section timeline-section" id="timeline">
      <div className="timeline-layout">
        <div className="timeline-main">
          <${Reveal} className="timeline-heading-block">
            <${SectionTag}>Experiences</${SectionTag}>
            <h2 className="timeline-heading">A timeline of becoming</h2>
          </${Reveal}>
          <div className="timeline-list">
            ${timelineItems.map(
              (item) => html`
                <${Reveal} key=${item.date + item.title} className="experience-row-shell">
                  <${ExperienceRow} item=${item} />
                </${Reveal}>
              `
            )}
          </div>
        </div>
        <${Reveal} className="timeline-orbit-shell">
          <div className="timeline-orbit-card">
            <${OrbitImages}
              images=${experienceOrbitImages}
              altPrefix="Experience photo"
              shape="ellipse"
              radiusX=${574}
              radiusY=${194}
              rotation=${8}
              duration=${30}
              itemSize=${216}
              responsive=${true}
              showPath=${true}
              pathColor="var(--line)"
              pathWidth=${3.8}
            />
          </div>
        </${Reveal}>
      </div>
    </section>
  `;
}

function SkillsSection() {
  return html`
    <section className="section skills-section" id="skills">
      <div className="skills-shell">
        <${Reveal} className="skills-heading-block">
          <${SectionTag}>Toolkit</${SectionTag}>
        </${Reveal}>
        <div className="skills-marquee-stack" aria-label="Skills list">
          ${skillRows.map(
            (row, rowIndex) => html`
              <div
                key=${`skills-row-${rowIndex}`}
                className=${`skills-marquee skills-marquee-${rowIndex === 0 ? "left" : "right"}`}
              >
                <div className="skills-marquee-lane">
                  ${[0, 1].map(
                    (copyIndex) => html`
                      <div
                        key=${`skills-copy-${rowIndex}-${copyIndex}`}
                        className="skills-marquee-copy"
                        aria-hidden=${copyIndex === 1 ? "true" : null}
                      >
                        ${row.map(
                          (item, itemIndex) => html`
                            <article
                              key=${`${item.label}-${itemIndex}`}
                              className="skill-glass-card"
                              aria-label=${copyIndex === 0 ? item.label : null}
                            >
                              <div className="skill-glass-stack">
                                <span className="skill-glass-front" aria-hidden="true">
                                  <span className="skill-glass-icon">
                                    <${SkillGlyph} type=${item.label} />
                                  </span>
                                </span>
                              </div>
                              <span className="skill-glass-label">${item.label}</span>
                            </article>
                          `
                        )}
                      </div>
                    `
                  )}
                </div>
              </div>
            `
          )}
        </div>
      </div>
    </section>
  `;
}

function MomentsSection({ theme }) {
  const overlayBlurColor = theme === "dark" ? "#070a11" : "#ffffff";

  return html`
    <section className="section moments-section" id="moments">
      <${Reveal} className="moments-intro moments-intro-dome">
        <${SectionTag}>Moments</${SectionTag}>
        <h2 className="moments-heading">
          Small pieces of the world that asked me to pause.
        </h2>
      </${Reveal}>
      <${Reveal} className="moments-dome-shell">
        <${DomeGallery}
          images=${momentDomeImages}
          fit=${0.5}
          fitBasis="auto"
          minRadius=${600}
          maxRadius=${980}
          padFactor=${0.24}
          overlayBlurColor=${overlayBlurColor}
          maxVerticalRotationDeg=${5}
          dragSensitivity=${20}
          segments=${35}
          dragDampening=${0.9}
          imageBorderRadius="30px"
          openedImageBorderRadius="30px"
          grayscale=${false}
        />
      </${Reveal}>
    </section>
  `;
}

function renderFragmentRow(item, images, count, position) {
  return html`
    <div className=${`fragment-card-row fragment-card-row--${count} fragment-card-row--${position}`}>
      ${images.map(
        (src, index) => {
          const imageClassName = src.includes("IMG_5992.jpeg.webp")
            ? "fragment-shot-image fragment-shot-image--lifted"
            : "fragment-shot-image";
          return html`
            <figure key=${`${item.title}-${position}-${index}`} className="fragment-shot">
              <img
                className=${imageClassName}
                src=${src}
                alt=${`${item.title} photo ${index + 1}`}
                loading="lazy"
              />
            </figure>
          `;
        }
      )}
    </div>
  `;
}

function FragmentCardContent({ item, index }) {
  const isPartTime = index === 3;
  const splitIndex = Math.ceil(item.images.length / 2);
  const topImages = isPartTime ? item.images : item.images.slice(0, splitIndex);
  const bottomImages = isPartTime ? [] : item.images.slice(splitIndex);
  const rowCount = isPartTime || topImages.length === 4 ? 4 : 3;

  return html`
    <div className=${`fragment-card-panel ${isPartTime ? "fragment-card-panel--part-time" : "fragment-card-panel--split"}`}>
      ${renderFragmentRow(item, topImages, rowCount, "top")}
      <div className=${`fragment-card-copy ${isPartTime ? "fragment-card-copy--bottom" : "fragment-card-copy--middle"}`}>
        <p className="fragment-card-title">${item.title}</p>
        <p className="fragment-card-detail">${item.detail}</p>
        ${item.description
          ? html`<p className="fragment-card-description">${item.description}</p>`
          : null}
      </div>
      ${isPartTime ? null : renderFragmentRow(item, bottomImages, rowCount, "bottom")}
    </div>
  `;
}

function FragmentsSection() {
  return html`
    <section className="section fragments-section" id="fragments">
      <${Reveal} className="fragments-shell">
        <div className="fragments-tagline">
          <${SectionTag}>Fragments of life</${SectionTag}>
          <h2 className="fragments-heading">
            <span>Small rituals, soft obsessions,</span>
            <span>and where my energy comes from</span>
          </h2>
        </div>
        <div className="fragments-swap-stage">
          <${CardSwap}
            width=${810}
            height=${590}
            cardDistance=${118}
            verticalDistance=${96}
            delay=${5000}
            pauseOnHover=${true}
            skewAmount=${4}
            easing="elastic"
          >
            ${fragments.map(
              (item, index) => html`
                <${Card}
                  key=${item.title}
                  customClass=${`fragment-card fragment-card-${index + 1}`}
                >
                  <${FragmentCardContent} item=${item} index=${index} />
                </${Card}>
              `
            )}
          </${CardSwap}>
        </div>
      </${Reveal}>
    </section>
  `;
}

function CityNotesSection({ theme }) {
  return html`
    <section className="section city-notes-section">
      <${Reveal} className="city-notes-shell">
        <p className="city-notes-copy">
          <span>I share city notes, coffee lists, and food maps</span>
          <span>to make everyday life a little easier.</span>
        </p>
        <div className="city-notes-gallery">
          <${CircularGallery}
            items=${theme === "light" ? xhsNotesLight : xhsNotes}
            bend=${3}
            textColor=${theme === "light" ? "#171715" : "#f3f1ed"}
            borderRadius=${0.08}
            scrollSpeed=${1.65}
            scrollEase=${0.02}
            showTitles=${false}
          />
        </div>
      </${Reveal}>
    </section>
  `;
}

function ContactSection() {
  const [isEmailOpen, setIsEmailOpen] = useState(false);
  const emailWrapRef = useRef(null);
  const emailLink = contactLinks.find((item) => item.label === "Email");
  const socialLinks = contactLinks.filter((item) => item.label !== "Email");

  useEffect(() => {
    if (!isEmailOpen) return undefined;

    const handlePointerDown = (event) => {
      if (!emailWrapRef.current?.contains(event.target)) {
        setIsEmailOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsEmailOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isEmailOpen]);

  return html`
    <section className="section contact-section" id="contact">
      <${Reveal} className="contact-shell">
        <div className="contact-copy">
          <${SectionTag}>Contact</${SectionTag}>
          <h2>
            Let's
            <${ShinyText}
              text="connect."
              className="contact-connect-shiny"
              speed=${2.25}
              delay=${0.25}
              color="var(--accent-title)"
              shineColor="rgba(255, 255, 255, 0.96)"
              spread=${118}
              direction="left"
              yoyo=${false}
              pauseOnHover=${false}
            />
          </h2>
        </div>
        <div className="contact-links">
          <div
            className=${`contact-email-wrap ${isEmailOpen ? "is-open" : ""}`}
            ref=${emailWrapRef}
          >
            <button
              type="button"
              className="contact-text-link contact-text-trigger"
              aria-expanded=${isEmailOpen}
              aria-haspopup="dialog"
              onClick=${() => setIsEmailOpen((open) => !open)}
            >
              ${emailLink.label}
            </button>
            <div
              className="contact-email-card"
              role="dialog"
              aria-label="Email address"
              aria-hidden=${!isEmailOpen}
            >
              ${emailLink.value}
            </div>
          </div>
          ${socialLinks.map(
            (item) => html`
              <a
                key=${item.label}
                className="contact-text-link"
                href=${item.href}
                target="_blank"
                rel="noreferrer"
              >
                ${item.label}
              </a>
            `
          )}
        </div>
        <${RippleDivider}
          className="contact-divider"
          startOnVisible=${true}
          drawDuration=${1620}
          drawDelay=${220}
        />
      </${Reveal}>
    </section>
  `;
}

export default function App() {
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    const scrollToHash = () => {
      if (!window.location.hash) return;

      const target = document.querySelector(window.location.hash);
      if (!target) return;

      window.requestAnimationFrame(() => {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    };

    scrollToHash();
    window.addEventListener("hashchange", scrollToHash);

    return () => window.removeEventListener("hashchange", scrollToHash);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (_error) {
      // Ignore storage access issues and keep the UI responsive.
    }
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((currentTheme) => (currentTheme === "dark" ? "light" : "dark"));
  };

  return html`
    <div className="page-shell">
      <${Navigation} theme=${theme} onToggleTheme=${handleToggleTheme} />
      <main>
        <${HeroSection} theme=${theme} />
        <${AboutSection} theme=${theme} />
        <${TimelineSection} />
        <${SkillsSection} />
        <${MomentsSection} theme=${theme} />
        <${FragmentsSection} />
        <${CityNotesSection} theme=${theme} />
        <${ContactSection} />
      </main>
    </div>
  `;
}

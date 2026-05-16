import { React } from "./lib.js";
import { gsap } from "https://esm.sh/gsap@3.12.5";

const {
  createElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} = React;

function TextType({
  text,
  segments,
  as: Component = "div",
  typingSpeed = 50,
  initialDelay = 0,
  pauseDuration = 2000,
  deletingSpeed = 30,
  loop = true,
  className = "",
  showCursor = true,
  hideCursorWhileTyping = false,
  cursorCharacter = "|",
  cursorClassName = "",
  cursorBlinkDuration = 0.5,
  textColors = [],
  variableSpeed,
  onSentenceComplete,
  startOnVisible = false,
  reverseMode = false,
  ...props
}) {
  const [displayedText, setDisplayedText] = useState("");
  const [currentCharIndex, setCurrentCharIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const [currentTextIndex, setCurrentTextIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(!startOnVisible);
  const cursorRef = useRef(null);
  const containerRef = useRef(null);

  const textEntries = useMemo(() => {
    if (segments) {
      const segmentGroups = Array.isArray(segments[0]) ? segments : [segments];

      return segmentGroups.map((group) => {
        const normalizedSegments = group.map((segment) =>
          typeof segment === "string" ? { text: segment } : segment
        );

        return {
          plain: normalizedSegments.map((segment) => segment.text || "").join(""),
          segments: normalizedSegments,
        };
      });
    }

    const textArray = Array.isArray(text) ? text : [text];

    return textArray.map((entry) => {
      const plainText = String(entry ?? "");

      return {
        plain: plainText,
        segments: [{ text: plainText }],
      };
    });
  }, [segments, text]);

  const getRandomSpeed = useCallback(() => {
    if (!variableSpeed) return typingSpeed;

    const { min, max } = variableSpeed;

    return Math.random() * (max - min) + min;
  }, [typingSpeed, variableSpeed]);

  const getCurrentTextColor = () => {
    if (textColors.length === 0) return "inherit";
    return textColors[currentTextIndex % textColors.length];
  };

  useEffect(() => {
    if (!startOnVisible || !containerRef.current) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
          }
        });
      },
      { threshold: 0.1 }
    );

    observer.observe(containerRef.current);

    return () => observer.disconnect();
  }, [startOnVisible]);

  useEffect(() => {
    if (!showCursor || !cursorRef.current) return undefined;

    gsap.set(cursorRef.current, { opacity: 1 });

    const blinkTween = gsap.to(cursorRef.current, {
      opacity: 0,
      duration: cursorBlinkDuration,
      repeat: -1,
      yoyo: true,
      ease: "power2.inOut",
    });

    return () => blinkTween.kill();
  }, [cursorBlinkDuration, showCursor]);

  useEffect(() => {
    if (!isVisible) return undefined;

    let timeoutId;
    const currentText = textEntries[currentTextIndex]?.plain || "";
    const processedText = reverseMode
      ? currentText.split("").reverse().join("")
      : currentText;

    const step = () => {
      if (isDeleting) {
        if (displayedText === "") {
          setIsDeleting(false);

          if (currentTextIndex === textEntries.length - 1 && !loop) {
            return;
          }

          if (onSentenceComplete) {
            onSentenceComplete(textEntries[currentTextIndex]?.plain || "", currentTextIndex);
          }

          setCurrentTextIndex((prev) => (prev + 1) % textEntries.length);
          setCurrentCharIndex(0);
          timeoutId = window.setTimeout(() => {}, pauseDuration);
        } else {
          timeoutId = window.setTimeout(() => {
            setDisplayedText((prev) => prev.slice(0, -1));
          }, deletingSpeed);
        }

        return;
      }

      if (currentCharIndex < processedText.length) {
        timeoutId = window.setTimeout(
          () => {
            setDisplayedText((prev) => prev + processedText[currentCharIndex]);
            setCurrentCharIndex((prev) => prev + 1);
          },
          variableSpeed ? getRandomSpeed() : typingSpeed
        );
        return;
      }

      if (textEntries.length < 1) return;
      if (!loop && currentTextIndex === textEntries.length - 1) return;

      timeoutId = window.setTimeout(() => {
        setIsDeleting(true);
      }, pauseDuration);
    };

    if (currentCharIndex === 0 && !isDeleting && displayedText === "") {
      timeoutId = window.setTimeout(step, initialDelay);
    } else {
      step();
    }

    return () => window.clearTimeout(timeoutId);
  }, [
    currentCharIndex,
    currentTextIndex,
    deletingSpeed,
    displayedText,
    getRandomSpeed,
    initialDelay,
    isDeleting,
    isVisible,
    loop,
    onSentenceComplete,
    pauseDuration,
    reverseMode,
    textEntries,
    typingSpeed,
    variableSpeed,
  ]);

  const currentSourceText = textEntries[currentTextIndex]?.plain || "";
  const shouldHideCursor =
    hideCursorWhileTyping &&
    (currentCharIndex < currentSourceText.length || isDeleting);

  const displayedContent = useMemo(() => {
    const currentSegments = textEntries[currentTextIndex]?.segments || [];
    let remainingCharacters = displayedText.length;

    return currentSegments.flatMap((segment, index) => {
      if (remainingCharacters <= 0) return [];

      const visibleText = segment.text.slice(0, remainingCharacters);

      if (!visibleText) return [];

      remainingCharacters -= visibleText.length;

      if (!segment.className && !segment.style) {
        return [visibleText];
      }

      return [
        createElement(
          "span",
          {
            key: `segment-${index}`,
            className: segment.className,
            style: segment.style,
          },
          visibleText
        ),
      ];
    });
  }, [currentTextIndex, displayedText, textEntries]);

  return createElement(
    Component,
    {
      ref: containerRef,
      className: `text-type ${className}`.trim(),
      ...props,
    },
    createElement(
      "span",
      {
        className: "text-type__content",
        style: { color: getCurrentTextColor() || "inherit" },
      },
      displayedContent
    ),
    showCursor
      ? createElement(
          "span",
          {
            ref: cursorRef,
            className: [
              "text-type__cursor",
              cursorClassName,
              shouldHideCursor ? "text-type__cursor--hidden" : "",
            ]
              .filter(Boolean)
              .join(" "),
          },
          cursorCharacter
        )
      : null
  );
}

export default TextType;

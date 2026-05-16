import { React, html } from "./lib.js";

const { useEffect, useRef, useState } = React;

export function SectionTag({ children }) {
  return html`<p className="section-tag">${children}</p>`;
}

export function SectionHeading({ title, intro }) {
  return html`
    <div className="section-heading">
      <h2>${title}</h2>
      ${intro ? html`<p>${intro}</p>` : null}
    </div>
  `;
}

export function Reveal({ children, className = "" }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.16 }
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, []);

  return html`
    <div
      ref=${ref}
      className=${`reveal ${visible ? "is-visible" : ""} ${className}`.trim()}
    >
      ${children}
    </div>
  `;
}

export function PlaceholderMedia({
  label,
  caption,
  variant = "default",
  className = "",
}) {
  return html`
    <div className=${`placeholder-media ${variant} ${className}`.trim()}>
      <span>${label}</span>
      <small>${caption}</small>
    </div>
  `;
}

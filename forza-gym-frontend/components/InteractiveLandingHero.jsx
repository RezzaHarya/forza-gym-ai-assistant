"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";

export default function InteractiveLandingHero() {
  const [pointer, setPointer] = useState({ x: 0, y: 0, active: false });

  function handlePointerMove(event) {
    if (event.pointerType !== "mouse") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    setPointer({
      x: (event.clientX - bounds.left) / bounds.width,
      y: (event.clientY - bounds.top) / bounds.height,
      active: true,
    });
  }

  const heroStyle = {
    "--pointer-x": String((pointer.x - 0.5) * 2),
    "--pointer-y": String((pointer.y - 0.5) * 2),
    "--spot-x": `${pointer.x * 100}%`,
    "--spot-y": `${pointer.y * 100}%`,
  };

  return (
    <section
      className={`landing-hero${pointer.active ? " is-pointer-active" : ""}`}
      aria-labelledby="landing-title"
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setPointer((current) => ({ ...current, active: false }))}
      style={heroStyle}
    >
      <div className="landing-hero-light" aria-hidden="true" />
      <div className="landing-silhouette" aria-hidden="true">
        <svg viewBox="0 0 520 480" fill="none">
          <defs>
            <linearGradient id="athlete-fill" x1="145" y1="90" x2="390" y2="440" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FF8295" stopOpacity=".7" />
              <stop offset="1" stopColor="#7D263B" stopOpacity=".2" />
            </linearGradient>
            <filter id="athlete-glow" x="30" y="15" width="460" height="460" filterUnits="userSpaceOnUse">
              <feGaussianBlur stdDeviation="7" />
            </filter>
          </defs>
          <g className="silhouette-glow" filter="url(#athlete-glow)" opacity=".55" stroke="#FF647F" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round">
            <path d="M173 122 116 176l-38-57M347 122l57 54 37-59M166 118l-26-27m211 27 25-27" />
            <path d="M209 142c-24 7-39 25-44 55l-12 74 35 31 15 112m108-272c24 7 39 25 44 55l12 74-35 31-15 112" />
          </g>
          <g fill="url(#athlete-fill)" stroke="#FF8295" strokeOpacity=".56" strokeWidth="2.5" strokeLinejoin="round">
            <circle cx="260" cy="72" r="36" />
            <path d="M238 108h44l14 30c31 6 53 25 60 57l15 74-42 28-17-69-18-29 7 52 38 45-20 52H201l-20-52 38-45 7-52-18 29-17 69-42-28 15-74c7-32 29-51 60-57l14-30Z" />
            <path d="m204 340 54 14 58-14 16 104-37 9-35-77-35 77-37-9 16-104Z" />
            <path d="m165 143-49 36 24 23 55-28m160-31 49 36-24 23-55-28" />
            <path d="M112 176 78 119m293 0 33 57" strokeWidth="11" />
          </g>
          <g stroke="#FF9AAA" strokeWidth="5" strokeLinecap="round">
            <path d="M61 119h34m-17-22v44m347-22h34m-17-22v44M95 119h332" />
          </g>
          <path d="M123 425h274" stroke="#FF8295" strokeOpacity=".32" strokeWidth="2" strokeDasharray="5 10" />
        </svg>
      </div>
      <div className="landing-hero-copy">
        <span className="landing-eyebrow">
          <Sparkles size={14} aria-hidden="true" /> FORZA GYM · ASISTEN LATIHAN
        </span>
        <h1 id="landing-title">
          Latihan lebih terarah,
          <br />
          mulai dari sini.
        </h1>
        <p>
          Pilih area yang sesuai untuk melihat rekomendasi latihan atau
          mengelola inventaris gym.
        </p>
      </div>
    </section>
  );
}

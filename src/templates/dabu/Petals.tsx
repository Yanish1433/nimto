"use client";

import { useEffect, useRef } from "react";

// Gentle marigold petals on the hero. Starts after the card opens, fades out over the last
// 800 ms of its 6 seconds, then stops. Never starts under prefers-reduced-motion and ignores
// taps (pointer-events: none in CSS).
const RUN_MS = 6000;
const FADE_MS = 800;
const START_MS = 1400;
const COLOURS = ["#E89B0C", "#F2A007", "#D4781A"];

type Petal = { x: number; y: number; r: number; vy: number; vx: number; a: number; va: number; c: string };

export default function Petals() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let w = 0;
    let h = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const petals: Petal[] = Array.from({ length: 28 }, (_, i) => ({
      x: Math.random() * w,
      y: -20 - Math.random() * h * 0.8,
      r: 4 + Math.random() * 4,
      vy: 0.7 + Math.random() * 0.8,
      vx: (Math.random() - 0.5) * 0.6,
      a: Math.random() * Math.PI,
      va: (Math.random() - 0.5) * 0.06,
      c: COLOURS[i % COLOURS.length],
    }));

    let frame = 0;
    let t0 = 0;
    const tick = (now: number) => {
      t0 ||= now;
      const left = RUN_MS - (now - t0);
      ctx.clearRect(0, 0, w, h);
      if (left <= 0) {
        window.removeEventListener("resize", resize);
        return; // done: the canvas is left empty and the loop ends
      }
      ctx.globalAlpha = Math.min(1, left / FADE_MS);
      for (const p of petals) {
        p.y += p.vy;
        p.x += p.vx + Math.sin(p.y / 40) * 0.4;
        p.a += p.va;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.a);
        ctx.fillStyle = p.c;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      frame = requestAnimationFrame(tick);
    };
    const start = setTimeout(() => (frame = requestAnimationFrame(tick)), START_MS);

    return () => {
      clearTimeout(start);
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={ref} className="db-petals" aria-hidden="true" />;
}

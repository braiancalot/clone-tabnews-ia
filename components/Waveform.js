"use client";

import { useEffect, useRef } from "react";
import { SAMPLE_RATE } from "../lib/synth";

function draw(canvas, samples, color) {
  const ctx = canvas.getContext("2d");
  const { width: w, height: h } = canvas;
  const bars = Math.round(w / 12);
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = color;
  ctx.lineWidth = w / bars * .55;
  ctx.lineCap = "round";
  const size = samples.length / bars;
  for (let b = 0; b < bars; b++) {
    let peak = 0;
    const end = Math.floor((b + 1) * size);
    for (let i = Math.floor(b * size); i < end; i += 8) peak = Math.max(peak, Math.abs(samples[i]));
    const half = Math.max(.012, Math.sqrt(peak)) * (h / 2 - ctx.lineWidth);
    const x = (b + .5) * w / bars;
    ctx.beginPath();
    ctx.moveTo(x, h / 2 - half);
    ctx.lineTo(x, h / 2 + half);
    ctx.stroke();
  }
}

// Each new playKey sweeps the colored layer over the gray one while the sound plays.
export default function Waveform({ samples, playKey, width, height }) {
  const base = useRef(null);
  const progress = useRef(null);

  useEffect(() => {
    draw(base.current, samples, "#9ca3af");
    draw(progress.current, samples, "#57c3b6");
  }, [samples]);

  useEffect(() => {
    if (!playKey) return;
    const animation = progress.current.animate(
      [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }],
      { duration: samples.length / SAMPLE_RATE * 1000, easing: "linear" },
    );
    return () => animation.cancel();
  }, [playKey]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <span className="wave">
      <canvas ref={base} width={width} height={height} />
      <canvas ref={progress} width={width} height={height} />
    </span>
  );
}

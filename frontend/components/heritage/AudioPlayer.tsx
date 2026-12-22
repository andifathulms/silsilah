"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { useI18n } from "@/lib/i18n";

const clock = (s: number) => {
  if (!Number.isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
};

/** A recording (07 Task 26.2; spec-pages §1.10): play/pause, a seek bar and "0:42 / 3:10"; nothing loads before play. */
export default function AudioPlayer({ src, label }: { src: string; label: string }) {
  const { t } = useI18n();
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  const [length, setLength] = useState(0);

  useEffect(() => {
    const a = ref.current;
    return () => a?.pause();
  }, []);

  function toggle() {
    const a = ref.current;
    if (!a) return;
    if (a.paused) void a.play();
    else a.pause();
  }

  return (
    <div className="prof-audio">
      <audio
        ref={ref}
        src={src}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => setAt(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setLength(e.currentTarget.duration)}
        onDurationChange={(e) => setLength(e.currentTarget.duration)}
      />
      <button type="button" className="prof-audio-play" aria-label={playing ? t("mem.pause", { label }) : t("mem.play", { label })} onClick={toggle}>
        {playing ? <Pause size={20} aria-hidden /> : <Play size={20} aria-hidden />}
      </button>
      <input
        type="range"
        className="prof-audio-seek"
        aria-label={t("mem.position")}
        min={0}
        max={Number.isFinite(length) && length > 0 ? length : 0}
        step={1}
        value={Math.min(at, Number.isFinite(length) ? length : at)}
        onChange={(e) => {
          const a = ref.current;
          if (a) a.currentTime = Number(e.target.value);
          setAt(Number(e.target.value));
        }}
      />
      <span className="prof-audio-time num">{clock(at)} / {clock(length)}</span>
    </div>
  );
}

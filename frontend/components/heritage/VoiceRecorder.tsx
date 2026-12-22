"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import Button from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n";
import AudioPlayer from "./AudioPlayer";

const LIMIT_S = 30 * 60;
const TYPES: [mime: string, name: string][] = [
  ["audio/webm;codecs=opus", "rekaman.webm"],
  ["audio/mp4", "rekaman.m4a"],
];

/** True where the browser can record (MediaRecorder and a microphone API). */
export function canRecord(): boolean {
  return typeof window !== "undefined" && typeof window.MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/**
 * "Rekam suara" (07 Task 26.2): records from the microphone, stops by itself at 30 minutes, then plays it back with
 * "Buang". The microphone is released on stop, on discard and when the form closes. `onRecorded(null)`: discarded.
 */
export default function VoiceRecorder({ onRecorded }: { onRecorded: (file: File | null) => void }) {
  const { t } = useI18n();
  const [state, setState] = useState<"idle" | "recording" | "done">("idle");
  const [seconds, setSeconds] = useState(0);
  const [url, setUrl] = useState<string | null>(null);
  const [denied, setDenied] = useState(false);
  const rec = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<number | null>(null);

  const release = () => {
    if (timer.current) window.clearInterval(timer.current);
    timer.current = null;
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
  };
  useEffect(() => () => {
    if (rec.current?.state === "recording") rec.current.stop();
    release();
  }, []);
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  async function start() {
    setDenied(false);
    let media: MediaStream;
    try {
      media = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setDenied(true);
      return;
    }
    const [mime, name] = TYPES.find(([m]) => MediaRecorder.isTypeSupported(m)) ?? TYPES[0];
    const chunks: Blob[] = [];
    const r = new MediaRecorder(media, MediaRecorder.isTypeSupported(mime) ? { mimeType: mime } : undefined);
    r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    r.onstop = () => {
      release();
      const type = mime.split(";")[0];
      const file = new File(chunks, name, { type });
      setUrl(URL.createObjectURL(file));
      setState("done");
      onRecorded(file);
    };
    stream.current = media;
    rec.current = r;
    r.start(1000);
    setSeconds(0);
    setState("recording");
    const began = Date.now();
    timer.current = window.setInterval(() => {
      const s = Math.floor((Date.now() - began) / 1000);
      setSeconds(s);
      if (s >= LIMIT_S && rec.current?.state === "recording") rec.current.stop();
    }, 1000);
  }

  function stop() {
    if (rec.current?.state === "recording") rec.current.stop();
  }

  function discard() {
    setUrl(null);
    setState("idle");
    setSeconds(0);
    onRecorded(null);
  }

  if (state === "recording")
    return (
      <div className="prof-rec">
        <span className="prof-rec-dot" aria-hidden />
        <span className="num" role="status">{t("mem.recording", { time: clock(seconds) })}</span>
        <Button icon={Square} onClick={stop}>{t("mem.stop")}</Button>
      </div>
    );
  if (state === "done" && url)
    return (
      <div className="prof-rec">
        <AudioPlayer src={url} label={t("heritage.kind.recording")} />
        <Button variant="text" size={40} onClick={discard}>{t("mem.discard")}</Button>
      </div>
    );
  return (
    <div className="prof-rec">
      <Button icon={Mic} onClick={() => void start()}>{t("mem.record")}</Button>
      {denied && <p className="prof-note">{t("mem.micDenied")}</p>}
    </div>
  );
}

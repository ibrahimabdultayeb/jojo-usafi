"use client";

import { useEffect, useRef, useState } from "react";
import { Spinner } from "@/components/ui/Spinner";
import type { Locale } from "@/lib/i18n";
import { showroomCopy } from "./showroom-copy";

type Clip = { src: string; hasAudio: boolean };

export function SurfexPlayer({ clip, locale, poster }: { clip: Clip; locale: Locale; poster?: string }) {
  const copy = showroomCopy(locale);
  const video = useRef<HTMLVideoElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [muted, setMuted] = useState(true);
  const [hidden, setHidden] = useState(false);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function reveal() {
    window.clearTimeout(timer.current);
    setHidden(false);
    if (!video.current?.paused) timer.current = window.setTimeout(() => setHidden(true), 950);
  }

  function fail() {
    setFailed(true);
    setPlaying(false);
    setLoading(false);
  }

  async function toggle() {
    const element = video.current;
    if (!element) return;
    if (!element.paused) {
      element.pause();
      return;
    }
    // Attach the movie inside the user gesture. Even a browser that ignores
    // preload="none" only has the poster until the shopper asks to play.
    if (!element.src || failed) element.src = clip.src;
    setFailed(false);
    setLoading(true);
    try {
      await element.play();
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      fail();
    }
  }

  const sound = !clip.hasAudio ? copy.videoSilent : muted ? copy.videoUnmute : copy.videoMute;
  const action = playing ? copy.videoPause : copy.videoPlay;
  return (
    <div className="surfex-player" data-idle={playing && hidden && !loading ? "" : undefined}
      onPointerMove={reveal} onPointerDown={reveal}>
      <video ref={video} playsInline muted={muted} preload="none" poster={poster} aria-label={copy.surfexVideo}
        onPlaying={() => { setPlaying(true); setLoading(false); reveal(); }}
        onWaiting={() => setLoading(true)}
        onPause={() => { setPlaying(false); setLoading(false); }}
        onEnded={() => setPlaying(false)}
        onError={fail} />
      <button type="button" className="surfex-play" onClick={toggle} aria-busy={loading}
        aria-label={`${action} · ${copy.surfexVideo}`}>
        <span aria-hidden="true">
          {loading ? <Spinner /> : (
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d={playing ? "M5 4h5v16H5zM14 4h5v16h-5z" : "M6 3.7a1 1 0 0 1 1.5-.86l14 8.3a1 1 0 0 1 0 1.72l-14 8.3a1 1 0 0 1-1.5-.86z"} />
            </svg>
          )}
        </span>
      </button>
      {playing && (
        <button type="button" className="surfex-sound" disabled={!clip.hasAudio} title={sound}
          aria-label={sound} onClick={() => { setMuted(!muted); reveal(); }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 9h4l5-4v14l-5-4H3z" />
            <path d={muted ? "m16 9 6 6m0-6-6 6" : "M16 8q4 4 0 8m3-11q7 7 0 14"} />
          </svg>
          {!clip.hasAudio && sound}
        </button>
      )}
      {failed && <span role="status">{copy.videoError}</span>}
    </div>
  );
}

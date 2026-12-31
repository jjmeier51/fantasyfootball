/* eslint-disable @next/next/no-img-element */
"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Pause, Volume2, VolumeX, X } from "lucide-react";
import type { WrappedNotes, WrappedOwner } from "@/lib/wrapped";
import { useSound } from "@/components/ThemePlayer";
import { buildSlides, slideImages } from "./slides";

const TRACK = "/audio/wrapped.mp3";
const VOLUME = 0.6;
const MUTE_KEY = "lg:wrapped-muted";
const HOLD_MS = 220;
const SWIPE_PX = 44;

interface Props {
  owner: WrappedOwner;
  notes: WrappedNotes;
  year: number;
  leagueName: string;
  closeHref: string;
  fontClass: string;
}

/**
 * The story player: a full-screen frame with one slide at a time. Tap the right side to go
 * forward and the left to go back, swipe either way, hold to pause, swipe down or Esc to close.
 * Slides advance on their own once the story has been started with a tap (which also lets the
 * browser start the music).
 */
export default function WrappedStories({ owner, notes, year, leagueName, closeHref, fontClass }: Props) {
  const router = useRouter();
  const sound = useSound();
  const suspendTheme = sound?.suspend;
  const slides = useMemo(() => buildSlides(owner), [owner]);
  const [index, setIndex] = useState(0);
  const [started, setStarted] = useState(false);
  const [held, setHeld] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [muted, setMuted] = useState(false);
  const [shared, setShared] = useState(false);
  const [run, setRun] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const barRefs = useRef<(HTMLElement | null)[]>([]);
  const elapsed = useRef(0);
  const press = useRef<{ x: number; y: number; timer: number; held: boolean } | null>(null);

  const last = slides.length - 1;
  const slide = slides[index];
  const Current = slide.Component;
  const paused = !started || held || hidden;

  const go = useCallback((to: number) => {
    elapsed.current = 0;
    setIndex(Math.max(0, Math.min(last, to)));
  }, [last]);

  const close = useCallback(() => router.push(closeHref), [router, closeHref]);

  const playMusic = useCallback(() => {
    const a = audioRef.current;
    if (!a) return;
    a.volume = VOLUME;
    void a.play().catch(() => {});
  }, []);

  const begin = useCallback(() => {
    setStarted(true);
    playMusic();
  }, [playMusic]);

  const next = useCallback(() => {
    if (!started) {
      begin();
      go(1);
    } else if (index < last) go(index + 1);
  }, [started, begin, go, index, last]);

  const prev = useCallback(() => {
    if (index > 0) go(index - 1);
    else {
      elapsed.current = 0;
      setRun((r) => r + 1);
    }
  }, [go, index]);

  const replay = useCallback(() => {
    elapsed.current = 0;
    setIndex(0);
    setRun((r) => r + 1);
    const a = audioRef.current;
    if (a) a.currentTime = 0;
    begin();
  }, [begin]);

  const share = useCallback(async () => {
    const url = window.location.href;
    const title = `${leagueName} Wrapped ${year}: ${owner.teamName}`;
    try {
      if (navigator.share) await navigator.share({ title, url });
      else {
        await navigator.clipboard.writeText(url);
        setShared(true);
      }
    } catch {
      /* the share sheet was dismissed */
    }
  }, [leagueName, year, owner.teamName]);

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      try {
        localStorage.setItem(MUTE_KEY, m ? "0" : "1");
      } catch {}
      return !m;
    });
  }, []);

  // The site theme steps aside while the story is open, and the page behind can't scroll.
  useEffect(() => {
    suspendTheme?.(true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      suspendTheme?.(false);
      document.body.style.overflow = prevOverflow;
    };
  }, [suspendTheme]);

  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    let saved = false;
    try {
      saved = localStorage.getItem(MUTE_KEY) === "1";
    } catch {}
    const t = window.setTimeout(() => saved && setMuted(true), 0);
    document.addEventListener("visibilitychange", onVis);
    slideImages(owner).forEach((src) => {
      const im = new Image();
      im.src = src;
    });
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [owner]);

  // Music follows the story: silent when muted, held, or in a background tab.
  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    a.muted = muted;
    if (!started) return;
    if (hidden) a.pause();
    else {
      a.volume = held ? VOLUME * 0.35 : VOLUME;
      if (a.paused) void a.play().catch(() => {});
    }
  }, [muted, started, hidden, held]);

  // Progress: one clock per slide, drawn straight onto the active bar.
  useEffect(() => {
    barRefs.current.forEach((el, k) => {
      if (el) el.style.transform = `scaleX(${k < index ? 1 : 0})`;
    });
    let raf = 0;
    let prevT = performance.now();
    const tick = (t: number) => {
      const dt = Math.min(100, t - prevT);
      prevT = t;
      if (!paused) elapsed.current += dt;
      const k = Math.min(1, elapsed.current / slide.duration);
      const bar = barRefs.current[index];
      if (bar) bar.style.transform = `scaleX(${k})`;
      if (k >= 1 && index < last) {
        elapsed.current = 0;
        setIndex(index + 1);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [index, paused, slide.duration, last, run]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        prev();
      } else if (e.key === "Escape") close();
      else if (e.key.toLowerCase() === "m") toggleMute();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, close, toggleMute]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const p = { x: e.clientX, y: e.clientY, held: false, timer: 0 };
    p.timer = window.setTimeout(() => {
      p.held = true;
      setHeld(true);
    }, HOLD_MS);
    press.current = p;
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = press.current;
    press.current = null;
    if (!p) return;
    window.clearTimeout(p.timer);
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    const swipedX = Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy);
    const swipedDown = dy > SWIPE_PX * 2 && Math.abs(dy) > Math.abs(dx);
    if (p.held) setHeld(false);
    if (swipedDown) return close();
    if (swipedX) return dx < 0 ? next() : prev();
    if (p.held) return; // a long press only pauses
    const rect = e.currentTarget.getBoundingClientRect();
    if (e.clientX - rect.left < rect.width * 0.3) prev();
    else next();
  };
  const onPointerCancel = () => {
    const p = press.current;
    press.current = null;
    if (!p) return;
    window.clearTimeout(p.timer);
    if (p.held) setHeld(false);
  };

  const stop = (e: React.SyntheticEvent) => e.stopPropagation();
  const vars = { "--wr-bg": slide.palette.bg, "--wr-fg": slide.palette.fg, "--wr-ac": slide.palette.ac, "--wr-ac2": slide.palette.ac2 } as CSSProperties;

  return (
    <div className={`wr-root ${fontClass}`} style={vars} role="dialog" aria-modal="true" aria-label={`${leagueName} Wrapped ${year}: ${owner.teamName}`}>
      <audio ref={audioRef} src={TRACK} loop preload="auto" />
      <div className="wr-backdrop" />

      <button type="button" className="wr-arrow" style={{ left: "max(16px, calc(50% - 360px))" }} onClick={prev} disabled={index === 0} aria-label="Previous slide">
        <ChevronLeft size={24} />
      </button>
      <button type="button" className="wr-arrow" style={{ right: "max(16px, calc(50% - 360px))" }} onClick={next} disabled={index === last} aria-label="Next slide">
        <ChevronRight size={24} />
      </button>

      <div
        className={`wr-frame ${paused && started ? "wr-paused" : ""}`}
        data-testid="wrapped-frame"
        data-slide={slide.id}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div key={`${slide.id}-${run}`} style={{ position: "absolute", inset: 0 }}>
          <Current o={owner} year={year} notes={notes} leagueName={leagueName} started={started} actions={{ replay, share, close, shared }} />
        </div>

        <div className="wr-chrome">
          <div className="wr-progress" aria-hidden>
            {slides.map((s, k) => (
              <div key={s.id} className="wr-seg">
                <i ref={(el) => { barRefs.current[k] = el; }} />
              </div>
            ))}
          </div>
          <div className="wr-head">
            {owner.logo && <img src={owner.logo} alt="" draggable={false} />}
            <div className="wr-head-title">
              {owner.teamName}
              <span>Wrapped {year} · {index + 1}/{slides.length}</span>
            </div>
            {held && <span className="wr-btn" aria-hidden><Pause size={16} /></span>}
            <button type="button" className="wr-btn" onPointerDown={stop} onPointerUp={stop} onClick={toggleMute} aria-label={muted ? "Turn music on" : "Turn music off"} aria-pressed={!muted} data-testid="wrapped-mute">
              {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
            </button>
            <button type="button" className="wr-btn" onPointerDown={stop} onPointerUp={stop} onClick={close} aria-label="Close" data-testid="wrapped-close">
              <X size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

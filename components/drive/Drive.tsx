"use client";

import {
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Gamepad2,
  Moon,
  Mouse,
  Pause,
  Play,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { SceneBoundary, supportsWebGL } from "@/components/hero/HeroScene";
import { siteConfig } from "@/config/site";
import { useIsMobile, useMediaQuery, useReducedMotion } from "@/hooks/useMediaQuery";
import { getLenis, SECTIONS_CHANGED } from "@/lib/scroll";
import { useTheme } from "@/lib/theme";
import { clamp, cn } from "@/lib/utils";
import { PALETTES, TIME_LABEL, type TimeOfDay, TIMES } from "./city/palette";
import { summarize } from "./content";
import { createControl } from "./control";
import { DriveSound } from "./sound";
import { DriveLoader } from "./DriveLoader";
import { LAST, sFromPoint } from "./route";
import { StopPanel } from "./StopPanel";
import { INTRO_VH, type Stop, stops, VH_PER_STOP } from "./stops";

const CityScene = dynamic(() => import("./CityScene"), { ssr: false });

/** Seconds the autopilot spends driving to a stop, then parked at its billboard. */
const AUTOPILOT_DRIVE = 7;
const AUTOPILOT_PARK = 6;
/** Even scroll pace for the autopilot — the car already eases out of and into each stop on its own. */
const linear = (t: number) => t;

/** Number of stops from stop i up to the next stop that starts a navbar section. */
function sectionSpan(i: number) {
  let j = i + 1;
  while (j <= LAST && !stops[j].anchor) j++;
  return j - i;
}

const TIME_ICON = { day: Sun, golden: Sunset, night: Moon } as const;

/** Keys that drive the car in free mode. */
/** Remembers whether the visitor turned drive sound on (off by default). */
const SOUND_KEY = "drive-sound";
const readSoundPref = () => {
  try {
    return localStorage.getItem(SOUND_KEY) === "on";
  } catch {
    return false;
  }
};

const DRIVE_KEYS: Record<string, "up" | "down" | "left" | "right"> = {
  w: "up",
  arrowup: "up",
  s: "down",
  arrowdown: "down",
  a: "left",
  arrowleft: "left",
  d: "right",
  arrowright: "right",
};

/** On-screen pedals for touch driving: steering on the left thumb, gas / brake on the right. */
const PEDALS: { dir: "up" | "down" | "left" | "right"; Icon: typeof ChevronUp; label: string }[][] = [
  [
    { dir: "left", Icon: ChevronLeft, label: "Steer left" },
    { dir: "right", Icon: ChevronRight, label: "Steer right" },
  ],
  [
    { dir: "down", Icon: ChevronDown, label: "Brake / reverse" },
    { dir: "up", Icon: ChevronUp, label: "Accelerate" },
  ],
];

/** Whether an input event started on the drive HUD (buttons, pedals) rather than the scene. */
const onHud = (e: Event) => e.target instanceof Element && !!e.target.closest("button, a, [data-drive-hud]");

const vh = (n: number) => `${n * 100}vh`;
const markerTop = (i: number) => INTRO_VH + i * VH_PER_STOP;

/* ───────────── Compact stop card ───────────── */

function StopCard({ stop, index, top = false }: { stop: Stop; index: number; top?: boolean }) {
  const [open, setOpen] = useState(false);
  const s = summarize(stop);
  const primary =
    "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-fg px-4 text-[13px] font-medium text-bg transition-opacity hover:opacity-85";

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      aria-label={stop.label}
      className={cn(
        "glass absolute left-1/2 z-10 w-[min(640px,calc(100%-1.5rem))] -translate-x-1/2 rounded-3xl p-3",
        top ? "top-34" : "bottom-20 sm:bottom-22",
      )}
    >
      <div className="flex items-center gap-3.5">
        <div
          className="grid size-14 shrink-0 place-items-center rounded-2xl font-mono text-[15px] font-semibold text-white"
          style={{ background: stop.color }}
        >
          {String(index + 1).padStart(2, "0")}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-[10.5px] tracking-wider uppercase" style={{ color: stop.color }}>
            {s.eyebrow}
          </p>
          <h2 className="truncate text-[16px] leading-snug font-medium">{s.title}</h2>
          <p className="line-clamp-1 text-[12.5px] text-muted">{s.text}</p>
        </div>
        <div className="hidden flex-col items-end gap-1.5 sm:flex">
          {s.action &&
            (s.action.href.startsWith("/work/") ? (
              <Link href={s.action.href} className={primary}>
                {s.action.label} <ArrowUpRight size={14} />
              </Link>
            ) : (
              <a href={s.action.href} download={s.action.download} className={primary}>
                {s.action.label} <ArrowUpRight size={14} />
              </a>
            ))}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="inline-flex items-center gap-1 px-2 text-[12.5px] text-muted hover:text-fg"
          >
            Details <ChevronDown size={14} className={cn("transition-transform", open && "rotate-180")} />
          </button>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label="Details"
          className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-accent-soft sm:hidden"
        >
          <ChevronDown size={16} className={cn("transition-transform", open && "rotate-180")} />
        </button>
      </div>
      {open && (
        <div data-lenis-prevent className="mt-3 max-h-[42svh] overflow-y-auto border-t border-line px-2 pt-4 pb-2">
          <StopPanel stop={stop} />
        </div>
      )}
    </motion.section>
  );
}

/* ───────────── Drive ───────────── */

export default function Drive() {
  const theme = useTheme();
  const isMobile = useIsMobile();
  const reducedMotion = useReducedMotion();
  const track = useRef<HTMLDivElement>(null);
  const markers = useRef<(HTMLDivElement | null)[]>([]);
  /** −1 at the top of the intro, 0 at the first stop, LAST at the end. Read every frame by the scene. */
  const progress = useRef(-1);
  const [intro, setIntro] = useState(1);
  const [active, setActive] = useState(0);
  const [atStop, setAtStop] = useState(false);
  const [visited, setVisited] = useState(() => new Set<number>());
  const [webgl, setWebgl] = useState(() => supportsWebGL());
  const [ready, setReady] = useState(!webgl);
  const [autopilot, setAutopilot] = useState(false);
  /** Drive sound: off by default; the choice is remembered. Audio itself starts on a user gesture. */
  const sound = useRef<DriveSound | null>(null);
  const [soundOn, setSoundOn] = useState(readSoundPref);
  /** Shared with the scene: free-drive mode, held keys, drag-to-look, car position. */
  const control = useRef(createControl());
  const [free, setFree] = useState(false);
  const [freeStop, setFreeStop] = useState(-1);
  /** Time of day follows the site theme until the visitor picks one. */
  const [timeChoice, setTimeChoice] = useState<TimeOfDay | null>(null);
  const time: TimeOfDay = timeChoice ?? (theme === "dark" ? "night" : "day");
  const dragMoved = useRef(false);
  const router = useRouter();
  const wide = useMediaQuery("(min-width: 1024px)");
  const touch = useMediaQuery("(pointer: coarse)");

  // This component loads lazily, after the navbar first looked for section ids — tell it the anchors exist now.
  useEffect(() => {
    window.dispatchEvent(new Event(SECTIONS_CHANGED));
  }, []);

  // Scroll position → progress
  useEffect(() => {
    const onScroll = () => {
      const el = track.current;
      const first = markers.current[0];
      const last = markers.current[LAST];
      if (!el || !first || !last) return;
      // Any scroll (navbar link, scrollbar) hands the car back to the route.
      if (control.current.mode === "free") {
        control.current.mode = "rail";
        setFree(false);
      }
      const y = window.scrollY - el.offsetTop;
      const t =
        y < first.offsetTop
          ? clamp(y / first.offsetTop) - 1
          : clamp((y - first.offsetTop) / (last.offsetTop - first.offsetTop)) * LAST;
      progress.current = t;
      const s = Math.max(t, 0);
      const near = Math.round(s);
      const parked = t > -0.25 && Math.abs(s - near) < 0.3;
      setIntro(Math.round(clamp(-t) * 100) / 100);
      setActive(near);
      setAtStop(parked);
      if (parked) setVisited((v) => (v.has(near) ? v : new Set(v).add(near)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  /** Scroll position (px) of stop position s. */
  const scrollTopFor = useCallback((s: number) => {
    const el = track.current;
    const first = markers.current[0];
    const last = markers.current[LAST];
    if (!el || !first || !last) return 0;
    return el.offsetTop + first.offsetTop + (s / LAST) * (last.offsetTop - first.offsetTop);
  }, []);

  /** Leave free drive: put the scroll where the car actually is, so the route picks up from there. */
  const exitFree = useCallback(() => {
    const ctl = control.current;
    if (ctl.mode !== "free") return;
    ctl.mode = "rail";
    ctl.keys = { up: false, down: false, left: false, right: false };
    const s = sFromPoint(ctl.car.x, ctl.car.z);
    progress.current = s;
    const top = scrollTopFor(s);
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(top, { immediate: true });
    else window.scrollTo(0, top);
    setFree(false);
  }, [scrollTopFor]);

  const goTo = useCallback(
    (i: number, duration = 1.8, easing?: (t: number) => number) => {
      exitFree();
      const top = scrollTopFor(clamp(i, 0, LAST));
      if (!top) return;
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(top, { duration, easing });
      else window.scrollTo({ top, behavior: reducedMotion ? "auto" : "smooth" });
    },
    [exitFree, scrollTopFor, reducedMotion],
  );

  /** Hand the car to the visitor (keys or touch pedals). */
  const enterFree = useCallback(() => {
    const ctl = control.current;
    if (ctl.mode === "free") return;
    ctl.mode = "free";
    setFree(true);
    setAutopilot(false);
  }, []);

  // WASD / arrow keys take the wheel (free drive) once past the intro.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Only text fields keep the keys; on a focused HUD button, WASD / arrows still drive.
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest("input, textarea, [contenteditable]")) return;
      const dir = DRIVE_KEYS[e.key.toLowerCase()];
      if (!dir || progress.current < -0.25) return;
      e.preventDefault(); // arrows would otherwise scroll the page
      const down = e.type === "keydown";
      if (down) enterFree();
      control.current.keys[dir] = down;
    };
    // Wheel or swipe while free driving: rejoin the route where the car is, then scroll on from there.
    // Touches on the HUD (pedals, buttons) aren't swipes.
    const onWheel = (e: Event) => !onHud(e) && exitFree();
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    window.addEventListener("wheel", onWheel, { capture: true, passive: true });
    window.addEventListener("touchstart", onWheel, { capture: true, passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("wheel", onWheel, { capture: true });
      window.removeEventListener("touchstart", onWheel, { capture: true });
    };
  }, [exitFree, enterFree]);

  // Drag to look (mouse only — on touch, dragging scrolls).
  useEffect(() => {
    let last: { x: number; y: number } | null = null;
    const look = () => control.current.look;
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0 || !(e.target instanceof HTMLCanvasElement)) return;
      last = { x: e.clientX, y: e.clientY };
      dragMoved.current = false;
      look().dragging = true;
    };
    const move = (e: PointerEvent) => {
      if (!last) return;
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      if (Math.abs(dx) + Math.abs(dy) > 2) dragMoved.current = true;
      last = { x: e.clientX, y: e.clientY };
      look().yaw = clamp(look().yaw - dx * 0.005, -1.4, 1.4);
      look().pitch = clamp(look().pitch + dy * 0.003, -0.3, 0.6);
    };
    const up = () => {
      last = null;
      look().dragging = false;
    };
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, []);

  // Autopilot: drive to each next stop, park, repeat. Any manual input takes the wheel back.
  useEffect(() => {
    if (!autopilot) return;
    exitFree();
    let timer = 0;
    const step = (first: boolean) => {
      const s = progress.current;
      const next = first && s > LAST - 0.3 ? 0 : Math.floor(s + 0.3) + 1;
      if (next > LAST) return setAutopilot(false);
      goTo(next, AUTOPILOT_DRIVE, linear);
      timer = window.setTimeout(() => step(false), (AUTOPILOT_DRIVE + AUTOPILOT_PARK) * 1000);
    };
    step(true);
    const stop = () => setAutopilot(false);
    // Keys pressed on a button (e.g. the Autopilot toggle itself) are handled by that button.
    const onKey = (e: KeyboardEvent) => !(e.target as HTMLElement).closest("button") && stop();
    // Likewise taps on the HUD — otherwise tapping Pause on a phone would stop and then re-toggle it.
    const onTouch = (e: TouchEvent) => !onHud(e) && stop();
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchstart", onTouch, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("keydown", onKey);
    };
  }, [autopilot, goTo, exitFree]);

  // In free drive, the card follows the stop the car has pulled up to.
  const shownIndex = free ? (freeStop >= 0 ? freeStop : active) : active;
  const shownAtStop = free ? freeStop >= 0 : atStop;

  // Sound: feed the car's speed every frame; pause with the tab; tear down when leaving drive mode.
  useEffect(() => {
    const s = (sound.current ??= new DriveSound());
    let raf = 0;
    const tick = () => {
      s.update(control.current.speed);
      raf = requestAnimationFrame(tick);
    };
    tick();
    const onVisibility = () => s.setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisibility);
      s.dispose();
      sound.current = null;
    };
  }, []);

  // A returning visitor who left sound on hears it from their first click / key / tap (browsers need a gesture).
  useEffect(() => {
    if (!soundOn) return;
    const begin = () => sound.current?.start();
    const opts = { once: true, capture: true } as const;
    window.addEventListener("pointerdown", begin, opts);
    window.addEventListener("keydown", begin, opts);
    return () => {
      window.removeEventListener("pointerdown", begin, opts);
      window.removeEventListener("keydown", begin, opts);
    };
  }, [soundOn]);

  const toggleSound = () => {
    const next = !soundOn;
    if (next) sound.current?.start();
    else sound.current?.mute();
    setSoundOn(next);
    try {
      localStorage.setItem(SOUND_KEY, next ? "on" : "off");
    } catch {
      /* storage unavailable — the choice still applies for this visit */
    }
  };
  const stop = stops[shownIndex];
  const sky = PALETTES[time];
  const inIntro = intro > 0.2;
  const TimeIcon = TIME_ICON[time];
  const nextTime = TIMES[(TIMES.indexOf(time) + 1) % TIMES.length];

  // Chime when the car pulls up at a billboard (route or free drive), not during the intro.
  const arrivedAt = shownAtStop && !inIntro ? shownIndex : -1;
  useEffect(() => {
    if (arrivedAt >= 0) sound.current?.chime();
  }, [arrivedAt]);
  // Wide screens show the live classic-style board on the parked billboard (it needs desktop width).
  const liveBoard = wide && shownAtStop && !inIntro ? shownIndex : -1;
  const pedal = (dir: (typeof PEDALS)[number][number]["dir"]) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      enterFree();
      control.current.keys[dir] = true;
    },
    onPointerUp: () => void (control.current.keys[dir] = false),
    onPointerCancel: () => void (control.current.keys[dir] = false),
  });

  return (
    <div ref={track} className="relative" style={{ height: vh(markerTop(LAST) + 1) }}>
      {/* Stop markers: scroll positions of each stop (read for progress and jumps). */}
      {stops.map((s, i) => (
        <div
          key={s.id}
          ref={(el) => void (markers.current[i] = el)}
          aria-hidden
          className="pointer-events-none absolute inset-x-0 h-0"
          style={{ top: vh(markerTop(i)) }}
        />
      ))}
      {/* Section anchors: ids match the classic sections so the navbar links and highlight work.
          Each spans every stop until the next section (e.g. Projects covers all four projects). */}
      {stops.map((s, i) =>
        s.anchor ? (
          <div
            key={s.anchor}
            id={s.anchor}
            aria-hidden
            className="pointer-events-none absolute inset-x-0"
            style={{
              top: vh(i === 0 ? 0 : markerTop(i)),
              height: vh((i === 0 ? INTRO_VH : 0) + sectionSpan(i) * VH_PER_STOP),
            }}
          />
        ) : null,
      )}

      <div
        className="sticky top-0 h-[100svh] overflow-hidden"
        style={{ background: `linear-gradient(to bottom, ${sky.skyTop} 0%, ${sky.horizon} 42%, ${sky.horizon} 100%)` }}
      >
        {webgl && (
          <SceneBoundary
            onError={() => {
              setWebgl(false);
              setReady(true);
            }}
          >
            <CityScene
              time={time}
              progress={progress}
              control={control}
              active={shownIndex}
              isMobile={isMobile}
              reducedMotion={reducedMotion}
              onReady={() => setReady(true)}
              onFreeStop={(i) => {
                setFreeStop(i);
                if (i >= 0) setVisited((v) => (v.has(i) ? v : new Set(v).add(i)));
              }}
              onSelectStop={(i) => !dragMoved.current && goTo(i)}
              liveBoard={liveBoard}
              onOpen={(href) => router.push(href)}
            />
          </SceneBoundary>
        )}
        {!webgl && (
          <p className="absolute inset-x-0 top-24 text-center text-[13px] text-muted">
            3D isn&apos;t available in this browser — the tour still works below.
          </p>
        )}

        {/* Intro title over the aerial shot */}
        {intro > 0 && (
          <div className="pointer-events-none absolute inset-0 z-10" style={{ opacity: clamp((intro - 0.35) / 0.65) }}>
            {/* Scrim: darkens the sky behind the title so it reads at any time of day, over any buildings */}
            <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(6,8,6,0.78)_0%,rgba(6,8,6,0.5)_40%,rgba(6,8,6,0)_72%)]" />
            <div
              className="relative flex flex-col items-center px-4 pt-[18svh] text-center text-white"
              style={{ transform: `translateY(${(1 - intro) * -60}px)` }}
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/35 px-4 py-1.5 text-[13px] backdrop-blur-md sm:text-[14px]">
                <span className="size-2 rounded-full bg-[#c5f24a]" />
                {siteConfig.currentRole.title} @ {siteConfig.currentRole.company}
              </span>
              <h1 className="mt-6 text-[clamp(56px,10vw,150px)] leading-[0.92] font-semibold tracking-[-0.045em] [text-shadow:0_4px_40px_rgba(0,0,0,0.45)]">
                {/* First and middle name — the surname makes the display line too long */}
                {siteConfig.name.split(" ").slice(0, 2).join(" ")}
              </h1>
              {/* Fixed lime (not the theme accent): it always sits on the dark scrim */}
              <p className="serif-accent mt-3 text-[clamp(26px,3.4vw,48px)] text-[#d6ff63] [text-shadow:0_2px_20px_rgba(0,0,0,0.5)]">
                {siteConfig.title}
              </p>
              <p className="mt-3 font-mono text-[11px] tracking-[0.22em] text-white/75 uppercase sm:text-[12.5px]">
                {siteConfig.experience} · {siteConfig.location}
              </p>
            </div>
            <div className="absolute inset-x-0 bottom-8 flex justify-center">
              <span className="flex items-center gap-2 rounded-full border border-white/20 bg-black/45 px-4 py-2 text-[13px] font-medium text-white backdrop-blur-md">
                <Mouse size={16} strokeWidth={1.8} />
                Scroll to drive in
              </span>
            </div>
          </div>
        )}

        {/* Time of day */}
        <div
          className={cn(
            "absolute inset-x-0 top-20 z-10 flex justify-center px-3 transition-opacity duration-500 sm:top-22",
            inIntro && "pointer-events-none opacity-0",
          )}
        >
          <div className="glass flex items-center gap-1 rounded-full py-1 pr-1 pl-4 text-[13px]">
            <span className="text-muted">{TIME_LABEL[time]} in Systems City</span>
            <button
              type="button"
              onClick={() => setTimeChoice(nextTime)}
              aria-label={`Switch to ${TIME_LABEL[nextTime].toLowerCase()}`}
              title={`Switch to ${TIME_LABEL[nextTime].toLowerCase()}`}
              className="grid size-8 place-items-center rounded-full bg-fg text-bg transition-opacity hover:opacity-85"
            >
              <TimeIcon size={15} />
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {shownAtStop && !inIntro && liveBoard < 0 && (
            <StopCard key={stop.id} stop={stop} index={shownIndex} top={free && touch} />
          )}
        </AnimatePresence>

        {!shownAtStop && !inIntro && (
          <p className="glass absolute bottom-20 left-1/2 z-10 hidden -translate-x-1/2 rounded-full px-4 py-1.5 text-[12px] whitespace-nowrap text-muted sm:block">
            {free
              ? "WASD / arrows to drive · Scroll to rejoin the route · Drag to look"
              : "Scroll or WASD / arrows to drive · Click a billboard to go there · Drag to look"}
          </p>
        )}

        {/* Controls */}
        <div
          className={cn(
            "absolute inset-x-0 bottom-4 z-10 flex justify-center px-3 transition-opacity duration-500",
            inIntro && "pointer-events-none opacity-0",
          )}
        >
          <div className="glass flex items-center gap-1 rounded-full p-1.5">
            <button
              type="button"
              onClick={() => goTo(shownIndex - 1)}
              disabled={shownIndex === 0}
              aria-label="Previous stop"
              className="grid size-10 place-items-center rounded-full hover:bg-accent-soft disabled:opacity-40"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => setAutopilot((v) => !v)}
              aria-pressed={autopilot}
              className="flex h-10 items-center gap-2 rounded-full bg-accent px-4 text-[13px] font-medium text-accent-fg hover:bg-accent-strong"
            >
              {autopilot ? <Pause size={15} /> : <Play size={15} />} Autopilot
            </button>
            <button
              type="button"
              onClick={() => goTo(shownIndex + 1)}
              disabled={shownIndex === LAST}
              aria-label="Next stop"
              className="grid size-10 place-items-center rounded-full hover:bg-accent-soft disabled:opacity-40"
            >
              <ChevronRight size={18} />
            </button>
            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={soundOn}
              aria-label={soundOn ? "Mute sound" : "Turn sound on"}
              title={soundOn ? "Mute sound" : "Turn sound on"}
              className="grid size-10 place-items-center rounded-full hover:bg-accent-soft"
            >
              {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} className="text-muted" />}
            </button>
            {touch && (
              <button
                type="button"
                onClick={() => (free ? exitFree() : enterFree())}
                aria-pressed={free}
                aria-label={free ? "Stop driving, back to the route" : "Drive the car yourself"}
                className={cn("grid size-10 place-items-center rounded-full", free ? "bg-fg text-bg" : "hover:bg-accent-soft")}
              >
                <Gamepad2 size={18} />
              </button>
            )}
            <span className="flex items-center gap-2.5 px-3 font-mono text-[12px] text-muted tabular-nums" aria-live="polite">
              <span className="hidden gap-1 sm:flex" aria-hidden>
                {stops.map((s, i) => (
                  <span
                    key={s.id}
                    className="size-1.5 rounded-full"
                    style={visited.has(i) ? { background: s.color } : { boxShadow: "inset 0 0 0 1px var(--line-strong)" }}
                  />
                ))}
              </span>
              {visited.size}
              <span className="hidden sm:inline"> of {stops.length} visited</span>
              <span className="sm:hidden">/{stops.length}</span>
            </span>
          </div>
        </div>

        {/* Touch pedals while driving: steer on the left, gas / brake on the right */}
        {touch && free && (
          <div className="pointer-events-none absolute inset-x-0 bottom-24 z-10 flex justify-between px-4">
            {PEDALS.map((group, g) => (
              <div key={g} className="flex gap-3">
                {group.map(({ dir, Icon, label }) => (
                  <button
                    key={dir}
                    type="button"
                    aria-label={label}
                    {...pedal(dir)}
                    className="glass pointer-events-auto grid size-16 touch-none place-items-center rounded-2xl select-none active:bg-accent-soft"
                  >
                    <Icon size={26} />
                  </button>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      {!ready && <DriveLoader />}
    </div>
  );
}

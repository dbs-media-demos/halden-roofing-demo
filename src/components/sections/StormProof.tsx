"use client";

import Image from "next/image";
import { useEffect, useRef, type CSSProperties } from "react";
import { photos } from "@/lib/photos";
import { prefersReducedMotion } from "@/lib/gsap";
import { useBiz } from "@/components/preview/BizContext";
import { initialsOf, type Biz } from "@/lib/biz-core";

/** off = not reached yet, on = the active step, past = reached earlier (stays, dimmed) */
export type ProofState = "off" | "on" | "past";

const d = (i: number) => ({ "--i": i }) as CSSProperties;

/**
 * One small piece of paperwork under each storm-story step (desktop only): what the homeowner
 * actually gets at that step. It slides in the first time its step becomes active and stays,
 * dimmed, once the story moves on, so the right-hand column never runs empty.
 */
export function StormProof({ i, state }: { i: number; state: ProofState }) {
  return (
    <div aria-hidden data-state={state} className="storm-proof ph-hide mt-8 max-w-md">
      {i === 0 && <Inspection />}
      {i === 1 && <PhotoReport />}
      {i === 2 && <ScopeLine />}
      {i === 3 && <AdjusterChecklist />}
      {i === 4 && <InstallDay />}
      {i === 5 && <NailCounter state={state} />}
      {i === 6 && <WarrantyCard />}
    </div>
  );
}

function Head({ left, right }: { left: string; right: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-2.5">
      <span className="t-spec text-[0.7rem] text-copper-2">{left}</span>
      <span className="t-spec text-[0.7rem] text-faint">{right}</span>
    </div>
  );
}

/** Step 1: the roof plan from above, its four slopes walked one after another. */
function Inspection() {
  const slopes = ["M10 10 L150 10 L115 45 L45 45 Z", "M150 10 L150 90 L115 55 L115 45 Z", "M150 90 L10 90 L45 55 L115 55 Z", "M10 90 L10 10 L45 45 L45 55 Z"];
  return (
    <div className="sp-card">
      <Head left="21-point inspection" right="Booked · 48 h" />
      <div className="flex items-center gap-5 p-4">
        <svg viewBox="0 0 160 100" className="w-32 shrink-0">
          {slopes.map((p, k) => (
            <path key={k} d={p} className="sp-slope" style={d(k)} />
          ))}
          <path d="M45 45 L115 45 M45 55 L115 55 M45 45 L45 55 M115 45 L115 55 M10 10 L45 45 M150 10 L115 45 M150 90 L115 55 M10 90 L45 55" fill="none" stroke="var(--stone)" strokeOpacity=".5" strokeWidth="1.2" />
          <rect x="10" y="10" width="140" height="80" fill="none" stroke="var(--stone)" strokeOpacity=".6" strokeWidth="1.5" />
        </svg>
        <ul className="grid gap-1.5 text-[0.9rem] text-stone/85">
          {["Slopes walked 4 / 4", "Attic & decking", "Soft metals & vents"].map((t, k) => (
            <li key={t} className="sp-row flex items-center gap-2" style={d(k + 2)}>
              <Tick /> {t}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Step 2: one photo from the report, a hit circled on it in chalk. */
function PhotoReport() {
  return (
    <div className="sp-card flex gap-4 p-3">
      <div className="relative aspect-[4/3] w-40 shrink-0 overflow-hidden rounded-[2px] bg-slate">
        <Image src={photos["shingle-grey"]} alt="" fill sizes="160px" className="object-cover" />
        <svg viewBox="0 0 160 120" className="absolute inset-0 h-full w-full">
          <circle cx="62" cy="58" r="17" pathLength={1} className="sp-circle" style={d(0)} />
          <circle cx="112" cy="84" r="12" pathLength={1} className="sp-circle" style={d(1)} />
          <text x="82" y="38" className="sp-hit" style={d(1)}>
            #37
          </text>
        </svg>
        <span className="absolute bottom-1.5 left-1.5 rounded-[2px] bg-ink/80 px-1.5 py-0.5 font-mono text-[0.62rem] text-stone">14:02</span>
      </div>
      <div className="flex min-w-0 flex-col justify-between py-1">
        <div>
          <p className="t-spec text-[0.7rem] text-copper-2">Photo report</p>
          <p className="mt-1.5 font-mono text-[0.78rem] text-stone/85">IMG_0412.JPG</p>
          <p className="mt-0.5 text-[0.9rem] text-stone/85">Hit #37 circled, north slope</p>
        </div>
        <p className="sp-row t-spec text-[0.68rem] text-faint" style={d(2)}>
          + 46 photos · sent 6:10 pm
        </p>
      </div>
    </div>
  );
}

/** Step 3: one line of the insurance scope, read out and approved. */
function ScopeLine() {
  return (
    <div className="sp-card">
      <Head left="Claim scope" right="Line 14 of 38" />
      <div className="px-4 py-1 text-[0.86rem]">
        <div className="flex justify-between gap-4 py-2 text-stone/40">
          <span>Remove ridge vent</span>
          <span className="font-mono">48 LF</span>
        </div>
        <div className="sp-line relative -mx-4 flex items-center justify-between gap-4 px-4 py-2.5 text-stone">
          <span className="relative">Tear off &amp; replace laminated shingles</span>
          <span className="relative flex items-center gap-3 font-mono">
            28.4 SQ
            <span className="sp-stamp t-spec text-[0.64rem]">Approved</span>
          </span>
        </div>
        <div className="flex justify-between gap-4 py-2 text-stone/40">
          <span>Starter strip, eaves</span>
          <span className="font-mono">212 LF</span>
        </div>
      </div>
    </div>
  );
}

/** Step 4: the adjuster's walk, ticked off one after another. */
function AdjusterChecklist() {
  const rows = [
    ["Test squares, every slope", "4 / 4"],
    ["Hits in the 10×10 square", "11"],
    ["Soft metals dented", "Vents, gutters"],
    ["Supplement filed", "Drip edge"],
  ];
  return (
    <div className="sp-card">
      <Head left="Adjuster meeting" right="On the roof" />
      <ul className="px-4 py-2 text-[0.9rem]">
        {rows.map(([a, b], k) => (
          <li key={a} className="sp-row flex items-center justify-between gap-4 py-1.5" style={d(k)}>
            <span className="flex items-center gap-2.5 text-stone/90">
              <Tick />
              {a}
            </span>
            <span className="font-mono text-[0.78rem] text-faint">{b}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Step 5: install day on one bar, 7 am to dried-in. */
function InstallDay() {
  const marks = [
    ["07:00", "Tarps"],
    ["08:15", "Tear-off"],
    ["12:30", "Underlayment"],
    ["16:40", "Dried-in"],
  ];
  return (
    <div className="sp-card p-4">
      <div className="flex items-center justify-between">
        <span className="t-spec text-[0.7rem] text-copper-2">Install day 1</span>
        <span className="t-spec text-[0.7rem] text-faint">Crew of 6</span>
      </div>
      <div className="relative mt-5 h-1 rounded-full bg-stone/15">
        <div className="sp-bar absolute inset-y-0 left-0 w-full origin-left rounded-full bg-copper" />
      </div>
      <ol className="mt-3 grid grid-cols-4 gap-2">
        {marks.map(([t, l], k) => (
          <li key={t} className="sp-row" style={d(k)}>
            <p className="font-mono text-[0.78rem] text-stone">{t}</p>
            <p className="text-[0.8rem] text-faint">{l}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Step 6: the second sweep's count rolls on from the first one's (never up from zero). */
function NailCounter({ state }: { state: ProofState }) {
  const FIRST = 1207;
  const TOTAL = 1284;
  const out = useRef<HTMLParagraphElement>(null);
  const done = useRef(false);
  useEffect(() => {
    const el = out.current;
    if (state !== "on" || done.current || !el) return;
    done.current = true;
    if (prefersReducedMotion()) return;
    const fmt = (v: number) => v.toLocaleString("en-US");
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 1400);
      el.textContent = fmt(Math.round(FIRST + (TOTAL - FIRST) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    el.textContent = fmt(FIRST);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      el.textContent = fmt(TOTAL);
    };
  }, [state]);
  return (
    <div className="sp-card flex items-end justify-between gap-6 p-4">
      <div>
        <p className="t-spec text-[0.7rem] text-copper-2">Magnet sweep #2</p>
        <p className="mt-2 font-display text-[2.6rem] font-black leading-none tracking-[-0.04em] text-stone tabular-nums" ref={out}>
          1,284
        </p>
        <p className="mt-1.5 text-[0.9rem] text-stone/80">nails collected</p>
      </div>
      <div className="grid gap-1 pb-1 text-right font-mono text-[0.74rem] text-faint">
        <span>Sweep #1 · 1,207</span>
        <span className="sp-row text-copper-2" style={d(1)}>
          Sweep #2 · +77
        </span>
        <span>Lawn · drive · beds · street</span>
      </div>
    </div>
  );
}

/** Step 7: the warranty certificate, sealed. */
/** "HR-10482" on the concept site, the lead's own initials on a preview */
export const warrantyNo = (biz: Pick<Biz, "name" | "shortName">) =>
  `${(initialsOf(biz.shortName || biz.name).replace(/[^A-Z]/g, "") || "HR").slice(0, 3)}-10482`;

function WarrantyCard() {
  const biz = useBiz();
  const town = [biz.address.city || biz.area, biz.address.region].filter(Boolean).join(", ");
  return (
    <div className="sp-card sp-warranty relative overflow-hidden p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="t-spec text-[0.7rem] text-copper-2">Workmanship warranty</p>
          <p className="mt-1 font-mono text-[0.78rem] text-faint">No. {warrantyNo(biz)}</p>
        </div>
        <svg viewBox="0 0 100 100" className="sp-seal w-14 shrink-0">
          <circle cx="50" cy="50" r="47" fill="var(--copper)" />
          <circle cx="50" cy="50" r="38" fill="none" stroke="#0e1620" strokeWidth="1.4" strokeDasharray="3 3" />
          <path d="M33 51 l11 11 l23 -24" fill="none" stroke="#0e1620" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <p className="mt-2 font-display text-[2rem] font-black leading-none tracking-[-0.04em] text-stone">25 years</p>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-[0.86rem] text-stone/85">
        <li className="sp-row flex items-center gap-2" style={d(1)}>
          <Tick /> Registered{town ? ` · ${town}` : ""}
        </li>
        <li className="sp-row flex items-center gap-2" style={d(2)}>
          <Tick /> Transferable on sale
        </li>
      </ul>
    </div>
  );
}

function Tick() {
  return (
    <svg viewBox="0 0 16 16" className="sp-tick h-4 w-4 shrink-0">
      <rect x="0.75" y="0.75" width="14.5" height="14.5" rx="2" fill="none" stroke="currentColor" strokeOpacity=".35" />
      <path d="M4 8.4 l2.6 2.6 L12 5.4" pathLength={1} fill="none" stroke="var(--copper-2)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

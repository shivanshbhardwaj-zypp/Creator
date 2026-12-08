import { useState, useEffect, useRef } from "react";
import {
  Sparkles, Scissors, Camera, Image, PenLine, Megaphone, Mic, Zap, Target,
  Loader2, CheckCircle2, Heart, Bookmark, Send, Eye, ArrowRight, Instagram, Youtube, Linkedin, X, AlertCircle, Twitter,
} from "lucide-react";

// Friendly text for the error codes Code.gs returns; anything unlisted falls back to "default".
const SERVER_ERRORS = {
  rate_limited: "You've already applied a few times recently. Please wait an hour before trying again.",
  busy: "We're getting a lot of applications right now. Please try again in a minute.",
  bad_email: "That email address doesn't look right. Please check it.",
  bad_phone: "That phone number doesn't look right. Please check it.",
  bad_instagram: "That Instagram handle doesn't look right. Please check it.",
  missing_skills: "Please pick at least one skill.",
  missing_field: "Please fill in all the required fields.",
  default: "Something went wrong saving your application. Please try again.",
};

const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxB2eS2Q41HWgc014ngaOPWSSYuq_I7UiTAB2IHr7wkqmItGHUf-lo3lFoDZUkW_oN4AA/exec";

const GRADIENT = "bg-gradient-to-tr from-[#22C55E] via-[#059669] to-[#0D9488]";
const SKILLS = ["UGC Creation", "Reels/Shorts Editing", "YouTube Long-Form", "Scriptwriting", "Graphic/Carousel Design", "Photography", "Voiceover"];
const NICHES = ["Tech", "Beauty", "Finance", "Lifestyle", "Fitness", "Gaming", "EdTech"];
const EXPERIENCE = ["Beginner / Rising", "1–3 Years", "3+ Years Pro"];

const ROLES = [
  { icon: Scissors, title: "Short-Form Video Editors", desc: "Cut scroll-stopping Reels and Shorts with tight pacing and captions.", skill: "Reels/Shorts Editing" },
  { icon: Camera, title: "UGC & On-Camera Creators", desc: "Bring founder stories to life on camera: interviews, walk-and-talks and talking-head pieces.", skill: "UGC Creation" },
  { icon: Image, title: "Thumbnail & Carousel Designers", desc: "Click-worthy thumbnails and save-worthy carousels that stop thumbs.", skill: "Graphic/Carousel Design" },
  { icon: PenLine, title: "Hook & Script Writers", desc: "Write the first 3 seconds that decide everything — and the rest of the story.", skill: "Scriptwriting" },
  { icon: Megaphone, title: "Social Media Managers", desc: "Own the calendar, community and analytics for a founder-led channel.", skill: "UGC Creation" },
  { icon: Mic, title: "Podcast & Long-Form Editors", desc: "Turn hours of raw footage into binge-worthy episodes and clips.", skill: "YouTube Long-Form" },
];

const PERKS = [
  { icon: Sparkles, title: "Build India's Biggest Founder-Content IP", desc: "Not another brand page. A flagship founder-content series, made in India, built for the whole world to watch.", span: "md:col-span-2" },
  { icon: Mic, title: "Work With the Founder", desc: "Shoot, script and cut side by side with the founder, not through layers of managers.", span: "" },
  { icon: Zap, title: "Build the EV Revolution", desc: "Tell the stories of the gig economy and the electric shift, from the people living it.", span: "" },
  { icon: Target, title: "Break the Rules of Content", desc: "Video editor, doom scroller or rule-breaker: if you've broken a format, or want to, you get room to experiment here.", span: "md:col-span-2" },
];

// Must match MAX_LEN in Code.gs: the server rejects anything longer.
const MAX_LEN = { fullName: 100, email: 254, phone: 30, location: 120, instagram: 60, otherSocial: 500, portfolio: 500, workLink1: 500, workLink2: 500, workLink3: 500, bio: 600 };

const EMPTY_FORM = {
  fullName: "", email: "", phone: "", location: "",
  skills: [], instagram: "", otherSocial: "", portfolio: "",
  experience: "", niches: [], workLink1: "", workLink2: "", workLink3: "", bio: "", website: "",
};

const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

function GradientButton({ children, className = "", ...props }) {
  return (
    <button
      {...props}
      className={`${GRADIENT} inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 font-semibold text-white shadow-lg shadow-emerald-500/25 transition hover:scale-[1.03] hover:shadow-emerald-500/40 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:scale-100 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300 ${className}`}
    >
      {children}
    </button>
  );
}

// Lines from the founder's launch video, lightly edited for print.
const FOUNDER_LINES = [
  "You've seen a lot of founder content — let's build India's biggest founder-content IP",
  "Be part of the EV revolution",
  "Made in India. Watched by the whole world.",
  "Video editor? Doom scroller? This one's for you.",
  "Broken the rules of content — or want to? Apply.",
  "Let's build the best founder content for the country, together",
  "Come, work with me. Let's make it big.",
];

// Endless ticker of founder quotes; the list is rendered twice so the loop at -50% is seamless. Hover pauses it.
function Navbar() {
  const row = (hidden) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {FOUNDER_LINES.map((line) => (
        <span key={line} className="flex items-center gap-6 pr-6 text-sm font-semibold text-zinc-200 sm:text-base">
          <span>“{line}”</span>
          <Sparkles size={16} className="shrink-0 text-[#CCFF00]" />
        </span>
      ))}
    </div>
  );
  return (
    <header className="group sticky top-0 z-50 border-b border-white/10 bg-[#24262A]/70 backdrop-blur-md">
      <div className="flex items-center">
        <span className="relative z-10 flex shrink-0 items-center gap-2 bg-gradient-to-r from-[#22C55E] to-[#14B8A6] px-4 py-3.5 text-xs font-extrabold uppercase tracking-widest text-white sm:px-6">
          <Mic size={14} /> <span className="hidden sm:inline">From the founder</span>
        </span>
        <div className="relative flex-1 overflow-hidden py-3.5 [mask-image:linear-gradient(90deg,transparent,black_6%,black_94%,transparent)]" aria-label="Quotes from the founder">
          <div className="flex w-max animate-[marquee_45s_linear_infinite] group-hover:[animation-play-state:paused]">
            {row(false)}
            {row(true)}
          </div>
        </div>
      </div>
    </header>
  );
}

// The old line short-circuits (flicker), its letters drop out, then the new line charges in letter by letter.
// Screen readers get only the final line; reduced motion skips straight to it.
function ZapSwap({ from, to }) {
  const [phase, setPhase] = useState("old");
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setPhase("new");
    const t = [setTimeout(() => setPhase("zap"), 900), setTimeout(() => setPhase("out"), 1500), setTimeout(() => setPhase("new"), 2150)];
    return () => t.forEach(clearTimeout);
  }, []);
  const letters = (text, anim, step) =>
    [...text].map((c, i) => (
      <span key={i} className="inline-block whitespace-pre" style={anim ? { animation: `${anim} both`, animationDelay: `${i * step}ms` } : undefined}>{c}</span>
    ));
  return (
    <span className="relative inline-grid">
      <span className="sr-only">{to}</span>
      {/* Invisible copy of the longer line holds the height, so the swap never shifts the layout below. */}
      <span aria-hidden className="invisible [grid-area:1/1]">{from.length > to.length ? from : to}</span>
      {phase !== "new" ? (
        <span aria-hidden className={`[grid-area:1/1] ${phase === "zap" ? "animate-[zap_0.6s_steps(2)_both] text-zinc-50" : "text-zinc-50"}`}>
          {letters(from, phase === "out" ? "drop 0.5s cubic-bezier(.5,0,.75,0)" : null, 25)}
        </span>
      ) : (
        <span aria-hidden className="relative isolate inline-block self-end justify-self-center lg:justify-self-start [grid-area:1/1]">
          <span className="absolute inset-x-0 -bottom-[0.02em] h-[0.12em] -z-10 origin-left rounded-full bg-[#CCFF00] shadow-[0_0_24px_#CCFF00] animate-[sweep_0.6s_0.45s_cubic-bezier(.2,.8,.2,1)_both]" />
          {letters(to, "rise 0.45s cubic-bezier(.2,.8,.2,1.2)", 30)}
        </span>
      )}
    </span>
  );
}

// Battery that charges 0→100% once, echoing the EV launch without naming it.
function ChargeBar() {
  const [pct, setPct] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setPct(100);
    let n = 0;
    const id = setInterval(() => { n = Math.min(100, n + 2); setPct(n); if (n === 100) clearInterval(id); }, 28);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="mx-auto mt-12 flex max-w-md items-center gap-3 rounded-2xl bg-[#2C2E33] ring-1 ring-white/10 p-3 pr-4 text-left text-white shadow-xl" role="img" aria-label="Creator career fully charged">
      <Zap size={20} className={`shrink-0 text-[#CCFF00] ${pct === 100 ? "animate-pulse" : ""}`} />
      <div className="flex-1">
        <div className="mb-1.5 flex justify-between text-xs font-semibold"><span>{pct === 100 ? "Fully charged. Let's ride." : "Charging your creator career…"}</span><span className="tabular-nums text-[#CCFF00]">{pct}%</span></div>
        <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-gradient-to-r from-[#2DE2C8] to-[#CCFF00]" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </div>
  );
}

// Fades sections up on scroll; hidden state is set from JS with a failsafe so content never stays invisible.
function Reveal({ children }) {
  const ref = useRef(null);
  const [state, setState] = useState("idle");
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    setState("armed");
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setState("visible"); io.disconnect(); } }, { threshold: 0.12 });
    io.observe(ref.current);
    const failsafe = setTimeout(() => setState("visible"), 1500);
    return () => { clearTimeout(failsafe); io.disconnect(); };
  }, []);
  const cls = state === "armed" ? "opacity-0 translate-y-6" : "opacity-100 translate-y-0";
  return <div ref={ref} className={`transition duration-700 ease-out ${cls}`}>{children}</div>;
}

// 3D reel phone: tilts toward the pointer (mouse or touch), idles in a slow sway, layers float at different depths.
function Creator3D() {
  const ref = useRef(null);
  const [tilt, setTilt] = useState(null);
  const move = (e) => {
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    setTilt({ rx: -y * 26, ry: x * 32, gx: (x + 0.5) * 100, gy: (y + 0.5) * 100 });
  };
  const layer = (z) => ({ transform: `translateZ(${z}px)`, transformStyle: "preserve-3d" });
  return (
    <div ref={ref} onPointerMove={move} onPointerLeave={() => setTilt(null)} className="relative mx-auto h-[540px] w-full max-w-[420px] select-none [perspective:1200px] max-sm:-my-12 max-sm:scale-[0.78]" role="img" aria-label="Interactive 3D phone showing a founder-content Reel taking off">
      <div
        className={`relative h-full w-full [transform-style:preserve-3d] ${tilt ? "transition-transform duration-150 ease-out" : "animate-[sway_9s_ease-in-out_infinite] transition-transform duration-700"}`}
        style={tilt ? { transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)` } : undefined}
      >
        {/* back glow ring */}
        <div className="absolute left-1/2 top-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#34D399]/30 [transform:translateZ(-120px)]" style={{ background: "conic-gradient(from 0deg, transparent, rgba(52,211,153,0.35), transparent 40%, rgba(204,255,0,0.25), transparent 70%)", animation: "spin 14s linear infinite" }} />
        <div className="absolute left-1/2 top-1/2 h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#22C55E]/25 blur-3xl [transform:translateZ(-160px)]" />

        {/* phone */}
        <div className="absolute left-1/2 top-1/2 h-[460px] w-[240px] -translate-x-1/2 -translate-y-1/2" style={layer(0)}>
          <div className="relative h-full w-full overflow-hidden rounded-[2.6rem] border border-white/15 bg-[#111214] p-2.5 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.15)]">
            <div className="relative h-full w-full overflow-hidden rounded-[2.1rem] bg-gradient-to-br from-[#0F3D2E] via-[#14532D] to-[#0B2A2A]">
              <div className="absolute left-1/2 top-2 h-5 w-20 -translate-x-1/2 rounded-full bg-black" />
              <div className="absolute inset-0 opacity-60" style={{ background: "radial-gradient(circle at 30% 30%, rgba(204,255,0,0.35), transparent 45%), radial-gradient(circle at 75% 70%, rgba(45,212,191,0.4), transparent 50%)" }} />
              <div className="absolute left-1/2 top-[38%] grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/15 backdrop-blur-md ring-1 ring-white/30">
                <span className="ml-1 h-0 w-0 border-y-[11px] border-l-[18px] border-y-transparent border-l-white" />
              </div>
              <div className="absolute bottom-16 left-4 right-14 space-y-2">
                <div className="flex items-center gap-2"><span className="h-7 w-7 rounded-full bg-gradient-to-tr from-[#22C55E] to-[#CCFF00] ring-2 ring-black/40" /><span className="text-xs font-bold text-white">@you.create</span></div>
                <div className="h-2 w-40 rounded-full bg-white/70" />
                <div className="h-2 w-28 rounded-full bg-white/40" />
              </div>
              <div className="absolute bottom-16 right-3 flex flex-col items-center gap-4 text-[10px] font-bold text-white">
                <span className="flex flex-col items-center"><Heart size={20} className="fill-[#CCFF00] text-[#CCFF00]" />128K</span>
                <span className="flex flex-col items-center"><Bookmark size={20} />9.4K</span>
                <span className="flex flex-col items-center"><Send size={20} />3.1K</span>
              </div>
              <div className="absolute bottom-6 left-4 right-4 h-1 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-[#CCFF00] animate-[progress_6s_linear_infinite]" /></div>
              {/* glare follows the pointer */}
              <div className="pointer-events-none absolute inset-0 transition-opacity" style={{ opacity: tilt ? 1 : 0, background: tilt ? `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.22), transparent 45%)` : undefined }} />
            </div>
          </div>
        </div>

        {/* floating depth chips */}
        <div className="absolute left-0 top-16" style={layer(90)}>
          <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-[#24262A]/90 px-3.5 py-2.5 text-xs font-bold text-white shadow-2xl backdrop-blur-md"><Eye size={16} className="text-[#34D399]" /> 1.4M views</div>
        </div>
        <div className="absolute right-0 top-[42%]" style={layer(140)}>
          <div className="rounded-2xl border border-[#CCFF00]/40 bg-[#1B1C1F]/90 px-4 py-3 shadow-2xl shadow-[#CCFF00]/10 backdrop-blur-md">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">Saves</p>
            <p className="text-lg font-extrabold text-[#CCFF00]">+48%</p>
          </div>
        </div>
        <div className="absolute bottom-14 left-2" style={layer(110)}>
          <div className="flex items-center gap-2 rounded-full bg-gradient-to-r from-[#22C55E] to-[#14B8A6] px-4 py-2 text-xs font-bold text-white shadow-2xl"><Scissors size={14} /> Skills: Editing · Hooks · On-camera</div>
        </div>
      </div>
      <p className="absolute -bottom-2 left-0 right-0 text-center text-xs text-zinc-500"><span className="hidden sm:inline">Move your cursor or drag to tilt</span><span className="sm:hidden">Drag across the phone to tilt it</span></p>
    </div>
  );
}

function HeroSection({ preselect }) {
  return (
    <section id="top" className="relative px-4 pb-16 pt-14 sm:px-6 sm:pt-20">
      <div className="mx-auto grid max-w-7xl items-start gap-12 lg:grid-cols-[1fr_1fr]">
        <div className="text-center lg:text-left">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#2C2E33] ring-1 ring-white/10 px-4 py-1.5 text-xs font-semibold text-white">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#CCFF00] opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-[#CCFF00]" /></span>
            Launched by India's fastest-growing EV brand · Season 01 now open
          </span>
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-zinc-50 sm:text-6xl">
            <ZapSwap from="Stop scrolling." to="Start creating." /><br />
            Build the{" "}
            <span className="bg-gradient-to-r from-[#22C55E] via-[#059669] to-[#14B8A6] bg-clip-text text-transparent">founder story</span> India watches.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-zinc-400 lg:mx-0">
            Video editors, doom scrollers, scriptwriters and on-camera talent: help build India's biggest founder-content IP from the heart of the EV revolution.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
            {[[Instagram, "Instagram", "text-[#34D399]"], [Youtube, "YouTube", "text-[#FF0033]"], [Linkedin, "LinkedIn", "text-[#3B9EFF]"]].map(([Icon, label, color]) => (
              <span key={label} className="inline-flex items-center gap-2 rounded-full border border-white/[0.06] bg-[#24262A]/80 px-4 py-2 text-sm font-medium text-zinc-200 shadow-sm backdrop-blur-md">
                <Icon size={16} className={color} /> {label}
              </span>
            ))}
          </div>
          <div className="lg:[&>div]:mx-0"><ChargeBar /></div>
          <div className="mt-6 hidden lg:block"><Creator3D /></div>
        </div>
        <div id="apply" className="scroll-mt-16 lg:sticky lg:top-20">
          <p className="mb-4 text-center text-sm text-zinc-400 lg:text-left">
            <span className="font-bold uppercase tracking-widest text-[#34D399]">How it works · </span>
            Fill in your profile → we review in 3–5 days → shortlisted creators meet the team in person.
          </p>
          <div className={`${GRADIENT} flex rounded-[1.6rem] p-[2px] shadow-[0_0_60px_-15px_rgba(5,150,105,0.45)]`}>
            <CreatorApplicationForm preselect={preselect} />
          </div>
        </div>
        {/* Below lg the columns stack, so the phone moves under the form; only one copy is ever displayed. */}
        <div className="lg:hidden"><Creator3D /></div>
      </div>
    </section>
  );
}

function SectionHeading({ eyebrow, title, sub }) {
  return (
    <div className="mx-auto mb-12 max-w-2xl text-center">
      <p className="text-sm font-bold uppercase tracking-widest text-[#34D399]">{eyebrow}</p>
      <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-zinc-50 sm:text-4xl">{title}</h2>
      {sub && <p className="mt-4 text-zinc-400">{sub}</p>}
    </div>
  );
}

function RolesGrid({ onPick }) {
  return (
    <section id="roles" className="px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <SectionHeading eyebrow="Roles" title="Find your seat on the founder-content team" sub="Click a role to pre-select it in your application." />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {ROLES.map(({ icon: Icon, title, desc, skill }) => (
            <button key={title} onClick={() => onPick(skill)} className="group rounded-3xl border border-white/[0.06] bg-[#24262A] p-7 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_20px_40px_-20px_rgba(0,0,0,0.6)] transition hover:-translate-y-1 hover:border-emerald-500/40 hover:shadow-xl focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-200">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-500/10 text-[#34D399] transition group-hover:bg-gradient-to-tr group-hover:from-[#22C55E] group-hover:via-[#059669] group-hover:to-[#0D9488] group-hover:text-white">
                <Icon size={22} />
              </span>
              <h3 className="mt-5 text-lg font-bold text-zinc-50">{title}</h3>
              <p className="mt-2 text-sm text-zinc-400">{desc}</p>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function PerksBento() {
  return (
    <section id="perks" className="px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <SectionHeading eyebrow="Why Join" title="Why build this with us" />
        <div className="grid gap-6 md:grid-cols-3">
          {PERKS.map(({ icon: Icon, title, desc, span }, i) => (
            <div key={title} className={`relative overflow-hidden rounded-3xl border border-white/[0.06] p-8 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_20px_40px_-20px_rgba(0,0,0,0.6)] transition hover:shadow-xl ${span} ${i === 0 ? "bg-[#2C2E33] ring-1 ring-white/10 text-white" : "bg-[#24262A]"}`}>
              <Icon size={28} className={i === 0 ? "text-[#CCFF00]" : "text-[#2DD4BF]"} />
              <h3 className={`mt-5 text-xl font-extrabold tracking-tight ${i === 0 ? "text-white" : "text-zinc-50"}`}>{title}</h3>
              <p className={`mt-2 ${i === 0 ? "text-white/90" : "text-zinc-400"}`}>{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const inputCls = (err) =>
  `w-full rounded-xl border bg-[#24262A] px-4 py-3 text-zinc-50 placeholder:text-zinc-600 transition focus:outline-none focus:ring-4 ${err ? "border-red-500/60 focus:ring-red-500/20" : "border-white/10 focus:border-[#34D399] focus:ring-emerald-500/20"}`;

function Field({ label, id, error, required, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-zinc-200">
        {label} {required && <span className="text-[#34D399]">*</span>}
      </label>
      {children}
      {error && <p id={`${id}-error`} className="mt-1.5 flex items-center gap-1 text-xs font-medium text-red-500"><AlertCircle size={12} />{error}</p>}
    </div>
  );
}

function Pill({ active, onClick, children, role = "checkbox" }) {
  return (
    <button type="button" role={role} aria-checked={active} onClick={onClick}
      className={`rounded-full p-[2px] transition ${active ? GRADIENT : "bg-white/10 hover:bg-white/20"}`}>
      <span className={`block rounded-full px-4 py-2 text-sm font-medium ${active ? "bg-[#24262A] text-[#34D399]" : "bg-[#24262A] text-zinc-400"}`}>{children}</span>
    </button>
  );
}

function FormGroup({ title, children }) {
  return (
    <fieldset className="space-y-5 border-t border-white/[0.06] pt-8 first:border-0 first:pt-0">
      <legend className="mb-1 text-xs font-bold uppercase tracking-widest text-zinc-500">{title}</legend>
      {children}
    </fieldset>
  );
}

// Same rule as isUrl_ in Code.gs (http/https, dotted host, no spaces): blocks "javascript:" and junk.
function isUrl(v) {
  return /^https?:\/\/[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+(:\d+)?(\/[^\s]*)?$/.test(v.trim());
}

function validate(f) {
  const e = {};
  if (!f.fullName.trim()) e.fullName = "Full name is required";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = "Enter a valid email";
  if (f.phone.replace(/\D/g, "").length < 7) e.phone = "Enter a valid phone number";
  if (!f.location.trim()) e.location = "City & country are required";
  if (f.skills.length === 0) e.skills = "Pick at least one skill";
  if (!f.instagram.trim()) e.instagram = "Instagram handle is required";
  else if (!/^@?[A-Za-z0-9._]{1,30}$/.test(f.instagram.trim())) e.instagram = "Use only letters, numbers, dots and underscores";
  const bad = "Enter a full link starting with https://";
  if (!isUrl(f.portfolio)) e.portfolio = bad;
  if (f.otherSocial && !isUrl(f.otherSocial)) e.otherSocial = bad;
  if (!isUrl(f.workLink1)) e.workLink1 = "Add at least one link to your work";
  if (f.workLink2 && !isUrl(f.workLink2)) e.workLink2 = bad;
  if (f.workLink3 && !isUrl(f.workLink3)) e.workLink3 = bad;
  return e;
}

// The form is shown one step at a time; each step lists the fields it validates before moving on.
const STEPS = [
  { title: "About you & your craft", fields: ["fullName", "email", "phone", "location", "skills"] },
  { title: "Your handles & work", fields: ["instagram", "otherSocial", "portfolio", "workLink1", "workLink2", "workLink3", "bio"] },
];

function CreatorApplicationForm({ preselect }) {
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (preselect) setFormData((f) => (f.skills.includes(preselect.skill) ? f : { ...f, skills: [...f.skills, preselect.skill] }));
  }, [preselect]);

  const set = (key) => (e) => setFormData((f) => ({ ...f, [key]: MAX_LEN[key] ? e.target.value.slice(0, MAX_LEN[key]) : e.target.value }));
  const toggle = (key, val) => setFormData((f) => ({ ...f, [key]: f[key].includes(val) ? f[key].filter((v) => v !== val) : [...f[key], val] }));

  // Focus the first invalid field after its step has rendered.
  const focusLater = (id) => setTimeout(() => document.getElementById(id)?.focus(), 0);

  const goNext = () => {
    const all = validate(formData);
    const stepErrs = Object.fromEntries(Object.entries(all).filter(([k]) => STEPS[step].fields.includes(k)));
    setErrors(stepErrs);
    if (Object.keys(stepErrs).length) {
      setErrorMessage("Please fix the highlighted fields.");
      focusLater(Object.keys(stepErrs)[0]);
      return;
    }
    setErrorMessage("");
    setStep(step + 1);
  };

  const goBack = () => { setErrors({}); setErrorMessage(""); setStep(step - 1); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // Enter on an earlier step means "Next", not "Submit".
    if (step < STEPS.length - 1) return goNext();
    const errs = validate(formData);
    setErrors(errs);
    if (Object.keys(errs).length) {
      // Defensive: send the user back to whichever step holds the first problem.
      const first = Object.keys(errs)[0];
      setStep(Math.max(0, STEPS.findIndex((st) => st.fields.includes(first))));
      setErrorMessage("Please fix the highlighted fields.");
      focusLater(first);
      return;
    }
    setErrorMessage("");
    setStatus("submitting");
    try {
      const payload = { ...formData, instagram: "@" + formData.instagram.replace(/^@/, ""), submittedAt: new Date().toISOString() };
      // text/plain keeps this a "simple" request (no CORS preflight); Apps Script's reply is readable cross-origin.
      const res = await fetch(SCRIPT_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
      });
      const reply = await res.json().catch(() => null);
      if (reply?.ok) {
        setStatus("success");
      } else {
        setStatus("error");
        setErrorMessage(SERVER_ERRORS[reply?.code] || SERVER_ERRORS.default);
      }
    } catch (err) {
      setStatus("error");
      setErrorMessage("Couldn't reach our server. Check your connection and try again.");
    }
  };

  const reset = () => { setFormData(EMPTY_FORM); setErrors({}); setStatus("idle"); setErrorMessage(""); setStep(0); };
  const describedBy = (k) => (errors[k] ? `${k}-error` : undefined);

  if (status === "success") {
    return (
      <div className="flex w-full flex-col items-center justify-center animate-[pop_0.5s_ease-out] rounded-3xl bg-[#24262A] p-8 text-center shadow-2xl sm:p-12">
        <span className={`${GRADIENT} mx-auto grid h-16 w-16 place-items-center rounded-full text-white`}><CheckCircle2 size={32} /></span>
        <h3 className="mt-6 text-2xl font-extrabold tracking-tight text-zinc-50">Application received! 🎉</h3>
        <p className="mt-2 text-zinc-400">Our talent team reviews every profile within 3–5 business days.</p>
        <dl className="mx-auto mt-8 grid max-w-md gap-4 rounded-2xl bg-white/[0.04] p-6 text-left text-sm">
          <div><dt className="font-semibold text-zinc-500">Name</dt><dd className="font-bold text-zinc-50">{formData.fullName}</dd></div>
          <div><dt className="font-semibold text-zinc-500">Skills</dt><dd className="mt-1 flex flex-wrap gap-2">{formData.skills.map((s) => <span key={s} className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-[#34D399]">{s}</span>)}</dd></div>
          <div><dt className="font-semibold text-zinc-500">Instagram</dt><dd className="font-bold text-zinc-50">@{formData.instagram.replace(/^@/, "")}</dd></div>
          <div><dt className="font-semibold text-zinc-500">Work Shared</dt><dd className="font-bold text-zinc-50">{[formData.workLink1, formData.workLink2, formData.workLink3].filter(Boolean).length} link(s)</dd></div>
        </dl>
        <GradientButton onClick={reset} className="mt-8">Submit Another Application</GradientButton>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex w-full flex-col gap-6 rounded-3xl bg-[#24262A] p-6 shadow-2xl sm:p-8">
      <div>
        <div className="mb-3 flex items-baseline justify-between text-sm">
          <span className="font-bold text-zinc-50">{STEPS[step].title}</span>
          <span className="font-semibold text-zinc-500" aria-live="polite">Step {step + 1} of {STEPS.length}</span>
        </div>
        <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${STEPS.length}, 1fr)` }} aria-hidden="true">
          {STEPS.map((st, i) => <span key={st.title} className={`h-1.5 rounded-full transition-colors duration-300 ${i <= step ? "bg-gradient-to-r from-[#22C55E] to-[#14B8A6]" : "bg-white/10"}`} />)}
        </div>
      </div>
      {/* Honeypot: hidden from people and screen readers; bots that fill every field get silently dropped server-side. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" value={formData.website} onChange={set("website")} />
      </div>
      <div className="flex flex-col gap-8">
      {step === 0 && <div key="b0-s0" className="animate-[stepIn_0.35s_ease-out]">
      <FormGroup title="Personal Details">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Full Name" id="fullName" required error={errors.fullName}><input id="fullName" className={inputCls(errors.fullName)} value={formData.fullName} onChange={set("fullName")} placeholder="Alex Rivera" autoComplete="name" aria-invalid={!!errors.fullName} aria-describedby={describedBy("fullName")} /></Field>
          <Field label="Email" id="email" required error={errors.email}><input id="email" type="email" className={inputCls(errors.email)} value={formData.email} onChange={set("email")} placeholder="you@email.com" autoComplete="email" aria-invalid={!!errors.email} aria-describedby={describedBy("email")} /></Field>
          <Field label="Phone" id="phone" required error={errors.phone}><input id="phone" type="tel" className={inputCls(errors.phone)} value={formData.phone} onChange={set("phone")} placeholder="+91 98765 43210" autoComplete="tel" aria-invalid={!!errors.phone} aria-describedby={describedBy("phone")} /></Field>
          <Field label="Location (City, Country)" id="location" required error={errors.location}><input id="location" className={inputCls(errors.location)} value={formData.location} onChange={set("location")} placeholder="Mumbai, India" aria-invalid={!!errors.location} aria-describedby={describedBy("location")} /></Field>
        </div>
      </FormGroup>
      </div>}

      {step === 0 && <div key="b1-s1" className="space-y-8 animate-[stepIn_0.35s_ease-out]">
      <FormGroup title="Creator Identity & Skills">
        <div id="skills" tabIndex={-1} role="group" aria-label="Skills" aria-describedby={describedBy("skills")} className="flex flex-wrap gap-2 focus:outline-none">
          {SKILLS.map((s) => <Pill key={s} active={formData.skills.includes(s)} onClick={() => toggle("skills", s)}>{s}</Pill>)}
        </div>
        {errors.skills && <p id="skills-error" className="flex items-center gap-1 text-xs font-medium text-red-500"><AlertCircle size={12} />{errors.skills}</p>}
      </FormGroup>
      </div>}

      {step === 0 && <div key="b2-s2b" className="animate-[stepIn_0.35s_ease-out]">
      <FormGroup title="Experience & Niche">
        <Field label="Experience Level" id="experience">
          <select id="experience" className={inputCls(false)} value={formData.experience} onChange={set("experience")}>
            <option value="">Select your experience</option>
            {EXPERIENCE.map((x) => <option key={x}>{x}</option>)}
          </select>
        </Field>
        <div role="group" aria-label="Niches" className="flex flex-wrap gap-2">
          {NICHES.map((n) => <Pill key={n} active={formData.niches.includes(n)} onClick={() => toggle("niches", n)}>{n}</Pill>)}
        </div>
      </FormGroup>
      </div>}

      {step === 1 && <div key="b3-s3" className="animate-[stepIn_0.35s_ease-out]">
      <FormGroup title="Primary Platforms & Handles">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Instagram Handle" id="instagram" required error={errors.instagram}>
            <div className="relative"><span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500">@</span>
              <input id="instagram" className={`${inputCls(errors.instagram)} pl-8`} value={formData.instagram} onChange={set("instagram")} placeholder="username" aria-invalid={!!errors.instagram} aria-describedby={describedBy("instagram")} /></div>
          </Field>
          <Field label="YouTube / X / LinkedIn URL" id="otherSocial" error={errors.otherSocial}><input id="otherSocial" type="url" className={inputCls(errors.otherSocial)} value={formData.otherSocial} onChange={set("otherSocial")} placeholder="https://youtube.com/@you" aria-invalid={!!errors.otherSocial} aria-describedby={describedBy("otherSocial")} /></Field>
          <div className="sm:col-span-2">
            <Field label="Portfolio / Google Drive / Behance URL" id="portfolio" required error={errors.portfolio}><input id="portfolio" type="url" className={inputCls(errors.portfolio)} value={formData.portfolio} onChange={set("portfolio")} placeholder="https://behance.net/you" aria-invalid={!!errors.portfolio} aria-describedby={describedBy("portfolio")} /></Field>
          </div>
        </div>
      </FormGroup>
      </div>}

      {step === 1 && <div key="b4-s4" className="space-y-8 animate-[stepIn_0.35s_ease-out]">
      <FormGroup title="Show Us Your Work">
        <p className="-mt-2 text-sm text-zinc-400">Drop links to your best pieces: Reels, YouTube videos, Drive folders. Make sure they're public.</p>
        <div className="grid gap-5 sm:grid-cols-2">
          {[1, 2, 3].map((n) => {
            const k = `workLink${n}`;
            return (
              <div key={k} className={n === 1 ? "sm:col-span-2" : ""}><Field label={`Work Link ${n}${n === 1 ? "" : " (optional)"}`} id={k} required={n === 1} error={errors[k]}>
                <input id={k} type="url" inputMode="url" className={inputCls(errors[k])} value={formData[k]} onChange={set(k)} placeholder="https://instagram.com/reel/..." aria-invalid={!!errors[k]} aria-describedby={describedBy(k)} />
              </Field></div>
            );
          })}
        </div>
      </FormGroup>
      </div>}

      {step === 1 && <div key="b5-s5" className="animate-[stepIn_0.35s_ease-out]">
      <FormGroup title="Pitch / Bio">
        <Field label="Tell us about your best-performing piece of content or editing style" id="bio">
          <textarea id="bio" rows={4} maxLength={600} className={`${inputCls(false)} resize-none`} value={formData.bio} onChange={set("bio")} placeholder="My Reel hit 1.2M views with a 3-second pattern-interrupt hook..." />
          <p className="mt-1 text-right text-xs text-zinc-500">{formData.bio.length}/600</p>
        </Field>
      </FormGroup>
      </div>}

      </div>

      {errorMessage && <p role="alert" className="flex items-center gap-2 rounded-xl bg-red-500/10 px-4 py-3 text-sm font-medium text-red-400"><AlertCircle size={16} />{errorMessage}</p>}

      <div className="flex gap-3 border-t border-white/[0.06] pt-6">
        {step > 0 && (
          <button type="button" onClick={goBack} disabled={status === "submitting"} className="rounded-full border border-white/10 px-6 py-4 font-semibold text-zinc-200 transition hover:border-white/25 disabled:opacity-50">Back</button>
        )}
        <GradientButton type="submit" disabled={status === "submitting"} className="flex-1 py-4 text-base">
          {status === "submitting" ? <><Loader2 size={18} className="animate-spin" /> Submitting Application...</>
            : step < STEPS.length - 1 ? <>Next: {STEPS[step + 1].title} <ArrowRight size={18} /></>
            : <>Submit Application <ArrowRight size={18} /></>}
        </GradientButton>
      </div>
    </form>
  );
}

function Footer() {
  return (
    <footer className="border-t border-white/[0.06] bg-[#24262A] px-4 py-12 sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 md:flex-row">
        <div className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-zinc-50">
          <span className={`${GRADIENT} grid h-8 w-8 place-items-center rounded-lg text-white`}><Sparkles size={16} /></span> Creator Content
        </div>
        <nav className="flex gap-6 text-sm font-medium text-zinc-400" aria-label="Footer">
          {[["Perks", "perks"], ["Roles", "roles"], ["Apply", "apply"]].map(([l, id]) => <button key={id} onClick={() => scrollTo(id)} className="px-1 py-2.5 hover:text-zinc-50">{l}</button>)}
        </nav>
        <div className="flex gap-3">
          {[[Instagram, "Instagram"], [Youtube, "YouTube"], [Linkedin, "LinkedIn"], [Twitter, "X"]].map(([Icon, label]) => (
            <a key={label} href="#top" aria-label={label} className="grid h-10 w-10 place-items-center rounded-full border border-white/10 text-zinc-400 transition hover:border-emerald-500/40 hover:text-[#34D399]"><Icon size={18} /></a>
          ))}
        </div>
      </div>
      <p className="mt-8 text-center text-xs text-zinc-500">© {new Date().getFullYear()} Creator Content. All rights reserved.</p>
    </footer>
  );
}

export default function App() {
  const [preselect, setPreselect] = useState(null);
  const pickRole = (skill) => { setPreselect({ skill, t: Date.now() }); scrollTo("apply"); };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#1B1C1F] font-sans text-zinc-50 antialiased [color-scheme:dark]">
      <style>{`
        @keyframes float { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-12px) } }
        @keyframes zap { 0%,100% { opacity: 1 } 20% { opacity: .25; text-shadow: 0 0 18px #CCFF00 } 40% { opacity: 1; text-shadow: 0 0 28px #CCFF00, 0 0 4px #22C55E } 60% { opacity: .4 } 80% { opacity: 1; text-shadow: 0 0 22px #CCFF00 } }
        @keyframes drop { to { opacity: 0; transform: translateY(0.6em) rotate(14deg); filter: blur(3px) } }
        @keyframes rise { from { opacity: 0; transform: translateY(0.7em) scale(.8); filter: blur(4px) } to { opacity: 1; transform: none; filter: none } }
        @keyframes sweep { from { transform: scaleX(0) } to { transform: scaleX(1) } }
        @keyframes sway { 0%,100% { transform: rotateX(6deg) rotateY(-16deg) } 50% { transform: rotateX(-4deg) rotateY(14deg) } }
        @keyframes progress { from { width: 0 } to { width: 100% } }
        @keyframes marquee { to { transform: translateX(-50%) } }
        @keyframes stepIn { from { opacity: 0; transform: translateX(16px) } to { opacity: 1; transform: none } }
        @keyframes pop { 0% { opacity: 0; transform: scale(.95) } 100% { opacity: 1; transform: scale(1) } }
        @media (prefers-reduced-motion: reduce) { * { animation: none !important; scroll-behavior: auto !important } }
      `}</style>
      {/* Polished green backdrop: fixed glow mesh + diagonal sheen + faint grid, so it stays put while content scrolls */}
      <div aria-hidden className="pointer-events-none fixed inset-0">
        <div className="absolute inset-0" style={{ background: "radial-gradient(60rem 40rem at 10% -10%, rgba(34,197,94,0.22), transparent 60%), radial-gradient(50rem 36rem at 95% 15%, rgba(20,184,166,0.16), transparent 60%), radial-gradient(70rem 40rem at 50% 115%, rgba(204,255,0,0.08), transparent 60%), linear-gradient(160deg, #1F2124 0%, #1B1C1F 45%, #17181A 100%)" }} />
        <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)", backgroundSize: "56px 56px", maskImage: "radial-gradient(ellipse at 50% 0%, black 30%, transparent 75%)", WebkitMaskImage: "radial-gradient(ellipse at 50% 0%, black 30%, transparent 75%)" }} />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#34D399]/60 to-transparent" />
      </div>
      <div className="relative">
        <Navbar />
        <main>
          <HeroSection preselect={preselect} />
          <Reveal><RolesGrid onPick={pickRole} /></Reveal>
          <Reveal><PerksBento /></Reveal>
        </main>
        <Footer />
      </div>
    </div>
  );
}

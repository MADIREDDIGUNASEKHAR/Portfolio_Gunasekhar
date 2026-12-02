"use client";

import { ArrowUpRight, Download, Mail, Phone } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import { SystemDiagram } from "@/components/about/SystemDiagram";
import { GithubIcon } from "@/components/ui/BrandIcons";
import { ButtonLink } from "@/components/ui/Button";
import { mailto, siteConfig } from "@/config/site";
import { philosophy, stats } from "@/data/about";
import { experience } from "@/data/experience";
import { skillCategories } from "@/data/skills";
import { type Stop, stops } from "../stops";
import { BOARD_PX } from "./ProjectBoard";

/*
 * Billboard versions of the classic sections, sized for the 1280 × 720 board face and styled with the
 * same panel / chip / serif-accent classes. Like ProjectBoard, these render in drei <Html>'s own React
 * root (no Next router), so they only use plain links.
 */

const noop = () => {};

function Shell({ index, eyebrow, children }: { index: number; eyebrow: string; children: ReactNode }) {
  return (
    <article
      className="panel relative flex flex-col overflow-hidden rounded-[34px] !bg-bg-elev p-10"
      style={{ width: BOARD_PX.w, height: BOARD_PX.h }}
    >
      <div aria-hidden className="bg-grid pointer-events-none absolute inset-0 opacity-50" />
      <div className="relative flex items-center justify-between gap-4">
        <span className="font-mono text-[13px] text-accent">
          {String(index + 1).padStart(2, "0")}
          <span className="text-subtle"> / {stops.length}</span>
        </span>
        <span className="chip">{eyebrow}</span>
      </div>
      <div className="relative mt-6 flex min-h-0 flex-1 flex-col">{children}</div>
    </article>
  );
}

function Title({ title, accent, className }: { title: string; accent: string; className?: string }) {
  return (
    <h3 className={`text-[44px] leading-[1.04] font-medium tracking-[-0.03em] text-balance ${className ?? ""}`}>
      {title} <span className="serif-accent text-accent">{accent}</span>
    </h3>
  );
}

function StartBoard() {
  return (
    <div className="grid h-full grid-cols-12 gap-10">
      <div className="col-span-7 flex flex-col">
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-line-strong px-3 py-1.5 text-[13px] text-muted">
          <span className="size-2 rounded-full bg-accent" /> Available for engineering opportunities
        </span>
        <h3 className="mt-7 text-[76px] leading-[0.98] font-medium tracking-[-0.04em]">
          Building Systems.
          <br />
          Engineering <span className="serif-accent text-accent">Possibilities.</span>
        </h3>
        <p className="mt-6 max-w-xl text-[18px] leading-relaxed text-muted">
          I&apos;m <span className="text-fg">Guna</span> — a Full-Stack Engineer building scalable backend systems, intelligent
          applications and real-world software products.
        </p>
        <dl className="mt-auto grid grid-cols-4 gap-6 border-t border-line pt-6">
          {[
            ["Role", siteConfig.title],
            ["Experience", siteConfig.experience],
            ["Based in", siteConfig.location],
            ["Currently", `${siteConfig.currentRole.title} @ ${siteConfig.currentRole.company}`],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="eyebrow !text-[10.5px]">{k}</dt>
              <dd className="mt-1.5 text-[14px] leading-snug">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="col-span-5 flex flex-col gap-4">
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-[26px] border border-line">
          <Image src={siteConfig.photo.src} alt={siteConfig.photo.alt} fill sizes="460px" className="object-cover" />
        </div>
        <div className="flex gap-2.5">
          <ButtonLink href={siteConfig.resume.href} download={siteConfig.resume.fileName} size="md" icon={<Download size={15} />}>
            Resume
          </ButtonLink>
          <ButtonLink href={mailto()} variant="secondary" size="md" icon={<ArrowUpRight size={15} />}>
            Let&apos;s talk
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}

function AboutBoard() {
  return (
    <div className="grid h-full grid-cols-12 gap-8">
      <div className="col-span-5 flex flex-col">
        <Title title="I turn complex engineering problems into" accent="production-ready software." className="!text-[38px]" />
        <p className="mt-5 text-[14.5px] leading-relaxed text-muted">
          For about three years I&apos;ve built production software where correctness matters —{" "}
          <span className="text-fg">payments, refunds, insurance, KYC and billing</span> — across Node.js microservices, React
          dashboards and AWS.
        </p>
        <p className="mt-3 text-[14.5px] leading-relaxed text-muted">
          I like owning a feature end to end: the API contract, the data model, the failure modes, and the admin UI the
          operations team will live in.
        </p>
        <dl className="mt-auto grid grid-cols-2 gap-3">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl border border-line bg-bg/40 p-3.5">
              <dt className="text-[28px] leading-none font-medium tracking-[-0.03em] text-accent">
                {s.value}
                <span className="ml-1 text-[14px] text-muted">{s.suffix}</span>
              </dt>
              <dd className="mt-1.5 text-[12.5px] leading-snug text-muted">{s.label}</dd>
            </div>
          ))}
        </dl>
      </div>
      <figure className="col-span-7 flex flex-col overflow-hidden rounded-[26px] border border-line bg-bg-sunk/70 p-5">
        <div className="flex items-center justify-between pb-3">
          <span className="eyebrow !text-[10.5px]">system.map — the shape of my day-to-day</span>
          <span className="flex items-center gap-1.5 font-mono text-[10.5px] text-subtle">
            <span className="size-1.5 rounded-full bg-accent" /> live traffic
          </span>
        </div>
        <div className="flex min-h-0 flex-1 items-center">
          <div className="w-full">
            <SystemDiagram active={null} onHoverNode={noop} />
          </div>
        </div>
      </figure>
    </div>
  );
}

function RoleBoard({ id }: { id: string }) {
  const e = experience.find((x) => x.id === id);
  if (!e) return null;
  // Long roles (Hala) split into two columns; shorter ones read better as one column with larger text.
  const roomy = e.breakdown.reduce((n, g) => n + g.items.length, 0) <= 6;
  return (
    <div className="grid h-full grid-cols-12 gap-8">
      <div className="col-span-4 flex flex-col">
        <div className="flex flex-wrap items-center gap-2.5">
          <h3 className="text-[40px] leading-[1.05] font-medium tracking-[-0.03em]">{e.company}</h3>
          {e.current && (
            <span className="rounded-full bg-accent px-2.5 py-1 font-mono text-[10px] font-medium tracking-wider text-accent-fg uppercase">
              Current role
            </span>
          )}
        </div>
        <p className="mt-2 text-[17px] text-fg/90">{e.role}</p>
        <p className="font-mono text-[12.5px] text-muted">{e.period}</p>
        <p className="serif-accent mt-4 text-[22px] leading-snug text-accent">{e.context}</p>
        <dl className="mt-6 space-y-4">
          {e.metrics.map((m) => (
            <div key={m.label} className="flex items-baseline gap-3">
              <dd className="w-[86px] shrink-0 text-[32px] leading-none font-medium tracking-[-0.03em] text-accent">{m.value}</dd>
              <dt className="text-[13px] leading-snug text-muted">{m.label}</dt>
            </div>
          ))}
        </dl>
        <div className="mt-auto flex flex-wrap gap-1.5 pt-5">
          {e.stack.map((t) => (
            <span key={t} className="chip !text-[10px]">
              {t}
            </span>
          ))}
        </div>
      </div>
      <div
        className={`col-span-8 min-h-0 gap-5 rounded-[26px] border border-line bg-bg-sunk/70 ${roomy ? "p-8" : "columns-2 p-6"}`}
      >
        {e.breakdown.map((g) => (
          <section key={g.title} className={roomy ? "mb-7" : "mb-5 break-inside-avoid"}>
            <h4 className="eyebrow !text-[10.5px] text-accent">{g.title}</h4>
            <ul className={roomy ? "mt-3 space-y-3" : "mt-2.5 space-y-2"}>
              {g.items.map((it) => (
                <li key={it} className={`flex gap-2.5 leading-relaxed text-fg/85 ${roomy ? "text-[15.5px]" : "text-[12.5px]"}`}>
                  <span aria-hidden className="mt-[8px] h-px w-2.5 shrink-0 bg-accent" />
                  {it}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

function SkillsBoard() {
  return (
    <>
      <Title title="A connected" accent="toolkit." />
      <div className="mt-6 grid min-h-0 flex-1 grid-cols-3 grid-rows-2 gap-4">
        {skillCategories.map((c) => (
          <section key={c.id} className="flex flex-col rounded-[22px] border border-line bg-bg/40 p-5">
            <h4 className="text-[18px] font-medium tracking-tight">{c.label}</h4>
            <p className="mt-0.5 text-[12.5px] leading-snug text-muted">{c.blurb}</p>
            <ul className="mt-3 space-y-1.5">
              {c.skills.slice(0, 3).map((s) => (
                <li key={s.name} className="text-[12px] leading-snug">
                  <span className="text-fg">{s.name}</span>
                  <span className="line-clamp-1 text-subtle">{s.context}</span>
                </li>
              ))}
            </ul>
            <div className="mt-auto flex flex-wrap gap-1.5 pt-3">
              {c.skills.slice(3).map((s) => (
                <span key={s.name} className="chip !text-[10px]">
                  {s.name}
                </span>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}

function PrinciplesBoard() {
  return (
    <>
      <Title title="I care about what happens" accent="after the code works." />
      <ol className="mt-6 grid min-h-0 flex-1 grid-cols-3 grid-rows-2 gap-4">
        {philosophy.map((p) => (
          <li key={p.index} className="flex flex-col rounded-[22px] border border-line bg-bg/40 p-5">
            <span className="font-mono text-[13px] text-accent">{p.index}</span>
            <h4 className="mt-2 text-[19px] font-medium tracking-tight">{p.title}</h4>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{p.body}</p>
            <p className="mt-auto border-t border-line pt-3 text-[12px] leading-snug text-subtle">{p.example}</p>
          </li>
        ))}
      </ol>
    </>
  );
}

function ContactBoard() {
  const tiles: { label: string; value: string; href: string; icon: ReactNode; external?: boolean }[] = [
    { label: "Email", value: siteConfig.email, href: mailto(), icon: <Mail size={18} /> },
    { label: "Phone", value: siteConfig.phone, href: siteConfig.phoneHref, icon: <Phone size={18} /> },
    { label: "GitHub", value: `@${siteConfig.github.handle}`, href: siteConfig.github.url, icon: <GithubIcon size={18} />, external: true },
    { label: "LinkedIn", value: siteConfig.linkedin.handle, href: siteConfig.linkedin.url, icon: <ArrowUpRight size={18} />, external: true },
  ];
  return (
    <div className="flex h-full flex-col">
      <h3 className="display mt-2 text-[98px] leading-[1]">
        Have a challenging problem? <span className="text-muted">Let&apos;s build something</span>{" "}
        <span className="serif-accent text-accent">remarkable.</span>
      </h3>
      <div className="mt-auto grid grid-cols-4 gap-3">
        {tiles.map((t) => (
          <a
            key={t.label}
            href={t.href}
            {...(t.external ? { target: "_blank", rel: "noreferrer" } : {})}
            className="flex flex-col gap-3 rounded-[20px] border border-line bg-bg/40 p-4 transition-colors hover:border-accent"
          >
            <span className="flex items-center justify-between text-accent">
              {t.icon}
              <span className="eyebrow !text-[10px]">{t.label}</span>
            </span>
            <span className="truncate text-[14.5px]">{t.value}</span>
          </a>
        ))}
      </div>
      <div className="mt-4 flex items-center gap-3">
        <ButtonLink href={siteConfig.resume.href} download={siteConfig.resume.fileName} size="md" icon={<Download size={15} />}>
          Download resume
        </ButtonLink>
        <span className="text-[13px] text-muted">
          {siteConfig.available ? "Open to new opportunities · " : ""}
          Based in {siteConfig.location}
        </span>
      </div>
    </div>
  );
}

const BOARDS: Partial<Record<Stop["kind"], { eyebrow: string; Body: () => ReactNode }>> = {
  hq: { eyebrow: "Start", Body: StartBoard },
  about: { eyebrow: "About", Body: AboutBoard },
  skills: { eyebrow: "Skills", Body: SkillsBoard },
  principles: { eyebrow: "Engineering philosophy", Body: PrinciplesBoard },
  contact: { eyebrow: "Contact", Body: ContactBoard },
};

/** The live billboard for a non-project stop, or null if the stop has none. */
export function SectionBoard({ stop, index }: { stop: Stop; index: number }) {
  if (stop.experience) {
    return (
      <Shell index={index} eyebrow="Experience">
        <RoleBoard id={stop.experience} />
      </Shell>
    );
  }
  const board = BOARDS[stop.kind];
  if (!board) return null;
  return (
    <Shell index={index} eyebrow={board.eyebrow}>
      <board.Body />
    </Shell>
  );
}

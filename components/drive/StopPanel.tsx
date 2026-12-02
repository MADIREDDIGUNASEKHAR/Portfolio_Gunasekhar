import { ArrowUpRight, Download } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { GithubIcon } from "@/components/ui/BrandIcons";
import { mailto, siteConfig } from "@/config/site";
import { interests, philosophy, stats } from "@/data/about";
import { experience } from "@/data/experience";
import { getProject } from "@/data/projects";
import { skillCategories } from "@/data/skills";
import type { Stop } from "./stops";

const chip = "rounded-full border border-line-strong px-2.5 py-1 text-[12px] text-muted";
const linkBtn =
  "inline-flex h-10 items-center gap-2 rounded-full border border-line-strong px-4 text-[13px] transition-colors hover:bg-accent-soft";

function Heading({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <>
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-3 text-[26px] leading-tight font-medium tracking-tight">{title}</h2>
      {children && <p className="mt-3 text-[14px] leading-relaxed text-muted">{children}</p>}
    </>
  );
}

export function StopPanel({ stop }: { stop: Stop }) {
  const role = stop.experience ? experience.find((e) => e.id === stop.experience) : undefined;
  if (role) {
    return (
      <>
        <Heading eyebrow={`Experience · ${role.period}`} title={`${role.role} · ${role.company}`}>
          {role.context}
        </Heading>
        <div className="mt-5 space-y-4">
          {role.breakdown.map((g) => (
            <div key={g.title}>
              <p className="text-[13px] font-medium">{g.title}</p>
              <ul className="mt-1.5 list-disc space-y-1.5 pl-4 text-[13px] text-muted marker:text-accent">
                {g.items.map((it) => (
                  <li key={it}>{it}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {role.stack.map((t) => (
            <span key={t} className={chip}>
              {t}
            </span>
          ))}
        </div>
      </>
    );
  }
  switch (stop.kind) {
    case "hq":
      return (
        <>
          <Heading eyebrow="Systems City · Drive mode" title={siteConfig.name}>
            {siteConfig.title} — currently {siteConfig.currentRole.title} at {siteConfig.currentRole.company}.
          </Heading>
          <p className="mt-5 text-[13px] text-muted">
            Scroll to drive through the city, press <span className="text-fg">Autopilot</span> for a guided tour, or use{" "}
            <span className="text-fg">← →</span> to jump between stops.
          </p>
        </>
      );

    case "about":
      return (
        <>
          <Heading eyebrow="About" title="What I build">
            {siteConfig.description}
          </Heading>
          <dl className="mt-5 grid grid-cols-2 gap-3">
            {stats.map((s) => (
              <div key={s.label} className="rounded-2xl border border-line p-3">
                <dt className="text-[22px] font-medium">
                  {s.value}
                  <span className="text-[13px] text-muted"> {s.suffix}</span>
                </dt>
                <dd className="text-[12px] text-muted">{s.label}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {interests.map((i) => (
              <span key={i.id} className={chip}>
                {i.label}
              </span>
            ))}
          </div>
        </>
      );

    case "skills":
      return (
        <>
          <Heading eyebrow="Skills" title="The toolbox" />
          <div className="mt-5 space-y-4">
            {skillCategories.map((c) => (
              <div key={c.id}>
                <p className="text-[13px] font-medium">{c.label}</p>
                <p className="mt-1 text-[13px] text-muted">{c.skills.map((s) => s.name).join(" · ")}</p>
              </div>
            ))}
          </div>
        </>
      );

    case "principles":
      return (
        <>
          <Heading eyebrow="Principles" title="How I work" />
          <ol className="mt-5 space-y-3">
            {philosophy.map((p) => (
              <li key={p.index} className="flex gap-3">
                <span className="font-mono text-[11px] text-accent">{p.index}</span>
                <div>
                  <p className="text-[14px] font-medium">{p.title}</p>
                  <p className="text-[13px] text-muted">{p.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </>
      );

    case "contact":
      return (
        <>
          <Heading eyebrow="Contact" title="Let's build something together">
            {siteConfig.available ? "Open to new opportunities. " : ""}Based in {siteConfig.location}.
          </Heading>
          <div className="mt-5 flex flex-col gap-2 text-[14px]">
            <a href={mailto()} className="text-fg underline-offset-4 hover:underline">
              {siteConfig.email}
            </a>
            <a href={siteConfig.phoneHref} className="text-muted underline-offset-4 hover:underline">
              {siteConfig.phone}
            </a>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <a href={siteConfig.github.url} target="_blank" rel="noreferrer" className={linkBtn}>
              <GithubIcon size={15} /> GitHub
            </a>
            <a href={siteConfig.linkedin.url} target="_blank" rel="noreferrer" className={linkBtn}>
              LinkedIn <ArrowUpRight size={14} />
            </a>
            <a
              href={siteConfig.resume.href}
              download={siteConfig.resume.fileName}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-accent px-4 text-[13px] font-medium text-accent-fg hover:bg-accent-strong"
            >
              Resume <Download size={14} />
            </a>
          </div>
        </>
      );

    default: {
      const project = getProject(stop.project ?? "");
      if (!project) return null;
      return (
        <>
          <Heading eyebrow={`Project ${project.index} · ${project.category}`} title={project.title}>
            {project.tagline}
          </Heading>
          <ul className="mt-4 list-disc space-y-2 pl-4 text-[13px] text-muted marker:text-accent">
            {project.highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {project.stack.map((s) => (
              <span key={s} className={chip}>
                {s}
              </span>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link
              href={`/work/${project.slug}`}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-accent px-4 text-[13px] font-medium text-accent-fg hover:bg-accent-strong"
            >
              Case study <ArrowUpRight size={14} />
            </Link>
            {project.repo && (
              <a href={project.repo} target="_blank" rel="noreferrer" className={linkBtn}>
                <GithubIcon size={15} /> Code
              </a>
            )}
          </div>
        </>
      );
    }
  }
}

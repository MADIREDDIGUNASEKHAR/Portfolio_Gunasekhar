"use client";

import { ArrowUpRight } from "lucide-react";
import { ProjectVisual } from "@/components/projects/ProjectVisual";
import { GithubIcon } from "@/components/ui/BrandIcons";
import { Button, ButtonLink } from "@/components/ui/Button";
import { type Project, projects } from "@/data/projects";

/** Billboard size in CSS pixels (16:9, matching the 9 × 5.06 board face). */
export const BOARD_PX = { w: 1280, h: 720 };

/**
 * The classic Projects-section card, shown on a billboard. It mirrors ProjectPanel in
 * components/projects/Projects.tsx, but drei's <Html> renders it in its own React root without the
 * Next router, so the internal link is a button that navigates through `onOpen` instead of <Link>.
 */
export function ProjectBoard({ project, onOpen }: { project: Project; onOpen: (href: string) => void }) {
  const href = `/work/${project.slug}`;
  return (
    <article
      className="panel relative grid !bg-bg-elev grid-cols-12 overflow-hidden rounded-[34px]"
      style={{ width: BOARD_PX.w, height: BOARD_PX.h }}
    >
      <div aria-hidden className="bg-grid pointer-events-none absolute inset-0 opacity-50" />

      <div className="relative col-span-5 flex min-w-0 flex-col p-10">
        <div className="flex items-center justify-between gap-4">
          <span className="font-mono text-[13px] text-accent">
            {project.index}
            <span className="text-subtle"> / 0{projects.length}</span>
          </span>
          <span className="chip">{project.category}</span>
        </div>

        <h3 className="mt-6 text-[40px] leading-[1.05] font-medium tracking-[-0.03em] text-balance">{project.title}</h3>
        <p className="serif-accent mt-2 text-[22px] text-accent">{project.tagline}</p>
        <p className="mt-4 text-[14.5px] leading-relaxed text-muted text-pretty">{project.problem}</p>

        <ul className="mt-5 space-y-2.5">
          {project.highlights.map((h) => (
            <li key={h} className="flex gap-3 text-[13.5px] leading-relaxed text-fg/85">
              <span aria-hidden className="mt-[9px] h-px w-3 shrink-0 bg-accent" />
              {h}
            </li>
          ))}
        </ul>

        <div className="mt-5 flex flex-wrap gap-1.5">
          {project.stack.map((s) => (
            <span key={s} className="chip !text-[10.5px]">
              {s}
            </span>
          ))}
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-2.5 pt-7">
          <Button size="md" icon={<ArrowUpRight size={15} />} onClick={() => onOpen(href)}>
            Case study
          </Button>
          {project.repo ? (
            <ButtonLink href={project.repo} target="_blank" rel="noreferrer" variant="secondary" size="md" icon={<GithubIcon size={15} />}>
              Source
            </ButtonLink>
          ) : (
            <span className="text-[12.5px] text-subtle">{project.repoNote}</span>
          )}
        </div>
      </div>

      <div className="relative col-span-7 min-w-0 p-4 pl-0">
        <div className="flex h-full flex-col overflow-hidden rounded-[26px] border border-line bg-bg-sunk/70 p-5">
          <ProjectVisual kind={project.visual} fill />
        </div>
      </div>
    </article>
  );
}

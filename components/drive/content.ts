import { mailto, siteConfig } from "@/config/site";
import { interests, philosophy } from "@/data/about";
import { experience } from "@/data/experience";
import { getProject } from "@/data/projects";
import { skillCategories } from "@/data/skills";
import type { Stop } from "./stops";

export interface StopSummary {
  eyebrow: string;
  title: string;
  text: string;
  /** Short tags shown on the billboard. */
  chips: string[];
  action?: { label: string; href: string; download?: string; external?: boolean };
}

/** The headline content for a stop — drawn on its billboard and shown in the compact card. */
export function summarize(stop: Stop): StopSummary {
  const role = stop.experience ? experience.find((e) => e.id === stop.experience) : undefined;
  if (role) {
    return {
      eyebrow: `Experience · ${role.period}`,
      title: role.company,
      text: `${role.role} — ${role.context}`,
      chips: role.stack.slice(0, 6),
    };
  }
  switch (stop.kind) {
    case "hq":
      return {
        eyebrow: "Start",
        title: siteConfig.name,
        text: `${siteConfig.title} · ${siteConfig.currentRole.title} at ${siteConfig.currentRole.company}`,
        chips: [...siteConfig.roles],
        action: { label: "Resume", href: siteConfig.resume.href, download: siteConfig.resume.fileName },
      };
    case "about":
      return {
        eyebrow: "About",
        title: "What I build",
        text: siteConfig.description,
        chips: interests.slice(0, 5).map((i) => i.label),
      };
    case "skills":
      return {
        eyebrow: "Skills",
        title: "The toolbox",
        text: skillCategories.map((c) => c.label).join(" · "),
        chips: skillCategories.flatMap((c) => c.skills.slice(0, 2).map((s) => s.name)).slice(0, 8),
      };
    case "principles":
      return {
        eyebrow: "Principles",
        title: "How I work",
        text: philosophy.map((p) => p.title).join(" → "),
        chips: philosophy.map((p) => p.title),
      };
    case "contact":
      return {
        eyebrow: "Contact",
        title: "Let's build something together",
        text: `${siteConfig.email} · ${siteConfig.phone}`,
        chips: ["Email", "GitHub", "LinkedIn", "Resume"],
        action: { label: "Email me", href: mailto() },
      };
    default: {
      const project = getProject(stop.project ?? "");
      return {
        eyebrow: project ? `Project ${project.index} · ${project.category}` : stop.label,
        title: project?.title ?? stop.label,
        text: project?.tagline ?? "",
        chips: project?.stack.slice(0, 6) ?? [],
        action: project && { label: "Case study", href: `/work/${project.slug}` },
      };
    }
  }
}

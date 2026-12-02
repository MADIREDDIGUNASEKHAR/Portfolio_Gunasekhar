"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import { DriveLoader } from "@/components/drive/DriveLoader";
import { useSiteVersion } from "@/lib/version";

const Drive = dynamic(() => import("@/components/drive/Drive"), { ssr: false, loading: () => <DriveLoader /> });

/** Server-rendered classic page; unmounted on the client while the drive version is active. */
export function ClassicGate({ children }: { children: ReactNode }) {
  return useSiteVersion() === "drive" ? null : <div data-classic>{children}</div>;
}

/** Drive version, loaded only when chosen. Before hydration, CSS shows the loader instead of the classic page. */
export function DriveGate() {
  return useSiteVersion() === "drive" ? <Drive /> : <DriveLoader />;
}

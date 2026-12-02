"use client";

import { Car, LayoutGrid } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { getLenis } from "@/lib/scroll";
import { setSiteVersion, useSiteVersion } from "@/lib/version";

/** Switches the home page between the classic layout and the Systems City drive. */
export function VersionToggle() {
  const version = useSiteVersion();
  const pathname = usePathname();
  const router = useRouter();
  const next = version === "drive" ? "classic" : "drive";

  return (
    <button
      type="button"
      onClick={() => {
        setSiteVersion(next);
        if (pathname !== "/") return router.push("/");
        const lenis = getLenis();
        if (lenis) lenis.scrollTo(0, { immediate: true });
        else window.scrollTo(0, 0);
      }}
      aria-label={next === "drive" ? "Switch to the 3D drive version" : "Switch to the classic version"}
      title={next === "drive" ? "Drive mode" : "Classic mode"}
      className="flex h-10 items-center gap-2 rounded-full px-3 text-[13.5px] text-fg transition-colors hover:bg-accent-soft"
    >
      {next === "drive" ? <Car size={17} strokeWidth={1.75} /> : <LayoutGrid size={17} strokeWidth={1.75} />}
      <span className="hidden sm:inline">{next === "drive" ? "Drive" : "Classic"}</span>
    </button>
  );
}

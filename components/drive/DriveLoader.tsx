/** Full-screen loader for the drive version. Hidden by CSS unless the drive version is active. */
export function DriveLoader() {
  return (
    <div data-drive-loader className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-bg">
      <div className="h-1 w-40 overflow-hidden rounded-full bg-line">
        <div className="h-full w-1/3 animate-pulse rounded-full bg-accent" />
      </div>
      <p className="font-mono text-xs tracking-wider text-muted uppercase">Building the city…</p>
    </div>
  );
}

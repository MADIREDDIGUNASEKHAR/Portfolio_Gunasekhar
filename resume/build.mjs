// Prints resume/resume.html to public/resume/Guna_Sekhar_Madireddi_Resume.pdf with headless Chrome.
// Usage: npm run resume   (set CHROME_PATH if Chrome isn't in a standard location)
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const input = pathToFileURL(join(here, "resume.html")).href;
const output = resolve(here, "../public/resume/Guna_Sekhar_Madireddi_Resume.pdf");

const candidates = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);
const chrome = candidates.find((p) => existsSync(p));
if (!chrome) throw new Error("Chrome not found — set CHROME_PATH to your Chrome or Edge executable.");

execFileSync(
  chrome,
  [
    "--headless=new",
    "--disable-gpu",
    "--no-pdf-header-footer", // no date / title / URL / page numbers
    "--virtual-time-budget=10000", // let the web fonts load before printing
    `--print-to-pdf=${output}`,
    input,
  ],
  { stdio: "inherit" },
);
console.log(`Wrote ${output}`);

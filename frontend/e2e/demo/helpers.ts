import { Page } from '@playwright/test';
import fs from 'fs';

export const BASE = process.env.DEMO_BASE_URL || 'http://localhost:3000';
export const PW = process.env.DEMO_PASSWORD || 'DoraDemo123!';
export const TIMELINE_FILE = process.env.DEMO_TIMELINE || '/tmp/retrieva-demo-timeline.json';

export type Persona = { email: string; name: string; role: string; accent: string };

// ── Voiceover timeline: every caption logs {t(ms since start), vo(speech text)}.
// build-voiceover.py turns each line into macOS `say` audio placed at its timestamp, muxed onto the video.
let START = 0;
let CAP_IDX = 0;
let DURATIONS: number[] = []; // per-line spoken length (ms), from build-voiceover.py --emit-durations
const TIMELINE: { t: number; vo: string }[] = [];
export function startTimeline() {
  START = Date.now();
  CAP_IDX = 0;
  TIMELINE.length = 0;
  try {
    const f = process.env.DEMO_DURATIONS;
    if (f && fs.existsSync(f)) DURATIONS = JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch {
    DURATIONS = [];
  }
}
export function dumpTimeline() {
  fs.writeFileSync(TIMELINE_FILE, JSON.stringify(TIMELINE, null, 2));
}
/** Caption text → natural speech (strip HTML/symbols/jargon the TTS would mangle). */
function speechify(s: string): string {
  return s
    .replace(/<[^>]+>/g, '')
    .replace(/·/g, '. ')
    .replace(/→/g, ' then ')
    .replace(/≠/g, ' is not ')
    .replace(/≤/g, ' at most ')
    .replace(/%/g, ' percent')
    .replace(/&/g, ' and ')
    .replace(/\bArt\.\s?/g, 'Article ')
    .replace(/RT\.0?1[–-]RT\.0?4/g, 'the EBA register templates')
    .replace(/\bRT\.[\d.]+/g, 'the register template')
    .replace(/DORA-?/g, 'DORA ')
    .replace(/\bnth-party\b/gi, 'n-th party')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

// The DORA team (matches seedDemoTeam.ts). accent = caption banner colour per persona.
export const P: Record<string, Persona> = {
  admin: { email: 'alice.admin@dora-demo.test', name: 'Alice', role: 'Entity Admin', accent: '#34d399' },
  procurement: { email: 'pedro.proc@dora-demo.test', name: 'Pedro', role: 'Procurement', accent: '#22d3ee' },
  analyst: { email: 'anna.analyst@dora-demo.test', name: 'Anna', role: 'Analyst (maker)', accent: '#22d3ee' },
  risk: { email: 'raj.risk@dora-demo.test', name: 'Raj', role: 'ICT Risk Officer (checker)', accent: '#f59e0b' },
  legal: { email: 'lena.legal@dora-demo.test', name: 'Lena', role: 'Legal (checker)', accent: '#a78bfa' },
  security: { email: 'sam.sec@dora-demo.test', name: 'Sam', role: 'Security Officer (checker)', accent: '#a78bfa' },
  dpo: { email: 'dana.dpo@dora-demo.test', name: 'Dana', role: 'DPO (checker)', accent: '#a78bfa' },
  auditor: { email: 'ozan.audit@dora-demo.test', name: 'Ozan', role: 'Auditor (read-only)', accent: '#94a3b8' },
};

/** Fixed caption banner at the bottom — makes the video self-narrating. Pauses `ms` so it's readable. */
export async function caption(
  page: Page,
  opts: { who?: string; role?: string; text: string; ms?: number; accent?: string; vo?: string }
) {
  const { who = '', role = '', text, ms = 3500, accent = '#22d3ee', vo } = opts;
  // log a narration line at this moment (spoken by build-voiceover.py, synced to the video clock)
  let hold = ms;
  if (START) {
    const lead = who ? `${who}, ${role.replace(/\s*\(.*\)\s*/, ' ').trim()}. ` : '';
    TIMELINE.push({ t: Date.now() - START, vo: speechify(vo ?? lead + text) });
    // when durations are known, hold the scene on screen until the spoken line finishes (+ breath)
    const narMs = DURATIONS[CAP_IDX];
    if (narMs) hold = Math.max(ms, narMs + 700);
    CAP_IDX += 1;
  }
  await page
    .evaluate(
      ({ who, role, text, accent }) => {
        let el = document.getElementById('demo-caption');
        if (!el) {
          el = document.createElement('div');
          el.id = 'demo-caption';
          document.body.appendChild(el);
        }
        el.style.cssText =
          'position:fixed;left:0;right:0;bottom:0;z-index:2147483647;padding:16px 28px;' +
          'background:linear-gradient(0deg,rgba(15,23,42,0.97),rgba(15,23,42,0.82));' +
          'color:#e2e8f0;font:600 20px/1.45 ui-sans-serif,system-ui;letter-spacing:.2px;' +
          'box-shadow:0 -8px 24px rgba(0,0,0,.35);border-top:3px solid ' + accent + ';';
        const lead = who ? `<span style="color:${accent}">${who} · ${role}</span> — ` : '';
        el.innerHTML = `<div>${lead}${text}</div>`;
      },
      { who, role, text, accent }
    )
    .catch(() => {});
  await page.waitForTimeout(hold);
}

/** Announce + log in as a persona via the real UI (sets the auth cookie). */
export async function loginAs(page: Page, persona: Persona, taskLine: string) {
  await page.context().clearCookies();
  await page.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded' });
  await caption(page, { who: persona.name, role: persona.role, text: taskLine, accent: persona.accent, ms: 2800 });
  await page.getByLabel('Email').fill(persona.email);
  await page.getByLabel('Password').fill(PW);
  await page.getByRole('button', { name: /sign in/i }).click();
  // leave /login on success (best-effort — don't fail the whole video if a redirect is slow)
  await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 30_000 }).catch(() => {});
  await page.waitForTimeout(1500);
}

/** Navigate to a route + settle. */
export async function scene(page: Page, route: string, cap: Parameters<typeof caption>[1]) {
  await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded' }).catch(() => {});
  await page.waitForTimeout(1200);
  await caption(page, cap);
}

/** Best-effort action — logs + continues so one weak selector never aborts the whole recording. */
export async function tryStep(label: string, fn: () => Promise<void>) {
  try {
    await fn();
  } catch (e) {
    console.warn(`  [demo] step skipped: ${label} — ${(e as Error).message.split('\n')[0]}`);
  }
}

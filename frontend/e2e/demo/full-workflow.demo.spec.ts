import { test } from '@playwright/test';
import path from 'path';
import { P, BASE, caption, dumpTimeline, loginAs, scene, startTimeline, tryStep } from './helpers';

// Run from the frontend dir (playwright.demo.config.ts lives there).
const CONTRACT = path.join(process.cwd(), 'e2e/demo/fixtures/acme-cloud-msa.pdf');

test('Retrieva — the DORA team, end to end', async ({ page }) => {
  startTimeline(); // anchor the voiceover clock to video t=0

  // ── Scene 0 · title
  await page.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded' });
  await caption(page, {
    text: 'Retrieva — DORA third-party-ICT risk · agentic · human-gated · one team, separated duties',
    ms: 4000,
    accent: '#34d399',
    vo: 'This is Retrieva — an agentic, human-gated platform for managing DORA third-party I-C-T risk. Watch one team work it end to end, with their duties separated.',
  });

  // ── Scene 1 · Alice (Entity Admin) — the team
  await loginAs(page, P.admin, 'sets up the organisation and provisions the DORA team');
  await scene(page, '/settings/team', {
    who: P.admin.name, role: P.admin.role,
    text: 'the team: procurement · analyst · ICT risk officer · legal · security · DPO · auditor',
    accent: P.admin.accent, ms: 4500,
  });

  // ── Scene 2 · Pedro (Procurement) — Phase 1: build the register
  await loginAs(page, P.procurement, 'onboards the vendor — imports the contract (Phase 1 · build the register)');
  await scene(page, '/arrangements', {
    who: P.procurement.name, role: P.procurement.role,
    text: 'ICT arrangements — import an ICT third-party contract', accent: P.procurement.accent,
  });
  await tryStep('open "From contract"', async () => {
    await page.getByRole('button', { name: /from contract/i }).click();
    await page.getByRole('dialog').waitFor({ timeout: 10_000 });
    await page.waitForTimeout(1200);
  });
  // react-dropzone needs a real `drop` with a DataTransfer built from raw bytes (CSP blocks fetch(data:)).
  await tryStep('drop the contract', async () => {
    const fs = await import('fs');
    const bytes = Array.from(fs.readFileSync(CONTRACT));
    const dt = await page.evaluateHandle((arr: number[]) => {
      const file = new File([new Uint8Array(arr)], 'acme-cloud-msa.pdf', { type: 'application/pdf' });
      const d = new DataTransfer();
      d.items.add(file);
      return d;
    }, bytes);
    const zone = page.getByText(/drop a contract|click to choose/i).first();
    await zone.dispatchEvent('dragenter', { dataTransfer: dt });
    await zone.dispatchEvent('drop', { dataTransfer: dt });
  });
  await caption(page, {
    who: P.procurement.name, role: P.procurement.role,
    text: 'the AI reads the contract & extracts the arrangement (Anthropic via LiteLLM)…',
    accent: P.procurement.accent, ms: 3000,
  });
  await tryStep('await AI extraction', async () => {
    await page.getByText(/extracted from|review & edit|conf\./i).first().waitFor({ timeout: 90_000 });
  });
  await caption(page, {
    who: P.procurement.name, role: P.procurement.role,
    text: 'AI proposal (95% conf.): Acme Cloud · critical function · nth-party AWS eu-west-1 · Art.28/30',
    accent: P.procurement.accent, ms: 5000,
    vo: 'The AI returns a proposal at ninety-five percent confidence: Acme Cloud, a critical function, with a fourth-party dependency on A-W-S, mapped to DORA Articles 28 and 30. Pedro reviews, then confirms.',
  });
  await tryStep('confirm arrangement', async () => {
    const dlg = page.getByRole('dialog');
    const combo = dlg.getByRole('combobox');
    if (await combo.count()) {
      await combo.first().click();
      await page.waitForTimeout(700);
      await page.getByRole('option').first().click().catch(() => {});
      await page.waitForTimeout(500);
    }
    await dlg.getByRole('button', { name: /submit for review|confirm|create|add arrangement/i }).last().click();
    await page.waitForTimeout(4000);
  });
  await scene(page, '/register-of-information', {
    who: P.procurement.name, role: P.procurement.role,
    text: 'the arrangement lands in the Register of Information (RT.02.01)',
    accent: P.procurement.accent, ms: 4000,
  });

  // ── Scene 3 · Anna (Analyst / maker) — Phase 2: live assessment run (Anthropic + CrewAI)
  await loginAs(page, P.analyst, 'runs a DORA gap assessment — LangGraph supervisor + CrewAI crew (Phase 2)');
  await scene(page, '/assessment-runs', {
    who: P.analyst.name, role: P.analyst.role,
    text: 'the agentic assessment — a LangGraph supervisor delegating gap analysis to a CrewAI crew',
    accent: P.analyst.accent, ms: 4500,
  });
  await caption(page, {
    who: P.analyst.name, role: P.analyst.role,
    text: 'intake → human gate → gap analysis → findings · when confidence is low it HALTS for human review (human-gated) · all traced in Langfuse',
    accent: P.analyst.accent, ms: 6000,
    vo: 'The run goes: intake, a human gate, gap analysis by the crew, then findings. Notice the run is halted — when the agent is not confident enough, it does not guess. It stops and hands the decision to a human. That is the human-in-the-loop guardrail, and every step is traced in Langfuse.',
  });
  await page.waitForTimeout(1500);

  // ── Scene 4 · Separation of duties — maker ≠ checker
  await scene(page, '/decision-inbox', {
    who: P.analyst.name, role: P.analyst.role,
    text: 'the analyst DRAFTS findings — but cannot approve her own work (separation of duties)',
    accent: P.analyst.accent, ms: 4500,
  });

  // ── Scene 5 · Raj (ICT Risk Officer / checker) — Phase 3: approve + risk
  await loginAs(page, P.risk, 'reviews & approves the AI-drafted findings, accepts/mitigates risk (Phase 3 · governance)');
  await scene(page, '/approvals', {
    who: P.risk.name, role: P.risk.role, text: 'Approval center — approve the assessment findings', accent: P.risk.accent,
  });
  await tryStep('select + approve a pending gate', async () => {
    // Approve only appears after selecting a pending item (loads the Review panel).
    await page.getByText(/confirm the proposed arrangement|acme cloud|approve the assessment/i).first().click();
    await page.waitForTimeout(1800);
    await page.getByRole('button', { name: /^approve$/i }).first().click();
    await page.waitForTimeout(3000);
  });
  await scene(page, '/decision-inbox', {
    who: P.risk.name, role: P.risk.role,
    text: 'decision inbox — accept the AI-drafted finding → opens a risk', accent: P.risk.accent, ms: 3500,
  });
  await tryStep('accept AI findings (gap findings → risks)', async () => {
    // batch-accept opens risks for the high-confidence GAP findings (a single accepted compliant
    // finding opens no risk). Confirm a dialog if one appears.
    const batch = page.getByRole('button', { name: /accept all high-confidence/i }).first();
    if (await batch.count()) {
      await batch.click();
      await page.waitForTimeout(1500);
      await page.getByRole('button', { name: /confirm|accept|yes|proceed/i }).last().click().catch(() => {});
    } else {
      await page.getByRole('button', { name: /accept ai verdict/i }).first().click().catch(() => {});
    }
    await page.waitForTimeout(3500);
  });

  // ── Scene 6 · Lena (Legal) — clause sign-off
  await loginAs(page, P.legal, 'signs off the contractual-clause gaps (Art. 30)');
  await scene(page, '/approvals', {
    who: P.legal.name, role: P.legal.role, text: 'legal sign-off on contractual gaps', accent: P.legal.accent, ms: 4000,
  });

  // ── Scene 7 · Sam (Security) + Dana (DPO) — dimension sign-offs
  await loginAs(page, P.security, 'signs off the security dimension (SOC 2 / ISO 27001 / pentest)');
  await scene(page, '/approvals', {
    who: P.security.name, role: P.security.role, text: 'security-officer sign-off', accent: P.security.accent, ms: 3500,
  });
  await loginAs(page, P.dpo, 'signs off the data-protection dimension (GDPR / data residency)');
  await scene(page, '/approvals', {
    who: P.dpo.name, role: P.dpo.role, text: 'DPO privacy sign-off', accent: P.dpo.accent, ms: 3500,
  });

  // ── Scene 8 · Raj — final sign-off + outputs (Phase 4)
  await loginAs(page, P.risk, 'final sign-off + the DORA outputs (Phase 4)');
  await scene(page, '/register-of-information', {
    who: P.risk.name, role: P.risk.role,
    text: 'Register of Information — attest + export EBA RT.01–RT.04 (XLSX)', accent: P.risk.accent, ms: 4000,
  });
  await scene(page, '/overview', {
    who: P.risk.name, role: P.risk.role,
    text: 'risk posture — 3 open risks from the assessment (DORA-28.2/28.3/28.4)', accent: P.risk.accent, ms: 4000,
    vo: 'The command center shows the live risk posture — three open risks, opened straight from the non-compliant findings on DORA Articles 28 point 2, 3 and 4.',
  });
  await scene(page, '/decision-inbox', {
    who: P.risk.name, role: P.risk.role,
    text: 'the approved non-compliant findings that opened those risks', accent: P.risk.accent, ms: 3500,
    vo: 'In the decision inbox, these are the approved, non-compliant findings that opened those risks — a full, auditable trail from evidence to decision.',
  });
  await scene(page, '/risk-register', {
    who: P.risk.name, role: P.risk.role, text: 'vendor risk register — portfolio-level residual risk (Art. 28(3))', accent: P.risk.accent, ms: 3500,
    vo: 'And the vendor risk register rolls it up to portfolio level — residual risk per vendor, under Article 28, exportable for the regulator.',
  });
  await scene(page, '/concentration', {
    who: P.risk.name, role: P.risk.role, text: 'concentration & nth-party risk graph', accent: P.risk.accent, ms: 4000,
    vo: 'Finally, the concentration graph exposes fourth-party and concentration risk across the whole provider network.',
  });

  // ── Scene 9 · Ozan (Auditor) — read-only (segregation proof)
  await loginAs(page, P.auditor, 'reads everything for the audit trail — but can change nothing (least privilege)');
  await scene(page, '/overview', {
    who: P.auditor.name, role: P.auditor.role,
    text: 'auditor: full read access (risk posture, findings, register) — no decision controls (least privilege)', accent: P.auditor.accent, ms: 4500,
  });

  // ── Close
  await caption(page, {
    text: 'register → agentic assessment → human-gated governance → EBA outputs · every LLM call via Anthropic, traced in Langfuse',
    ms: 5000, accent: '#34d399',
    vo: 'From register, to an agentic assessment, to human-gated governance, to the E-B-A outputs. Every language-model call runs on Anthropic and is traced in Langfuse. That is Retrieva.',
  });

  dumpTimeline(); // write the narration timeline for build-voiceover.py
});

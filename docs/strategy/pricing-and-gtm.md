# Pricing & go-to-market — decision record

**Status:** Decided (launch hypothesis) · **Date:** 2026-12 · **Owners:** founders

This is the source of truth for how Retrieva is priced and sold. The **structure** is a commitment;
the **exact € figures** are a launch hypothesis to re-price off the first ~5 paying deals.

## 1. Beachhead segment

**Mid-market EU financial entities with a real DORA obligation but no GRC team and no incumbent tool** —
smaller banks, mid-size insurers, asset/fund managers, payment & e-money institutions, investment firms.
They are doing third-party risk in spreadsheets today; Archer/OneTrust overprice and ignore them.

**Not** tier-1 banks first: they demand references + self-hosting (which we can give later) but we would
lose on procurement and incumbency without logos. They are the upmarket expansion, not the beachhead.

## 2. Motion

- **Lead with Managed now (0 → ~10 customers).** The beachhead buyer cannot fully self-run a compliance
  platform and cannot afford heavy consulting, so the tier they actually want is Managed
  ("we set it up and run it with you"). We land **5–10 design partners on Managed**, get paid, and build
  the case studies + harden the product on real estates. This is the do-things-that-don't-scale phase.
- **Supervised is the self-serve wedge** (smallest entities + a PLG loop) that becomes the volume engine
  later, once the trial reliably reaches first value unaided.
- **Enterprise/Group is upmarket** (multi-entity, cross-border, self-hosting) as inbound warrants.

**Managed is the highlighted/recommended tier on the pricing page.**

## 3. Tiers & value metric

Service ladder — the **same AI agent workforce on every tier**; what changes is the human layer
(self-managed → we-run-it-with-you → enterprise). Priced by **number of ICT third-party providers** in
the Register (the buyer can self-count; it is the thing DORA makes them count anyway).
Every tier: **the client's own officer signs off and keeps accountability** (we never sell "compliant for you").

| Tier | Estate | Launch price (hypothesis) | Billing |
|---|---|---|---|
| Supervised · Starter | up to 25 providers | €499/mo | monthly or annual (2 months free) |
| Supervised · Growth | 26–100 providers | €999/mo | monthly or annual |
| Supervised · Scale | 101–250 providers | €1,999/mo | monthly or annual |
| **Managed** (recommended) | any band | **quote** (guided setup + subscription) | annual |
| Enterprise / Group | 250+ / multi-entity / self-host | **custom** | annual |

Sales-led tiers (Managed/Enterprise) stay quote-based on purpose; only the self-serve tier needs public bands.

## 4. Conversions

- Supervised → **Start free trial** (20-day, no card) → `/register`.
- Managed → **Book a DORA diagnostic** (20-min, one contract → cited gap report) → `/contact`. The
  diagnostic is the assisted on-ramp that rescues the mid-market buyer who won't self-serve.
- Enterprise → **Talk to us** → `/contact`.

## 5. The open question (do not marry the numbers)

The exact € on Growth/Scale and the Managed setup fee are unvalidated. The structure (service ladder,
provider metric, Managed-as-hero, mid-market beachhead) is confident; the digits we tune from real
invoices. **Revisit trigger:** after the first 5 paying deals, or if the self-serve trial-to-paid
conversion shows Supervised is a steady-state plan (push PLG) vs. a pure wedge (double down on Managed).

## 6. Not yet done

- Pricing page copy (`frontend/src/components/marketing/pricing-section.tsx`) is **English-only** —
  bilingual (FR) is a follow-up with the broader `/contact` + `/legal` i18n work.

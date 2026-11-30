# Grounded Claims (OKF v0.2) — product wiki

Each material claim on a page is tracked to a **versioned git blob SHA**, so drift in the source flags the
claim for re-review. This wiki is **cross-repo**: frontend claims are grounded in this repo (`retrieva`),
crew claims in the sibling repo `retrieva-assessment-crew` (each evidence entry carries a `repo` field:
`self` | `crew`).

```bash
python3 openwiki/.claims/claims.py generate   # re-ground against current HEAD blobs (both repos)
python3 openwiki/.claims/claims.py check        # flag STALE claims (source blob drifted)
```

Sidecars mirror the page tree (`frontend/overview.json`, `crew/overview.json`, …). CI
(`.github/workflows/openwiki-claims.yml`) runs `check` on PRs as a non-blocking drift signal. A STALE flag
means "re-read the source and confirm the claim still holds" (the OpenWiki review-claims caution).

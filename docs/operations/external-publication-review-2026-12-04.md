# External publication review evidence — 2026-12-04

This record supplements the original G1/G2 results in `readiness-status.md`. It does not modify SpecForge, the approval declaration, or either gate result.

## Request and scope

The Product Owner authorized publishing the sanitized branch to `SalvadorAndrade/mcp-redis`, under a USD 0 budget. Merge and release publication are excluded. This authorization is retained here as a user-provided instruction; SpecForge's local evaluator does not treat chat text as authenticated approval evidence.

## Independent environment observations

Observed from the local GitHub CLI session on 2026-12-04:

- `gh auth status` identified the active account as `SalvadorAndrade` (the other configured account, `smartinez-vzert`, was inactive).
- `gh api user` identified the active account as user ID `6248842`.
- `gh api repos/SalvadorAndrade/mcp-redis` returned repository ID `1484214070`, owner `SalvadorAndrade`, visibility `public`, and effective `admin`, `maintain`, `pull`, `push`, and `triage` permissions.
- `git remote get-url origin` resolved to `https://github.com/SalvadorAndrade/mcp-redis.git`.
- `git ls-remote origin` returned no refs; the destination was empty at observation time.
- Local branch was `codex/sprint-001-mcp-implementation`, HEAD `f071bf380bb0c0008998ebb5aac7f582e0f53f01`, with a clean worktree before this evidence note was added.

No token, credential, or authorization header is recorded here.

## SpecForge Core v0.1.0 policy check

In the public SpecForge source tree reviewed at `/tmp/specforge-core`:

- `src/specforge/schemas/approval-evidence.schema.json` fixes `authenticity` and `effective_permission` to `not_verified`.
- `src/specforge/readiness.py` makes `G1-APPROVAL-DECLARATIONS` `NEEDS_REVIEW` whenever approval evidence is present. For a valid implementation scope declaration, `G2-SCOPE-AUTHORIZATION` is also `NEEDS_REVIEW` while authenticity and effective permission remain unverified.
- The G2 evaluator maps a Context Engine restore of `BLOCKED` to a failing `G2-CURRENT-CONTEXT` check.
- `docs/architecture/state-and-permissions.md` says a reference cannot authenticate an approval or override platform denial, and effective host/platform permission must be verified separately. The local readiness engine does not provide an override for these checks.

## Outcome

The original readiness results remain unchanged: G1 `NEEDS_REVIEW`; G2 `BLOCKED`. The recorded blocking checks are `G2-PREREQUISITE-G1`, `G2-SCOPE-AUTHORIZATION`, and `G2-CURRENT-CONTEXT`. The current GitHub identity, push permission, and empty destination have been independently observed, but Core v0.1.0 has no supported manual Product Owner override that converts the approval checks to `PASS`; the schema and evaluator retain `NEEDS_REVIEW`. No publication, merge, or release was performed.

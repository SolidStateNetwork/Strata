# SSN Development Reference Workflows

Companion playbook for `ssn-dev`.

## 1. L0-L3 Proportional Planning Matrix

| Level | Scope | Required Pre-Edit Alignment | Verification Gate |
| :--- | :--- | :--- | :--- |
| **L0** | Read-only trace, audit, research | State question and target modules | Cite exact files, lines, and command outputs |
| **L1** | Single-module localized fix | 1-2 line contract summary inline | `./ssn test` plus `./ssn verify` |
| **L2** | Multi-file feature, fix, or refactor | Socratic frontier check + tracer-bullet slice DAG | `./ssn verify-all` and `./ssn seam-audit --strict` |
| **L3** | Architecture, schema, or wide refactor | 3-constraint seam competition, ADR, migration plan | `./ssn verify-all`, `./ssn ui-verify`, strict seam audit, and `.ai/` sync |

## 2. Socratic Frontier Interview Protocol (`init` & `L2`/`L3`)

1. **Fact Lookup First:** Never ask the user a factual question the repository already answers. Dispatch `ssn-explorer` or run `./ssn seam-audit` first.
2. **Unblocked Decision Frontier:** Map open design choices as a dependency tree. Ask **only** the unblocked frontier questions in the current round; defer dependent sub-questions until their parent decision lands.
3. **Recommended Default Per Question:** Pair every numbered question with a concrete recommended answer so a single confirmation resolves the default path.
4. **Inline Domain & ADR Capture:** As terms and irreversible trade-offs settle, update `.ai/06-domain-glossary.md` (canonical terms + disallowed synonyms + rejected-scope ledger) and `.ai/04-decisions.md`.

## 3. Brownfield Onboarding Protocol

1. Run `./ssn seam-audit --strict` and `./ssn doctor`.
2. Dispatch `ssn-spec-miner` (read-only) to extract `[REQ-XXX]` behaviors and `[BB-XXX]` invariants anchored to `.blood` source and test files.
3. Populate `.ai/01-architecture.md` through `.ai/06-domain-glossary.md` strictly from verified facts, flagging untested critical paths explicitly.

## 4. Tracer-Bullet Slicing vs Expand-Contract Wide Refactors

- **Default (Tracer-Bullet Vertical Slices):** Cut narrow, end-to-end slices through `strata_core`, `strata_vault`/`strata_providers`, `strata_engine`, `strata_ui`, and public-seam tests so each slice is independently verifiable within one context window.
- **Wide-Refactor Exception (Expand -> Batched Migrate -> Contract):** When renaming or retyping a high-fan-in symbol:
  1. **Expand:** Introduce the new interface alongside the legacy form while keeping callers green.
  2. **Batched Migrate:** Migrate call sites in bounded, independently green batches.
  3. **Contract:** Remove the legacy form only after zero callers remain and `./ssn verify-all` passes.

## 5. Visual & Architecture Prototyping (`ssn-canvas`)

When architectural seams or UI hierarchy cannot be settled reliably in prose, render an offline diagram or layout review bundle with `./ssn canvas` (backed by `.blood-bin/ssn-ui-audit`) and verify zero external network or CDN references.

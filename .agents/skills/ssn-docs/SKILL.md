---
name: ssn-docs
description: "Technical GitHub README documentation authoring and synchronization using fact-verified claims, plain English, zero hype copy, accurate ./ssn commands, and clean relative links."
license: MIT
---

# SSN Documentation Craft

Use this skill when creating, redesigning, or synchronizing `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, or `architecture/` docs.

## 1. Ground Rules

- Every claim, command, flag, directory path, package name, and feature must match the current repository files and verified tool output.
- Write plain, concise English. Omit marketing superlatives, inflated adjectives, unverified benchmarks, and vague promises.
- Keep navigation readable: short sections, scannable tables for reference data, and copy-pasteable `./ssn` / `ssn.ps1` commands without hidden prerequisites.
- Avoid `U+2014` em-dashes and use clean LF line endings.

## 2. Mandatory README Sections & Checks

- Concise title, product positioning, license badge (`GPL-3.0-only`), and pure-Blood toolchain summary (`Blood v0.0.26`).
- Verified visual showcase assets (`assets/readme/hero.svg`, `cockpit-dark.png`, `cockpit-light.png`, `architecture.svg`, `storage-modes.svg`).
- Local quickstart using `./ssn bootstrap`, `./ssn build`, `./ssn run`, and `./ssn verify-all`.
- Comparison matrix grounded in verifiable product architecture.
- Honest roadmap and pre-alpha upstream notices (`std.crypto` unaudited notice, experimental `windows-x64` target) linked to `SECURITY.md`.
- Complete relative documentation map with **zero broken relative Markdown links**.

## 3. Verification

Run `./ssn verify` after editing any Markdown documentation to verify hygiene, link integrity, zero em-dashes, and zero secret leaks.

---
role: founder
version: "1.0"
status: draft
economics_spec: ".ai/unit-economics.json"
---

# Venture Thesis & Pre-Build Viability Contract

## 1. Problem & Non-Consumption Baseline

State the exact recurring workflow pain, who experiences it, how frequently it occurs, and what target users currently do instead (manual spreadsheets, scripts, status-quo inertia, or non-consumption).

## 2. Beachhead Segment & Switching Triggers

Define the narrowest initial customer segment with budget authority and an urgent switching trigger (compliance deadline, outage cost, measurable revenue loss, or acute workflow bottleneck).

## 3. Evidence-Linked Alternatives & Defensible Gap

Document direct competitors, indirect workflows, and open-source substitutes with verifiable evidence links and concrete failure modes:

| Alternative | Category | Verified User Friction / Limitation | Evidence Source |
| :--- | :--- | :--- | :--- |
| *Status-quo manual workflow* | Non-consumption | High error rate and manual handoff latency | Customer interview / public docs |

## 4. Pricing & Unit-Economics Bounds

Pair this section with `.ai/unit-economics.json` and verify deterministically via `./ssn verify` and audited financial specs:

- **Pricing Model & Metric**: Specify per-seat, usage-tiered, or transactional unit price.
- **Variable COGS Ceiling**: Include AI inference/token spend, cloud compute, storage, and payment fees per active unit.
- **Viability Thresholds**: Positive gross/contribution margin, survival across downside shocks, and `LTV:CAC >= 3` or `CAC payback <= 12 months`.

## 5. Distribution & Copycat Moat

Specify the repeatable acquisition channel whose CAC fits Section 4 bounds, and explain why an incumbent or fast follower cannot neutralize the wedge within 90 days.

## 6. Explicit v1 Do-Not-Build Scope Cuts

List features, integrations, and secondary personas explicitly excluded from v1 so `.ai/01-architecture.md` and `.ai/03-roadmap.md` stay ruthlessly minimal:

- Exclude multi-tenant admin hierarchies, custom enterprise SSO, and secondary analytics dashboards until the core loop passes Section 7.

## 7. Pre-Build Falsification Experiment & Numeric Kill Threshold

Define the fastest real-world validation test executed before full engineering build-out, with a pre-committed numeric pass/kill bar:

- **Experiment**: Paid pilot commitment or priced checkout test with target beachhead buyers.
- **Pass / Kill Threshold**: Require `>= 5` qualified buyer commitments within `14` days; halt or pivot before full implementation if below threshold.

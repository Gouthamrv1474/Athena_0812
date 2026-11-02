# ATHENA forecast governance: open queries for the functional SMEs

Source: `Sandoz_Athena_Governance_Flow_v5.xlsx`, sheet "Roles, Rules & Queries", section C. Kept separate from the flow so it can be sent back as-is. Each query lists what the demo assumes until it is answered, so the demo runs end to end.

Where it says "toggle", the demo lets you flip between readings live (Governance → Open queries).

| # | Status | Question | Shown at | Demo assumes |
|---|---|---|---|---|
| Q1 | Open | Time window for Countries and Global to give new assumptions: fixed per archetype, or set by the Owner at the time of notifying? | A4 | Owner sets the window (days) at A4. Toggle: fixed at 10 days. |
| Q2 | To confirm | Archetype names: Bio, GLP-1, In-house Gx, Cross-regional BD. Confirm the four archetypes. | none | The picker offers those four. No archetype-specific overrides exist yet (sheets are blank). |
| Q3 | To confirm | Message said "post L-1 when countries are notified…". Read as L-3. Confirm. | A4 | Treated as L-3. |
| Q4 | To confirm | Regional Gx BD projects (Region accountable; slide footnote also says "Gx & AI"): archetype exception, or one of the four archetypes? | none | Not modelled. Forecast Owner is always Global (CCO). |
| Q5 | Gap | If Global and the Assumption Owner & Reviewer (Region) cannot align in the handshake: does Global decide (last say) or does it escalate? | A10, A11 | Global has the last say (rationale recorded). Toggle: escalate (logged only; Governance Board persona is disabled). |
| Q6 | To confirm | Before L-3 there is no handshake in the skeleton. Confirm it is After L-3 only. | B6, B7 | Handshake only After L-3. |
| Q7 | To confirm | Do the selected scenarios travel with the final version into SANITY, or only the version itself? | I7, B8, A12 | Only the version. |
| Q8 | Open | Push button: after Co-leads update assumptions in the shared file, can any Co-lead push to the Assumption Owner & Reviewer, or only the Country Assumption Editor Lead? | A7 | Editor Lead only. Toggle: any Co-lead. |
| Q9 | To confirm | Before L-3, when Global asks for input: only Region, or can Global also ask Countries via the Editor Lead / Co-lead roles? Flow shows Region only. | I8, B10 | Region only. |

## Gaps found while building (not in the SME workbook)

These are not on the SME list but came up when turning the flow into screens. Worth raising:

1. **Who raises the update request (B1 / A1)?** The chart shows it in the Forecast Owner lane ("yearly or on events"). The earlier persona work has Region and cross-functional stakeholders initiating authorised requests. The demo lets the Owner, authorised stakeholders and Region start a cycle.
2. **Deadline escalation recipient.** The Global-Country interaction flow says "sent to designated stakeholder" without naming one. The demo sends it to the Forecast Owner.
3. **Reject loops.** The chart shows "reject → revise" at I6/B7 (back to CoE) and A8 (back to Co-leads). The demo requires a rationale on every reject.
4. **A0 trigger.** The chart shows the role handover at L-3 with no arrows. The demo lets the Forecast Owner mark "L-3 reached" between cycles.
5. **Threshold wording.** Thresholds and the escalation board were removed from the flow ("handshake approach used instead"), but the persona dashboards from the earlier memo still show threshold-based escalation (5% / $50M). See the decision log.

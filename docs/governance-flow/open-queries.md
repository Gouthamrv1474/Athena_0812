# ATHENA forecast governance: SME answers and follow-ups

Source: `WS2 - Unified Framework_V-4-11.xlsx`, sheet "Roles, Rules & Queries", section C (plus the step lists on the profile tabs and the flowchart tab). The SMEs answered 8 of 9 queries. This file is the plain-text version of the shareable PDF (`Athena_Governance_Open_Queries.pdf`).

## SME answers and what the demo does

| # | Status | SME answer | In the demo |
|---|---|---|---|
| Q1 | Answered | The requester (Country team or Region) primarily sets the required deadline. The Forecast Owner can modify or negotiate it. | Countries are notified automatically with a default window; the Country team proposes its date at A7; the Forecast Owner can agree or change it from the Global–Country interaction card. |
| Q2 | Answered | Do not use the term Archetype. Use CCO Platform for Biosimilars, Generics and AI (Generics and AI follow the same process). Use Product Source for In-house and BD projects. | "Archetype" removed. Every project has a CCO Platform and a Product Source. |
| Q3 | Answered | The process applies post L-3, not post L-1. | No change. |
| Q4 | Answered | Generics and AI follow the same process; AI is not a separate category. Exception: for regional Generics and AI BD projects the Region is the owner rather than Global. | One "Generics and AI" platform. A "regional project" box on the create-forecast request makes the Region the Forecast Owner. |
| Q5 | Answered | Alignment is required. A common baseline must be maintained from both Global and Regional perspectives, with the aligned version stored in SANITY for leadership review. | No last-say or escalation. Both must confirm; "not yet aligned" is recorded; the aligned version is marked and archived. |
| Q6 | Answered | Region involvement as Assumption Reviewer begins after L-3. Before L-3, regional input is case by case. | No change. |
| Q7 | Answered | SANITY should support multiple scenarios (Baseline / upside / downside) alongside the relevant versions. | Each version carries its scenarios; the Archive step stores both. |
| Q8 | **Open** | Not yet answered: can any Co-lead submit to the Assumption Reviewer, or only the Editor Lead? | Runs on "Editor Lead only"; switchable in the demo. |
| Q9 | Answered | Global communicates directly with Regions where regional structures exist. For the US and Canada, Countries communicate directly with Global. | Case-log requests go to a Region, or directly to the US or Canada, whose Country answers them. |

## Flow changes in V-4-11

- **Notify Countries is automatic** after the central baseline: the Editor Lead role and a local country copy (auto-saved) are created for each team.
- **Country steps:** A7 Country SME inputs, A8 Country edits assumptions (version and scenario comparison available), submit to A9 Region review. The earlier "Editor Lead shares" and "push" steps are gone.
- **Publish and Archive:** versions are published in Athena (Source of Truth), then archived in SANITY with their scenarios (I7–I7a, B8–B8a, A12a–A14).
- **Step ids renumbered:** A2 Update?, A3 Confirm as is, A4 Central baseline, A4a Notify, A7 SME inputs, A8 Country edits, A9 Region review … A14 Archive; I8 and B4a are the Region / Country input boxes.
- **BD / PM** may exceptionally initiate the FC request (B1, A1).

## Follow-ups for the SMEs (where we interpreted the workbook)

The flowchart tab and the profile-tab step lists do not fully agree. We followed the step list plus the explicit notes on the chart.

| # | Topic | Question | What we assumed |
|---|---|---|---|
| N1 | Country steps after L-3 | Are "Editor Lead shares", "Co-leads update" and "push" replaced by A4a Notify (automatic), A7 SME inputs, A8 Country edits? | Yes. |
| N2 | Automatic notification | Which countries does Notify Countries reach? | The markets in the create-forecast request. |
| N3 | Publish and Archive | Is the archive triggered right after publishing (before L-3) and after "Notify Region & Countries" (after L-3)? Every version, or only aligned ones? | Yes for timing; every published version, aligned after L-3. |
| N4 | US and Canada after L-3 | With no regional structure, who is the Assumption Reviewer? | Not modelled yet. |
| N5 | GLP-1 | Is GLP-1 a CCO Platform of its own? | Yes. |
| N6 | Deadlines | How does an annual planning deadline set by the Owner interact with a date the Country team proposes? | The Owner's agreed date wins. |
| N7 | Region-owned projects | Who is the Global side of the handshake and who is the reviewer? | The Region stays the Owner; the reviewer role follows the normal rule. |

## Earlier gaps, still relevant

1. Who raises the update request (B1, A1): the Owner, an authorised stakeholder, or Region can start a cycle.
2. The designated stakeholder for the D+1 escalation: the Forecast Owner.
3. Reject loops need a rationale.
4. L-3 role handover (A0): the Forecast Owner marks "L-3 reached" between cycles.
5. Thresholds: a percentage-based threshold check applies at the assumption review in every phase (Shilajit). The percentage is still to be defined; the earlier dashboards label their figures illustrative.

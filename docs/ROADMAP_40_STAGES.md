# CUBEVERSE — 40-stage build roadmap

This is the implementation sequence for the independent CUBEVERSE platform. It is not a claim that every stage is already shipped. Stages marked **Foundation added** have code/schema committed; the rest remain planned until built and verified.

## Identity and trust
1. Account sign-up and sign-in — Foundation added.
2. Email confirmation callback — Foundation added; provider redirect allowlist still needs live verification.
3. Public cuber profiles — Foundation added in schema.
4. Profile editing and privacy controls.
5. Role-based moderator/admin permissions — Foundation added in schema; admin workflows pending.

## Records and rankings
6. Record submission metadata — Foundation added.
7. Private evidence storage — Foundation added.
8. Evidence ownership policies — Foundation added.
9. Human review queue.
10. Moderator decision history.
11. AI-assisted evidence triage with human decision required.
12. Approved independent CUBEVERSE rankings.
13. Distinct WCA / CUBEVERSE / practice labels.
14. Country and region ranking filters.
15. Event-specific and puzzle-specific ranking filters.

## Competitions
16. Public competition directory — Foundation added.
17. Competition detail pages.
18. Registration workflow — Foundation added in schema.
19. Capacity and registration close rules.
20. Competition rounds — Foundation added in schema.
21. Scramble publishing and access controls.
22. Result entry and validation.
23. Competition audit history.

## Community
24. Club directory — Foundation added in schema.
25. Club membership — Foundation added in schema.
26. Team directory — Foundation added in schema.
27. Team membership — Foundation added in schema.
28. Moderated community feed — Foundation added in schema.
29. Post comments — Foundation added in schema.
30. User notifications — Foundation added in schema.

## Learning and operations
31. Tutorial library — Foundation added in schema.
32. Announcements — Foundation added in schema.
33. Search across cubers, events, clubs and tutorials.
34. Admin content manager.
35. Reports and moderation tools.
36. Activity and security audit logs.
37. Responsive mobile navigation and accessibility review.
38. PWA installability and offline shell.
39. Automated RLS and workflow tests.
40. Production readiness review, monitoring, backups and launch checklist.

## Release rules
- Never label sample values as real or official results.
- Never imply WCA affiliation or endorsement.
- A submitted record is not public until approved.
- AI may help prioritize evidence, but human reviewers decide disputed submissions.
- Keep service-role credentials server-side only.
- Each stage moves to shipped only after tests and a live verification.

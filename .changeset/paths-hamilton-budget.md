---
'@graph-sdk/paths': minor
---

Add `{ maxSteps }` and `{ deadline }` to `hamiltonianCycle` and `hamiltonianPath`: synchronous budgets that do not need the event loop, throwing a `GraphError` when exceeded. Document that a timer-based `signal` cannot interrupt a synchronous call.

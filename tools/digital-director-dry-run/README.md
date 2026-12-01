# Digital Director DRY_RUN prototype

This is an isolated, fixture-only prototype. It is not connected to Agent HQ, local queues, databases, schedulers, email, the website, or external services.

## Requirements

- Node.js 20+ (ES modules and built-in `node:test`).
- No npm install is required.

## Run one scenario

```powershell
node .\tools\digital-director-dry-run\run.mjs healthy-day
```

Other scenario IDs are listed in `fixtures/scenarios.json`.

## Run tests

```powershell
node --test .\tools\digital-director-dry-run\engine.test.mjs
```

## Safety

- DRY_RUN only.
- Synthetic fixtures only.
- No network, paid API, environment secrets, agent execution, task dispatch, or external actions.
- Output is written under the operating system temporary directory, not into existing project data.
- This prototype does not change the existing Controller, queue, memory, scheduler, dashboard, or Windows Autonomy task.

## Important

This is an isolated proof of the planning/reporting logic. It is not integrated into the production or hosted runtime. Before integration, inspect the fresh local source export and adapt the contracts to the real project APIs.

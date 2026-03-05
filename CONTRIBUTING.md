# Contributing to gateway-pulse

First off, thank you for considering contributing to `gateway-pulse`. It's people like you that make this tool better for everyone.

## Where do I go from here?

If you've noticed a bug or have a feature request, make one! It's generally best if you get confirmation of your bug or approval for your feature request before starting to code.

## Fork & create a branch

If this is something you think you can fix, then fork `gateway-pulse` and create a branch with a descriptive name.

A good branch name would be (where issue #325 is the ticket you're working on):

```sh
git checkout -b issue/325/add-paypal-webhook-support
```

## Get the test suite running

Make sure you have Node installed (Node 18+ is recommended).

```sh
npm install
npm test
```

## Making the Changes

1.  **Add tests!** - Your patch won't be accepted if it doesn't have tests. Make sure they pass (`npm test`).
2.  **Keep it clean.** - We use ESLint and Prettier. Make sure your code is formatted (`npm run lint` / `npm run format` if defined, or just ensure your editor applies rules).
3.  **Respect TypeScript.** - Avoid using `any` or disabling implicit typescript checks. Add interfaces where necessary in `src/types/index.ts`.

## Open a Pull Request

When you're ready, open a Pull Request.

- Describe the problem and the solution.
- Provide instructions on how to replicate or verify the behavior.
- Wait for the CI to complete successfully.

## Architecture Highlights

- Checkers live in `src/checkers/` and should extend `BaseChecker`. They are responsible for pinging and verifying a single gateway.
- Notifiers live in `src/notifiers/` and should extend `BaseNotifier`. They dispatch final payload messages out of the system.
- The `src/core/scheduler.ts` dictates the loop. We do not use long-running dependencies for cron mapping; `setInterval` and `FakeTimers` (in Jest) maintain testing consistency.

Thank you!

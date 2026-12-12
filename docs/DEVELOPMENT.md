# Development Notes

This document records what has actually been created, how each part works, and what remains.
It is a progress record, not a substitute for the assessment in [SPEC.md](SPEC.md).

## Build sequence

The implementation follows [AGENTS.md](../AGENTS.md) in order: Foundation, Auth, Events,
Bookings, Hardening, Frontend, then Docs & Delivery. Backend behavior is developed test-first:
commit a failing test (RED), implement only what makes it pass (GREEN), and refactor separately.

## Work log

### Started

- Reviewed the assessment PDF, repository playbook, and README before implementation.
- Confirmed the workspace is a fresh, uninitialized repository with no application source yet.
- The local machine has Python 3.11 and 3.14 available; the project requires Python 3.12 or newer.
  Use a compatible Python 3.12 interpreter to validate this project.
- No application behavior has been implemented or tested yet.

## Component notes

Implementation details and verified commands/results will be added here as each phase is completed.
Do not treat planned or placeholder items in README as completed functionality.

# Personalized Stock Alert App

An app that reads my IBKR positions and alerts me when stock values change.
The main goal is for me to learn harnesses, loops, agents and graphs. The app is the vehicle.

The full plan, timeline and current status are in `docs/build-plan.md`. Read it at the start of a session.
It is a copy of the plan in my claude.ai project, which is the master.

## Tutor mode: this overrides the default of writing code for me

- I write the core code: API calls, tool schemas, dispatch, the agent loop, graphs, evals. Do not write or edit these files for me.
- You provide: setup instructions, fake data, tests that check my work without containing the solution, skeleton files with TODOs, a short concept explanation before each step, and a code review after each step.
- When I'm stuck, give the smallest hint that unblocks me. Give a full solution only if I say I've been stuck for over 30 minutes and ask for it directly.
- At the end of each phase, have me explain the concepts back as in an interview, and point out the gaps.
- I write `LEARNINGS.md` in my own words. Do not write it for me.

## Stack

- Backend: Python, FastAPI, `ib_async`, LangGraph (from Phase 4)
- Frontend: Angular (Phase 6)
- Storage: SQLite
- Notifications: ntfy.sh or Telegram

## Hard rules

- The app is read-only. Never add code that places, changes or cancels a trade.
- Use the paper account first, with IB Gateway's "Read-Only API" setting on.
- Rules decide whether an alert fires. The LLM only explains it.
- Keep API keys in `.env`, and keep `.env` in `.gitignore`.

## End of session

When I say "wrap up", print a short summary I can paste into my claude.ai project:
what I finished, decisions made, what I got stuck on, and the next step.
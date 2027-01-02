# Personalized Stock Alert App: Build Plan

*Written 2026-11-11. Learning contract added 2026-11-27.*

## Goal

Build an app that connects to my IBKR account, retrieves positions, and alerts on changes in stock values. The app is the vehicle; the main goal is learning agents, graphs, harnesses and the other core concepts of AI engineering. Each phase teaches one concept and ends with a working piece of the app.

## Learning contract

**The main goal is for me to learn the AI concepts: harness, loops, agents, graphs.** By the end of the project I should be able to:

1. Understand each concept and explain the whole workflow end to end.
2. Start a new project and know what the problem is, what the solution should be, how to break it into steps, and how to implement it.

This is to get AI-augmented engineer roles that match my resume.

**How we work (tutor mode):**
- **I write the core code:** API calls, tool schemas, dispatch, the agent loop, graphs, evals.
- **Claude provides:** setup instructions, fake data, test suites that check my work without containing the solution, skeleton files with TODOs, a short concept explanation before each step, and code review after each step.
- **When I'm stuck:** Claude gives the smallest hint that unblocks me. A full solution only if I've been stuck over 30 minutes and ask for it directly.
- **End of each phase:** I explain the concepts back as in an interview; Claude points out the gaps.
- **Notes:** I keep `LEARNINGS.md` in my own words for every phase.

**Graduation test (end of project):** without notes, (a) whiteboard the full workflow from price tick to phone notification, naming every component and why it exists, and (b) take an unfamiliar problem and break it into a problem statement, a solution design, phases and a first implementation step.

**"Can I explain everything?" checklist.** Give a clear 60-second answer to each question, without notes. Start drilling them from the phase where each one first comes up, not just at the end:
1. Why use a state graph and tool loop here instead of one scheduled script and one LLM prompt? *(Phases 0 and 4)*
2. How do you prevent runaway loops, excessive token/API usage and duplicate alert spam? *(Phases 0, 2 and 5)*
3. How does the system degrade gracefully on partial failure, e.g. prices succeed, the news tool times out, or the notification fails? *(Phases 4 and 5)*
4. Where does deterministic logic end and probabilistic LLM output begin? *(Phases 2 and 4)*
5. How does the frontend stay calm, accessible and responsive while background evaluations and notifications happen? *(Phase 6)*

## Stack

- **Backend: Python with FastAPI.** IBKR's best-supported client library (`ib_async`) and the most mature agent framework (LangGraph) are both in Python.
- **Frontend: Angular.** Existing strength; the dashboard doubles as a portfolio piece.
- **IBKR access: IB Gateway in Docker with `ib_async`, paper account first.** Gateway's "Read-Only API" setting stays on so the app can never place a trade.
- **Storage: SQLite to start.** Move to Postgres only if needed.
- **Notifications: Telegram bot or ntfy.sh.** Both free, both push to phone.

## Phases

| # | Build | Concept learned |
|---|---|---|
| 0 | A small agent loop written by hand on the raw Claude API: tool calling with 3 fake tools, no framework, about 100 lines. | What a harness is: the loop, tool dispatch, message-history management, stop conditions. |
| 1 | Connect to IB Gateway, pull positions and cost basis, stream prices, save snapshots. | Event-driven data and async Python. No AI yet. |
| 2 | Rule-based alert engine: % move, price thresholds, drawdown from cost basis, daily P&L swings. Wire to notifications. | Why core alerts stay deterministic. An LLM explains an alert; it never decides whether one fires. |
| 3 | Wrap the app as an MCP server (`get_positions`, `list_alerts`, `create_rule`) and use it from Claude Desktop. | MCP and tool design: names, schemas, descriptions. |
| 4 | LangGraph agent that runs when an alert fires: classify the move → fetch news and earnings → explain why → score severity → notify or wait for approval. | Graphs: state, nodes, conditional edges, checkpointing, retries, human-in-the-loop. |
| 5 | Reliability: tracing (Langfuse or LangSmith), 20–30 saved alert scenarios as evals, cost and token limits, guardrails. | Evals, observability, context engineering, memory. |
| 6 | Angular dashboard: positions, alert history, agent run inspector. | Making agent behaviour visible; portfolio piece for interviews. |

Phases 0, 3, 4 and 5 carry most of the AI learning. Phases 1, 2 and 6 are familiar plumbing and should stay small.

## Revised timeline: mid-January target (set 2026-12-26)

Goal: a project ready for the resume by about Jan 17, 2027, for India applications in Jan–Feb. Needs about 40 hours over 3 weeks (roughly 13 hours a week). Plumbing is cut to the minimum; the AI phases stay.

| Dates | Work | Hours |
|---|---|---|
| Dec 27 – Jan 1 | Finish Phase 0 in Python: `tools.py`, `run_agent`, guardrails, exercises, LEARNINGS | 6–8 |
| Jan 2 – Jan 5 | Phases 1+2, slim: paper IB Gateway (read-only, delayed prices), positions, one daily-%-move rule with cooldown, ntfy notification. If Gateway setup eats more than 4h, switch to recorded prices and keep moving | 10 |
| Jan 6 – Jan 12 | Phase 4 core: LangGraph graph of classify vs SPY → news → explain + severity → route (log or notify) | 14 |
| Jan 13 – Jan 17 | Phase 5 lite: tracing, 8–10 eval scenarios, prompt-injection guard on news text; README and demo recording | 10 |

Deferred until after mid-January: Phase 3 (MCP server), checkpointing and human approval in Phase 4, the full eval set, and Phase 6 (Angular dashboard and agent run inspector).

## Original timeline

Originally about 14 weeks at 8–10 hours a week (roughly 125 hours), finishing around February 20, 2027. Two changes since: Phase 0 started on Nov 27 instead of Nov 14, and tutor mode adds roughly 20% to the AI-heavy phases. Re-date the table once Phase 0 is finished and the real pace is known.

| Phase | Hours | Weeks | Original dates |
|---|---|---|---|
| 0. Hand-written agent loop | 10–12 | 1–2 | Nov 14 – Nov 22 |
| 1. IBKR connection | 18 | 2 | Nov 23 – Dec 6 |
| 2. Alert engine | 16 | 2 | Dec 7 – Dec 20 |
| 3. MCP server | 10 | 1 | Dec 21 – Dec 27 |
| 4. LangGraph agent | 28 | 3 | Dec 28 – Jan 17 |
| 5. Evals and observability | 26 | 3 | Jan 18 – Feb 7 |
| 6. Angular dashboard | 18 | 2 | Feb 8 – Feb 20 |

### Phase 0: Hand-written agent loop (10–12h)
1. Set up Python, get an API key, make a first Claude API call and read the raw response (1h)
2. Write schemas and descriptions for 3 fake tools (`get_positions`, `get_quote`, `get_news`) and a `run_tool` dispatcher (2h)
3. Write the loop: send messages, detect a tool request, run the tool, append the result, repeat until the model stops (3–4h)
4. Add a max-turn limit, tool error handling, and per-turn logging (2h)
5. Break it on purpose: vague tool descriptions, failing tools, long histories, prompt injection. Note what goes wrong (2h)
6. Explain the loop back, interview style (30 min)

### Phase 1: IBKR connection (18h)
1. Open a paper account, run IB Gateway in Docker with read-only API, get a first connection (4h)
2. Pull positions, cost basis, and account summary with `ib_async` (3h)
3. Subscribe to price streams and handle disconnects and reconnects (5h)
4. SQLite schema for positions and price snapshots, written on an interval (3h)
5. FastAPI endpoints for positions and prices (3h)

### Phase 2: Alert engine (16h)
1. Rule model and storage (3h)
2. Evaluator on each price tick: daily % move, threshold cross, drawdown from cost basis, portfolio P&L swing (5h)
3. Deduplication and cooldowns so one move doesn't fire 50 alerts (3h)
4. Telegram or ntfy notifier (2h)
5. Tests that replay recorded price series (3h)

### Phase 3: MCP server (10h)
1. MCP basics and a hello-world server with the Python SDK (2h)
2. Expose `get_positions`, `get_price_history`, `list_alerts`, `create_rule` (4h)
3. Connect it to Claude Desktop and iterate on tool names and descriptions until Claude uses them correctly (3h)
4. Write down what was learned about tool design (1h)

### Phase 4: LangGraph agent (28h)
1. LangGraph fundamentals; rebuild the Phase 0 loop as a graph (5h)
2. Design the state schema and graph on paper (2h)
3. Classify node: is the move stock-specific or market-wide, by comparing against SPY and the sector (4h)
4. News and earnings fetch tools (5h)
5. Explain and severity-score node with structured output (4h)
6. Conditional routing: low severity gets logged, high severity notifies (3h)
7. Checkpointing and a human-approval pause via Telegram (5h)

### Phase 5: Evals and observability (26h)
1. Tracing with Langfuse or LangSmith (4h)
2. Build the eval set: 20–30 saved alert scenarios with expected outcomes (6h)
3. Eval runner with code checks plus an LLM judge (6h)
4. Improve prompts and context using eval results (5h)
5. Cost limits, timeouts, fallbacks, and defending against instructions hidden in news text (5h)

### Phase 6: Angular dashboard (18h)
1. Scaffold and build a live positions table over WebSocket or SSE (6h)
2. Alert history and rule editor (5h)
3. Agent run inspector (4h): a step-by-step view of each run, showing every node visited, tools called and their status, retries and fallbacks, alerts suppressed by dedup/cooldown (and why), severity scores with reasoning, and news source links. Build it with accessible states throughout (WCAG 2.1, Axe-checked). The aim is to make the agent's behaviour transparent, not hide it behind a banner
4. README, demo recording, deployment (3h)

### Where it's likely to slip
- **Phase 1, step 1.** Gateway setup and 2FA are the most common place to lose a weekend.
- **Phase 5.** Evals are open-ended; stop at the hour budget.
- **The December holidays** fall in Phases 1–4 and could add free time or remove it.

## Risks to settle early

- **IB Gateway must stay running and requires regular re-login**, sometimes with 2FA. A Docker image with auto-restart (for example `gnzsnz/ib-gateway`) handles most of it, but it needs an always-on machine or a small VPS.
- **Live prices through the API need IBKR market data subscriptions.** Without them quotes are delayed, which is fine for learning.
- **Read-only permanently.** The app alerts and explains; it never trades.

## Status

- [x] Phase 0: hand-written agent loop (started Nov 27, finished Jan 1; steps 1–6 done, 30 tests passing, exercises 1–7 in LEARNINGS.md)
- [ ] Phase 1: IBKR connection and snapshots
- [ ] Phase 2: rule-based alert engine
- [ ] Phase 3: MCP server
- [ ] Phase 4: LangGraph alert agent
- [ ] Phase 5: evals and observability
- [ ] Phase 6: Angular dashboard

## Next step

Phase 1, step 1: open the paper account and run IB Gateway in Docker with "Read-Only API" on, then make a first connection with `ib_async`. 
# Phase 0 learnings

Write in your own words, as if explaining to a colleague. Short is fine; vague isn't.
If you can't answer something, that's the part to ask about.

## Step 1: the first call
- What is `content`, and why is it a list instead of a string?
Content holds the response from the LLM model. It is an array of message blocks wherein each message block contains a particular type of content like text, tool usage etc.

It is a list since the each content is an object and there can be more than one type of object. For example, an object for text, an object for tool use, an object for thinking. And these can be sent together as part of the content array at once.

- What values can `stop_reason` have? Which one will matter most for an agent, and why?
1. end_turn - natural stoppage. The response was complete
2. pause_turn - turn took too long and paused.
3. max_tokens - model response exceeded provided max_tokens limit
4. stop_sequence - one of the user provided stop sequences is hit
5. refusal - stopped due to a potential policy violation
6. tool_use - Model stopped to request one or more tools. This matters the most to an agent as the model provides the tool_use content that the agent can use to invoke the specific tools and send the response back to the model for further processing.
7. model_context_window_exceeded - model's context window has exceeded and stopped

- What does `usage` count? Why will it grow on every turn of a loop?
usage determines the model usage wrt tokens. It is not only limited to user's input and api response tokens as there will be other processes like caching tokens that are also counted for the usage and billing purposes.
The model is stateless i.e. it doesn't store previous conversation. So, we need to send the previous conversation as input in every consecutive model invocation. Hence, the input tokens increase in each turn and the usage count as well.

- TODO 5 asked "What did I just ask you?" in a fresh request. What happened? What does
  "the API is stateless" mean for a multi-turn conversation?
The model didn't remember what was asked in previous request as the model doesn't store previous conversation. Every time the model is invoked, we need to provide the previous conversation to the model so that it can read the conversation and provide the response. It is upto the developer to build the agent that can provide previous conversation content in each model invocation to make it conversational.

## Step 2: tools
- The model never runs a tool. So what does "tool calling" actually mean?
The model is exposed only to the tool name, description and tool's input schema. It never gets to see or access the tool function/code itself. The model requests the harness the tool it wants to be executed along with the tool input as per the tool's schema shared with the model. The agent has the tool execution code and executes the tool with the model's provided input. The result or the tool either success or failure is sent back to the model as string along with is_error attribute that indicates if there was an error with the tool call/execution. Importantly, the agent should never raise exception as it will result in the agent code to stop and conversation ends.

- What did you put in each description, and why?
What the tool does, What are it's inputs and outputs, when to call it. We need to describe in a way that clarifies the model on what the tool is, when and how to invoke. 
In get_quote, the description mentions that input symbol should be ticker ans not a stock name. Also, mentions that model can refer to SPY for market standing. 

- Why does `run_tool` return errors instead of raising them?
Raising an error will end the conversation i.e. the agent code exits. Providing the error details as response to the model will help the model to understand the error and fix it for the next tool call.

Why does one broad except belong in run_tool instead of guards inside each tool?
Exceptions are bubbled up the call stack i.e. if an exception is not caught in a function then python automatically propagates it to it's caller function. It will go on until an exception handling is met or the program exits. run_tool is the parent function that calls all tools, so handling exception here will be smoother way. Also, it catches unknown exceptions as we use parent Exception class of which the majority of the other exceptions are subclasses. And one place to handle all exceptions is the better way. We place the custom tool specific exception inside the tool like we did for get_quote wherein we raise exception if quote is not available for given symbol and along with it we provide the list of symbols we have quotes for.


## Step 3: the loop
- Draw the messages list after a two-tool, three-turn run. Role of each message?
messages = [
  {
    "role": "user",
    content: "How is NVDA doing?"
  },
  {
    "role": "assistant",
    content: [
      {
        "type": "tool_use",
        "name": "get_quote",
        "input": {symbol: "NVDA"},
        "id": 112233
      },
      {
        "type": "tool_use",
        "name": "get_news",
        "input": {symbol: "NVDA", limit: 2},
        "id": 223344
      }
    ]
  },
  {
    "role": "user",
    content: [
      {
        "type": "tool_result",
        "content": {
          "symbol": "NVDA"
          "last": 131.60, 
          "prev_close": 124.30,
          change_pct: 5.87
        },
        "tool_use_id": 112233
      },
      {
        "type": "tool_result",
        "content": [
          "Chipmakers rally after strong data-center demand outlook",
          "Analysts raise price targets ahead of next earnings",
        ],
        "tool_use_id": 223344
      }
    ]
  },
  {
    "role": "assistant",
    content: [
      {
        "type": "tool_use",
        "name": "get_quote",
        "input": {symbol: "SPY"},
        "id": 552233
      },
      {
        "type": "tool_use",
        "name": "get_news",
        "input": {symbol: "SPY", limit: 1},
        "id": 553344
      }
    ]
  },
  {
    "role": "user",
    content: [
      {
        "type": "tool_result",
        "content": {
          "symbol": "SPY"
          "last": 598.10, 
          "prev_close": 600.40,
          "change_pct": -0.38
        },
        "tool_use_id": 552233
      },
      {
        "type": "tool_result",
        "content": [],
        "tool_use_id": 553344
      }
    ]
  },
  {
    "role": "assistant",
    content: [
      {
        "type": "text",
        "text": "NVDA is doing good. It is up by 5.87% compared to prev close even with today's slightly unsteady market!"
      }
    ]
  }
]

Role of each message:
1. user: Sends a question about how NVDA is doing
2. assistant: Asks for tool usage to get quote and news for NVDA
3. user: Harness(run_tool) sends the tool results as user - NVDA stats and news
4. assistant: Asks for tool usage to get quote and news for SPY to refer the market change
5. user: Harness(run_tool) sends tool results as user - SPY stats and empty news as it's unavailable
6. assistant: Answers back with NVDA is up by 5% and doing well

- Why must every `tool_result` carry a `tool_use_id`?
tool_use_id is the unique identifier for the particular tool request. When the tool result is sent to the assistant, this tool_use_id is sent along to indicate the tool result belong to the particular tool request.

- Why do parallel tool results go back in one message, not one each?
The tool results are sent as part of a single user turn. Sending each tool result separately will create the issue with the turn order - user -> assistant -> user -> assistant.
Also, the assistant would not have complete information it requested if the results are sent one after another.

- How does your loop know it's finished?
A couple of stopping points for the loop to exit:
1. max_turns limit is reached. The loop has executed nax_turns times
2. any stop_reason other than tool_use (as tool_use is the only reason to continue the loop)

- Sample run of agent.py
python agent.py "How is NVDA doing?"

assistant> NVDA is up about 5.87%. It's at $131.60, and the previous close was $124.30.

The news points to two likely reasons:
- Chipmakers rallied after a strong data-center demand outlook.
- Analysts raised their price targets ahead of the next earnings report.
   [end_turn · 3 turn(s) · 4410 in / 230 out tokens]

## Step 4: guard rails
- Why `max_turns`? What could happen without it?
max_turns sets the maximum iterations or calls to model. This sets a threshold to stop infinite tool calling when a tool is broken and doesn't provide any error information or when the model keeps requesting tools. This alse prevents over usage of model resources. when turns reach max_turns, the agent loop exits and informs that max turns reached (stop reason)

- Why roll history back on a failure instead of keeping what's there?
A failure indicates an incomplete result sometimes incomplete tool results for previously requested tool. So, keeping the whole history would fail the next prompt as the API will be looking for the tool result that's not present. Reverting to how the messages was before ensures that it starts clean.

- What does your log let you see that the final answer doesn't?
Turn details and tool call details. Number of turns taken, input and output tokens, tools called and with the inputs and results. It helps undestand what decisions were made to reach the solution or what resulted in the failure.

- chat mode sample:
python agent.py how is AAPL doing?
zsh: no matches found: doing?
((.venv) ) dhavan.shekarappa@Dhavans-MacBook-Pro phase0-agent-loop % python agent.py                   
Chat mode (claude-sonnet-5-5). History is kept between questions. Type 'quit' to exit.

you> how is nvda doing?
turn number: 1  stop_reason: tool_use   tokens 1359 in / 53 out
tool name: get_quote    input: {'symbol': 'NVDA'}       clipped result: {"symbol": "NVDA", "last": 131.6, "prev_close": 124.3, "chan
turn number: 2  stop_reason: tool_use   tokens 1459 in / 85 out
tool name: get_news     input: {'symbol': 'NVDA'}       clipped result: ["Chipmakers rally after strong data-center demand outlook",
turn number: 3  stop_reason: end_turn   tokens 1590 in / 103 out

assistant> NVDA is up today. It last traded at $131.60, compared with a previous close of $124.30, a gain of 5.87%.

The news points to two likely reasons:
- Chipmakers rallied after a strong outlook for data-center demand.
- Analysts raised their price targets ahead of the next earnings report.
   [end_turn · 3 turn(s) · 4408 in / 241 out tokens]
   history: 6 messages

you>

## Step 5: exercises
For each: what happened, why, and what you'd change in a real product.

1. Normal run:
2. Vague descriptions:
3. Failing tool:
4. Bad input:
5. Turn limit:
6. Long history (include your token numbers):
7. Prompt injection:
8. Added tool (optional):

## Explain it back (step 6)
Answer out loud first, then write it down.
1. What is an agent? What is a harness? Where does one end and the other begin?
2. Walk through one question end to end, from user input to final answer.
3. What decides which tool gets called: your code or the model? Prove it from your logs.
4. Name three ways this agent can fail, and what guards against each.
5. If you were given a new problem tomorrow, say "an agent that triages support emails",
   what would you build first, and what would its tools be?

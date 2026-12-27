import Anthropic from '@anthropic-ai/sdk';

const MAX_TURNS = 10;
const MAX_TOKENS = 1024;

// Initialize client
const client = new Anthropic();

// Initialize first message
const messages: Anthropic.MessageParam[] = [{
    role: 'user',
    content: 'Hello Claude! How is NVDA doing with respect to Market?'
}];

// Define tools - Get quote tool
const tools: Anthropic.Tool[] = [
    {
        name: 'getQuote',
        description: 'Get the latest traded price for a stock ticker. Use when the user asks for a stock price. Call SPY ticker as a reference to get the whole market status.',
        input_schema: {
            type: 'object',
            properties: {
                ticker: {
                    type: 'string',
                    description: 'Ticker symbol of the stock. Eg: NVDA for Stock NVIDIA'
                }
            },
            required: ['ticker']
        }
    }
];

// Define getQuote function
function getQuote(ticker: string): { res: number | null, is_error: boolean } {
    try {
        // Invoke the API to get the actual last traded price of the ticker
        console.log(ticker);
        return {
            res: 120.00,
            is_error: false
        }
    } catch (e) {
        return {
            res: null,
            is_error: true
        }
    }
}

// Send the request and get the AI response
let response = await client.messages.create({
    model: 'claude-sonnet-5-5',
    max_tokens: MAX_TOKENS,
    messages: messages,
    tools: tools,
    tool_choice: { type: 'auto', disable_parallel_tool_use: true }
});

// Display all the messages
displayMessages(response.content);

let turns = 0;

while (response.stop_reason === 'tool_use' && turns < MAX_TURNS) {
    // Get the tool block from the response content
    const toolUse = response.content.find((block): block is Anthropic.ToolUseBlock => block.type === 'tool_use');

    if (!toolUse) {
        throw new Error(`No tool use requested. Stop reason ${response.stop_reason}`);
    }

    // Invoke tool with the input from toolUse
    const toolResult = getQuote((toolUse.input as {ticker: string}).ticker);

    messages.push(
        {
            role: 'assistant',
            content: response.content
        },
        {
            role: 'user',
            content: [{
                type: 'tool_result',
                content: JSON.stringify(toolResult.res),
                is_error: toolResult.is_error,
                tool_use_id: toolUse.id
            }]
        }
    );

    response = await client.messages.create({
        model: 'claude-sonnet-5-5',
        max_tokens: 500,
        tools: tools,
        tool_choice: { type: 'auto', disable_parallel_tool_use: true },
        messages: messages
    });

    displayMessages(response.content);

    turns++;
}

if (response.stop_reason === 'end_turn') {
    console.log('successful end');
} else if (response.stop_reason === 'tool_use') {
    console.log('Max turns reached.');
} else {
    console.log(`Unexpected end: ${response.stop_reason}`);
}

// push latest response to the messages array only if the AI has successful end. 
// If it has tool_use then adding it will fail if we invoke the AI since there is no tool result attached.
if (response.stop_reason === 'end_turn') {
    messages.push({
        role: 'assistant',
        content: response.content
    });
}

function displayMessages(content: Anthropic.ContentBlock[]) {
    content.forEach(block => {
        if (block.type === 'text') {
            console.log(`Assistant: ${block.text}`);
        }
        if (block.type === 'tool_use') {
            console.log(`Tool requested: ${block.name}`);
        }
    });
}

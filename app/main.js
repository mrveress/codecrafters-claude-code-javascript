import OpenAI from "openai";
import { loadConfig } from "./lib/config.js";
import { CHAT_TOOLS } from "./lib/openaiTools.js";
import { runFunctionToolCall } from "./lib/toolHandlers.js";

function createClient(config) {
  return new OpenAI({
    apiKey: config.apiKey,
    baseURL: config.baseURL,
  });
}

function modelForConfig(config) {
  return config.isFree ? "z-ai/glm-4.5-air:free" : "anthropic/claude-haiku-4.5";
}

function recordToolOutcome(messages, toolCallId, content) {
  console.error(content);
  messages.push({
    role: "tool",
    tool_call_id: toolCallId,
    content,
  });
}

function processToolCalls(messages, toolCalls) {
  for (const toolCall of toolCalls) {
    const outcome = runFunctionToolCall(toolCall);
    if (outcome) {
      recordToolOutcome(messages, outcome.toolCallId, outcome.content);
    }
  }
}

function finishTurnIfDone(choice) {
  const message = choice.message;
  console.error(message.content);
  if (message.content) {
    console.log(message.content);
  }
  return choice.finish_reason === "stop" || !message.content;
}

async function runChatTurn(client, config, messages) {
  const response = await client.chat.completions.create({
    model: modelForConfig(config),
    messages,
    tools: CHAT_TOOLS,
  });

  if (!response.choices?.length) {
    throw new Error("no choices in response");
  }

  return response.choices[0];
}

async function runAgentLoop(client, config, messages) {
  while (true) {
    const choice = await runChatTurn(client, config, messages);
    const message = choice.message;

    messages.push(message);

    if (message.tool_calls?.length) {
      processToolCalls(messages, message.tool_calls);
    } else if (finishTurnIfDone(choice)) {
      break;
    }
  }
}

async function main() {
  const config = loadConfig();
  const client = createClient(config);
  const messages = [{ role: "user", content: config.prompt }];

  await runAgentLoop(client, config, messages);
}

main();

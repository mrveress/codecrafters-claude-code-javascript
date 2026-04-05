import OpenAI from "openai";
import dotenv from "dotenv";
import fs from "fs";
import child_process from "child_process";

async function main() {
  const [, , flag, prompt] = process.argv;
  dotenv.config({ quiet: true });
  const apiKey = process.env.OPENROUTER_API_KEY;
  const isFree = process.env.USE_FREE;
  const baseURL =
    process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1";

  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not set");
  }
  if (flag !== "-p" || !prompt) {
    throw new Error("error: -p flag is required");
  }

  const client = new OpenAI({
    apiKey: apiKey,
    baseURL: baseURL,
  });

  const messages = [{ role: "user", content: prompt }];

  const tools = [
    {
      type: "function",
      function: {
        name: "Read",
        description: "Read and return the contents of a file",
        parameters: {
          type: "object",
          properties: {
            file_path: {
              type: "string",
              description: "The path to the file to read"
            }
          },
          required: ["file_path"]
        }
      }
    },
    {
      type: "function",
      function: {
        name: "Write",
        description: "Write content to a file",
        parameters: {
          type: "object",
          required: ["file_path", "content"],
          properties: {
            file_path: {
              type: "string",
              description: "The path of the file to write to"
            },
            content: {
              type: "string",
              description: "The content to write to the file"
            }
          }
        }
      }
    },
    {
      type: "function",
      function: {
        name: "Bash",
        description: "Execute a shell command",
        parameters: {
          type: "object",
          required: ["command"],
          properties: {
            command: {
              type: "string",
              description: "The command to execute"
            }
          }
        }
      }
    }
  ];

  while (true) {
    const response = await client.chat.completions.create({
      model: isFree ? "z-ai/glm-4.5-air:free" : "anthropic/claude-haiku-4.5",
      messages: messages,
      tools: tools
    });

    if (!response.choices || response.choices.length === 0) {
      throw new Error("no choices in response");
    }

    // You can use print statements as follows for debugging, they'll be visible when running tests.
    //console.error("Logs from your program will appear here!");

    messages.push(response.choices[0].message);

    if (response.choices[0].message.tool_calls && response.choices[0].message.tool_calls.length > 0) {
      for (const toolCall of response.choices[0].message.tool_calls) {
        if (toolCall.type === "function") {
          if (toolCall.function.name === "Read") {
            const args = JSON.parse(toolCall.function.arguments);
            const fileConent = fs.readFileSync(args.file_path, {encoding: "utf8"});
            console.error(fileConent);
            messages.push({
              role: "tool",
              tool_call_id: toolCall.id,
              content: fileConent
            });
          } else if (toolCall.function.name === "Write") {
            const args = JSON.parse(toolCall.function.arguments);
            let result;
            try {
              fs.writeFileSync(args.file_path, args.content, {encoding: "utf8"})
              result = 'File was written to ' + args.file_path;
            } catch (e) {
              result = 'File was not written to ' + args.file_path + '; Error details: ' + JSON.stringify(e);
            } finally {
              console.error(result);
              messages.push({
                role: "tool",
                tool_call_id: toolCall.id,
                content: result
              });
            }
          } else if (toolCall.function.name === "Bash") {
            const args = JSON.parse(toolCall.function.arguments);
            const result = child_process.execSync(args.command).toString();
            console.error(result);
            messages.push({
              role: "tool",
              tool_call_id: toolCall.id,
              content: result
            });
          }
        }
      }
    } else {
      console.error(response.choices[0].message.content);
      if (response.choices[0].message.content) {
        console.log(response.choices[0].message.content);
      }
      if (response.choices[0].finish_reason === "stop" || !response.choices[0].message.content) {
        break;
      }
    }
  }
}

main();

import fs from "fs";
import child_process from "child_process";

const HANDLERS = {
  Read(args) {
    return fs.readFileSync(args.file_path, { encoding: "utf8" });
  },

  Write(args) {
    try {
      fs.writeFileSync(args.file_path, args.content, { encoding: "utf8" });
      return `File was written to ${args.file_path}`;
    } catch (e) {
      return `File was not written to ${args.file_path}; Error details: ${JSON.stringify(e)}`;
    }
  },

  Bash(args) {
    return child_process.execSync(args.command).toString();
  },
};

export function runFunctionToolCall(toolCall) {
  if (toolCall.type !== "function") {
    return null;
  }

  const name = toolCall.function.name;
  const handler = HANDLERS[name];
  if (!handler) {
    return null;
  }

  const args = JSON.parse(toolCall.function.arguments);
  const content = handler(args);

  return { toolCallId: toolCall.id, content };
}

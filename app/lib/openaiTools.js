function tool(name, description, parameters) {
  return {
    type: "function",
    function: {
      name,
      description,
      parameters: {
        type: "object",
        ...parameters,
      },
    },
  };
}

export const CHAT_TOOLS = [
  tool("Read", "Read and return the contents of a file", {
    properties: {
      file_path: {
        type: "string",
        description: "The path to the file to read",
      },
    },
    required: ["file_path"],
  }),
  tool("Write", "Write content to a file", {
    required: ["file_path", "content"],
    properties: {
      file_path: {
        type: "string",
        description: "The path of the file to write to",
      },
      content: {
        type: "string",
        description: "The content to write to the file",
      },
    },
  }),
  tool("Bash", "Execute a shell command", {
    required: ["command"],
    properties: {
      command: {
        type: "string",
        description: "The command to execute",
      },
    },
  }),
];

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { tools, run } from "./tools.js";
const server = new McpServer({ name: "javascriptmusic", version: "1.0.0" });
for (const [name, tool] of Object.entries(tools)) {
  server.registerTool(
    "music_" + name,
    {
      description: tool.description,
      inputSchema: tool.input,
      annotations: {
        readOnlyHint: !!tool.read,
        destructiveHint: false,
        idempotentHint: !!tool.read,
        openWorldHint: false,
      },
    },
    async (args) => {
      try {
        const result = await run(name, args);
        return {
          content: [{ type: "text", text: JSON.stringify(result) }],
          structuredContent: result,
        };
      } catch (error) {
        return {
          isError: true,
          content: [{ type: "text", text: error.message }],
        };
      }
    },
  );
}
await server.connect(new StdioServerTransport());

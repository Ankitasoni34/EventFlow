
const { McpServer, createMcpHandler } = require("@modelcontextprotocol/server");
const { serveStdio } = require("@modelcontextprotocol/server/stdio");
const { createMcpExpressApp } = require("@modelcontextprotocol/express");
const { toNodeHandler } = require("@modelcontextprotocol/node");
const { createClient } = require("@supabase/supabase-js");
const { z } = require("zod/v4");
const path = require("path");
const crypto = require("crypto");

require("dotenv").config({
  path: path.join(__dirname, ".env")
});

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) {
  console.error("Missing Supabase environment variables.");
  process.exit(1);
}

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY
);

function createServer() {
  const server = new McpServer({
    name: "eventflow",
    version: "1.0.0"
  });

  server.registerTool("list_events", {
    description: "List all events in EventFlow."
  }, async () => {
    const { data, error } = await supabase
      .from("events").select("*")
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);

    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }]
    };
  });

  server.registerTool("create_event", {
    description: "Create a new event in EventFlow.",
    inputSchema: z.object({
      name: z.string().min(1),
      date: z.string(),
      seats: z.number().int().positive(),
      description: z.string()
    })
  }, async ({ name, date, seats, description }) => {
    const { data, error } = await supabase
      .from("events")
      .insert([{ name, date, seats, description, status: "Draft" }])
      .select().single();

    if (error) throw new Error(error.message);

    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }]
    };
  });

  server.registerTool("update_event", {
    description: "Update an event using its ID.",
    inputSchema: z.object({
      id: z.number(),
      name: z.string().min(1).optional(),
      date: z.string().optional(),
      seats: z.number().int().positive().optional(),
      description: z.string().optional(),
      status: z.enum(["Draft", "Published"]).optional()
    }).refine(
      value => Object.keys(value).some(key => key !== "id"),
      { message: "Provide at least one field to update." }
    )
  }, async ({ id, ...updates }) => {
    const { data, error } = await supabase
      .from("events").update(updates)
      .eq("id", id).select().single();

    if (error) throw new Error(error.message);

    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }]
    };
  });

  server.registerTool("delete_event", {
    description: "Delete an event using its ID.",
    inputSchema: z.object({
      id: z.number()
    })
  }, async ({ id }) => {
    const { data, error } = await supabase
      .from("events").delete()
      .eq("id", id).select().single();

    if (error) throw new Error(error.message);

    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }]
    };
  });

  return server;
}

// Local Claude Desktop: stdio
if (process.env.TRANSPORT !== "http") {
  serveStdio(createServer);
} else {
  // Remote Claude: authenticated Streamable HTTP
  const token = process.env.MCP_AUTH_TOKEN;

  if (!token || token.length < 32) {
    console.error("MCP_AUTH_TOKEN must contain at least 32 characters.");
    process.exit(1);
  }

  const handler = createMcpHandler(createServer);
  const app = createMcpExpressApp({ host: "0.0.0.0" });
  const nodeHandler = toNodeHandler(handler);

  app.all("/mcp", (req, res) => {
    const auth = req.headers.authorization || "";
    const suppliedToken = auth.startsWith("Bearer ")
      ? auth.slice(7)
      : "";

    const valid =
      suppliedToken.length === token.length &&
      crypto.timingSafeEqual(
        Buffer.from(suppliedToken),
        Buffer.from(token)
      );

    if (!valid) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    nodeHandler(req, res, req.body);
  });

  const PORT = process.env.PORT || 3001;

  app.listen(PORT, "0.0.0.0", () => {
    console.error(`EventFlow remote MCP running on port ${PORT}`);
  });
}

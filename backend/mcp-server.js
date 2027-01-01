
const { McpServer } = require("@modelcontextprotocol/server");
const { serveStdio } = require("@modelcontextprotocol/server/stdio");
const { createClient } = require("@supabase/supabase-js");
const { z } = require("zod/v4");
const path = require("path");

require("dotenv").config({
  path: path.join(__dirname, ".env")
});

// Check environment variables
if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) {
  console.error("Missing Supabase environment variables.");
  process.exit(1);
}

// Supabase connection
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY
);

// Create MCP server
function createServer() {
  const server = new McpServer({
    name: "eventflow",
    version: "1.0.0"
  });

  // 1. List all events
  server.registerTool(
    "list_events",
    {
      description: "List all events in EventFlow."
    },
    async () => {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw new Error(error.message);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(data, null, 2)
          }
        ]
      };
    }
  );

  // 2. Create event
  server.registerTool(
    "create_event",
    {
      description: "Create a new event in EventFlow.",
      inputSchema: z.object({
        name: z.string().min(1),
        date: z.string(),
        seats: z.number().int().positive(),
        description: z.string()
      })
    },
    async ({ name, date, seats, description }) => {
      const { data, error } = await supabase
        .from("events")
        .insert([{
          name,
          date,
          seats,
          description,
          status: "Draft"
        }])
        .select()
        .single();

      if (error) throw new Error(error.message);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(data, null, 2)
          }
        ]
      };
    }
  );

  // 3. Update event
  server.registerTool(
    "update_event",
    {
      description: "Update an event using its ID.",
      inputSchema: z.object({
        id: z.number(),
        name: z.string().min(1).optional(),
        date: z.string().optional(),
        seats: z.number().int().positive().optional(),
        description: z.string().optional(),
        status: z.enum(["Draft", "Published"]).optional()
      }).refine(
        (value) => Object.keys(value).some(key => key !== "id"),
        { message: "Provide at least one field to update." }
      )
    },
    async ({ id, ...updates }) => {
      const { data, error } = await supabase
        .from("events")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw new Error(error.message);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(data, null, 2)
          }
        ]
      };
    }
  );

  // 4. Delete event
  server.registerTool(
    "delete_event",
    {
      description: "Delete an event using its ID.",
      inputSchema: z.object({
        id: z.number()
      })
    },
    async ({ id }) => {
      const { data, error } = await supabase
        .from("events")
        .delete()
        .eq("id", id)
        .select()
        .single();

      if (error) throw new Error(error.message);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(data, null, 2)
          }
        ]
      };
    }
  );

  return server;
}

// Start MCP server using stdio
serveStdio(createServer);

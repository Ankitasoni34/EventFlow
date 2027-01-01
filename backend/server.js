
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { createClient } = require("@supabase/supabase-js");

const app = express();

app.use(cors());
app.use(express.json());

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY
);

app.get("/", (req, res) => {
  res.send("EventFlow Backend is running!");
});

// Get events from Supabase
app.get("/api/events", async (req, res) => {
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Supabase GET error:", error);
    return res.status(500).json({ error: error.message });
  }

  res.json(data);
});

// Save event to Supabase
app.post("/api/events", async (req, res) => {
  const { name, date, seats, description, status } = req.body;

  const { data, error } = await supabase
    .from("events")
    .insert([{
      name,
      date,
      seats,
      description,
      status: status || "Draft"
    }])
    .select()
    .single();

  if (error) {
    console.error("Supabase INSERT error:", error);
    return res.status(500).json({ error: error.message });
  }

  res.status(201).json(data);
});

// Update event
app.patch("/api/events/:id", async (req, res) => {
  const { data, error } = await supabase
    .from("events")
    .update(req.body)
    .eq("id", req.params.id)
    .select()
    .single();

  if (error) {
    console.error("Supabase UPDATE error:", error);
    return res.status(500).json({ error: error.message });
  }

  res.json(data);
});

// Delete event
app.delete("/api/events/:id", async (req, res) => {
  const { data, error } = await supabase
    .from("events")
    .delete()
    .eq("id", req.params.id)
    .select();

  if (error) {
    console.error("Supabase DELETE error:", error);
    return res.status(500).json({ error: error.message });
  }

  if (!data.length) {
    return res.status(404).json({ message: "Event not found" });
  }

  res.json({ message: "Event deleted successfully" });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`EventFlow backend running on port ${PORT}`);
});
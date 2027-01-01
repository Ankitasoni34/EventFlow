
import { useState, useEffect } from "react";
import "./App.css";

const API = "https://eventflow-backend-jugx.onrender.com/api/events";

function App() {
  const [events, setEvents] = useState([]);
  const [activeTab, setActiveTab] = useState("Dashboard");
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [seats, setSeats] = useState(50);
  const [description, setDescription] = useState("");

  async function fetchEvents() {
    try {
      const response = await fetch(API);
      if (!response.ok) throw new Error("Failed to load events");
      const data = await response.json();
      setEvents(data);
    } catch (error) {
      console.error("Error loading events:", error);
    }
  }

  useEffect(() => {
    fetchEvents();
  }, []);

  async function createEvent(e) {
    e.preventDefault();

    try {
      const response = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          date,
          seats: Number(seats),
          description,
          status: "Draft"
        })
      });

      if (!response.ok) throw new Error("Could not create event");

      await fetchEvents();
      setName("");
      setDate("");
      setSeats(50);
      setDescription("");
      setShowForm(false);
    } catch (error) {
      alert("Unable to create event.");
      console.error(error);
    }
  }

  async function publishEvent(id) {
    try {
      const response = await fetch(`${API}/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Published" })
      });

      if (!response.ok) throw new Error("Could not publish event");
      await fetchEvents();
    } catch (error) {
      alert("Unable to publish event.");
      console.error(error);
    }
  }

  async function deleteEvent(id) {
    if (!window.confirm("Are you sure you want to delete this event?")) {
      return;
    }

    try {
      const response = await fetch(`${API}/${id}`, {
        method: "DELETE"
      });

      if (!response.ok) throw new Error("Could not delete event");
      await fetchEvents();
    } catch (error) {
      alert("Unable to delete event.");
      console.error(error);
    }
  }

  function renderEventList() {
    if (events.length === 0) {
      return <p>No events available. Create your first event!</p>;
    }

    return events.map(event => (
      <div className="event-card" key={event.id}>
        <div>
          <h3>{event.name}</h3>
          <p>{event.date} · {event.seats} seats</p>
          <p>{event.description}</p>
          <span className={event.status === "Published" ? "published" : "draft"}>
            {event.status}
          </span>
        </div>

        <div className="actions">
          {event.status === "Draft" && (
            <button onClick={() => publishEvent(event.id)}>
              Publish
            </button>
          )}
          <button className="delete" onClick={() => deleteEvent(event.id)}>
            Delete
          </button>
        </div>
      </div>
    ));
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <h2>EventFlow.</h2>

        <p className="menu-title">WORKSPACE</p>

        {["Dashboard", "Events", "Registrations", "Settings"].map(item => (
          <button
            key={item}
            className={activeTab === item ? "active-menu" : "menu-item"}
            onClick={() => {
              setActiveTab(item);
              setShowForm(false);
            }}
          >
            {item === "Dashboard" && "▦ "}
            {item === "Events" && "▣ "}
            {item === "Registrations" && "♙ "}
            {item === "Settings" && "⚙ "}
            {item}
          </button>
        ))}
      </aside>

      <main className="main">
        <header className="header">
          <div>
            <h1>{activeTab}</h1>
            <p>
              {activeTab === "Dashboard" && "Manage your events in one place."}
              {activeTab === "Events" && "Create and manage your events."}
              {activeTab === "Registrations" && "Manage event registrations."}
              {activeTab === "Settings" && "Application information and settings."}
            </p>
          </div>

          {(activeTab === "Dashboard" || activeTab === "Events") && (
            <button onClick={() => setShowForm(!showForm)}>
              {showForm ? "Close Form" : "+ Create Event"}
            </button>
          )}
        </header>

        {activeTab === "Dashboard" && (
          <>
            <section className="stats">
              <div className="stat-card">
                <p>Total Events</p>
                <h2>{events.length}</h2>
              </div>

              <div className="stat-card">
                <p>Published Events</p>
                <h2>{events.filter(e => e.status === "Published").length}</h2>
              </div>

              <div className="stat-card">
                <p>Draft Events</p>
                <h2>{events.filter(e => e.status === "Draft").length}</h2>
              </div>
            </section>

            {showForm && (
              <form className="event-form" onSubmit={createEvent}>
                <h2>Create New Event</h2>
                <input placeholder="Event name" value={name}
                  onChange={e => setName(e.target.value)} required />
                <input type="date" value={date}
                  onChange={e => setDate(e.target.value)} required />
                <input type="number" min="1" value={seats}
                  onChange={e => setSeats(e.target.value)} required />
                <textarea placeholder="Event description" value={description}
                  onChange={e => setDescription(e.target.value)} required />
                <button type="submit">Save Event</button>
              </form>
            )}

            <section className="events-section">
              <h2>Recent Events</h2>
              {renderEventList()}
            </section>
          </>
        )}

        {activeTab === "Events" && (
          <>
            {showForm && (
              <form className="event-form" onSubmit={createEvent}>
                <h2>Create New Event</h2>
                <input placeholder="Event name" value={name}
                  onChange={e => setName(e.target.value)} required />
                <input type="date" value={date}
                  onChange={e => setDate(e.target.value)} required />
                <input type="number" min="1" value={seats}
                  onChange={e => setSeats(e.target.value)} required />
                <textarea placeholder="Event description" value={description}
                  onChange={e => setDescription(e.target.value)} required />
                <button type="submit">Save Event</button>
              </form>
            )}

            <section className="events-section">
              <h2>All Events ({events.length})</h2>
              {renderEventList()}
            </section>
          </>
        )}

        {activeTab === "Registrations" && (
          <section className="event-form">
            <h2>Registrations</h2>
            <p>There are currently no registration records to display.</p>
            <p>Registration management can be connected when a registration
              table and API are added to the backend.</p>
          </section>
        )}

        {activeTab === "Settings" && (
          <section className="event-form">
            <h2>Application Settings</h2>
            <p><strong>Application:</strong> EventFlow</p>
            <p><strong>Platform:</strong> Event Management System</p>
            <p><strong>Database:</strong> Supabase</p>
            <p><strong>AI Integration:</strong> Claude Desktop via MCP</p>
            <p><strong>Version:</strong> 1.0.0</p>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;

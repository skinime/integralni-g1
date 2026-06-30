import React, { useCallback, useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const initialForm = {
  student_name: "",
  computer_number: "",
  problem_description: "",
  priority: "medium"
};

export default function App() {
  const [databaseStatus, setDatabaseStatus] = useState("checking");
  const [form, setForm] = useState(initialForm);
  const [requests, setRequests] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  const checkDatabaseStatus = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/health`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error("Health check failed.");
      }

      if (data.database === "available") {
        setDatabaseStatus("connected");
      } else {
        setDatabaseStatus("disconnected");
      }
    } catch {
      setDatabaseStatus("disconnected");
    }
  }, []);

  const loadRequests = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/requests`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Nije moguće učitati zahteve.");
      }

      setRequests(data.requests || []);
    } catch (error) {
      setStatus(error.message);
    }
  }, []);

  useEffect(() => {
    loadRequests();
    checkDatabaseStatus();

    const intervalId = setInterval(() => {
      checkDatabaseStatus();
    }, 5000);

    return () => clearInterval(intervalId);
  }, [loadRequests, checkDatabaseStatus]);

  function updateField(event) {
    const { name, value } = event.target;

    setForm((currentForm) => ({
      ...currentForm,
      [name]: value
    }));
  }

  async function submitRequest(event) {
    event.preventDefault();

    setLoading(true);
    setStatus("");

    try {
      const response = await fetch(`${API_URL}/requests`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(form)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Nije moguće kreirati zahtev.");
      }

      setForm(initialForm);
      setStatus("Zahtev je uspešno poslat.");

      await loadRequests();
      await checkDatabaseStatus();
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  function renderDatabaseStatus() {
    if (databaseStatus === "checking") {
      return "Provera konekcije sa bazom";
    }

    if (databaseStatus === "connected") {
      return "Baza je povezana";
    }

    return "Baza nije povezana";
  }

  return (
    <main className="page">
      <header className="hero">
        <div>
          <p className="eyebrow">Cloud infrastruktura i servisi</p>

          <h1>Service Request Tracker</h1>

          <p className="subtitle">
            Prijavite problem na vašem računaru.
          </p>
        </div>

        <div className="header-status">
          <div className={`database-status ${databaseStatus}`}>
            <span className="status-dot"></span>
            {renderDatabaseStatus()}
          </div>

          <div className="badge">G1</div>
        </div>
      </header>

      <section className="layout">
        <form className="card form-card" onSubmit={submitRequest}>
          <h2>Novi zahtev</h2>

          <label>
            Ime i prezime

            <input
              type="text"
              name="student_name"
              value={form.student_name}
              onChange={updateField}
              required
            />
          </label>

          <label>
            Broj računara

            <input
              type="text"
              name="computer_number"
              value={form.computer_number}
              onChange={updateField}
              placeholder="Primer: 50-21"
              required
            />
          </label>

          <label>
            Broj indeksa
            <input
              type="text"
              name="problem_description"
              value={form.problem_description}
              onChange={updateField}
              placeholder="Primer: 2022/1234"
              required
            />
          </label>

          <label>
            Prioritet

            <select
              name="priority"
              value={form.priority}
              onChange={updateField}
            >
              <option value="low">Nizak</option>
              <option value="medium">Srednji</option>
              <option value="high">Visok</option>
            </select>
          </label>

          <button type="submit" disabled={loading}>
            {loading ? "Slanje..." : "Podnesi zahtev"}
          </button>

          {status && (
            <p className="status">
              {status}
            </p>
          )}
        </form>

        <section className="card">
          <div className="list-heading">
            <h2>Poslati zahtevi</h2>

            <button
              type="button"
              className="secondary"
              onClick={loadRequests}
            >
              Osveži
            </button>
          </div>

          {requests.length === 0 ? (
            <p className="empty">
              Trenutno nema poslatih zahteva.
            </p>
          ) : (
            <div className="request-list">
              {requests.map((item) => (
                <article className="request-item" key={item.id}>
                  <div className="request-top">
                    <strong>{item.student_name}</strong>

                    <span className={`priority ${item.priority}`}>
                      {item.priority === "low" && "Nizak"}
                      {item.priority === "medium" && "Srednji"}
                      {item.priority === "high" && "Visok"}
                    </span>
                  </div>

                  <p>{item.problem_description}</p>

                  <small>
                    Računar: {item.computer_number}

                    {item.created_at
                      ? ` · ${new Date(item.created_at).toLocaleString()}`
                      : ""}
                  </small>
                </article>
              ))}
            </div>
          )}
        </section>
      </section>
    </main>
  );
}

import React, { useEffect, useMemo, useState } from "react";
import API from "./api";
import authAPI from "./authAPI";
import "./App.css";

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const emptyForm = {
  name: "",
  dosage: "",
  time: "",
  date: today(),
};

function getStatus(medicine) {
  if (medicine.taken) return "Taken";

  const scheduledDate = String(medicine.date || "").slice(0, 10);
  const now = new Date();
  const currentDate = today();

  if (scheduledDate > currentDate) return "Upcoming";
  if (scheduledDate < currentDate) return "Missed";

  const [hours, minutes] = (medicine.time || "00:00").split(":").map(Number);
  const scheduled = new Date();
  scheduled.setHours(hours, minutes, 0, 0);

  return scheduled > now ? "Upcoming" : "Due";
}

function formatDate(date) {
  if (!date) return "Not available";
  return new Date(date).toLocaleDateString();
}

function formatTakenAt(date) {
  if (!date) return "Time not available";
  return new Date(date).toLocaleString();
}

function App() {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || null;
    } catch {
      return null;
    }
  });

  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [authLoading, setAuthLoading] = useState(false);

  const [medicines, setMedicines] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [page, setPage] = useState("Dashboard");
  const [loading, setLoading] = useState(Boolean(token));
  const [saving, setSaving] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const fetchMedicines = async () => {
    try {
      setError("");
      const response = await API.get("/");
      const data = response.data;
      setMedicines(Array.isArray(data) ? data : data.medicines || []);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setToken(null);
        setUser(null);
        setMedicines([]);
        setError("Your session has expired. Please log in again.");
      } else {
        setError(
          err.response?.data?.message ||
          err.message ||
          "Could not load medicines. Check your backend."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchMedicines();
    } else {
      setLoading(false);
    }
  }, []);

  const showNotice = (message) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3000);
  };

  const handleAuthChange = (event) => {
    setAuthForm({
      ...authForm,
      [event.target.name]: event.target.value,
    });
  };

  const handleAuthSubmit = async (event) => {
    event.preventDefault();

    if (authLoading) return;

    setError("");

    if (
      authMode === "register" &&
      (!authForm.name.trim() || !authForm.email.trim() || !authForm.password)
    ) {
      setError("Please fill in all fields.");
      return;
    }

    if (authMode === "login" && (!authForm.email.trim() || !authForm.password)) {
      setError("Please enter your email and password.");
      return;
    }

    if (authMode === "register" && authForm.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setAuthLoading(true);

    try {
      const endpoint = authMode === "register" ? "/register" : "/login";

      const payload = authMode === "register"
        ? {
            name: authForm.name.trim(),
            email: authForm.email.trim(),
            password: authForm.password,
          }
        : {
            email: authForm.email.trim(),
            password: authForm.password,
          };

      const response = await authAPI.post(endpoint, payload);

      localStorage.setItem("token", response.data.token);
      localStorage.setItem("user", JSON.stringify(response.data.user));

      setToken(response.data.token);
      setUser(response.data.user);
      setAuthForm({ name: "", email: "", password: "" });
      setPage("Dashboard");
      setLoading(true);

      showNotice(
        authMode === "register"
          ? "Account created successfully!"
          : "Welcome back!"
      );

      await fetchMedicines();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Authentication failed. Please check your details and try again."
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken(null);
    setUser(null);
    setMedicines([]);
    setForm(emptyForm);
    setEditingId(null);
    setPage("Dashboard");
    setError("");
    setNotice("");
    setAuthMode("login");
    setSidebarOpen(false);
  };

  const handleChange = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    if (!form.name.trim() || !form.dosage.trim() || !form.time || !form.date) {
      setError("Please fill in all four fields.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const payload = {
        name: form.name.trim(),
        dosage: form.dosage.trim(),
        time: form.time,
        date: form.date,
      };

      if (editingId) {
        await API.put(`/${editingId}`, payload);
        showNotice("Medicine updated successfully!");
      } else {
        await API.post("/", payload);
        showNotice("Medicine saved successfully!");
      }

      setForm(emptyForm);
      setEditingId(null);
      await fetchMedicines();
      setPage("Medicines");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to save medicine. Check the backend."
      );
    } finally {
      setSaving(false);
    }
  };

  const editMedicine = (medicine) => {
    setEditingId(medicine._id);
    setForm({
      name: medicine.name || "",
      dosage: medicine.dosage || "",
      time: medicine.time || "",
      date: String(medicine.date || "").slice(0, 10) || today(),
    });
    setError("");
    setPage("Add Medicine");
  };

  const deleteMedicine = async (id) => {
    if (!window.confirm("Are you sure you want to delete this medicine?")) return;

    try {
      await API.delete(`/${id}`);
      await fetchMedicines();
      showNotice("Medicine deleted.");
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Could not delete medicine.");
    }
  };

  const markTaken = async (id) => {
    try {
      await API.put(`/${id}`, { taken: true });
      await fetchMedicines();
      showNotice("Medicine marked as taken!");
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Could not update medicine.");
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  };

  const stats = useMemo(() => {
    const todayMedicines = medicines.filter(
      (m) => String(m.date || "").slice(0, 10) === today()
    );

    const taken = todayMedicines.filter((m) => m.taken).length;

    return {
      total: todayMedicines.length,
      taken,
      pending: todayMedicines.length - taken,
      progress: todayMedicines.length
        ? Math.round((taken / todayMedicines.length) * 100)
        : 0,
    };
  }, [medicines]);

  const todayMedicines = medicines.filter(
    (m) => String(m.date || "").slice(0, 10) === today()
  );

  const history = medicines.filter((m) => m.taken);

  const navigate = (nextPage) => {
    setPage(nextPage);
    setSidebarOpen(false);
    setError("");
  };

  const navItems = [
    { name: "Dashboard", icon: "✦" },
    { name: "Medicines", icon: "▤" },
    { name: "Add Medicine", icon: "＋" },
    { name: "History", icon: "◷" },
  ];

  const renderMedicine = (medicine) => {
    const status = getStatus(medicine);

    return (
      <article className="medicine-card" key={medicine._id}>
        <div className="medicine-symbol">✚</div>

        <div className="medicine-info">
          <h3>{medicine.name}</h3>
          <p>{medicine.dosage}</p>
          <div className="medicine-meta">
            <span>◷ {medicine.time}</span>
            <span>▣ {formatDate(medicine.date)}</span>
          </div>
        </div>

        <div className="medicine-actions">
          <span className={`status status-${status.toLowerCase()}`}>
            {status}
          </span>

          <div className="action-buttons">
            {!medicine.taken && (
              <button
                className="small-button take-button"
                onClick={() => markTaken(medicine._id)}
              >
                ✓ Taken
              </button>
            )}

            <button
              className="icon-button"
              title="Edit"
              onClick={() => editMedicine(medicine)}
            >
              ✎
            </button>

            <button
              className="icon-button delete-button"
              title="Delete"
              onClick={() => deleteMedicine(medicine._id)}
            >
              ⌫
            </button>
          </div>
        </div>
      </article>
    );
  };

  // LOGIN AND REGISTER SCREEN
  if (!token) {
    return (
      <div className="auth-page">
        <div className="auth-decoration auth-decoration-one" />
        <div className="auth-decoration auth-decoration-two" />

        <div className="auth-card">
          <div className="auth-brand-icon">✚</div>

          <h1 className="auth-brand">
            Medi<span>Reminder</span>
          </h1>

          <p className="auth-tagline">YOUR WELLNESS COMPANION</p>

          <div className="auth-heading">
            <h2>
              {authMode === "login" ? "Welcome back" : "Create your account"}
            </h2>

            <p>
              {authMode === "login"
                ? "Sign in to continue your wellness journey."
                : "Join MediReminder and organize your reminders."}
            </p>
          </div>

          {error && (
            <div className="alert error-alert auth-error">
              {error}
              <button onClick={() => setError("")}>×</button>
            </div>
          )}

          <form className="auth-form" onSubmit={handleAuthSubmit}>
            {authMode === "register" && (
              <div className="form-field">
                <label htmlFor="auth-name">FULL NAME</label>
                <input
                  id="auth-name"
                  name="name"
                  type="text"
                  placeholder="Enter your name"
                  value={authForm.name}
                  onChange={handleAuthChange}
                  autoComplete="name"
                  required
                />
              </div>
            )}

            <div className="form-field">
              <label htmlFor="auth-email">EMAIL ADDRESS</label>
              <input
                id="auth-email"
                name="email"
                type="email"
                placeholder="Enter your email"
                value={authForm.email}
                onChange={handleAuthChange}
                autoComplete="email"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="auth-password">PASSWORD</label>
              <input
                id="auth-password"
                name="password"
                type="password"
                placeholder={
                  authMode === "register"
                    ? "At least 8 characters"
                    : "Enter your password"
                }
                value={authForm.password}
                onChange={handleAuthChange}
                autoComplete={
                  authMode === "login" ? "current-password" : "new-password"
                }
                minLength={authMode === "register" ? 8 : undefined}
                required
              />
            </div>

            <button
              type="submit"
              className="gold-button auth-submit"
              disabled={authLoading}
            >
              {authLoading
                ? "Please wait..."
                : authMode === "login"
                ? "Sign In →"
                : "Create Account →"}
            </button>
          </form>

          <div className="auth-switch">
            {authMode === "login" ? (
              <>
                Don't have an account?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("register");
                    setError("");
                  }}
                >
                  Register
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("login");
                    setError("");
                  }}
                >
                  Sign in
                </button>
              </>
            )}
          </div>

          <p className="auth-footer">
            MEDIREMINDER © 2026 · YOUR WELLNESS MATTERS
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <div
          className="mobile-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">✚</div>
          <div>
            <h2>Medi<span>Reminder</span></h2>
            <small>YOUR WELLNESS COMPANION</small>
          </div>
        </div>

        <div className="nav-label">MENU</div>

        <nav>
          {navItems.map((item) => (
            <button
              key={item.name}
              className={`nav-link ${page === item.name ? "active" : ""}`}
              onClick={() => navigate(item.name)}
            >
              <span>{item.icon}</span>
              {item.name}
              {item.name === "Add Medicine" && <b>+</b>}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="wellness-card">
            <span>✧</span>
            <h3>Small steps,</h3>
            <h3>healthier days.</h3>
            <p>Stay consistent. Stay healthy.</p>
          </div>

          <button className="logout-button" onClick={logout}>
            ↪ Sign Out
          </button>

          <p className="sidebar-footer">MEDIREMINDER © 2026</p>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <button
            className="menu-button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            ☰
          </button>

          <div>
            <span className="topbar-label">YOUR PERSONAL HEALTH SPACE</span>
            <h2>{page}</h2>
          </div>

          <div className="topbar-user">
            <span>{user?.name || "Welcome"}</span>
            <div className="user-avatar">
              {(user?.name || "U").charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {error && (
          <div className="alert error-alert">
            <span>⚠</span> {error}
            <button onClick={() => setError("")}>×</button>
          </div>
        )}

        {notice && <div className="alert success-alert">✓ {notice}</div>}

        {loading ? (
          <div className="loading-state">Loading your medicines...</div>
        ) : (
          <>
            {page === "Dashboard" && (
              <section className="page-section">
                <div className="welcome-section">
                  <div>
                    <span className="eyebrow">YOUR DAILY WELLNESS</span>
                    <h1>A healthier you, <em>one day at a time.</em></h1>
                    <p>Every reminder is a little promise to take care of yourself.</p>
                  </div>

                  <button
                    className="gold-button"
                    onClick={() => navigate("Add Medicine")}
                  >
                    ＋ Add Medicine
                  </button>
                </div>

                <div className="stats-grid">
                  <div className="stat-card">
                    <span>TODAY'S MEDICINES</span>
                    <strong>{stats.total}</strong>
                    <small>Scheduled for today</small>
                  </div>

                  <div className="stat-card">
                    <span>TAKEN</span>
                    <strong>{stats.taken}</strong>
                    <small>Well done!</small>
                  </div>

                  <div className="stat-card">
                    <span>REMAINING</span>
                    <strong>{stats.pending}</strong>
                    <small>Keep going</small>
                  </div>

                  <div className="stat-card">
                    <span>DAILY PROGRESS</span>
                    <strong>{stats.progress}%</strong>
                    <small>Your daily achievement</small>
                  </div>
                </div>

                <div className="dashboard-grid">
                  <div className="panel progress-panel">
                    <div className="panel-heading">
                      <div>
                        <span className="eyebrow">YOUR CONSISTENCY</span>
                        <h2>Daily progress</h2>
                      </div>
                      <span className="sparkle">✧</span>
                    </div>

                    <div
                      className="progress-ring"
                      style={{ "--progress": `${stats.progress * 3.6}deg` }}
                    >
                      <div className="progress-inner">
                        <strong>{stats.progress}%</strong>
                        <span>COMPLETED</span>
                      </div>
                    </div>

                    <p className="progress-caption">
                      {stats.taken === stats.total && stats.total > 0
                        ? "Wonderful! You've completed today's medicines."
                        : "Keep going. Every little step counts."}
                    </p>

                    <div className="progress-legend">
                      <span><i className="gold-dot" /> Taken ({stats.taken})</span>
                      <span><i className="muted-dot" /> Remaining ({stats.pending})</span>
                    </div>
                  </div>

                  <div className="panel schedule-panel">
                    <div className="panel-heading">
                      <div>
                        <span className="eyebrow">YOUR SCHEDULE</span>
                        <h2>Today's medicines</h2>
                      </div>
                      <button
                        className="text-button"
                        onClick={() => navigate("Medicines")}
                      >
                        View all →
                      </button>
                    </div>

                    {todayMedicines.length === 0 ? (
                      <div className="empty-state">
                        <span>✧</span>
                        <h3>A fresh start</h3>
                        <p>No medicines scheduled for today.</p>
                        <button
                          className="text-button"
                          onClick={() => navigate("Add Medicine")}
                        >
                          Add your first medicine →
                        </button>
                      </div>
                    ) : (
                      <div className="medicine-list">
                        {[...todayMedicines]
                          .sort((a, b) => a.time.localeCompare(b.time))
                          .map(renderMedicine)}
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}

            {page === "Medicines" && (
              <section className="page-section">
                <div className="page-intro">
                  <span className="eyebrow">YOUR MEDICATION PLAN</span>
                  <h1>All medicines</h1>
                  <p>Manage your reminders and keep your routine on track.</p>
                </div>

                <div className="section-toolbar">
                  <h2>Medicine schedule <span>{medicines.length}</span></h2>
                  <button
                    className="gold-button"
                    onClick={() => navigate("Add Medicine")}
                  >
                    ＋ Add Medicine
                  </button>
                </div>

                {medicines.length === 0 ? (
                  <div className="panel empty-state">
                    <span>✧</span>
                    <h3>No medicines yet</h3>
                    <p>Add a medicine to begin your wellness journey.</p>
                    <button
                      className="gold-button"
                      onClick={() => navigate("Add Medicine")}
                    >
                      Add Medicine
                    </button>
                  </div>
                ) : (
                  <div className="medicine-list">
                    {[...medicines]
                      .sort((a, b) =>
                        `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)
                      )
                      .map(renderMedicine)}
                  </div>
                )}
              </section>
            )}

            {page === "Add Medicine" && (
              <section className="page-section">
                <div className="page-intro">
                  <span className="eyebrow">
                    {editingId ? "UPDATE YOUR PLAN" : "BUILD YOUR ROUTINE"}
                  </span>
                  <h1>{editingId ? "Edit medicine" : "Add a medicine"}</h1>
                  <p>Enter your medicine details below.</p>
                </div>

                <div className="form-panel panel">
                  <form onSubmit={handleSubmit}>
                    <div className="form-field">
                      <label htmlFor="name">MEDICINE NAME</label>
                      <input
                        id="name"
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        placeholder="e.g. Vitamin D"
                        required
                      />
                    </div>

                    <div className="form-field">
                      <label htmlFor="dosage">DOSAGE</label>
                      <input
                        id="dosage"
                        name="dosage"
                        value={form.dosage}
                        onChange={handleChange}
                        placeholder="e.g. 1 tablet"
                        required
                      />
                    </div>

                    <div className="form-row">
                      <div className="form-field">
                        <label htmlFor="time">REMINDER TIME</label>
                        <input
                          id="time"
                          type="time"
                          name="time"
                          value={form.time}
                          onChange={handleChange}
                          required
                        />
                      </div>

                      <div className="form-field">
                        <label htmlFor="date">SCHEDULED DATE</label>
                        <input
                          id="date"
                          type="date"
                          name="date"
                          value={form.date}
                          onChange={handleChange}
                          required
                        />
                      </div>
                    </div>

                    <div className="form-actions">
                      <button
                        className="gold-button submit-button"
                        type="submit"
                        disabled={saving}
                      >
                        {saving
                          ? "Saving..."
                          : editingId
                          ? "Update Medicine"
                          : "Save Medicine"}
                      </button>

                      {editingId && (
                        <button
                          type="button"
                          className="cancel-button"
                          onClick={cancelEdit}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>
                </div>
              </section>
            )}

            {page === "History" && (
              <section className="page-section">
                <div className="page-intro">
                  <span className="eyebrow">YOUR WELLNESS JOURNEY</span>
                  <h1>Medicine history</h1>
                  <p>A record of the medicines you've marked as taken.</p>
                </div>

                <div className="panel history-panel">
                  {history.length === 0 ? (
                    <div className="empty-state">
                      <span>◷</span>
                      <h3>No history yet</h3>
                      <p>Your taken medicines will appear here.</p>
                    </div>
                  ) : (
                    history
                      .slice()
                      .sort(
                        (a, b) =>
                          new Date(b.takenAt || 0) -
                          new Date(a.takenAt || 0)
                      )
                      .map((m) => (
                        <div className="history-item" key={m._id}>
                          <div className="history-check">✓</div>

                          <div className="history-info">
                            <h3>{m.name}</h3>
                            <p>
                              {m.dosage} · Scheduled {formatDate(m.date)} at {m.time}
                            </p>
                            <small>
                              Taken at: {formatTakenAt(m.takenAt)}
                            </small>
                          </div>

                          <span className="status status-taken">Taken</span>
                        </div>
                      ))
                  )}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default App;

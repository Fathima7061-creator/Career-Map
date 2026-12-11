import React, { useEffect, useMemo, useState } from "react";
import { COURSES, matchProfile } from "./utils/matcher";
import { checkHealth, fetchItems, createItem, deleteItem } from "./utils/api";

const QUICK_CHIPS = ["Python", "SQL", "Java", "Excel", "AutoCAD", "Embedded C"];

const SAMPLES = {
  btech_cse: {
    name: "Priya Nair",
    courseId: "btech_cse",
    specialization: "AI & Machine Learning",
    graduationYear: "2026",
    academicScore: "8.6 CGPA",
    experience: "Fresher",
    preferredSector: "All",
    skills: "Python, SQL, Data Structures",
    preferredLocation: "Bengaluru",
  },
  commerce_mba: {
    name: "Rohan Mehta",
    courseId: "commerce_mba",
    specialization: "Finance & Accounting",
    graduationYear: "2025",
    academicScore: "79%",
    experience: "1-3 Years",
    preferredSector: "Banking & Finance",
    skills: "Excel, Financial Modeling, SQL",
    preferredLocation: "Mumbai",
  },
  btech_ece: {
    name: "Ananya Verma",
    courseId: "btech_ece",
    specialization: "Embedded Systems",
    graduationYear: "2026",
    academicScore: "8.1 CGPA",
    experience: "Fresher",
    preferredSector: "All",
    skills: "Embedded C, Verilog, Python",
    preferredLocation: "Hyderabad",
  },
};

const INITIAL_FORM = {
  name: "",
  courseId: "",
  specialization: "",
  graduationYear: "2026",
  academicScore: "",
  experience: "Fresher",
  preferredSector: "All",
  skills: "",
  preferredLocation: "",
};

export default function App() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("jobs");
  const [search, setSearch] = useState("");
  const [locOnly, setLocOnly] = useState(false);
  const [savedItems, setSavedItems] = useState([]);
  const [apiStatus, setApiStatus] = useState("checking");
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadBackend() {
      try {
        await checkHealth();
        const items = await fetchItems();
        if (active) {
          setSavedItems(items);
          setApiStatus("connected");
        }
      } catch (err) {
        if (active) {
          setApiStatus("offline");
          setApiError(err.message);
        }
      }
    }
    loadBackend();
    return () => {
      active = false;
    };
  }, []);

  async function handleSavePlan() {
    if (!result) return;
    setSaving(true);
    setApiError("");
    try {
      const title = `${result.profile.courseName}${
        result.profile.specialization ? ` - ${result.profile.specialization}` : ""
      }${result.profile.name ? ` (${result.profile.name})` : ""}`;
      const created = await createItem({
        title,
        course: result.profile.courseName,
        specialization: result.profile.specialization || "",
        graduation_year: form.graduationYear ? Number(form.graduationYear) : null,
        skills: form.skills || "",
        preferred_sector: form.preferredSector || "Any",
      });
      setSavedItems((prev) => [created, ...prev]);
      setApiStatus("connected");
    } catch (err) {
      setApiError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeletePlan(id) {
    setApiError("");
    try {
      await deleteItem(id);
      setSavedItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setApiError(err.message);
    }
  }

  function handleLoadPlan(item) {
    const matchedCourse = COURSES.find(
      (c) =>
        c.name.toLowerCase() === (item.course || "").toLowerCase() ||
        c.id.toLowerCase() === (item.course || "").toLowerCase()
    );
    const nextForm = {
      ...INITIAL_FORM,
      courseId: matchedCourse ? matchedCourse.id : form.courseId,
      specialization: item.specialization || "",
      graduationYear: item.graduation_year ? String(item.graduation_year) : "2026",
      skills: item.skills || "",
      preferredSector: item.preferred_sector || "All",
    };
    setForm(nextForm);
    if (matchedCourse) {
      handleSubmit(null, nextForm);
      setActiveTab("jobs");
    }
  }

  const selectedCourse = useMemo(
    () => COURSES.find((c) => c.id === form.courseId),
    [form.courseId]
  );

  const activeSkillsSet = useMemo(
    () =>
      new Set(
        form.skills
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean)
      ),
    [form.skills]
  );

  function toggleSkill(skill) {
    const list = form.skills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const idx = list.findIndex((s) => s.toLowerCase() === skill.toLowerCase());
    if (idx >= 0) list.splice(idx, 1);
    else list.push(skill);
    setForm((prev) => ({ ...prev, skills: list.join(", ") }));
  }

  function handleSubmit(e, overrideForm) {
    if (e) e.preventDefault();
    const target = overrideForm || form;
    const res = matchProfile(target);
    if (!res.found) {
      setError(res.error || "Please select a course.");
      return;
    }
    setError("");
    setResult(res);
  }

  function loadSample(key) {
    const sample = SAMPLES[key];
    if (!sample) return;
    setForm(sample);
    handleSubmit(null, sample);
  }

  const filteredJobs = useMemo(() => {
    if (!result) return [];
    const q = search.trim().toLowerCase();
    if (!q) return result.jobs;
    return result.jobs.filter((j) =>
      [j.title, j.sector, j.description, ...(j.required_skills || [])]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [result, search]);

  const filteredOrgs = useMemo(() => {
    if (!result) return [];
    const q = search.trim().toLowerCase();
    return result.organizations.filter((o) => {
      if (locOnly && !o.location_match) return false;
      if (!q) return true;
      return [
        o.name,
        o.type,
        o.industry,
        ...(o.roles_hired || []),
        ...(o.locations || []),
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [result, search, locOnly]);

  return (
    <div>
      <header className="hero">
        <div className="container">
          <div className="hero-top">
            <span className="badge">CareerPath India &bull; React + Vite Static UI</span>
            <div className="hero-actions no-print">
              <span style={{ fontSize: "0.8rem", opacity: 0.85 }}>Quick Try:</span>
              <button type="button" className="btn-ghost" onClick={() => loadSample("btech_cse")}>
                B.Tech CSE
              </button>
              <button type="button" className="btn-ghost" onClick={() => loadSample("commerce_mba")}>
                B.Com / MBA
              </button>
              <button type="button" className="btn-ghost" onClick={() => loadSample("btech_ece")}>
                B.Tech ECE
              </button>
            </div>
          </div>
          <h1>Turn Your Education Into a Clear Career Map</h1>
          <p className="subtitle">
            Enter your course, specialization, and skills to discover eligible job roles and the
            organizations hiring for your degree.
          </p>
        </div>
      </header>

      <main className="container main-grid">
        <aside className="card form-card no-print">
          <h2 style={{ marginTop: 0, fontSize: "1.15rem" }}>Education &amp; Profile</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="name">Your Name (optional)</label>
              <input
                id="name"
                type="text"
                placeholder="e.g. Aarav Sharma"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label htmlFor="courseId">Course / Degree Studied *</label>
              <select
                id="courseId"
                value={form.courseId}
                onChange={(e) =>
                  setForm({ ...form, courseId: e.target.value, specialization: "" })
                }
              >
                <option value="">-- Select your course --</option>
                {COURSES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="specialization">Specialization / Stream</label>
              <select
                id="specialization"
                value={form.specialization}
                onChange={(e) => setForm({ ...form, specialization: e.target.value })}
              >
                <option value="">-- Any specialization --</option>
                {(selectedCourse?.specializations || []).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="gradYear">Graduation Year</label>
                <select
                  id="gradYear"
                  value={form.graduationYear}
                  onChange={(e) => setForm({ ...form, graduationYear: e.target.value })}
                >
                  <option value="2027">2027</option>
                  <option value="2026">2026</option>
                  <option value="2025">2025</option>
                  <option value="2024">2024</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="academicScore">CGPA / %</label>
                <input
                  id="academicScore"
                  type="text"
                  placeholder="e.g. 8.2 CGPA"
                  value={form.academicScore}
                  onChange={(e) => setForm({ ...form, academicScore: e.target.value })}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="experience">Experience</label>
                <select
                  id="experience"
                  value={form.experience}
                  onChange={(e) => setForm({ ...form, experience: e.target.value })}
                >
                  <option value="Fresher">Fresher (0 Years)</option>
                  <option value="1-3 Years">1–3 Years</option>
                  <option value="3+ Years">3+ Years</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="sector">Preferred Sector</label>
                <select
                  id="sector"
                  value={form.preferredSector}
                  onChange={(e) => setForm({ ...form, preferredSector: e.target.value })}
                >
                  <option value="All">All Sectors</option>
                  <option value="Private / IT">Private / IT</option>
                  <option value="PSU / Government">PSU / Government</option>
                  <option value="Banking & Finance">Banking &amp; Finance</option>
                  <option value="Core Engineering">Core Engineering</option>
                  <option value="Healthcare & Pharma">Healthcare &amp; Pharma</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="skills">Your Skills (comma-separated)</label>
              <input
                id="skills"
                type="text"
                placeholder="e.g. Python, SQL, Excel"
                value={form.skills}
                onChange={(e) => setForm({ ...form, skills: e.target.value })}
              />
              <div className="skill-chips">
                {QUICK_CHIPS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`chip ${activeSkillsSet.has(s.toLowerCase()) ? "active" : ""}`}
                    onClick={() => toggleSkill(s)}
                  >
                    + {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="location">Preferred City / Location</label>
              <input
                id="location"
                type="text"
                placeholder="e.g. Bengaluru, Mumbai, Hyderabad"
                value={form.preferredLocation}
                onChange={(e) => setForm({ ...form, preferredLocation: e.target.value })}
              />
            </div>

            <button type="submit" className="btn-primary">
              Find Jobs &amp; Hiring Organizations
            </button>
            {error && (
              <p style={{ color: "var(--danger)", fontSize: "0.82rem", marginTop: 8 }}>{error}</p>
            )}
          </form>
        </aside>

        <section>
          {!result ? (
            <div className="card" style={{ textAlign: "center", padding: "44px 24px" }}>
              <div style={{ fontSize: "2.5rem", marginBottom: 8 }}>🎓</div>
              <h3 style={{ margin: "0 0 8px" }}>Ready to explore your career options?</h3>
              <p style={{ color: "var(--muted)", maxWidth: 500, margin: "0 auto" }}>
                Select your course on the left or click a <strong>Quick Try</strong> sample above to
                view matching jobs, skill gaps, and hiring organizations.
              </p>
            </div>
          ) : (
            <div className="cards-stack">
              <div className="card">
                <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                  <div>
                    <h3 style={{ margin: "0 0 4px" }}>Career Roadmap for {result.profile.name}</h3>
                    <div style={{ fontSize: "0.86rem", color: "var(--muted)" }}>
                      <strong>{result.profile.courseName}</strong>
                      {result.profile.specialization ? ` (${result.profile.specialization})` : ""}
                      {" • "}Experience: {result.profile.experience}
                      {" • "}Location: {result.profile.preferredLocation}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }} className="no-print">
                    <button
                      type="button"
                      className="tab-btn"
                      onClick={handleSavePlan}
                      disabled={saving || apiStatus === "offline"}
                      title={apiStatus === "offline" ? "Backend offline" : "Save this career plan to SQLite"}
                    >
                      {saving ? "Saving..." : "💾 Save Plan"}
                    </button>
                    <button
                      type="button"
                      className="tab-btn"
                      onClick={() => window.print()}
                    >
                      🖨️ Print / PDF
                    </button>
                  </div>
                </div>
                {apiError && (
                  <p style={{ color: "#dc2626", fontSize: "0.82rem", marginTop: 8, marginBottom: 0 }}>
                    API: {apiError}
                  </p>
                )}
              </div>

              <div className="tabs-bar no-print" style={{ alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    className={`tab-btn ${activeTab === "jobs" ? "active" : ""}`}
                    onClick={() => setActiveTab("jobs")}
                  >
                    💼 Available Jobs ({filteredJobs.length})
                  </button>
                  <button
                    type="button"
                    className={`tab-btn ${activeTab === "orgs" ? "active" : ""}`}
                    onClick={() => setActiveTab("orgs")}
                  >
                    🏢 Hiring Organizations ({filteredOrgs.length})
                  </button>
                  <button
                    type="button"
                    className={`tab-btn ${activeTab === "saved" ? "active" : ""}`}
                    onClick={() => setActiveTab("saved")}
                  >
                    💾 Saved Plans ({savedItems.length})
                  </button>
                </div>

                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <input
                    type="search"
                    placeholder="Filter results..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={{ width: 190 }}
                  />
                  {activeTab === "saved" && (
                <div style={{ display: "grid", gap: 12 }}>
                  <div style={{ fontSize: "0.85rem", color: "var(--muted)" }}>
                    Backend Status:{" "}
                    <strong style={{ color: apiStatus === "connected" ? "#16a34a" : "#dc2626" }}>
                      {apiStatus === "connected" ? "Connected (SQLite)" : apiStatus}
                    </strong>
                  </div>
                  {savedItems.length === 0 ? (
                    <div className="card">
                      <p style={{ margin: 0, color: "var(--muted)" }}>
                        No saved plans yet. Click <strong>💾 Save Plan</strong> above to store your career plan in the backend database.
                      </p>
                    </div>
                  ) : (
                    savedItems.map((item) => (
                      <article key={item.id} className="card">
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
                          <div>
                            <h4 style={{ margin: "0 0 6px", fontSize: "1.02rem" }}>{item.title}</h4>
                            <div className="badge-row">
                              <span className="tag tag-sector">{item.course}</span>
                              {item.specialization && <span className="tag tag-exp">{item.specialization}</span>}
                              {item.graduation_year && <span className="tag tag-salary">Class of {item.graduation_year}</span>}
                            </div>
                            {item.skills && (
                              <p style={{ margin: "8px 0 0", fontSize: "0.86rem", color: "var(--muted)" }}>
                                Skills: {item.skills}
                              </p>
                            )}
                          </div>
                          <div style={{ display: "flex", gap: 8 }}>
                            <button
                              type="button"
                              className="tab-btn"
                              onClick={() => handleLoadPlan(item)}
                            >
                              Load
                            </button>
                            <button
                              type="button"
                              className="tab-btn"
                              onClick={() => handleDeletePlan(item.id)}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              )}

              {activeTab === "orgs" && (
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 5, margin: 0, cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={locOnly}
                        onChange={(e) => setLocOnly(e.target.checked)}
                      />
                      <span>Location Match</span>
                    </label>
                  )}
                </div>
              </div>

              {activeTab === "jobs" &&
                filteredJobs.map((job) => (
                  <article key={job.title} className="card">
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
                      <div>
                        <h4 style={{ margin: "0 0 6px", fontSize: "1.05rem" }}>{job.title}</h4>
                        <div className="badge-row">
                          <span className="tag tag-sector">{job.sector}</span>
                          <span className="tag tag-salary">💰 {job.salary_range}</span>
                        </div>
                      </div>
                      <span className="score-pill">{job.match_score}% Match</span>
                    </div>
                    <p style={{ color: "var(--muted)", fontSize: "0.9rem" }}>{job.description}</p>
                    <div className="badge-row">
                      {(job.matched_skills || []).map((s) => (
                        <span key={s} className="tag tag-skill-ok">
                          ✓ {s}
                        </span>
                      ))}
                      {(job.missing_skills || []).map((s) => (
                        <span key={s} className="tag tag-skill-learn">
                          + Learn: {s}
                        </span>
                      ))}
                    </div>
                  </article>
                ))}

              {activeTab === "saved" && (
                <div style={{ display: "grid", gap: 12 }}>
                  <div style={{ fontSize: "0.85rem", color: "var(--muted)" }}>
                    Backend Status:{" "}
                    <strong style={{ color: apiStatus === "connected" ? "#16a34a" : "#dc2626" }}>
                      {apiStatus === "connected" ? "Connected (SQLite)" : apiStatus}
                    </strong>
                  </div>
                  {savedItems.length === 0 ? (
                    <div className="card">
                      <p style={{ margin: 0, color: "var(--muted)" }}>
                        No saved plans yet. Click <strong>💾 Save Plan</strong> above to store your career plan in the backend database.
                      </p>
                    </div>
                  ) : (
                    savedItems.map((item) => (
                      <article key={item.id} className="card">
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
                          <div>
                            <h4 style={{ margin: "0 0 6px", fontSize: "1.02rem" }}>{item.title}</h4>
                            <div className="badge-row">
                              <span className="tag tag-sector">{item.course}</span>
                              {item.specialization && <span className="tag tag-exp">{item.specialization}</span>}
                              {item.graduation_year && <span className="tag tag-salary">Class of {item.graduation_year}</span>}
                            </div>
                            {item.skills && (
                              <p style={{ margin: "8px 0 0", fontSize: "0.86rem", color: "var(--muted)" }}>
                                Skills: {item.skills}
                              </p>
                            )}
                          </div>
                          <div style={{ display: "flex", gap: 8 }}>
                            <button
                              type="button"
                              className="tab-btn"
                              onClick={() => handleLoadPlan(item)}
                            >
                              Load
                            </button>
                            <button
                              type="button"
                              className="tab-btn"
                              onClick={() => handleDeletePlan(item.id)}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              )}

              {activeTab === "orgs" &&
                filteredOrgs.map((org) => {
                  const specSet = new Set(org.specialization_matched_roles || []);
                  return (
                    <article key={org.name} className="card">
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                        <div>
                          <h4 style={{ margin: "0 0 6px", fontSize: "1.05rem" }}>{org.name}</h4>
                          <div className="badge-row">
                            <span className="tag tag-sector">{org.type}</span>
                            <span className="tag tag-exp">{org.industry}</span>
                            {org.location_match && (
                              <span className="tag tag-skill-ok">📍 Location Match</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div style={{ marginTop: 12 }}>
                        <strong style={{ fontSize: "0.84rem" }}>Roles Hired:</strong>
                        <div className="badge-row" style={{ marginTop: 6 }}>
                          {(org.roles_hired || []).map((r) => (
                            <span
                              key={r}
                              className={`tag ${specSet.has(r) ? "tag-skill-ok" : "tag-exp"}`}
                            >
                              {specSet.has(r) ? `★ ${r}` : r}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div style={{ marginTop: 10, fontSize: "0.84rem", color: "var(--muted)" }}>
                        <strong>Eligibility / Mode:</strong> {org.eligibility_note}
                      </div>
                      <div style={{ marginTop: 12, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                        <span style={{ fontSize: "0.84rem" }}>
                          <strong>Locations:</strong> {(org.locations || []).join(", ")}
                        </span>
                        {org.careers_url && (
                          <a
                            className="apply-link no-print"
                            href={org.careers_url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Careers Portal ↗
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

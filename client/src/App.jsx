import React, { lazy, Suspense, useEffect, useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { BrowserRouter, Routes, Route, Navigate, Link } from "react-router-dom";
import { api } from "./api.js";

const SecureViewer = lazy(() => import("./components/SecureViewer.jsx"));

function getSavedTheme() {
  const savedTheme =
    localStorage.getItem("academyTheme") ||
    localStorage.getItem("academyStudentTheme");
  return savedTheme === "dark" ? "dark" : "light";
}

function Brand() {
  return (
    <div className="brand-lockup">
      <img
        className="brand-logo"
        src="/vande-digital-logo.png"
        alt="Vande Digital"
      />
      <div className="brand-label">
        <strong>Academy</strong>
        <span>Notes Portal</span>
      </div>
    </div>
  );
}

function ThemeToggle({ theme, onToggle }) {
  return (
    <button
      type="button"
      className="button-secondary theme-toggle"
      onClick={onToggle}
      aria-pressed={theme === "dark"}
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
    >
      <span className="theme-toggle-icon" aria-hidden="true">
        {theme === "dark" ? "☀" : "☾"}
      </span>
      <span className="theme-toggle-text">
        {theme === "dark" ? "Light theme" : "Dark theme"}
      </span>
    </button>
  );
}

function deviceId() {
  let id = localStorage.getItem("academyDeviceId");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("academyDeviceId", id);
  }
  return id;
}

function Login({ setUser, theme, onToggleTheme, sessionNotice, clearSessionNotice }) {
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    api
      .get("/api/courses")
      .then((r) => setCourses(r.data))
      .catch(() => setMessage("API unavailable. Start the backend."));
  }, []);
  async function onSuccess(res) {
    try {
      const r = await api.post("/api/auth/google", {
        credential: res.credential,
        courseId,
        deviceId: deviceId(),
      });
      if (r.data.sessionToken) {
        localStorage.setItem("academySessionToken", r.data.sessionToken);
      } else {
        localStorage.removeItem("academySessionToken");
      }
      setUser(r.data.user);
      clearSessionNotice();
    } catch (e) {
      setMessage(e.response?.data?.message || "Login failed");
    }
  }
  return (
    <main className="card">
      <div className="login-brand-row">
        <Brand />
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
      <h1>Welcome to Vande Digital Academy</h1>
      <p>Google account se login karein.</p>
      <label>Course (new students)</label>
      <select value={courseId} onChange={(e) => setCourseId(e.target.value)}>
        <option value="">Select course</option>
        {courses.map((c) => (
          <option key={c._id} value={c._id}>
            {c.courseName}
          </option>
        ))}
      </select>
      <GoogleLogin
        onSuccess={onSuccess}
        onError={() => setMessage("Google login failed")}
      />
      {sessionNotice && <p className="error">{sessionNotice}</p>}
      {message && <p className="error">{message}</p>}
      <p className="small">
        Existing approved users can log in without selecting a course.
      </p>
    </main>
  );
}
function Dashboard({ user, setUser, theme, onToggleTheme }) {
  const [notes, setNotes] = useState([]);
  const [courses, setCourses] = useState([]);
  const [students, setStudents] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [msg, setMsg] = useState("");
  const [activeNote, setActiveNote] = useState(null);
  const [section, setSection] = useState("overview");
  const [studentCourse, setStudentCourse] = useState("");
  const [courseName, setCourseName] = useState("");
  const [title, setTitle] = useState("");
  const [announcementTitle, setAnnouncementTitle] = useState("");
  const [announcementMessage, setAnnouncementMessage] = useState("");
  const [courseId, setCourseId] = useState("");
  const [pdf, setPdf] = useState(null);
  const [editNote, setEditNote] = useState(null);
  const [editCourse, setEditCourse] = useState(null);
  const [editAnnouncement, setEditAnnouncement] = useState(null);
  const [announcementCourse, setAnnouncementCourse] = useState("");
  const [announcementVisible, setAnnouncementVisible] = useState(true);
  const [announcementHighlighted, setAnnouncementHighlighted] = useState(false);
  const load = () =>
    api
      .get("/api/notes")
      .then((r) => setNotes(r.data))
      .catch((e) =>
        setMsg(e.response?.data?.message || "Unable to load notes"),
      );
  const loadAdminData = async () => {
    try {
      const [studentResponse, courseResponse, announcementResponse] =
        await Promise.all([
          api.get("/api/admin/students"),
          api.get("/api/courses"),
          api.get("/api/admin/announcements"),
        ]);
      setStudents(studentResponse.data);
      setCourses(courseResponse.data);
      setAnnouncements(announcementResponse.data);
    } catch (e) {
      setMsg(e.response?.data?.message || "Unable to load admin data");
    }
  };
  const loadAnnouncements = async () => {
    try {
      const response = await api.get("/api/announcements");
      setAnnouncements(response.data);
    } catch (e) {
      setMsg(e.response?.data?.message || "Unable to load announcements");
    }
  };
  useEffect(() => {
    if (user.status === "approved") load();
    if (user.role === "admin") loadAdminData();
    else if (user.status === "approved") loadAnnouncements();
  }, [user]);
  if (user.status !== "approved")
    return (
      <main className="card account-status-card">
        <div className="login-brand-row">
          <Brand />
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
        <h2>
          {user.status === "pending"
            ? "Access request pending"
            : `Request ${user.status}`}
        </h2>
        <p>
          {user.status === "pending"
            ? "Your access request has been submitted. Please wait for an administrator to approve your account."
            : user.status === "blocked"
              ? "Your account has been blocked. Please contact the administrator if you believe this is a mistake."
              : "Your access request was not approved. Please contact the administrator for more information."}
        </p>
        {msg && <p className="error">{msg}</p>}
        <button type="button" onClick={() => setUser(null)}>
          Back to homepage
        </button>
      </main>
    );
  async function logout() {
    try {
      await api.post("/api/auth/logout");
      localStorage.removeItem("academySessionToken");
      setUser(null);
    } catch (e) {
      setMsg(e.response?.data?.message || "Unable to log out");
    }
  }
  async function refreshStudents() {
    const response = await api.get("/api/admin/students");
    setStudents(response.data);
  }
  async function status(id, status) {
    try {
      await api.patch(`/api/admin/students/${id}/status`, { status });
      await refreshStudents();
      setMsg(`Student ${status}`);
    } catch (e) {
      setMsg(e.response?.data?.message || "Unable to update student status");
    }
  }
  async function deleteStudent(student) {
    if (!confirm(`Delete the student account for ${student.name}? This cannot be undone.`)) {
      return;
    }
    try {
      await api.delete(`/api/admin/students/${student._id}`);
      await refreshStudents();
      setMsg(`Student ${student.name} deleted`);
    } catch (e) {
      setMsg(e.response?.data?.message || "Unable to delete student");
    }
  }
  async function assignCourse(id, courseId) {
    if (!courseId) return;
    try {
      await api.patch(`/api/admin/students/${id}/course`, { courseId });
      await refreshStudents();
      setMsg("Student course updated");
    } catch (e) {
      setMsg(e.response?.data?.message || "Unable to assign course");
    }
  }
  async function createCourse(e) {
    e.preventDefault();
    try {
      await api.post("/api/admin/courses", { courseName });
      setCourseName("");
      await loadAdminData();
      setMsg("Course added");
    } catch (e) {
      setMsg(e.response?.data?.message || "Unable to add course");
    }
  }
  async function upload(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData();
    fd.append("title", title);
    fd.append("courseId", courseId);
    fd.append("pdf", pdf);
    try {
      await api.post("/api/admin/notes", fd);
      setTitle("");
      setPdf(null);
      form.reset();
      setMsg("Notes uploaded");
      await load();
    } catch (e) {
      setMsg(e.response?.data?.message || "Unable to upload notes");
    }
  }
  async function saveNote(e) {
    e.preventDefault();
    const fd = new FormData();
    fd.append("title", editNote.title);
    fd.append("courseId", editNote.courseId);
    if (editNote.pdf) fd.append("pdf", editNote.pdf);
    try {
      await api.patch(`/api/admin/notes/${editNote._id}`, fd);
      setEditNote(null);
      setMsg("Note updated");
      await load();
    } catch (e) {
      setMsg(e.response?.data?.message || "Unable to update note");
    }
  }
  async function removeNote(n) {
    if (!confirm(`Delete note: ${n.title}?`)) return;
    try {
      await api.delete(`/api/admin/notes/${n._id}`);
      await load();
    } catch (e) {
      setMsg(e.response?.data?.message || "Unable to delete note");
    }
  }
  async function removeCourse(c) {
    if (
      !confirm(
        `Delete course ${c.courseName}? Only courses without students or notes can be deleted.`,
      )
    )
      return;
    try {
      await api.delete(`/api/admin/courses/${c._id}`);
      await loadAdminData();
      setMsg("Course deleted");
    } catch (e) {
      setMsg(e.response?.data?.message || "Could not delete course");
    }
  }
  async function saveCourse(e) {
    e.preventDefault();
    try {
      await api.patch(`/api/admin/courses/${editCourse._id}`, {
        courseName: editCourse.courseName,
        description: editCourse.description,
      });
      setEditCourse(null);
      await loadAdminData();
      setMsg("Course updated");
    } catch (e) {
      setMsg(e.response?.data?.message || "Unable to update course");
    }
  }
  function resetAnnouncementForm() {
    setEditAnnouncement(null);
    setAnnouncementTitle("");
    setAnnouncementMessage("");
    setAnnouncementCourse("");
    setAnnouncementVisible(true);
    setAnnouncementHighlighted(false);
  }
  function startAnnouncementEdit(announcement) {
    setEditAnnouncement(announcement);
    setAnnouncementTitle(announcement.title);
    setAnnouncementMessage(announcement.message);
    setAnnouncementCourse(announcement.courseId?._id || "");
    setAnnouncementVisible(announcement.isVisible);
    setAnnouncementHighlighted(announcement.isHighlighted);
  }
  async function saveAnnouncement(e) {
    e.preventDefault();
    const payload = {
      title: announcementTitle,
      message: announcementMessage,
      courseId: announcementCourse || null,
      isVisible: announcementVisible,
      isHighlighted: announcementHighlighted,
    };
    try {
      if (editAnnouncement) {
        await api.patch(
          `/api/admin/announcements/${editAnnouncement._id}`,
          payload,
        );
        setMsg("Announcement updated");
      } else {
        await api.post("/api/admin/announcements", payload);
        setMsg("Announcement published");
      }
      resetAnnouncementForm();
      await loadAdminData();
    } catch (e) {
      setMsg(e.response?.data?.message || "Unable to save announcement");
    }
  }
  async function toggleAnnouncement(announcement, field) {
    try {
      const response = await api.patch(
        `/api/admin/announcements/${announcement._id}`,
        { [field]: !announcement[field] },
      );
      setAnnouncements((current) =>
        current.map((item) =>
          item._id === announcement._id ? response.data : item,
        ),
      );
      setMsg(field === "isVisible" ? "Visibility updated" : "Highlight updated");
    } catch (e) {
      setMsg(e.response?.data?.message || "Unable to update announcement");
    }
  }
  async function removeAnnouncement(announcement) {
    if (!confirm(`Delete announcement "${announcement.title}"?`)) return;
    try {
      await api.delete(`/api/admin/announcements/${announcement._id}`);
      setAnnouncements((current) =>
        current.filter((item) => item._id !== announcement._id),
      );
      setMsg("Announcement deleted");
    } catch (e) {
      setMsg(e.response?.data?.message || "Unable to delete announcement");
    }
  }
  async function view(note) {
    setActiveNote(note);
  }
  const filteredStudents = students.filter(
    (student) =>
      !studentCourse || String(student.selectedCourse?._id) === studentCourse,
  );
  const pendingCount = students.filter(
    (student) => student.status === "pending",
  ).length;
  const navigation = [
    ["overview", "Overview"],
    ["students", "Students"],
    ["courses", "Courses"],
    ["notes", "Notes"],
    ["announcements", "Announcements"],
  ];
  const studentTable = (studentsToShow = filteredStudents) => (
    <div className="table-scroll">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Student</th>
            <th>Course</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {studentsToShow.map((student) => (
            <tr key={student._id}>
              <td>
                <strong>{student.name}</strong>
                <span className="table-secondary">{student.email}</span>
              </td>
              <td>
                <select
                  aria-label={`Course for ${student.name}`}
                  value={student.selectedCourse?._id || ""}
                  onChange={(e) => assignCourse(student._id, e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {courses.map((course) => (
                    <option key={course._id} value={course._id}>
                      {course.courseName}
                    </option>
                  ))}
                </select>
              </td>
              <td>
                <span className={`status-badge status-${student.status}`}>
                  {student.status}
                </span>
              </td>
              <td>
                <div className="table-actions">
                  {student.status !== "approved" && (
                    <button onClick={() => status(student._id, "approved")}>
                      Approve
                    </button>
                  )}
                  {student.status !== "blocked" && (
                    <button
                      className="danger"
                      onClick={() => status(student._id, "blocked")}
                    >
                      Block
                    </button>
                  )}
                  <button
                    className="danger"
                    onClick={() => deleteStudent(student)}
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
          {studentsToShow.length === 0 && (
            <tr>
              <td colSpan="4" className="empty-row">
                No students found for this course.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
  const courseEditor = editCourse && (
    <form
      className="admin-form"
      onSubmit={saveCourse}
      key={editCourse._id}
    >
      <input
        value={editCourse.courseName}
        onChange={(e) =>
          setEditCourse({ ...editCourse, courseName: e.target.value })
        }
        aria-label="Course name"
        required
      />
      <input
        placeholder="Description"
        value={editCourse.description || ""}
        onChange={(e) =>
          setEditCourse({ ...editCourse, description: e.target.value })
        }
      />
      <button>Save course</button>
      <button type="button" className="button-secondary" onClick={() => setEditCourse(null)}>
        Cancel
      </button>
    </form>
  );
  const courseList = (
    <div className="admin-list">
      {courses.map((course) => {
        const count = students.filter(
          (student) => String(student.selectedCourse?._id) === course._id,
        ).length;
        return (
          <div className="admin-list-item" key={course._id}>
            <div>
              <strong>{course.courseName}</strong>
              <span className="table-secondary">{count} students</span>
            </div>
            <div className="table-actions">
              <button
                className="button-secondary"
                onClick={() => {
                  setStudentCourse(course._id);
                  setSection("students");
                }}
              >
                View students
              </button>
              <button onClick={() => setEditCourse({ ...course })}>Edit</button>
              <button className="danger" onClick={() => removeCourse(course)}>
                Delete
              </button>
            </div>
          </div>
        );
      })}
      {courses.length === 0 && <p className="empty-row">No courses yet.</p>}
    </div>
  );
  const notesList = (
    <div className="admin-list">
      {notes.map((note) => (
        <div className="admin-list-item" key={note._id}>
          <div>
            <strong>{note.title}</strong>
            <span className="table-secondary">
              {note.courseId?.courseName || "Course"}
            </span>
          </div>
          <div className="table-actions">
            <button onClick={() => view(note)}>Open viewer</button>
            <button
              className="button-secondary"
              onClick={() =>
                setEditNote({
                  _id: note._id,
                  title: note.title,
                  courseId: note.courseId?._id || "",
                  pdf: null,
                })
              }
            >
              Edit
            </button>
            <button className="danger" onClick={() => removeNote(note)}>
              Delete
            </button>
          </div>
        </div>
      ))}
      {notes.length === 0 && <p className="empty-row">No published notes yet.</p>}
      {editNote && (
        <form className="admin-form" onSubmit={saveNote}>
          <h3>Edit note</h3>
          <input
            value={editNote.title}
            onChange={(e) =>
              setEditNote({ ...editNote, title: e.target.value })
            }
            required
          />
          <select
            value={editNote.courseId}
            onChange={(e) =>
              setEditNote({ ...editNote, courseId: e.target.value })
            }
            required
          >
            <option value="">Select course</option>
            {courses.map((course) => (
              <option key={course._id} value={course._id}>
                {course.courseName}
              </option>
            ))}
          </select>
          <label className="file-input-label">
            Replace PDF (optional)
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) =>
                setEditNote({
                  ...editNote,
                  pdf: e.target.files?.[0] || null,
                })
              }
            />
          </label>
          <button>Save changes</button>
          <button
            type="button"
            className="button-secondary"
            onClick={() => setEditNote(null)}
          >
            Cancel
          </button>
        </form>
      )}
    </div>
  );
  const announcementForm = (
    <form className="announcement-form" onSubmit={saveAnnouncement}>
      <h3>{editAnnouncement ? "Edit announcement" : "New announcement"}</h3>
      <input
        placeholder="Announcement title"
        value={announcementTitle}
        onChange={(e) => setAnnouncementTitle(e.target.value)}
        maxLength={120}
        required
      />
      <textarea
        placeholder="Write the information students should see"
        value={announcementMessage}
        onChange={(e) => setAnnouncementMessage(e.target.value)}
        maxLength={2000}
        rows={4}
        required
      />
      <select
        value={announcementCourse}
        onChange={(e) => setAnnouncementCourse(e.target.value)}
      >
        <option value="">All courses</option>
        {courses.map((course) => (
          <option key={course._id} value={course._id}>
            {course.courseName}
          </option>
        ))}
      </select>
      <div className="checkbox-row">
        <label>
          <input
            type="checkbox"
            checked={announcementVisible}
            onChange={(e) => setAnnouncementVisible(e.target.checked)}
          />
          Visible to students
        </label>
        <label>
          <input
            type="checkbox"
            checked={announcementHighlighted}
            onChange={(e) => setAnnouncementHighlighted(e.target.checked)}
          />
          Highlight announcement
        </label>
      </div>
      <div className="table-actions">
        <button>{editAnnouncement ? "Save changes" : "Publish announcement"}</button>
        {editAnnouncement && (
          <button
            type="button"
            className="button-secondary"
            onClick={resetAnnouncementForm}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
  const announcementList = (
    <div className="admin-list">
      {announcements.map((announcement) => (
        <article className="announcement-card" key={announcement._id}>
          <div className="announcement-heading">
            <div>
              <h3>{announcement.title}</h3>
              <span className="table-secondary">
                {announcement.courseId?.courseName || "All courses"} ·{" "}
                {new Date(announcement.createdAt).toLocaleDateString()}
              </span>
            </div>
            <div className="announcement-flags">
              <span
                className={`status-badge ${announcement.isVisible ? "status-approved" : "status-hidden"}`}
              >
                {announcement.isVisible ? "Visible" : "Hidden"}
              </span>
              {announcement.isHighlighted && (
                <span className="status-badge status-highlighted">Highlighted</span>
              )}
            </div>
          </div>
          <p>{announcement.message}</p>
          <div className="table-actions">
            <button
              className="button-secondary"
              onClick={() => toggleAnnouncement(announcement, "isVisible")}
            >
              {announcement.isVisible ? "Hide" : "Make visible"}
            </button>
            <button
              className="button-secondary"
              onClick={() => toggleAnnouncement(announcement, "isHighlighted")}
            >
              {announcement.isHighlighted ? "Remove highlight" : "Highlight"}
            </button>
            <button onClick={() => startAnnouncementEdit(announcement)}>
              Edit
            </button>
            <button
              className="danger"
              onClick={() => removeAnnouncement(announcement)}
            >
              Delete
            </button>
          </div>
        </article>
      ))}
      {announcements.length === 0 && (
        <p className="empty-row">No announcements created yet.</p>
      )}
    </div>
  );
  if (user.role !== "admin") {
    return (
      <main className="wide student-dashboard">
        <header className="student-header">
          <Brand />
          <div>
            <h1>Welcome, {user.name}</h1>
            <p>{user.selectedCourse?.courseName || user.email}</p>
          </div>
          <div className="student-header-actions">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            <button onClick={logout}>Logout</button>
          </div>
        </header>
        {msg && (
          <div className="admin-message" role="status">
            {msg}
            <button
              type="button"
              className="message-dismiss"
              onClick={() => setMsg("")}
              aria-label="Dismiss message"
            >
              ×
            </button>
          </div>
        )}
        {announcements.length > 0 && (
          <section className="card">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Updates</p>
                <h2>Announcements</h2>
              </div>
            </div>
            <div className="student-announcements">
              {announcements.map((announcement) => (
                <article
                  className={`announcement-card ${announcement.isHighlighted ? "is-highlighted" : ""}`}
                  key={announcement._id}
                >
                  <div className="announcement-heading">
                    <h3>{announcement.title}</h3>
                    <span className="table-secondary">
                      {announcement.courseId?.courseName || "All courses"} ·{" "}
                      {new Date(announcement.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p>{announcement.message}</p>
                </article>
              ))}
            </div>
          </section>
        )}
        {announcements.length === 0 && !msg && (
          <section className="card">
            <p className="empty-row">
              No announcements are currently available for your course.
            </p>
          </section>
        )}
        <section className="card">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Your learning materials</p>
              <h2>Notes</h2>
            </div>
          </div>
          {notes.length === 0 ? (
            <p className="empty-row">No notes have been published yet.</p>
          ) : (
            <div className="admin-list">
              {notes.map((note) => (
                <div className="admin-list-item" key={note._id}>
                  <div>
                    <strong>{note.title}</strong>
                    <span className="table-secondary">
                      {note.courseId?.courseName || "Course"}
                    </span>
                  </div>
                  <button onClick={() => view(note)}>Open notes</button>
                </div>
              ))}
            </div>
          )}
        </section>
        {activeNote && (
          <Suspense fallback={<p role="status">Loading document viewer…</p>}>
            <SecureViewer
              note={activeNote}
              onClose={() => setActiveNote(null)}
              theme={theme}
              onToggleTheme={onToggleTheme}
            />
          </Suspense>
        )}
      </main>
    );
  }
  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-mobile-brand-row">
          <Brand />
          <div className="admin-mobile-actions">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            <button
              type="button"
              className="button-secondary admin-mobile-logout"
              onClick={logout}
              aria-label="Logout"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M10 5H5v14h5v2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5v2Zm7.59 6-3.3-3.29 1.42-1.42L21.42 12l-5.71 5.71-1.42-1.42L17.59 13H9v-2h8.59Z" />
              </svg>
            </button>
          </div>
        </div>
        <p className="sidebar-caption">ADMIN WORKSPACE</p>
        <nav aria-label="Admin sections">
          {navigation.map(([id, label]) => (
            <button
              className={`sidebar-link ${section === id ? "active" : ""}`}
              key={id}
              onClick={() => {
                setSection(id);
                setMsg("");
              }}
            >
              <span className="sidebar-indicator" />
              {label}
              {id === "students" && pendingCount > 0 && (
                <span className="sidebar-count">{pendingCount}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-account">
          <strong>{user.name}</strong>
          <span>{user.email}</span>
          <button className="button-secondary" onClick={logout}>
            Logout
          </button>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar">
          <div>
            <p className="eyebrow">Vande Digital Academy</p>
            <h1>{navigation.find(([id]) => id === section)?.[1]}</h1>
          </div>
          <Brand />
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          <button
            type="button"
            className="button-secondary admin-mobile-logout"
            onClick={logout}
          >
            Logout
          </button>
        </header>
        {msg && (
          <div className="admin-message" role="status">
            {msg}
            <button
              type="button"
              className="message-dismiss"
              onClick={() => setMsg("")}
              aria-label="Dismiss message"
            >
              ×
            </button>
          </div>
        )}
        {section === "overview" && (
          <>
            <section className="admin-stat-grid">
              <article className="admin-stat-card">
                <span>Total students</span>
                <strong>{students.length}</strong>
              </article>
              <article className="admin-stat-card">
                <span>Pending approvals</span>
                <strong>{pendingCount}</strong>
              </article>
              <article className="admin-stat-card">
                <span>Courses</span>
                <strong>{courses.length}</strong>
              </article>
              <article className="admin-stat-card">
                <span>Published notes</span>
                <strong>{notes.length}</strong>
              </article>
            </section>
            <section className="card">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">Needs attention</p>
                  <h2>Pending students</h2>
                </div>
                <button
                  className="button-secondary"
                  onClick={() => setSection("students")}
                >
                  View all students
                </button>
              </div>
              {students.filter((student) => student.status === "pending").length
                ? studentTable(
                    students.filter((student) => student.status === "pending"),
                  )
                : <p className="empty-row">No pending approvals.</p>}
            </section>
            <section className="card">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">Student information</p>
                  <h2>Recent announcements</h2>
                </div>
                <button
                  className="button-secondary"
                  onClick={() => setSection("announcements")}
                >
                  Manage announcements
                </button>
              </div>
              {announcementList}
            </section>
          </>
        )}
        {section === "students" && (
          <section className="card">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Course-wise student directory</p>
                <h2>Students</h2>
              </div>
              <select
                aria-label="Filter students by course"
                value={studentCourse}
                onChange={(e) => setStudentCourse(e.target.value)}
              >
                <option value="">All courses</option>
                {courses.map((course) => (
                  <option key={course._id} value={course._id}>
                    {course.courseName}
                  </option>
                ))}
              </select>
            </div>
            <p className="table-secondary">
              {filteredStudents.length} student
              {filteredStudents.length === 1 ? "" : "s"}
              {studentCourse
                ? ` in ${courses.find((course) => course._id === studentCourse)?.courseName || "selected course"}`
                : " across all courses"}
            </p>
            {studentTable()}
          </section>
        )}
        {section === "courses" && (
          <section className="card">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Manage course catalog</p>
                <h2>Courses</h2>
              </div>
            </div>
            <form className="admin-form" onSubmit={createCourse}>
              <input
                placeholder="New course name"
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                required
              />
              <button>Add course</button>
            </form>
            {courseEditor}
            {courseList}
          </section>
        )}
        {section === "notes" && (
          <>
            <section className="card">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">Learning materials</p>
                  <h2>Upload PDF notes</h2>
                </div>
              </div>
              <form className="admin-form" onSubmit={upload}>
                <input
                  placeholder="Notes title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  required
                >
                  <option value="">Choose course</option>
                  {courses.map((course) => (
                    <option value={course._id} key={course._id}>
                      {course.courseName}
                    </option>
                  ))}
                </select>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => setPdf(e.target.files?.[0] || null)}
                  required
                />
                <p className="small">
                  PDFs are uploaded without compression. For clear scanned notes, use a high-resolution source (150–300 DPI).
                </p>
                <button disabled={!pdf}>Upload PDF</button>
              </form>
            </section>
            <section className="card">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">Published materials</p>
                  <h2>Notes management</h2>
                </div>
              </div>
              {notesList}
            </section>
          </>
        )}
        {section === "announcements" && (
          <>
            <section className="card">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">Share updates with students</p>
                  <h2>Announcements</h2>
                </div>
              </div>
              {announcementForm}
            </section>
            <section className="card">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">Visibility and highlights</p>
                  <h2>Published information</h2>
                </div>
              </div>
              {announcementList}
            </section>
          </>
        )}
        {activeNote && (
          <Suspense fallback={<p role="status">Loading document viewer…</p>}>
            <SecureViewer
              note={activeNote}
              onClose={() => setActiveNote(null)}
              theme={theme}
              onToggleTheme={onToggleTheme}
            />
          </Suspense>
        )}
      </div>
    </main>
  );
}
function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [sessionNotice, setSessionNotice] = useState("");
  const [theme, setTheme] = useState(getSavedTheme);
  useEffect(() => {
    document.body.classList.toggle("app-theme-dark", theme === "dark");
    localStorage.setItem("academyTheme", theme);
  }, [theme]);
  function toggleTheme() {
    setTheme((current) => (current === "dark" ? "light" : "dark"));
  }
  useEffect(() => {
    function handleSessionExpired() {
      localStorage.removeItem("academySessionToken");
      setUser(null);
      setSessionNotice("Your session ended or was replaced by a login on another device. Please sign in again.");
    }
    window.addEventListener("academy:session-expired", handleSessionExpired);
    return () => window.removeEventListener("academy:session-expired", handleSessionExpired);
  }, []);
  useEffect(() => {
    api
      .get("/api/auth/me")
      .then((r) => setUser(r.data.user))
      .catch(() => {})
      .finally(() => setChecking(false));
  }, []);
  return (
    <BrowserRouter>
      {checking ? (
        <p className="center">Loading…</p>
      ) : user ? (
        <Dashboard
          user={user}
          setUser={setUser}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      ) : (
        <Login
          setUser={setUser}
          theme={theme}
          onToggleTheme={toggleTheme}
          sessionNotice={sessionNotice}
          clearSessionNotice={() => setSessionNotice("")}
        />
      )}
    </BrowserRouter>
  );
}
export default App;

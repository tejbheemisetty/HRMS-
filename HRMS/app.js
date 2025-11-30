// ====== STORAGE KEYS ======
const BAT_USERS_KEY = "batalks_users_v1";
const BAT_SESSION_KEY = "batalks_session_v1";

// ====== HELPERS ======
function loadUsers() {
  try {
    return JSON.parse(localStorage.getItem(BAT_USERS_KEY) || "[]");
  } catch {
    return [];
  }
}
function saveUsers(list) {
  localStorage.setItem(BAT_USERS_KEY, JSON.stringify(list || []));
}

function setSession(user) {
  localStorage.setItem(BAT_SESSION_KEY, JSON.stringify(user));
}
function getSession() {
  try {
    return JSON.parse(localStorage.getItem(BAT_SESSION_KEY) || "null");
  } catch {
    return null;
  }
}
function clearSession() {
  localStorage.removeItem(BAT_SESSION_KEY);
}

function validatePasswordStrength(password) {
  if (password.length < 8) return "Password must be at least 8 characters.";
  if (!/[A-Z]/.test(password))
    return "Password must contain at least one uppercase letter (A-Z).";
  if (!/[a-z]/.test(password))
    return "Password must contain at least one lowercase letter (a-z).";
  if (!/[0-9]/.test(password))
    return "Password must contain at least one number (0-9).";
  if (!/[!@#$%^&*()_+\-={}[\]|:;\"'<>,.?/`~]/.test(password))
    return "Password must contain at least one special symbol.";
  return "";
}

function makeInitials(name) {
  const parts = name.trim().split(/\s+/);
  if (!parts.length) return "";
  const first = parts[0][0] || "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}
function shortName(name) {
  const parts = name.trim().split(/\s+/);
  if (parts.length <= 1) return name;
  return `${parts[0]} ${parts[parts.length - 1]}`;
}
function setText(id, value) {
  const el = document.getElementById(id);
  if (el && value !== undefined && value !== null) el.textContent = value;
}
function showError(el, msg) {
  if (!el) return;
  el.textContent = msg;
  el.style.display = "block";
}

// ====== ROUTER ======
document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page;
  if (page === "auth") initAuthPage();
  if (page === "dashboard") initDashboardPage();
});

// ====== AUTH PAGE ======
function initAuthPage() {
  const loginForm = document.getElementById("loginForm");
  const signupForm = document.getElementById("signupForm");
  const loginError = document.getElementById("loginError");
  const signupError = document.getElementById("signupError");

  if (getSession()) {
    window.location.href = "dashboard.html";
    return;
  }

  // tabs
  const tabs = document.querySelectorAll(".auth-tab");
  tabs.forEach((btn) =>
    btn.addEventListener("click", () => {
      tabs.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const tab = btn.dataset.tab;
      loginForm.style.display = tab === "login" ? "flex" : "none";
      signupForm.style.display = tab === "signup" ? "flex" : "none";
      loginError.style.display = "none";
      signupError.style.display = "none";
    })
  );

  // login
  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    loginError.style.display = "none";

    const username = document.getElementById("loginUsername").value.trim();
    const password = document.getElementById("loginPassword").value;

    const users = loadUsers();
    if (!users.length) {
      showError(loginError, "No accounts found. Please sign up first.");
      return;
    }

    const user = users.find((u) => u.username === username);
    if (!user || user.password !== password) {
      showError(loginError, "Invalid username or password.");
      return;
    }

    const sessionUser = {
      username: user.username,
      fullName: user.fullName,
      empId: user.empId,
      position: user.position,
      department: user.department,
      location: user.location,
      email: user.email,
      lastLogin: new Date().toLocaleString(),
    };

    setSession(sessionUser);
    window.location.href = "dashboard.html";
  });

  // signup
  signupForm.addEventListener("submit", (e) => {
    e.preventDefault();
    signupError.style.display = "none";

    const fullName = document.getElementById("signupFullName").value.trim();
    const username = document.getElementById("signupUsername").value.trim();
    const password = document.getElementById("signupPassword").value;
    const confirm = document.getElementById("signupConfirm").value;

    if (username.length < 4) {
      showError(
        signupError,
        "Username must be at least 4 characters and unique."
      );
      return;
    }

    const users = loadUsers();
    if (users.some((u) => u.username === username)) {
      showError(signupError, "Username already exists.");
      return;
    }

    const pwError = validatePasswordStrength(password);
    if (pwError) {
      showError(signupError, pwError);
      return;
    }

    if (password !== confirm) {
      showError(signupError, "Password and confirm password must match.");
      return;
    }

    const empNumber = 13 + users.length;
    const empId = `BTK-${String(empNumber).padStart(4, "0")}`;

    const newUser = {
      username,
      fullName,
      password,
      empId,
      position: "Junior Software Engineer",
      department: "Engineering",
      location: "Hyderabad",
      email: `${username}@batalks.com`,
    };

    users.push(newUser);
    saveUsers(users);

    const sessionUser = {
      username: newUser.username,
      fullName: newUser.fullName,
      empId: newUser.empId,
      position: newUser.position,
      department: newUser.department,
      location: newUser.location,
      email: newUser.email,
      lastLogin: new Date().toLocaleString(),
    };
    setSession(sessionUser);
    window.location.href = "dashboard.html";
  });
}

// ====== DASHBOARD PAGE ======
function initDashboardPage() {
  const session = getSession();
  if (!session) {
    window.location.href = "login.html";
    return;
  }

  // logout
  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      clearSession();
      window.location.href = "login.html";
    });
  }

  // section switching
  const navItems = document.querySelectorAll(".side-item[data-section]");
  const sections = document.querySelectorAll(".page-section");
  const profileTagPill = document.getElementById("profileTagPill");

  function showSection(name) {
    sections.forEach((sec) => {
      sec.classList.toggle("active", sec.id === `section-${name}`);
    });
    navItems.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.section === name);
    });

    // update small pill under name
    if (profileTagPill) {
      const labels = {
        directory: "Directory",
        calendar: "Calendar",
        tasks: "Tasks & Reports",
        time: "Time",
        performance: "Performance",
        settings: "Settings",
      };
      profileTagPill.textContent = labels[name] || "Directory";
    }
  }

  navItems.forEach((btn) => {
    btn.addEventListener("click", () => {
      const name = btn.dataset.section;
      if (name) showSection(name);
    });
  });

  // clicking top user area -> go to directory
  const topUserArea = document.getElementById("topUserArea");
  if (topUserArea) {
    topUserArea.addEventListener("click", () => {
      showSection("directory");
    });
  }

  // fill profile/topbar
  const initials = makeInitials(session.fullName);
  setText("profileInitials", initials);
  setText("topbarInitials", initials);
  setText("profileName", session.fullName);
  setText("profilePosition", session.position);
  setText("detailPosition", session.position);
  setText("detailDepartment", session.department);
  setText("detailEmpId", session.empId);
  setText("topbarName", shortName(session.fullName));
  setText("contactEmail", session.email || `${session.username}@batalks.com`);

  // ----- Calendar logic -----
  const calendarGrid = document.getElementById("calendarGrid");
  const calendarLabel = document.getElementById("calendarLabel");
  const prevMonthBtn = document.getElementById("prevMonthBtn");
  const nextMonthBtn = document.getElementById("nextMonthBtn");
  const todayBtn = document.getElementById("todayBtn");

  let currentDate = new Date();

  function buildCalendar(date) {
    if (!calendarGrid || !calendarLabel) return;

    calendarGrid.innerHTML = "";

    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    weekdays.forEach((d) => {
      const cell = document.createElement("div");
      cell.className = "calendar-cell calendar-header";
      cell.textContent = d;
      calendarGrid.appendChild(cell);
    });

    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    calendarLabel.textContent = date.toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric",
    });

    for (let i = 0; i < firstDay; i++) {
      const empty = document.createElement("div");
      empty.className = "calendar-cell";
      empty.innerHTML = "&nbsp;";
      calendarGrid.appendChild(empty);
    }

    const today = new Date();

    for (let day = 1; day <= daysInMonth; day++) {
      const cell = document.createElement("div");
      const cellDate = new Date(year, month, day);
      const isWeekend = cellDate.getDay() === 0 || cellDate.getDay() === 6;
      cell.className = "calendar-cell " + (isWeekend ? "leave" : "work");

      if (
        cellDate.getDate() === today.getDate() &&
        cellDate.getMonth() === today.getMonth() &&
        cellDate.getFullYear() === today.getFullYear()
      ) {
        cell.classList.add("today");
      }

      cell.textContent = day;
      calendarGrid.appendChild(cell);
    }
  }

  if (prevMonthBtn && nextMonthBtn && todayBtn) {
    prevMonthBtn.addEventListener("click", () => {
      currentDate.setMonth(currentDate.getMonth() - 1);
      buildCalendar(currentDate);
    });
    nextMonthBtn.addEventListener("click", () => {
      currentDate.setMonth(currentDate.getMonth() + 1);
      buildCalendar(currentDate);
    });
    todayBtn.addEventListener("click", () => {
      currentDate = new Date();
      buildCalendar(currentDate);
    });
  }

  buildCalendar(currentDate); // initial
}

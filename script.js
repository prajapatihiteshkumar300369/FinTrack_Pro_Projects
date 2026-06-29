
const DEFAULT_CURRENCY = "$";
let activeUser = null;
let cashChart = null;

function getRegisteredUsers() {
  return JSON.parse(localStorage.getItem("registeredUsers") || "[]");
}

function saveRegisteredUsers(a) {
  localStorage.setItem("registeredUsers", JSON.stringify(a));
}

function getActiveUser() {
  return JSON.parse(localStorage.getItem("user") || "null");
}

function saveActiveUser(u) {
  localStorage.setItem("user", JSON.stringify(u));
}

function clearActiveUser() {
  localStorage.removeItem("user");
}

function getTx(username) {
  return JSON.parse(localStorage.getItem("transactions_" + username) || "[]");
}

function saveTxList(username, a) {
  localStorage.setItem("transactions_" + username, JSON.stringify(a));
}


function showMsg(id, t, type) {
  const el = document.getElementById(id);
  el.textContent = t;
  el.className = "msg " + type;
}

function clearMsg(id) {
  const el = document.getElementById(id);
  el.textContent = "";
  el.className = "msg";
}

function showRegister() {
  clearMsg("loginMsg");
  document.getElementById("loginCard").style.display = "none";
  document.getElementById("registerCard").style.display = "block";
}

function showLogin() {
  clearMsg("registerMsg");
  document.getElementById("registerCard").style.display = "none";
  document.getElementById("loginCard").style.display = "block";
}

function handleRegister() {
  const username = document.getElementById("regUsername").value.trim();
  const password = document.getElementById("regPassword").value;
  if (!username || !password) {
    showMsg("registerMsg", "Please fill in all fields.", "error");
    return;
  }
  if (username.length < 3) {
    showMsg("registerMsg", "Username must be at least 3 characters.", "error");
    return;
  }
  if (password.length < 4) {
    showMsg("registerMsg", "Password must be at least 4 characters.", "error");
    return;
  }
  const users = getRegisteredUsers();
  if (users.find((u) => u.username === username)) {
    showMsg("registerMsg", "Username already taken.", "error");
    return;
  }
  users.push({
    username,
    password,
    currency: DEFAULT_CURRENCY,
    fullName: username,
  });
  saveRegisteredUsers(users);
  saveTxList(username, []);
  showMsg("registerMsg", "Account created! You can now login.", "success");
  setTimeout(() => {
    document.getElementById("regUsername").value = "";
    document.getElementById("regPassword").value = "";
    showLogin();
  }, 1500);
}

function handleLogin() {
  const username = document.getElementById("loginUsername").value.trim();
  const password = document.getElementById("loginPassword").value;
  if (!username || !password) {
    showMsg("loginMsg", "Please enter your username and password.", "error");
    return;
  }
  const users = getRegisteredUsers();
  const found = users.find((u) => u.username === username);
  if (!found) {
    showMsg("loginMsg", "Account not found. Please register first.", "error");
    return;
  }
  if (found.password !== password) {
    showMsg("loginMsg", "Incorrect password. Please try again.", "error");
    return;
  }
  const sessionObj = {
    username: found.username,
    currency: found.currency || DEFAULT_CURRENCY,
    fullName: found.fullName || found.username,
  };
  saveActiveUser(sessionObj);
  showMsg("loginMsg", "Login successful! Redirecting...", "success");
  setTimeout(() => loadDashboard(sessionObj), 800);
}

function handleLogout() {
  clearActiveUser();
  activeUser = null;
  document.getElementById("loginUsername").value = "";
  document.getElementById("loginPassword").value = "";
  clearMsg("loginMsg");
  document.getElementById("dashboardPage").style.display = "none";
  document.getElementById("authPage").style.display = "block";
  document.getElementById("loginCard").style.display = "block";
  document.getElementById("registerCard").style.display = "none";
  if (cashChart) {
    cashChart.destroy();
    cashChart = null;
  }
}


function loadDashboard(userObj) {
  activeUser = userObj;
  document.getElementById("authPage").style.display = "none";
  document.getElementById("dashboardPage").style.display = "block";
  document.getElementById("dashUsername").textContent =
    userObj.fullName || userObj.username;
  showPage("dashboard");
  refreshDashboard();
}

function showPage(page) {
  document.getElementById("pageDashboard").style.display =
    page === "dashboard" ? "block" : "none";
  document.getElementById("pageSettings").style.display =
    page === "settings" ? "block" : "none";
  document
    .querySelectorAll(".nav-item")
    .forEach((el) => el.classList.remove("active"));
  document.getElementById("nav-" + page).classList.add("active");
  if (page === "settings") populateSettings();
}

function populateSettings() {
  if (!activeUser) return;
  document.getElementById("settingsName").value =
    activeUser.fullName || activeUser.username;
  document.getElementById("settingsCurrency").value =
    activeUser.currency || DEFAULT_CURRENCY;
  const dark = document.body.classList.contains("dark");
  document.getElementById("darkToggle2").checked = dark;
}

function saveSettings() {
  const fullName = document.getElementById("settingsName").value.trim();
  const currency = document.getElementById("settingsCurrency").value;
  const msgEl = document.getElementById("settingsMsg");
  if (!fullName) {
    msgEl.textContent = "Name cannot be empty.";
    msgEl.className = "settings-msg error";
    return;
  }

  const users = getRegisteredUsers();
  const idx = users.findIndex((u) => u.username === activeUser.username);
  if (idx > -1) {
    users[idx].currency = currency;
    users[idx].fullName = fullName;
    saveRegisteredUsers(users);
  }

  activeUser.currency = currency;
  activeUser.fullName = fullName;
  saveActiveUser(activeUser);
  document.getElementById("dashUsername").textContent = fullName;
  msgEl.textContent = "Changes saved successfully!";
  msgEl.className = "settings-msg success";
  setTimeout(() => {
    msgEl.style.display = "none";
    msgEl.className = "settings-msg";
  }, 3000);
  refreshDashboard();
}


function refreshDashboard() {
  if (!activeUser) return;
  const cur = activeUser.currency || DEFAULT_CURRENCY;
  const txs = getTx(activeUser.username);
  let income = 0,
    expense = 0;
  txs.forEach((t) => {
    if (t.type === "income") income += parseFloat(t.amount);
    else expense += parseFloat(t.amount);
  });
  const balance = income - expense;
  document.getElementById("statBalance").textContent = cur + balance.toFixed(2);
  document.getElementById("statIncome").textContent = cur + income.toFixed(2);
  document.getElementById("statExpense").textContent = cur + expense.toFixed(2);
  document.getElementById("statCount").textContent = txs.length;
  renderTable();
}


function renderTable() {
  if (!activeUser) return;
  const cur = activeUser.currency || DEFAULT_CURRENCY;
  const allTxs = getTx(activeUser.username);
  const search = document.getElementById("txSearch").value.toLowerCase();
  const filter = document.getElementById("txFilter").value;
  let txs = [...allTxs];
  if (search)
    txs = txs.filter(
      (t) =>
        t.desc.toLowerCase().includes(search) ||
        (t.category || "").toLowerCase().includes(search),
    );
  if (filter) txs = txs.filter((t) => t.type === filter);

  
  let income = 0,
    expense = 0;
  txs.forEach((t) => {
    if (t.type === "income") income += parseFloat(t.amount);
    else expense += parseFloat(t.amount);
  });
  const ctx = document.getElementById("cashChart").getContext("2d");
  if (cashChart) cashChart.destroy();
  cashChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: ["Income vs Expenses"],
      datasets: [
        {
          label: "Income",
          data: [income],
          backgroundColor: "#15803d",
          borderRadius: 10,
          barThickness: 500,
        },
        {
          label: "Expenses",
          data: [expense],
          backgroundColor: "#b91c1c",
          borderRadius: 10,
          barThickness: 500,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "top",
          labels: { boxWidth: 14, font: { size: 12 } },
        },
        tooltip: {
          callbacks: {
            label: (ctx) => " " + cur + ctx.parsed.y.toFixed(2),
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          grid: { color: "#f3f4f6" },
          ticks: { callback: (v) => cur + v },
        },
        x: { grid: { display: false } },
      },
    },
  });

  
  const wrap = document.getElementById("txTableWrap");
  if (txs.length === 0) {
    wrap.innerHTML =
      '<div class="empty-tx"><div class="empty-icon">📋</div>No transactions found.</div>';
    return;
  }
  const catClass = {
    "Food & Dining": "cat-food",
    Shopping: "cat-shopping",
    "Recharge & Bills": "cat-bills",
    "Petrol & Auto": "cat-petrol",
    Utilities: "cat-utilities",
    Salary: "cat-salary",
    Entertainment: "cat-entertainment",
    Other: "cat-other",
  };
  const rows = txs
    .map((t) => {
      const realIdx = allTxs.findIndex((x) => x.id === t.id);
      const amtClass = t.type === "income" ? "amount-credit" : "amount-debit";
      const amtStr =
        (t.type === "income" ? "+" : "-") +
        cur +
        Math.abs(parseFloat(t.amount)).toFixed(2);
      const badge = `<span class="cat-badge ${catClass[t.category] || "cat-other"}">${t.category || "Other"}</span>`;
      return `<tr>
          <td>${t.date}</td>
          <td><strong>${t.desc}</strong></td>
          <td>${badge}</td>
          <td class="${amtClass}">${amtStr}</td>
          <td><div class="tx-actions">
            <button class="btn-edit" onclick="editTx(${realIdx})" title="Edit">✏️</button>
            <button class="btn-del" onclick="deleteTx(${realIdx})" title="Delete">🗑️</button>
          </div></td>
        </tr>`;
    })
    .join("");
  wrap.innerHTML = `<table class="tx-table">
        <thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Amount</th><th>Actions</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>`;
}


function openModal(idx = -1) {
  document.getElementById("editIndex").value = idx;
  document.getElementById("modalTitle").textContent =
    idx === -1 ? "Add Transaction" : "Edit Transaction";
  const msgEl = document.getElementById("modalMsg");
  msgEl.textContent = "";
  msgEl.className = "modal-msg";
  if (idx === -1) {
    document.getElementById("txType").value = "expense";
    document.getElementById("txDesc").value = "";
    document.getElementById("txAmount").value = "";
    document.getElementById("txDate").value = new Date()
      .toISOString()
      .split("T")[0];
    document.getElementById("txCategory").value = "";
  } else {
    const t = getTx(activeUser.username)[idx];
    if (!t) return;
    document.getElementById("txType").value = t.type;
    document.getElementById("txDesc").value = t.desc;
    document.getElementById("txAmount").value = t.amount;
    document.getElementById("txDate").value = t.date;
    document.getElementById("txCategory").value = t.category || "";
  }
  document.getElementById("txModal").classList.add("open");
}

function closeModal() {
  document.getElementById("txModal").classList.remove("open");
}

function modalBgClick(e) {
  if (e.target === document.getElementById("txModal")) closeModal();
}

function editTx(idx) {
  openModal(idx);
}

function deleteTx(idx) {
  if (!confirm("Delete this transaction?")) return;
  const txs = getTx(activeUser.username);
  txs.splice(idx, 1);
  saveTxList(activeUser.username, txs);
  refreshDashboard();
}

function saveTx() {
  const type = document.getElementById("txType").value;
  const desc = document.getElementById("txDesc").value.trim();
  const amount = parseFloat(document.getElementById("txAmount").value);
  const date = document.getElementById("txDate").value;
  const category = document.getElementById("txCategory").value;
  const msgEl = document.getElementById("modalMsg");
  if (!desc) {
    msgEl.textContent = "Please enter a description.";
    msgEl.className = "modal-msg error";
    return;
  }
  if (!amount || amount <= 0) {
    msgEl.textContent = "Please enter a valid amount greater than 0.";
    msgEl.className = "modal-msg error";
    return;
  }
  if (!date) {
    msgEl.textContent = "Please select a date.";
    msgEl.className = "modal-msg error";
    return;
  }
  if (!category) {
    msgEl.textContent = "Please select a category.";
    msgEl.className = "modal-msg error";
    return;
  }
  const txs = getTx(activeUser.username);
  const idx = parseInt(document.getElementById("editIndex").value);
  const existingId = idx > -1 && txs[idx] ? txs[idx].id : Date.now();
  const entry = { id: existingId, type, desc, amount, date, category };
  if (idx === -1) {
    txs.push(entry);
  } else {
    txs[idx] = entry;
  }
  saveTxList(activeUser.username, txs);
  closeModal();
  refreshDashboard();
}


function applyDark(on) {
  document.body.classList.toggle("dark", on);
  document.getElementById("darkToggle").checked = on;
  const d2 = document.getElementById("darkToggle2");
  if (d2) d2.checked = on;
  localStorage.setItem("darkMode", on ? "1" : "0");
}


function resetAllData() {
  if (!confirm("Reset ALL transactions? This cannot be undone.")) return;
  saveTxList(activeUser.username, []);
  refreshDashboard();
}


(function init() {
  if (localStorage.getItem("darkMode") === "1") {
    document.body.classList.add("dark");
    document.getElementById("darkToggle").checked = true;
  }
  const user = getActiveUser();
  if (user && user.username) loadDashboard(user);
})();

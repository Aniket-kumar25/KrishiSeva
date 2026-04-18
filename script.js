const body = document.body;
const themeToggle = document.getElementById("themeToggle");
const themeToggleLabel = document.querySelector(".theme-toggle-label");
const toast = document.getElementById("toast");
const backToTopButton = document.getElementById("backToTop");
const liveClock = document.getElementById("liveClock");
const themeStorageKey = "krishiseva-theme";

let currentStep = 1;
let toastTimer;

const statusMap = {
  Active: "badge-active",
  Approved: "badge-approved",
  Pending: "badge-pending"
};

function formatCount(value) {
  return Number(value).toLocaleString("en-IN");
}

function updateThemeLabel(theme) {
  if (!themeToggleLabel || !themeToggle) return;
  const nextLabel = theme === "dark" ? "Light mode" : "Dark mode";
  themeToggleLabel.textContent = nextLabel;
  themeToggle.setAttribute("aria-label", `Switch to ${nextLabel.toLowerCase()}`);
}

function applyTheme(theme) {
  body.dataset.theme = theme;
  updateThemeLabel(theme);
  document.querySelector('meta[name="theme-color"]')?.setAttribute(
    "content",
    theme === "dark" ? "#09120d" : "#1a3d2b"
  );
}

function initTheme() {
  const savedTheme = localStorage.getItem(themeStorageKey);
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(savedTheme || (prefersDark ? "dark" : "light"));
}

function toggleTheme() {
  const nextTheme = body.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem(themeStorageKey, nextTheme);
  applyTheme(nextTheme);
  showToast(`${nextTheme === "dark" ? "Dark" : "Light"} theme activated`);
}

function renderFarmers(data) {
  const tbody = document.getElementById("farmerTbody");
  if (!tbody) return;

  tbody.innerHTML = data.map((farmer) => `
    <tr>
      <td>${farmer.id}</td>
      <td><strong>${farmer.name}</strong></td>
      <td>${farmer.district}</td>
      <td>${farmer.aadhaar}</td>
      <td>${farmer.land}</td>
      <td>${farmer.crop}</td>
      <td><span class="status-badge ${statusMap[farmer.status] || "badge-pending"}">${farmer.status}</span></td>
      <td>
        <div class="action-btns">
          <button class="btn btn-sm btn-secondary" onclick="showToast('Editing ${farmer.name}')">Edit</button>
          <button class="btn btn-sm btn-danger" onclick="showToast('Record deleted!')">Del</button>
        </div>
      </td>
    </tr>
  `).join("");
}

function filterFarmers() {
  const searchValue = document.getElementById("farmerSearch").value.toLowerCase().trim();
  const districtValue = document.getElementById("districtFilter").value;

  const filteredFarmers = farmersData.filter((farmer) => {
    const searchMatch =
      farmer.name.toLowerCase().includes(searchValue) ||
      farmer.district.toLowerCase().includes(searchValue) ||
      farmer.aadhaar.toLowerCase().includes(searchValue);
    const districtMatch = !districtValue || farmer.district === districtValue;
    return searchMatch && districtMatch;
  });

  renderFarmers(filteredFarmers);
}

function updateNavState(id, btn) {
  document.querySelectorAll(".nav-links button").forEach((button) => {
    button.classList.toggle("active", button === btn);
  });

  if (!btn) {
    const buttonMap = {
      dashboard: 0,
      farmers: 1,
      land: 2,
      schemes: 3,
      reports: 4
    };
    const index = buttonMap[id];
    const navButtons = document.querySelectorAll(".nav-links button");
    if (typeof index === "number" && navButtons[index]) {
      navButtons[index].classList.add("active");
    }
  }
}

function showPage(id, btn) {
  document.querySelectorAll(".page").forEach((page) => {
    page.classList.remove("active");
  });

  const activePage = document.getElementById(`page-${id}`);
  if (activePage) {
    activePage.classList.add("active");
  }

  updateNavState(id, btn);
  refreshViewportAnimations();
  animateVisibleMetrics(activePage);
}

function switchTab(pageId, tabId, btn) {
  const page = document.getElementById(`page-${pageId}`);
  if (!page) return;

  page.querySelectorAll(".tab-content").forEach((tab) => tab.classList.remove("active"));
  page.querySelectorAll(".tab-btn").forEach((button) => button.classList.remove("active"));

  page.querySelector(`#${tabId}`)?.classList.add("active");
  btn?.classList.add("active");

  refreshViewportAnimations();
}

function nextStep(stepNumber) {
  document.querySelectorAll(".step-form").forEach((form) => form.classList.remove("active"));
  document.getElementById(`step-${stepNumber}`)?.classList.add("active");

  document.querySelectorAll(".step-item").forEach((item) => {
    const itemStep = Number(item.dataset.step);
    item.classList.remove("active", "done");
    if (itemStep < stepNumber) item.classList.add("done");
    if (itemStep === stepNumber) item.classList.add("active");
  });

  currentStep = stepNumber;
}

function updateFarmerStat() {
  const statFarmers = document.getElementById("stat-farmers");
  if (!statFarmers) return;
  statFarmers.dataset.count = farmersData.length;
  statFarmers.textContent = formatCount(farmersData.length);
}

function clearRegistrationForm() {
  [
    "firstName",
    "lastName",
    "dob",
    "gender",
    "aadhaar",
    "mobile",
    "caste",
    "income",
    "village",
    "district",
    "state",
    "surveyNo",
    "landArea",
    "landType",
    "soilType",
    "crop",
    "ownership",
    "landLocation",
    "landNotes",
    "bankAccNo",
    "ifsc",
    "bankName",
    "bankBranch",
    "docStatus"
  ].forEach((id) => {
    const field = document.getElementById(id);
    if (!field) return;
    if (field.tagName === "SELECT") {
      field.selectedIndex = 0;
    } else {
      field.value = "";
    }
  });
}

function submitFarmer() {
  const firstName = document.getElementById("firstName").value.trim();
  const lastName = document.getElementById("lastName").value.trim();
  const aadhaar = document.getElementById("aadhaar").value.trim();
  const landArea = parseFloat(document.getElementById("landArea").value);

  if (!firstName || !lastName) {
    showToast("Please fill the required name fields");
    return;
  }

  farmersData.unshift({
    id: farmersData.length + 1,
    name: `${firstName} ${lastName}`,
    district: document.getElementById("district").value || "Unknown",
    aadhaar: aadhaar || "XXXX XXXX XXXX",
    land: Number.isFinite(landArea) ? landArea : 0,
    crop: document.getElementById("crop").value.trim() || "-",
    status: "Pending"
  });

  renderFarmers(farmersData);
  updateFarmerStat();
  clearRegistrationForm();
  nextStep(1);
  switchTab("farmers", "tab-list", document.querySelectorAll("#page-farmers .tab-btn")[1]);
  showToast("Farmer registered successfully!");
}

function openModal() {
  document.getElementById("landModal")?.classList.add("open");
}

function closeModal() {
  document.getElementById("landModal")?.classList.remove("open");
}

function showToast(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("show");
  toastTimer = window.setTimeout(() => {
    toast.classList.remove("show");
  }, 2600);
}

function animateCount(element) {
  if (!element || element.dataset.animated === "true") return;

  const rawTarget = Number(element.dataset.count);
  if (!Number.isFinite(rawTarget)) return;

  const suffix = element.dataset.suffix || "";
  const duration = 1100;
  const start = performance.now();

  element.dataset.animated = "true";

  function frame(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const currentValue = Math.round(rawTarget * eased);
    element.textContent = `${formatCount(currentValue)}${suffix}`;
    if (progress < 1) {
      requestAnimationFrame(frame);
    }
  }

  requestAnimationFrame(frame);
}

function animateBar(bar) {
  if (!bar || bar.dataset.animated === "true") return;
  const targetWidth = bar.style.width;
  bar.dataset.targetWidth = targetWidth;
  bar.style.width = "0";
  bar.dataset.animated = "true";
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      bar.style.width = targetWidth;
    });
  });
}

function animateVisibleMetrics(scope = document) {
  scope.querySelectorAll?.("[data-count]").forEach((item) => animateCount(item));
  scope.querySelectorAll?.(".bar-fill, .progress-fill").forEach((bar) => animateBar(bar));
}

function refreshViewportAnimations() {
  document.querySelectorAll(".reveal").forEach((element) => {
    const rect = element.getBoundingClientRect();
    if (rect.top < window.innerHeight - 70) {
      element.classList.add("visible");
    }
  });
}

function updateBackToTop() {
  backToTopButton?.classList.toggle("visible", window.scrollY > 320);
}

function updateClock() {
  if (!liveClock) return;
  const now = new Date();
  liveClock.textContent = now.toLocaleString("en-IN", {
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function handleAadhaarInput(event) {
  const value = event.target.value.replace(/\D/g, "").slice(0, 12);
  event.target.value = value.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
}

function bindEvents() {
  themeToggle?.addEventListener("click", toggleTheme);
  document.getElementById("aadhaar")?.addEventListener("input", handleAadhaarInput);
  document.getElementById("landModal")?.addEventListener("click", (event) => {
    if (event.target.id === "landModal") closeModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeModal();
  });
  backToTopButton?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  window.addEventListener("scroll", () => {
    updateBackToTop();
    refreshViewportAnimations();
  }, { passive: true });
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (event) => {
    if (!localStorage.getItem(themeStorageKey)) {
      applyTheme(event.matches ? "dark" : "light");
    }
  });
}

function init() {
  initTheme();
  bindEvents();
  renderFarmers(farmersData);
  updateFarmerStat();
  updateClock();
  refreshViewportAnimations();
  animateVisibleMetrics(document.getElementById("page-dashboard"));
  updateBackToTop();
  window.setInterval(updateClock, 60000);
}

init();

window.filterFarmers = filterFarmers;
window.showPage = showPage;
window.switchTab = switchTab;
window.nextStep = nextStep;
window.submitFarmer = submitFarmer;
window.openModal = openModal;
window.closeModal = closeModal;
window.showToast = showToast;

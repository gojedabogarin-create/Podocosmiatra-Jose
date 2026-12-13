// ===== CONFIGURACIÓN (cambia estos datos por los reales) =====
const WHATSAPP_NUMBER = "5491161180280";   // Código de país + número, sin + ni espacios
const WHATSAPP_DISPLAY = "+549 11 61180280";
const CONTACT_EMAIL = "soliz1061@gmail.com";
const OPEN_HOUR = 9;      // Primera cita del día
const CLOSE_HOUR = 18;    // Hora de cierre
const CLOSED_DAYS = [0];  // 0 = domingo (días sin atención)

const MONTHS = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];
const WEEKDAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const STORAGE_KEY = "podocosmiatraJose_citas";

const state = {
  viewDate: new Date(),
  selectedDate: null,
  selectedTime: null
};

const today = new Date();
today.setHours(0, 0, 0, 0);

// ===== Elementos =====
const monthLabel = document.getElementById("monthLabel");
const calDays = document.getElementById("calDays");
const prevMonthBtn = document.getElementById("prevMonth");
const nextMonthBtn = document.getElementById("nextMonth");
const timeSlots = document.getElementById("timeSlots");
const selectedDateEl = document.getElementById("selectedDate");
const bookingForm = document.getElementById("bookingForm");
const bookingMsg = document.getElementById("bookingMsg");

// ===== Utilidades =====
function getBookings() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
}

function formatKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDate(date) {
  return `${WEEKDAYS[date.getDay()]} ${date.getDate()} de ${MONTHS[date.getMonth()].toLowerCase()} de ${date.getFullYear()}`;
}

function showMessage(text, type) {
  bookingMsg.textContent = text;
  bookingMsg.className = `form-msg ${type}`;
}

// ===== Calendario =====
function renderCalendar() {
  const year = state.viewDate.getFullYear();
  const month = state.viewDate.getMonth();
  const now = new Date();

  monthLabel.textContent = `${MONTHS[month]} ${year}`;
  prevMonthBtn.disabled = year === now.getFullYear() && month <= now.getMonth();

  // Lunes = primera columna
  const firstDay = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  calDays.innerHTML = "";

  for (let i = 0; i < firstDay; i++) {
    calDays.appendChild(document.createElement("span"));
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "day";
    btn.textContent = day;

    const isPast = date < today;
    const isClosed = CLOSED_DAYS.includes(date.getDay());
    if (isPast || isClosed) btn.disabled = true;

    if (date.getTime() === today.getTime()) btn.classList.add("today");
    if (state.selectedDate && formatKey(date) === formatKey(state.selectedDate)) {
      btn.classList.add("selected");
    }

    btn.addEventListener("click", () => selectDate(date));
    calDays.appendChild(btn);
  }
}

function changeMonth(delta) {
  const { viewDate } = state;
  state.viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + delta, 1);
  renderCalendar();
}

function selectDate(date) {
  state.selectedDate = date;
  state.selectedTime = null;
  bookingMsg.textContent = "";
  renderCalendar();
  renderSlots();
}

// ===== Horarios =====
function renderSlots() {
  timeSlots.innerHTML = "";

  if (!state.selectedDate) {
    selectedDateEl.textContent = "Selecciona un día en el calendario";
    timeSlots.innerHTML = `<p class="hint">Elige un día para ver los horarios disponibles.</p>`;
    return;
  }

  selectedDateEl.textContent = `Fecha: ${formatDate(state.selectedDate)}`;

  const key = formatKey(state.selectedDate);
  const booked = getBookings()[key] || [];
  const now = new Date();
  const isToday = key === formatKey(now);

  for (let h = OPEN_HOUR; h < CLOSE_HOUR; h++) {
    const time = `${String(h).padStart(2, "0")}:00`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "slot";
    btn.textContent = time;

    const alreadyPassed = isToday && h <= now.getHours();
    if (booked.includes(time) || alreadyPassed) btn.disabled = true;

    btn.setAttribute("aria-pressed", state.selectedTime === time ? "true" : "false");

    btn.addEventListener("click", () => {
      state.selectedTime = time;
      renderSlots();
    });

    timeSlots.appendChild(btn);
  }
}

// ===== Envío de la cita =====
bookingForm.addEventListener("submit", (e) => {
  e.preventDefault();

  if (!state.selectedDate || !state.selectedTime) {
    showMessage("Por favor selecciona un día y una hora.", "error");
    return;
  }

  const name = document.getElementById("name").value.trim();
  const phone = document.getElementById("phone").value.trim();
  const email = document.getElementById("email").value.trim();
  const service = document.getElementById("service").value;
  const notes = document.getElementById("notes").value.trim();

  const key = formatKey(state.selectedDate);
  const bookings = getBookings();
  bookings[key] = bookings[key] || [];

  if (bookings[key].includes(state.selectedTime)) {
    showMessage("Ese horario acaba de ser reservado. Elige otro.", "error");
    renderSlots();
    return;
  }

  bookings[key].push(state.selectedTime);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));

  const text =
    `Hola, quiero agendar una cita de podocosmiatría.\n\n` +
    `Nombre: ${name}\n` +
    `Fecha: ${formatDate(state.selectedDate)}\n` +
    `Hora: ${state.selectedTime}\n` +
    `Servicio: ${service}\n` +
    `Teléfono: ${phone}\n` +
    `Correo: ${email || "no indicado"}\n` +
    `Comentarios: ${notes || "ninguno"}`;

  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`, "_blank");

  showMessage(
    `¡Gracias, ${name}! Tu cita quedó apartada para el ${formatDate(state.selectedDate)} a las ${state.selectedTime}. Confirma el envío en WhatsApp.`,
    "ok"
  );

  bookingForm.reset();
  state.selectedDate = null;
  state.selectedTime = null;
  renderCalendar();
  renderSlots();
});

// ===== Eventos de navegación del calendario =====
prevMonthBtn.addEventListener("click", () => changeMonth(-1));
nextMonthBtn.addEventListener("click", () => changeMonth(1));

// ===== Enlaces de contacto (WhatsApp y correo) =====
document.querySelectorAll("[data-whatsapp]").forEach((el) => {
  el.href = `https://wa.me/${WHATSAPP_NUMBER}`;
  el.target = "_blank";
  el.rel = "noopener";
});

document.querySelectorAll("[data-email]").forEach((el) => {
  el.href = `mailto:${CONTACT_EMAIL}`;
});

document.querySelectorAll("[data-wa-text]").forEach((el) => {
  el.textContent = WHATSAPP_DISPLAY;
});

document.querySelectorAll("[data-email-text]").forEach((el) => {
  el.textContent = CONTACT_EMAIL;
});

// ===== Inicio =====
renderCalendar();
renderSlots();

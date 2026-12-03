document.addEventListener("DOMContentLoaded", () => {
  type MaternaEventCategory = "appointment" | "vaccine" | "lab" | "event";
  type MaternaEventStatus = "upcoming" | "in-progress" | "completed";
  type MaternaCalendarEvent = {
    id: string;
    date: string;
    title: string;
    category: MaternaEventCategory;
    status: MaternaEventStatus;
    time?: string;
    midwife?: string;
    description?: string;
  };

  const monthLabel = document.getElementById("monthLabel");
  const calendarGrid = document.getElementById("calendarGrid");
  const searchInput = document.getElementById("calendarSearch");
  const modal = document.getElementById("eventModal");
  const eventModalTitle = document.getElementById("eventModalTitle");
  const eventModalDescription = document.getElementById("eventModalDescription");
  const eventSubmitButton = document.getElementById("eventSubmitButton") as HTMLButtonElement;
  const form = document.getElementById("eventForm") as HTMLFormElement;
  const eventCategory = document.getElementById("eventCategory") as HTMLSelectElement;
  const eventTitle = document.getElementById("eventTitle") as HTMLInputElement;
  const eventDate = document.getElementById("eventDate") as HTMLInputElement;
  const eventTime = document.getElementById("eventTime") as HTMLSelectElement;
  const eventMidwife = document.getElementById("eventMidwife") as HTMLInputElement;
  const eventNotes = document.getElementById("eventNotes") as HTMLTextAreaElement;
  const emptyDayModal = document.getElementById("emptyDayModal");
  const emptyDayNumber = document.getElementById("emptyDayNumber");
  const emptyDayLabel = document.getElementById("emptyDayLabel");
  const eventDayModal = document.getElementById("eventDayModal");
  const eventDayList = document.getElementById("eventDayList");
  const eventDayNumber = document.getElementById("eventDayNumber");
  const eventDayLabel = document.getElementById("eventDayLabel");

  let viewDate = new Date(2026, 9, 1);
  let selectedDateKey: string | null = null;
  let editingEventId: string | null = null;
  let eventSequence = 0;
  let events: MaternaCalendarEvent[] = [
    { id: "materna-1", date: "2026-10-02", title: "Report - Week 1", category: "appointment", status: "upcoming" },
    { id: "materna-2", date: "2026-10-06", title: "Midwife Event", category: "event", status: "upcoming" },
    { id: "materna-3", date: "2026-10-06", title: "Vaccine Shot", category: "vaccine", status: "upcoming" },
    { id: "materna-4", date: "2026-10-12", title: "Midwife Event", category: "event", status: "upcoming" },
    { id: "materna-5", date: "2026-10-12", title: "Vaccine Shot", category: "vaccine", status: "upcoming" },
    { id: "materna-6", date: "2026-10-13", title: "Lab Screening", category: "lab", status: "upcoming" },
    { id: "materna-7", date: "2026-10-17", title: "Lab Screening", category: "lab", status: "upcoming" },
    { id: "materna-8", date: "2026-10-24", title: "Midwife Meeting", category: "event", status: "upcoming", time: "1:30 PM", midwife: "Jennie Kim" },
    { id: "materna-9", date: "2026-10-25", title: "Vaccine Shot", category: "vaccine", status: "upcoming" },
    { id: "materna-10", date: "2026-10-30", title: "Report - Week 4", category: "appointment", status: "upcoming" },
    { id: "materna-11", date: "2026-10-30", title: "Vaccine Shot", category: "vaccine", status: "upcoming" }
  ];

  const monthNames = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const categoryLabels = {
    appointment: "Appointment",
    vaccine: "Vaccination",
    lab: "Screening",
    event: "Meeting"
  };
  const statusLabels: Record<MaternaEventStatus, string> = {
    upcoming: "Upcoming",
    "in-progress": "In Progress",
    completed: "Completed"
  };
  const categoryIcons: Record<MaternaEventCategory, string> = {
    appointment: "mdi:calendar-check",
    vaccine: "mdi:needle",
    lab: "mdi:flask",
    event: "mdi:account-group"
  };
  const weekdayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  function toDateKey(year: number, month: number, day: number): string {
    return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  function setDayHeading(date: Date, numberElement: HTMLElement, labelElement: HTMLElement): void {
    numberElement.textContent = String(date.getDate());
    labelElement.textContent = `${monthNames[date.getMonth()]} ${date.getFullYear()} • ${weekdayNames[date.getDay()]}`.toUpperCase();
  }

  function canManageEvent(event: MaternaCalendarEvent): boolean {
    return event.category === "event";
  }

  function renderEventDay(date: Date, dayEvents: MaternaCalendarEvent[]): void {
    setDayHeading(date, eventDayNumber, eventDayLabel);
    eventDayList.replaceChildren();

    dayEvents.forEach(event => {
      const card = document.createElement("div");
      card.className = `day-event-card ${event.category}`;

      const icon = document.createElement("span");
      icon.className = `day-event-icon ${event.category}`;
      icon.setAttribute("aria-hidden", "true");
      icon.innerHTML = `<iconify-icon icon="${categoryIcons[event.category]}" width="22" height="22"></iconify-icon>`;

      const details = document.createElement("div");
      details.className = "day-event-details";

      const type = document.createElement("span");
      type.className = "day-event-type";
      type.textContent = categoryLabels[event.category] || "Event";

      const title = document.createElement("strong");
      title.className = "day-event-title";
      title.textContent = event.title;

      details.append(title, type);
      const status = document.createElement("span");
      status.className = `day-event-status ${event.status}`;
      status.textContent = statusLabels[event.status];
      details.appendChild(status);
      if (event.midwife) {
        const midwife = document.createElement("span");
        midwife.className = "day-event-description";
        midwife.textContent = `Midwife: ${event.midwife}`;
        details.appendChild(midwife);
      }
      if (event.description) {
        const description = document.createElement("span");
        description.className = "day-event-description";
        description.textContent = event.description;
        details.appendChild(description);
      }
      card.append(icon, details);

      if (event.time) {
        const time = document.createElement("span");
        time.className = "day-event-time";
        time.textContent = event.time;
        card.appendChild(time);
      }

      const actions = document.createElement("div");
      actions.className = "day-event-actions";
      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.dataset.action = "delete";
      deleteButton.dataset.eventId = event.id;
      deleteButton.setAttribute("aria-label", `Delete ${event.title}`);
      deleteButton.textContent = "Delete";
      const editButton = document.createElement("button");
      editButton.type = "button";
      editButton.dataset.action = "edit";
      editButton.dataset.eventId = event.id;
      editButton.setAttribute("aria-label", `Edit ${event.title}`);
      editButton.textContent = "Edit";
      editButton.disabled = !canManageEvent(event);
      deleteButton.disabled = !canManageEvent(event);
      if (!canManageEvent(event)) {
        editButton.title = "Only Event entries can be edited.";
        deleteButton.title = "Only Event entries can be deleted.";
      }
      actions.append(deleteButton, editButton);
      card.appendChild(actions);

      eventDayList.appendChild(card);
    });

    eventDayModal.classList.add("open");
  }

  function renderCalendar(): void {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    monthLabel.textContent = `${monthNames[month]} ${year}`;
    calendarGrid.innerHTML = "";

    const first = new Date(year, month, 1);
    const gridStart = new Date(year, month, 1 - first.getDay());
    const query = (searchInput.value || "").toLowerCase().trim();

    for (let i = 0; i < 35; i++) {
      const day = new Date(gridStart);
      day.setDate(gridStart.getDate() + i);
      const dayKey = toDateKey(day.getFullYear(), day.getMonth(), day.getDate());
      const cell = document.createElement("div");
      cell.className = "calendar-day";
      cell.dataset.date = dayKey;
      if (day.getMonth() !== month) cell.classList.add("outside-month");
      const dayEvents = events.filter(event => event.date === dayKey);
      cell.classList.add(dayEvents.length ? "has-events" : "empty-day");
      cell.innerHTML = `<span class="day-number">${day.getDate()}</span><div class="event-stack"></div>`;

      const stack = cell.querySelector(".event-stack");
      dayEvents
        .filter(event => !query || event.title.toLowerCase().includes(query) || event.category.includes(query))
        .forEach(event => {
          const pill = document.createElement("span");
          pill.className = `event-pill ${event.category}`;
          pill.title = event.title;
          const icon = document.createElement("iconify-icon");
          icon.setAttribute("icon", categoryIcons[event.category]);
          icon.setAttribute("aria-hidden", "true");
          const title = document.createElement("span");
          title.textContent = event.title;
          pill.append(icon, title);
          stack.appendChild(pill);
        });
      calendarGrid.appendChild(cell);
    }
  }

  function clearEditTimeOption(): void {
    eventTime.querySelector('option[data-edit-time-option]')?.remove();
  }

  function setEditTime(value: string | undefined): void {
    clearEditTimeOption();
    if (value && !Array.from(eventTime.options).some(option => option.value === value)) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      option.dataset.editTimeOption = "true";
      eventTime.appendChild(option);
    }
    eventTime.value = value || "";
  }

  function openAddModal(dateKey: string | null = selectedDateKey): void {
    editingEventId = null;
    clearEditTimeOption();
    form.reset();
    eventModalTitle.textContent = "ADD EVENT";
    eventModalDescription.textContent = "Add an event";
    eventSubmitButton.textContent = "Save Event";
    eventDate.value = dateKey || toDateKey(viewDate.getFullYear(), viewDate.getMonth(), 1);
    eventDayModal.classList.remove("open");
    modal.classList.add("open");
  }

  function openEditModal(event: MaternaCalendarEvent): void {
    editingEventId = event.id;
    clearEditTimeOption();
    form.reset();
    eventCategory.value = event.category;
    eventCategory.dispatchEvent(new Event("mhims:select-sync"));
    eventTitle.value = event.title;
    eventDate.value = event.date;
    setEditTime(event.time);
    eventMidwife.value = event.midwife || "";
    eventNotes.value = event.description || "";
    eventModalTitle.textContent = "EDIT EVENT";
    eventModalDescription.textContent = "Update event details";
    eventSubmitButton.textContent = "Update Event";
    eventDayModal.classList.remove("open");
    modal.classList.add("open");
    eventTitle.focus();
  }

  document.getElementById("prevMonth").addEventListener("click", () => {
    viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1);
    selectedDateKey = null;
    renderCalendar();
  });
  document.getElementById("nextMonth").addEventListener("click", () => {
    viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1);
    selectedDateKey = null;
    renderCalendar();
  });
  searchInput.addEventListener("input", renderCalendar);
  calendarGrid.addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    const cell = event.target.closest<HTMLElement>(".calendar-day");
    if (!cell?.dataset.date) return;

    const selectedDate = new Date(`${cell.dataset.date}T00:00:00`);
    selectedDateKey = cell.dataset.date;
    const dayEvents = events.filter(calendarEvent => calendarEvent.date === cell.dataset.date);
    if (dayEvents.length) {
      renderEventDay(selectedDate, dayEvents);
      return;
    }

    setDayHeading(selectedDate, emptyDayNumber, emptyDayLabel);
    emptyDayModal.classList.add("open");
  });

  document.getElementById("openEventModal").addEventListener("click", () => openAddModal());
  document.querySelectorAll("[data-close-modal]").forEach(button => {
    button.addEventListener("click", () => modal.classList.remove("open"));
  });
  document.querySelectorAll("[data-close-empty-modal]").forEach(button => {
    button.addEventListener("click", () => emptyDayModal.classList.remove("open"));
  });
  document.querySelectorAll("[data-close-event-day]").forEach(button => {
    button.addEventListener("click", () => eventDayModal.classList.remove("open"));
  });
  modal.addEventListener("click", event => {
    if (event.target === modal) modal.classList.remove("open");
  });
  emptyDayModal.addEventListener("click", event => {
    if (event.target === emptyDayModal) emptyDayModal.classList.remove("open");
  });
  eventDayModal.addEventListener("click", event => {
    if (event.target === eventDayModal) eventDayModal.classList.remove("open");
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const existingEvent = events.find(calendarEvent => calendarEvent.id === editingEventId);
    const savedEvent: MaternaCalendarEvent = {
      id: existingEvent?.id || `materna-${Date.now()}-${++eventSequence}`,
      date: eventDate.value,
      title: eventTitle.value.trim(),
      category: eventCategory.value as MaternaEventCategory,
      status: existingEvent?.status || "upcoming",
      time: eventTime.value && eventTime.value !== "00:00 - 00:00" ? eventTime.value : undefined,
      midwife: eventMidwife.value.trim() || undefined,
      description: eventNotes.value.trim() || undefined
    };

    events = editingEventId
      ? events.map(calendarEvent => calendarEvent.id === editingEventId ? savedEvent : calendarEvent)
      : [...events, savedEvent];
    clearEditTimeOption();
    selectedDateKey = savedEvent.date;
    viewDate = new Date(`${savedEvent.date}T00:00:00`);
    modal.classList.remove("open");
    renderCalendar();
    const dayEvents = events.filter(calendarEvent => calendarEvent.date === savedEvent.date);
    if (dayEvents.length) renderEventDay(new Date(`${savedEvent.date}T00:00:00`), dayEvents);
    editingEventId = null;
  });

  eventDayList.addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    const actionButton = event.target.closest<HTMLButtonElement>("button[data-action]");
    const eventId = actionButton?.dataset.eventId;
    if (!actionButton || !eventId) return;

    const selectedEvent = events.find(calendarEvent => calendarEvent.id === eventId);
    if (!selectedEvent) return;
    if (!canManageEvent(selectedEvent)) return;

    if (actionButton.dataset.action === "edit") {
      openEditModal(selectedEvent);
    } else if (actionButton.dataset.action === "delete" && window.confirm(`Delete "${selectedEvent.title}"?`)) {
      events = events.filter(calendarEvent => calendarEvent.id !== eventId);
      renderCalendar();
      const dayEvents = events.filter(calendarEvent => calendarEvent.date === selectedEvent.date);
      if (dayEvents.length) {
        renderEventDay(new Date(`${selectedEvent.date}T00:00:00`), dayEvents);
      } else {
        eventDayModal.classList.remove("open");
        setDayHeading(new Date(`${selectedEvent.date}T00:00:00`), emptyDayNumber, emptyDayLabel);
        emptyDayModal.classList.add("open");
      }
    }
  });

  renderCalendar();
});

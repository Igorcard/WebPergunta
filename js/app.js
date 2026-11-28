(function () {
  "use strict";

  const questionView = document.getElementById("question-view");
  const yesView = document.getElementById("yes-view");
  const dateView = document.getElementById("date-view");
  const placeView = document.getElementById("place-view");
  const reviewView = document.getElementById("review-view");
  const successView = document.getElementById("success-view");
  const btnYes = document.getElementById("btn-yes");
  const btnNo = document.getElementById("btn-no");
  const escapeArea = document.getElementById("escape-area");
  const form = document.getElementById("invitation-form");
  const calendarDays = document.getElementById("calendar-days");
  const calendarMonth = document.getElementById("calendar-month");
  const previousMonth = document.getElementById("previous-month");
  const nextMonth = document.getElementById("next-month");
  const continueDate = document.getElementById("continue-date");
  const continuePlace = document.getElementById("continue-place");
  const dateFeedback = document.getElementById("date-feedback");
  const placeFeedback = document.getElementById("place-feedback");
  const submitButton = document.getElementById("submit-invitation");
  const sendStatus = document.getElementById("send-status");
  const FORM_ENDPOINT = "https://formsubmit.co/ajax/igorcardosofrancolin@gmail.com";
  const SUCCESS_VIDEO_URL = "https://www.youtube.com/shorts/fhIR7yTqwbA";
  const REDIRECT_DELAY_MS = 2000;
  const SEND_TIMEOUT_MS = 20000;

  const monthFormat = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" });
  const shortDateFormat = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });
  const fullDateFormat = new Intl.DateTimeFormat("pt-BR", { dateStyle: "full" });

  let noOffsetX = 0;
  let noOffsetY = 0;
  let visibleView = questionView;
  let visibleMonth;
  let selectedDate = null;
  let selectedPlace = "";
  let sending = false;

  function getRandomPosition() {
    const areaRect = escapeArea.getBoundingClientRect();
    const btnRect = btnNo.getBoundingClientRect();
    const maxX = Math.max(0, areaRect.width - btnRect.width);
    const maxY = Math.max(0, areaRect.height - btnRect.height);
    const x = Math.random() * maxX - maxX / 2;
    const y = Math.random() * maxY - maxY / 2;
    return { x, y };
  }

  function moveNoButton() {
    const { x, y } = getRandomPosition();
    noOffsetX = x;
    noOffsetY = y;
    btnNo.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
  }

  function clampNoButtonPosition() {
    const areaRect = escapeArea.getBoundingClientRect();
    const btnRect = btnNo.getBoundingClientRect();
    const maxX = Math.max(0, (areaRect.width - btnRect.width) / 2);
    const maxY = Math.max(0, (areaRect.height - btnRect.height) / 2);
    noOffsetX = Math.min(maxX, Math.max(-maxX, noOffsetX));
    noOffsetY = Math.min(maxY, Math.max(-maxY, noOffsetY));
    btnNo.style.transform = `translate(calc(-50% + ${noOffsetX}px), calc(-50% + ${noOffsetY}px))`;
  }

  function showView(view) {
    visibleView.hidden = true;
    visibleView = view;
    view.hidden = false;
    view.querySelector("h2").focus();
  }

  function todayAtMidnight() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
  }

  function renderCalendar() {
    const today = todayAtMidnight();
    const year = visibleMonth.getFullYear();
    const month = visibleMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days = document.createDocumentFragment();
    calendarMonth.textContent = monthFormat.format(visibleMonth);
    previousMonth.disabled = visibleMonth <= new Date(today.getFullYear(), today.getMonth(), 1);

    for (let i = 0; i < visibleMonth.getDay(); i += 1) {
      const spacer = document.createElement("span");
      spacer.setAttribute("aria-hidden", "true");
      days.append(spacer);
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = new Date(year, month, day);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "calendar__day";
      button.textContent = day;
      button.disabled = date < today;
      button.setAttribute("aria-label", fullDateFormat.format(date));
      button.setAttribute("aria-pressed", String(date.getTime() === selectedDate?.getTime()));
      if (date.getTime() === today.getTime()) {
        button.setAttribute("aria-current", "date");
      }
      button.addEventListener("click", () => {
        calendarDays.querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed", "false");
        button.setAttribute("aria-pressed", "true");
        selectedDate = date;
        dateFeedback.textContent = `Combinado! Dia ${shortDateFormat.format(date)} vai ser especial 💕`;
        continueDate.hidden = false;
      });
      days.append(button);
    }

    calendarDays.replaceChildren(days);
  }

  function changeMonth(offset) {
    visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + offset, 1);
    renderCalendar();
    if (offset < 0 && previousMonth.disabled) {
      nextMonth.focus();
    }
  }

  function showConfirmed() {
    showView(successView);
    form.hidden = true;

    setTimeout(() => {
      window.location.href = SUCCESS_VIDEO_URL;
    }, REDIRECT_DELAY_MS);
  }

  async function sendInvitation(event) {
    event.preventDefault();
    if (visibleView !== reviewView || !selectedDate || !selectedPlace || sending) {
      return;
    }

    sending = true;
    submitButton.disabled = true;
    submitButton.textContent = "Enviando…";
    sendStatus.textContent = "Enviando sua resposta.";

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), SEND_TIMEOUT_MS);

    try {
      const response = await fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          Resposta: "Sim",
          Data: fullDateFormat.format(selectedDate),
          Local: selectedPlace,
          _subject: "Encontro confirmado 💕",
          _template: "table",
          _captcha: "false"
        })
      });
      const result = await response.json();
      if (!response.ok || (result?.success !== true && result?.success !== "true")) {
        const message = typeof result?.message === "string" ? result.message : "";
        console.warn("FormSubmit recusou o envio:", response.status, message);

        if (/\b(?:needs activation|activate form)\b/i.test(message)) {
          sendStatus.textContent = "Falta ativar o formulário. Abra o e-mail do FormSubmit, clique em “Activate Form” e envie de novo.";
        } else if (/through a web server|browsed as html files/i.test(message)) {
          sendStatus.textContent = "Abra a página pelo servidor local ou pelo link publicado e envie de novo.";
        } else {
          sendStatus.textContent = "O serviço de envio recusou a resposta. Tente novamente.";
        }
        return;
      }
      showConfirmed();
    } catch (error) {
      console.warn("Falha ao comunicar com o FormSubmit:", error);
      sendStatus.textContent = controller.signal.aborted
        ? "O envio demorou demais. Tente novamente."
        : "Não foi possível confirmar o envio. Tente novamente.";
    } finally {
      clearTimeout(timeout);
      sending = false;
      if (visibleView === reviewView) {
        submitButton.textContent = "Enviar";
        submitButton.disabled = false;
      }
    }
  }

  function handleNoEscape(event) {
    event.preventDefault();
    moveNoButton();
  }

  btnYes.addEventListener("click", () => showView(yesView));

  btnNo.addEventListener("mouseenter", handleNoEscape);
  btnNo.addEventListener("pointerdown", handleNoEscape);
  btnNo.addEventListener("focus", handleNoEscape);
  btnNo.addEventListener("click", handleNoEscape);

  document.getElementById("continue-yes").addEventListener("click", () => {
    const today = todayAtMidnight();
    visibleMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    renderCalendar();
    form.hidden = false;
    showView(dateView);
  });
  previousMonth.addEventListener("click", () => changeMonth(-1));
  nextMonth.addEventListener("click", () => changeMonth(1));
  continueDate.addEventListener("click", () => showView(placeView));
  document.getElementById("place-options").addEventListener("change", (event) => {
    selectedPlace = event.target.value;
    placeFeedback.textContent = "Acertou em cheio, esse é o lugar que eu te levaria! 💕";
    continuePlace.hidden = false;
  });
  continuePlace.addEventListener("click", () => {
    document.getElementById("answer-summary").textContent = `${selectedPlace} · ${fullDateFormat.format(selectedDate)}`;
    showView(reviewView);
  });
  form.addEventListener("submit", sendInvitation);
  window.addEventListener("resize", clampNoButtonPosition);
})();

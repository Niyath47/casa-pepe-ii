/* Casa Pepe II · Albal
   - Estado abierto/cerrado en hora de Madrid
   - Fila de "hoy" en el tablero de horarios
   - Formulario que prepara un mensaje de WhatsApp
   - Revelado suave al hacer scroll
*/

(function () {
  "use strict";

  // Solo ocultamos los elementos .reveal cuando JS está activo.
  document.documentElement.classList.add("js");

  var PHONE_INTL = "34961266966";
  var TZ = "Europe/Madrid";

  // 0 = domingo … 6 = sábado. Cada tramo: [apertura, cierre] en minutos desde las 00:00.
  var SCHEDULE = {
    1: [[360, 960]], // lunes     06:00–16:00
    2: [[360, 960]], // martes    06:00–16:00
    3: [[360, 960]], // miércoles 06:00–16:00
    4: [[360, 960]], // jueves    06:00–16:00
    5: [[360, 960]], // viernes   06:00–16:00
    6: [[360, 780]], // sábado    06:00–13:00
    0: []            // domingo   cerrado
  };

  var DAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

  function madridNow() {
    var parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: TZ, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
    }).formatToParts(new Date());
    var get = function (t) {
      var p = parts.find(function (x) { return x.type === t; });
      return p ? p.value : "";
    };
    var map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { day: map[get("weekday")], minutes: parseInt(get("hour"), 10) * 60 + parseInt(get("minute"), 10) };
  }

  function hhmm(mins) {
    var h = Math.floor(mins / 60), m = mins % 60;
    return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m;
  }

  function statusAt(now) {
    var today = SCHEDULE[now.day] || [];
    for (var i = 0; i < today.length; i++) {
      if (now.minutes >= today[i][0] && now.minutes < today[i][1]) {
        return { open: true, text: "Abierto ahora · hasta las " + hhmm(today[i][1]) };
      }
    }
    // siguiente apertura: busca hoy y los 6 días siguientes
    for (var d = 0; d <= 7; d++) {
      var dayIdx = (now.day + d) % 7;
      var slots = SCHEDULE[dayIdx] || [];
      for (var j = 0; j < slots.length; j++) {
        if (d > 0 || slots[j][0] > now.minutes) {
          var when = d === 0 ? "hoy" : d === 1 ? "mañana" : "el " + DAYS[dayIdx].toLowerCase();
          return { open: false, text: "Cerrado ahora · abrimos " + when + " a las " + hhmm(slots[j][0]) };
        }
      }
    }
    return { open: false, text: "Cerrado ahora" };
  }

  // ----- Barra de estado -----
  var statusEl = document.getElementById("status");
  var statusText = document.getElementById("status-text");
  var boardNow = document.getElementById("board-now");

  function paintStatus() {
    var now = madridNow();
    var st = statusAt(now);
    if (statusEl && statusText) {
      statusEl.classList.toggle("status--open", st.open);
      statusEl.classList.toggle("status--closed", !st.open);
      statusText.textContent = st.text;
    }
    if (boardNow) {
      boardNow.textContent = "Hoy, " + DAYS[now.day].toLowerCase() + " · " + (st.open ? "abierto" : "cerrado") + ".";
    }
    // Fila de hoy resaltada
    var rows = document.querySelectorAll(".horas__row[data-day]");
    rows.forEach(function (row) {
      var isToday = Number(row.getAttribute("data-day")) === now.day;
      row.classList.toggle("is-today", isToday);
      if (isToday) row.setAttribute("aria-current", "date");
      else row.removeAttribute("aria-current");
    });
  }

  paintStatus();
  setInterval(paintStatus, 60000);

  // ----- Formulario -> WhatsApp -----
  var form = document.getElementById("enquiry");
  if (form) {
    var errorEl = document.getElementById("form-error");
    var nameEl = document.getElementById("f-name");
    var topicEl = document.getElementById("f-topic");
    var msgEl = document.getElementById("f-msg");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = nameEl.value.trim();
      var msg = msgEl.value.trim();
      var topic = topicEl.value;

      [nameEl, msgEl].forEach(function (el) { el.removeAttribute("aria-invalid"); });

      if (!name || !msg) {
        errorEl.hidden = false;
        errorEl.textContent = "Escribe tu nombre y tu mensaje para poder preparar el WhatsApp.";
        if (!name) nameEl.setAttribute("aria-invalid", "true");
        if (!msg) msgEl.setAttribute("aria-invalid", "true");
        (!name ? nameEl : msgEl).focus();
        return;
      }

      errorEl.hidden = true;
      var text = "Hola, soy " + name + ". Escribo a Casa Pepe II sobre " + topic + ": " + msg;
      var url = "https://wa.me/" + PHONE_INTL + "?text=" + encodeURIComponent(text);
      window.open(url, "_blank", "noopener");
    });
  }

  // ----- Revelado al hacer scroll -----
  var items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && items.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("is-in"); });
  }
})();

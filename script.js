(() => {
  const OPERATORS = new Set(["+", "−", "×", "÷"]);
  const STORAGE_KEYS = {
    theme: "codealpha_calc_theme",
    history: "codealpha_calc_history",
  };
  const MAX_HISTORY = 25;

  const expressionEl = document.getElementById("expression");
  const previewEl = document.getElementById("preview");
  const keypadEl = document.querySelector(".keypad");
  const themeToggleBtn = document.getElementById("themeToggle");
  const historyToggleBtn = document.getElementById("historyToggle");
  const historyPanel = document.getElementById("historyPanel");
  const historyListEl = document.getElementById("historyList");
  const historyEmptyEl = document.getElementById("historyEmpty");
  const clearHistoryBtn = document.getElementById("clearHistory");

  let expression = "";
  let justEvaluated = false;
  let history = loadHistory();

  initTheme();
  renderHistory();
  updateDisplay();

  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    const preferred =
      saved ||
      (window.matchMedia("(prefers-color-scheme: light)").matches
        ? "light"
        : "dark");
    document.documentElement.setAttribute("data-theme", preferred);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(STORAGE_KEYS.theme, next);
  }

  function loadHistory() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEYS.history));
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveHistory() {
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
  }

  function renderHistory() {
    historyListEl.innerHTML = "";
    historyEmptyEl.hidden = history.length > 0;
    clearHistoryBtn.hidden = history.length === 0;

    for (const item of history) {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "history-item";
      btn.innerHTML = `
        <span class="history-expr">${escapeHtml(item.expr)}</span>
        <span class="history-res">= ${escapeHtml(item.result)}</span>
      `;
      btn.addEventListener("click", () => {
        expression = item.result;
        justEvaluated = true;
        updateDisplay();
      });
      li.appendChild(btn);
      historyListEl.appendChild(li);
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function toggleHistory() {
    const willShow = historyPanel.hidden;
    historyPanel.hidden = !willShow;
    historyToggleBtn.setAttribute("aria-expanded", String(willShow));
  }

  function tokenize(expr) {
    const tokens = [];
    let i = 0;

    while (i < expr.length) {
      const ch = expr[i];

      if (ch === " ") {
        i += 1;
        continue;
      }

      const isUnaryMinus =
        ch === "−" &&
        (tokens.length === 0 ||
          tokens[tokens.length - 1].type === "op");

      if ((ch >= "0" && ch <= "9") || ch === "." || isUnaryMinus) {
        let numStr = isUnaryMinus ? "-" : "";
        if (isUnaryMinus) i += 1;

        while (i < expr.length && ((expr[i] >= "0" && expr[i] <= "9") || expr[i] === ".")) {
          numStr += expr[i];
          i += 1;
        }

        if (numStr === "-" || numStr === "." || numStr === "-.") {
          return null;
        }

        const value = Number(numStr);
        if (!Number.isFinite(value)) return null;
        tokens.push({ type: "num", value });
        continue;
      }

      if (OPERATORS.has(ch)) {
        tokens.push({ type: "op", value: ch });
        i += 1;
        continue;
      }

      return null;
    }

    return tokens;
  }

  function evaluateExpression(expr) {
    if (!expr) return { ok: false, empty: true };

    const tokens = tokenize(expr);
    if (!tokens || tokens.length === 0) return { ok: false };
    if (tokens[tokens.length - 1].type === "op") return { ok: false, incomplete: true };

    const values = [];
    const ops = [];
    const precedence = (op) => (op === "×" || op === "÷" ? 2 : 1);

    const applyOp = () => {
      const op = ops.pop();
      const b = values.pop();
      const a = values.pop();
      if (a === undefined || b === undefined) return { ok: false };

      let res;
      if (op === "+") res = a + b;
      else if (op === "−") res = a - b;
      else if (op === "×") res = a * b;
      else if (op === "÷") {
        if (b === 0) return { ok: false, error: "Cannot divide by 0" };
        res = a / b;
      }

      if (!Number.isFinite(res)) return { ok: false, error: "Error" };
      values.push(res);
      return { ok: true };
    };

    for (const token of tokens) {
      if (token.type === "num") {
        values.push(token.value);
      } else {
        while (ops.length > 0 && precedence(ops[ops.length - 1]) >= precedence(token.value)) {
          const step = applyOp();
          if (!step.ok) return step;
        }
        ops.push(token.value);
      }
    }

    while (ops.length > 0) {
      const step = applyOp();
      if (!step.ok) return step;
    }

    if (values.length !== 1) return { ok: false };
    return { ok: true, value: formatNumber(values[0]) };
  }

  function formatNumber(num) {
    if (Object.is(num, -0)) num = 0;
    const rounded = Number.parseFloat(num.toPrecision(12));
    if (Math.abs(rounded) >= 1e12 || (Math.abs(rounded) > 0 && Math.abs(rounded) < 1e-7)) {
      return rounded.toExponential(6).replace(/\.?0+e/, "e");
    }
    return String(rounded);
  }

  function hasOperator(expr) {
    const tokens = tokenize(expr);
    return Array.isArray(tokens) && tokens.some((t) => t.type === "op");
  }

  function getLastNumberRange(expr) {
    let end = expr.length;
    let start = end;

    while (start > 0 && ((expr[start - 1] >= "0" && expr[start - 1] <= "9") || expr[start - 1] === ".")) {
      start -= 1;
    }

    const hasUnaryMinus =
      start > 0 &&
      expr[start - 1] === "−" &&
      (start - 1 === 0 || OPERATORS.has(expr[start - 2]));

    if (hasUnaryMinus) start -= 1;
    return { start, end, text: expr.slice(start, end) };
  }

  function appendValue(val) {
    expressionEl.classList.remove("error");

    if (OPERATORS.has(val)) {
      if (!expression) {
        if (val === "−") expression = "−";
        updateDisplay();
        return;
      }

      const last = expression[expression.length - 1];
      if (last === "−" && expression.length === 1) return;

      if (OPERATORS.has(last)) {
        const prev = expression[expression.length - 2];
        if (val === "−" && last !== "−" && (!prev || !OPERATORS.has(prev))) {
          expression += val;
        } else if (OPERATORS.has(prev)) {
          expression = expression.slice(0, -2) + val;
        } else {
          expression = expression.slice(0, -1) + val;
        }
      } else if (last === ".") {
        expression = expression.slice(0, -1) + val;
      } else {
        expression += val;
      }

      justEvaluated = false;
      updateDisplay();
      return;
    }

    if (justEvaluated) {
      expression = "";
      justEvaluated = false;
    }

    if (val === ".") {
      const lastNum = getLastNumberRange(expression).text;
      if (lastNum.includes(".")) return;
      if (!lastNum || lastNum === "−") expression += "0.";
      else expression += ".";
      updateDisplay();
      return;
    }

    const lastNum = getLastNumberRange(expression).text;
    if (lastNum === "0") {
      expression = expression.slice(0, -1) + val;
    } else if (lastNum === "−0") {
      expression = expression.slice(0, -1) + val;
    } else {
      expression += val;
    }

    updateDisplay();
  }

  function handleClear() {
    expression = "";
    justEvaluated = false;
    expressionEl.classList.remove("error");
    updateDisplay();
  }

  function handleDelete() {
    if (justEvaluated) {
      handleClear();
      return;
    }
    expression = expression.slice(0, -1);
    expressionEl.classList.remove("error");
    updateDisplay();
  }

  function handlePercent() {
    const range = getLastNumberRange(expression);
    if (!range.text || range.text === "−") return;

    const num = Number(range.text.replace("−", "-"));
    if (!Number.isFinite(num)) return;

    const converted = formatNumber(num / 100).replace("-", "−");
    expression = expression.slice(0, range.start) + converted;
    justEvaluated = false;
    updateDisplay();
  }

  function handleNegate() {
    if (!expression) {
      expression = "−";
      updateDisplay();
      return;
    }

    const range = getLastNumberRange(expression);
    if (!range.text) return;

    if (range.text.startsWith("−")) {
      expression = expression.slice(0, range.start) + range.text.slice(1);
    } else {
      expression = expression.slice(0, range.start) + "−" + range.text;
    }

    justEvaluated = false;
    updateDisplay();
  }

  function handleEquals() {
    if (!expression) return;

    const result = evaluateExpression(expression);
    if (!result.ok) {
      if (result.error) {
        expressionEl.textContent = result.error;
        expressionEl.classList.add("error");
        previewEl.textContent = "";
        justEvaluated = true;
      }
      return;
    }

    const formattedExpr = expression;
    const formattedResult = result.value.replace("-", "−");

    if (hasOperator(formattedExpr)) {
      history.unshift({ expr: formattedExpr, result: formattedResult });
      if (history.length > MAX_HISTORY) history.length = MAX_HISTORY;
      saveHistory();
      renderHistory();
    }

    expression = formattedResult;
    justEvaluated = true;
    expressionEl.classList.remove("error");
    updateDisplay();
  }

  function updateDisplay() {
    expressionEl.textContent = expression || "0";
    expressionEl.classList.toggle("compact", (expression || "0").length > 12);
    previewEl.classList.remove("error");

    if (!expression || justEvaluated || !hasOperator(expression)) {
      previewEl.textContent = "";
      return;
    }

    const result = evaluateExpression(expression);
    if (result.ok) {
      previewEl.textContent = `= ${result.value.replace("-", "−")}`;
    } else if (result.error) {
      previewEl.textContent = result.error;
      previewEl.classList.add("error");
    } else {
      previewEl.textContent = "";
    }
  }

  function flashKey(selector) {
    const keyBtn = keypadEl.querySelector(selector);
    if (!keyBtn) return;
    keyBtn.classList.add("pressed");
    setTimeout(() => keyBtn.classList.remove("pressed"), 110);
  }

  keypadEl.addEventListener("click", (event) => {
    const btn = event.target.closest("button");
    if (!btn) return;

    const { value, action } = btn.dataset;
    if (value !== undefined) {
      appendValue(value);
    } else if (action === "clear") {
      handleClear();
    } else if (action === "delete") {
      handleDelete();
    } else if (action === "percent") {
      handlePercent();
    } else if (action === "negate") {
      handleNegate();
    } else if (action === "equals") {
      handleEquals();
    }
  });

  document.addEventListener("keydown", (event) => {
    const key = event.key;

    if (key >= "0" && key <= "9") {
      event.preventDefault();
      appendValue(key);
      flashKey(`[data-key="${key}"]`);
    } else if (key === ".") {
      event.preventDefault();
      appendValue(".");
      flashKey('[data-key="."]');
    } else if (key === "+") {
      event.preventDefault();
      appendValue("+");
      flashKey('[data-key="+"]');
    } else if (key === "-") {
      event.preventDefault();
      appendValue("−");
      flashKey('[data-key="-"]');
    } else if (key === "*") {
      event.preventDefault();
      appendValue("×");
      flashKey('[data-key="*"]');
    } else if (key === "/") {
      event.preventDefault();
      appendValue("÷");
      flashKey('[data-key="/"]');
    } else if (key === "%") {
      event.preventDefault();
      handlePercent();
      flashKey('[data-key="%"]');
    } else if (key === "Enter" || key === "=") {
      event.preventDefault();
      handleEquals();
      flashKey('[data-key="Enter"]');
    } else if (key === "Backspace") {
      event.preventDefault();
      handleDelete();
      flashKey('[data-key="Backspace"]');
    } else if (key === "Escape" || key.toLowerCase() === "c") {
      event.preventDefault();
      handleClear();
      flashKey('[data-key="Escape"]');
    } else if (key.toLowerCase() === "h") {
      toggleHistory();
    }
  });

  themeToggleBtn.addEventListener("click", toggleTheme);
  historyToggleBtn.addEventListener("click", toggleHistory);
  clearHistoryBtn.addEventListener("click", () => {
    history = [];
    saveHistory();
    renderHistory();
  });
})();

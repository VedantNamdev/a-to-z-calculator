"use strict";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const toolGrid = $("#tool-grid");
const workspace = $("#workspace");
const calculatorRoot = $("#calculator-root");
const historyList = $("#history-list");
const historyEmpty = $("#history-empty");
const HISTORY_KEY = "atoz-calculator-history-v1";
const THEME_KEY = "atoz-calculator-theme-v1";
const MAX_HISTORY = 30;

const tools = [
  { id: "scientific", title: "Scientific calculator", category: "Math", icon: "∑", description: "Everyday arithmetic, trig, logarithms, memory, and a calculation history.", tags: ["Scientific", "Keyboard"] },
  { id: "currency", title: "Currency converter", category: "Conversion", icon: "¤", description: "Convert major currencies with live rates when available and offline estimates.", tags: ["Live rates", "Global"] },
  { id: "units", title: "Unit converter", category: "Conversion", icon: "⇄", description: "Length, mass, temperature, area, volume, speed, time, data, and pressure.", tags: ["9 categories", "Instant"] },
  { id: "discount", title: "Discount & tax", category: "Finance", icon: "%", description: "Calculate sale price, sales tax or GST, and total savings.", tags: ["Shopping", "Tax"] },
  { id: "loan", title: "Loan / EMI", category: "Finance", icon: "↗", description: "Estimate monthly payments, total interest, and full loan cost.", tags: ["Monthly EMI", "Loan"] },
  { id: "interest", title: "Interest & investment", category: "Finance", icon: "↗", description: "Compare simple and compound interest growth over time.", tags: ["Savings", "Growth"] },
  { id: "tip", title: "Tip & split bill", category: "Finance", icon: "÷", description: "Add a tip and split a restaurant bill between any number of people.", tags: ["Dining", "Split"] },
  { id: "age", title: "Age calculator", category: "Date", icon: "◷", description: "Calculate exact age in years, months, and days.", tags: ["Birthday", "Age"] },
  { id: "date-difference", title: "Date difference", category: "Date", icon: "▣", description: "Count the exact days, weeks, and months between two dates.", tags: ["Days", "Dates"] },
  { id: "timezone", title: "Time zone converter", category: "Date", icon: "◉", description: "Convert a local date and time between global time zones.", tags: ["World clock", "Time"] },
  { id: "bmi", title: "BMI calculator", category: "Health", icon: "♡", description: "Estimate BMI with metric or imperial measurements.", tags: ["BMI", "Metric / imperial"] },
  { id: "bmr", title: "BMR & calories", category: "Health", icon: "♨", description: "Estimate resting energy use and daily calorie needs.", tags: ["BMR", "Daily calories"] }
];

const unitCategories = {
  Length: { units: { Millimeter: 0.001, Centimeter: 0.01, Meter: 1, Kilometer: 1000, Inch: 0.0254, Foot: 0.3048, Yard: 0.9144, Mile: 1609.344 } },
  "Weight / mass": { units: { Milligram: 0.000001, Gram: 0.001, Kilogram: 1, Tonne: 1000, Ounce: 0.028349523125, Pound: 0.45359237, Stone: 6.35029318 } },
  Temperature: { units: { Celsius: "C", Fahrenheit: "F", Kelvin: "K" } },
  Area: { units: { "Square centimeter": 0.0001, "Square meter": 1, "Square kilometer": 1000000, Hectare: 10000, Acre: 4046.8564224, "Square foot": 0.09290304 } },
  Volume: { units: { Milliliter: 0.001, Liter: 1, "Cubic meter": 1000, "US gallon": 3.785411784, "US cup": 0.2365882365, "Fluid ounce": 0.0295735296 } },
  Speed: { units: { "Meters/second": 1, "Kilometers/hour": 0.2777777778, "Miles/hour": 0.44704, Knot: 0.514444 } },
  Time: { units: { Millisecond: 0.001, Second: 1, Minute: 60, Hour: 3600, Day: 86400, Week: 604800, "30-day month": 2592000, Year: 31536000 } },
  "Digital storage": { units: { Bit: 1, Byte: 8, Kilobit: 1000, Kilobyte: 8000, Kibibyte: 8192, Megabit: 1e6, Megabyte: 8e6, Mebibyte: 8388608, Gigabit: 1e9, Gigabyte: 8e9, Gibibyte: 8589934592, Terabyte: 8e12, Tebibyte: 8796093022208 } },
  Pressure: { units: { Pascal: 1, Kilopascal: 1000, Bar: 100000, "Standard atmosphere": 101325, PSI: 6894.757293, Torr: 133.322368 } }
};

const currencies = {
  USD: { name: "US Dollar", perUSD: 1 }, EUR: { name: "Euro", perUSD: 0.92 },
  GBP: { name: "British Pound", perUSD: 0.79 }, INR: { name: "Indian Rupee", perUSD: 83.1 },
  JPY: { name: "Japanese Yen", perUSD: 149.5 }, CAD: { name: "Canadian Dollar", perUSD: 1.36 },
  AUD: { name: "Australian Dollar", perUSD: 1.52 }, CHF: { name: "Swiss Franc", perUSD: 0.89 },
  CNY: { name: "Chinese Yuan", perUSD: 7.24 }, NZD: { name: "New Zealand Dollar", perUSD: 1.64 },
  SGD: { name: "Singapore Dollar", perUSD: 1.35 }, AED: { name: "UAE Dirham", perUSD: 3.67 },
  BRL: { name: "Brazilian Real", perUSD: 5.05 }, MXN: { name: "Mexican Peso", perUSD: 16.7 }
};
const currencyCodes = Object.keys(currencies);

function formatNumber(number, digits = 6) {
  if (!Number.isFinite(number)) return "Not a finite number";
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: digits }).format(number);
}

function getHistory() {
  try {
    const data = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(data) ? data.filter(item => item && typeof item === "object").slice(0, MAX_HISTORY) : [];
  } catch (error) {
    console.warn("Could not read calculation history from local storage.", error);
    return [];
  }
}

function saveHistory(items) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, MAX_HISTORY)));
    return true;
  } catch (error) {
    console.warn("Could not save calculation history to local storage.", error);
    return false;
  }
}

let history = getHistory();

function renderHistory() {
  historyList.replaceChildren();
  historyEmpty.hidden = history.length > 0;
  history.forEach(item => {
    const card = document.createElement("article");
    card.className = "history-item";
    const head = document.createElement("div");
    head.className = "history-item-head";
    const category = document.createElement("span");
    category.textContent = item.category || "Calculation";
    const time = document.createElement("time");
    const date = new Date(item.time);
    time.textContent = Number.isNaN(date.getTime()) ? "" : date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    head.append(category, time);
    const expression = document.createElement("strong");
    expression.textContent = item.input || item.label || "";
    const result = document.createElement("p");
    result.textContent = item.result || "";
    const copy = document.createElement("button");
    copy.type = "button";
    copy.className = "copy-button history-copy";
    copy.textContent = "Copy result";
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(String(item.result || ""));
        copy.textContent = "Copied!";
        window.setTimeout(() => { copy.textContent = "Copy result"; }, 1500);
      } catch (error) {
        copy.textContent = "Select result";
      }
    });
    card.append(head, expression, result, copy);
    historyList.append(card);
  });
  $("#clear-history").disabled = history.length === 0;
  $("#clear-history").style.opacity = history.length ? "1" : ".5";
}

function addHistory(category, input, result) {
  history.unshift({ category, input: String(input), result: String(result), time: new Date().toISOString() });
  history = history.slice(0, MAX_HISTORY);
  saveHistory(history);
  renderHistory();
}

function makeField(label, id, type = "number", value = "", attrs = "") {
  return `<div class="field"><label for="${id}">${label}</label><input id="${id}" name="${id}" type="${type}" ${type === "number" ? 'step="any"' : ""} ${value !== "" ? `value="${value}"` : ""} ${attrs}></div>`;
}

function makeSelect(label, id, values, selected = "") {
  const options = values.map(value => {
    const optionValue = typeof value === "string" ? value : value.value;
    const optionLabel = typeof value === "string" ? value : value.label;
    return `<option value="${optionValue}" ${optionValue === selected ? "selected" : ""}>${optionLabel}</option>`;
  }).join("");
  return `<div class="field"><label for="${id}">${label}</label><select id="${id}">${options}</select></div>`;
}

function formMarkup(contents, buttonLabel = "Calculate") {
  return `<form class="calc-form">${contents}<div class="calc-actions"><button class="primary-button" type="submit">${buttonLabel}</button><span class="helper-text" aria-live="polite"></span></div></form>`;
}

function reportError(message) {
  const helper = $(".helper-text", calculatorRoot);
  if (helper) {
    helper.textContent = message;
    helper.setAttribute("role", "alert");
  }
}

function clearError() {
  const helper = $(".helper-text", calculatorRoot);
  if (helper) {
    helper.textContent = "";
    helper.removeAttribute("role");
  }
}

function showResult(label, value, note = "", source = "", category = "") {
  const form = $(".calc-form", calculatorRoot);
  if (!form) return;
  const old = $(".result-box", form);
  if (old) old.remove();
  const resultBox = document.createElement("section");
  resultBox.className = "result-box";
  const top = document.createElement("div");
  top.className = "result-top";
  const resultLabel = document.createElement("div");
  resultLabel.className = "result-label";
  resultLabel.textContent = label;
  const copy = document.createElement("button");
  copy.type = "button";
  copy.className = "copy-button";
  copy.textContent = "Copy result";
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(String(value));
      copy.textContent = "Copied!";
      window.setTimeout(() => { copy.textContent = "Copy result"; }, 1500);
    } catch (error) {
      copy.textContent = "Select result";
      reportError("Clipboard access is unavailable. Select and copy the result manually.");
    }
  });
  top.append(resultLabel, copy);
  const resultValue = document.createElement("div");
  resultValue.className = "result-value";
  resultValue.textContent = String(value);
  resultBox.append(top, resultValue);
  if (note) {
    const detail = document.createElement("p");
    detail.className = "result-note";
    detail.textContent = note;
    resultBox.append(detail);
  }
  form.append(resultBox);
  if (source) addHistory(category || $("#active-title").textContent, source, value);
}

function attachForm(onSubmit) {
  const form = $(".calc-form", calculatorRoot);
  form.addEventListener("submit", event => {
    event.preventDefault();
    clearError();
    if (!form.reportValidity()) return;
    onSubmit();
  });
}

function renderScientific() {
  calculatorRoot.innerHTML = `
    <div class="calculator-grid">
      <div>
        <form class="calc-form" id="scientific-form">
          <div class="field full-row"><label for="expression">Expression</label><input class="calc-display" id="expression" type="text" autocomplete="off" spellcheck="false" placeholder="Try: sin(30) + sqrt(16)" aria-label="Scientific expression"></div>
          <div class="calc-actions"><button class="primary-button" type="submit">Calculate</button><span class="helper-text" aria-live="polite"></span></div>
          <section class="result-box" id="scientific-result" hidden>
            <div class="result-top"><div class="result-label">RESULT</div><button class="copy-button" id="copy-scientific" type="button">Copy result</button></div>
            <div class="result-value" id="scientific-value"></div>
          </section>
        </form>
        <div class="history-mini"><h3>RECENT SCIENTIFIC CALCULATIONS</h3><div id="scientific-history" class="history-mini-list"></div></div>
      </div>
      <div class="scientific">
        <div class="scientific-options"><span>Angle mode</span><select id="angle-mode" aria-label="Angle mode"><option value="deg">Degrees</option><option value="rad">Radians</option></select></div>
        <div class="memory-row"><button type="button" data-memory="clear">MC</button><button type="button" data-memory="recall">MR</button><button type="button" data-memory="add">M+</button><button type="button" data-memory="subtract">M−</button></div>
        <div class="keypad">
          <button class="key-function" data-insert="sin(">sin</button><button class="key-function" data-insert="cos(">cos</button><button class="key-function" data-insert="tan(">tan</button><button class="key-function" data-insert="log(">log</button><button class="key-function" data-insert="ln(">ln</button>
          <button class="key-function" data-insert="asin(">sin⁻¹</button><button class="key-function" data-insert="acos(">cos⁻¹</button><button class="key-function" data-insert="atan(">tan⁻¹</button><button class="key-function" data-insert="sqrt(">√</button><button class="key-function" data-insert="^">xʸ</button>
          <button class="key-function" data-insert="π">π</button><button class="key-function" data-insert="e">e</button><button class="key-function" data-insert="abs(">abs</button><button class="key-function" data-insert="(">(</button><button class="key-function" data-insert=")">)</button>
          <button data-insert="7">7</button><button data-insert="8">8</button><button data-insert="9">9</button><button class="key-function" data-insert="÷">÷</button><button class="key-function" data-action="backspace">⌫</button>
          <button data-insert="4">4</button><button data-insert="5">5</button><button data-insert="6">6</button><button class="key-function" data-insert="×">×</button><button class="key-function" data-insert="%">%</button>
          <button data-insert="1">1</button><button data-insert="2">2</button><button data-insert="3">3</button><button class="key-function" data-insert="−">−</button><button class="key-function" data-insert="!">!</button>
          <button data-insert="0">0</button><button data-insert=".">.</button><button data-insert=",">,</button><button class="key-function" data-insert="+">+</button><button class="key-equals" data-action="equals">=</button>
          <button class="key-function" data-action="clear" style="grid-column:span 5">Clear</button>
        </div>
      </div>
    </div>`;
  const input = $("#expression");
  const resultBox = $("#scientific-result");
  let memory = 0;
  let lastResult = 0;
  const updateScientificHistory = () => {
    const target = $("#scientific-history");
    target.replaceChildren();
    history.filter(item => item.category === "Scientific calculator").slice(0, 5).forEach(item => {
      const line = document.createElement("div");
      line.textContent = `${item.input} = ${item.result}`;
      target.append(line);
    });
    if (!target.childElementCount) target.textContent = "Your calculations will appear here.";
  };
  updateScientificHistory();
  const calculate = () => {
    try {
      const value = evaluateExpression(input.value, $("#angle-mode").value);
      if (!Number.isFinite(value)) throw new Error("Result is outside the supported numeric range.");
      lastResult = value;
      $("#scientific-value").textContent = formatNumber(value, 12);
      resultBox.hidden = false;
      addHistory("Scientific calculator", input.value, formatNumber(value, 12));
      updateScientificHistory();
      clearError();
    } catch (error) {
      reportError(error.message);
      resultBox.hidden = true;
    }
  };
  $("#scientific-form").addEventListener("submit", event => { event.preventDefault(); calculate(); });
  $("#copy-scientific").addEventListener("click", async event => {
    try {
      await navigator.clipboard.writeText($("#scientific-value").textContent);
      event.currentTarget.textContent = "Copied!";
      window.setTimeout(() => { event.currentTarget.textContent = "Copy result"; }, 1500);
    } catch (error) {
      reportError("Clipboard access is unavailable. Select and copy the result manually.");
    }
  });
  $$(".keypad button", calculatorRoot).forEach(button => button.addEventListener("click", () => {
    if (button.dataset.action === "clear") { input.value = ""; resultBox.hidden = true; clearError(); input.focus(); return; }
    if (button.dataset.action === "backspace") { input.value = input.value.slice(0, -1); input.focus(); return; }
    if (button.dataset.action === "equals") { calculate(); return; }
    const insertion = button.dataset.insert;
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? input.value.length;
    input.setRangeText(insertion, start, end, "end");
    input.focus();
  }));
  $$(".memory-row button", calculatorRoot).forEach(button => button.addEventListener("click", () => {
    if (button.dataset.memory === "clear") memory = 0;
    if (button.dataset.memory === "recall") input.value += String(memory);
    if (button.dataset.memory === "add") memory += lastResult;
    if (button.dataset.memory === "subtract") memory -= lastResult;
    input.focus();
  }));
}

function tokenizeExpression(source) {
  const normalized = source.replace(/[×]/g, "*").replace(/[÷]/g, "/").replace(/[−]/g, "-");
  const tokens = normalized.match(/\s*(?:(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[A-Za-z]+|π|[+\-*/%^(),!])/gu);
  if (!tokens) throw new Error("Enter a mathematical expression.");
  const joined = tokens.join("").replace(/\s/g, "");
  if (joined !== normalized.replace(/\s/g, "")) throw new Error("Expression contains an unsupported character.");
  return tokens.map(token => token.trim()).filter(Boolean);
}

function evaluateExpression(source, angleMode) {
  const tokens = tokenizeExpression(source);
  let position = 0;
  // Recursive-descent precedence: expression (+/-) -> term (* /) -> unary -> power -> postfix.
  const peek = () => tokens[position];
  const take = () => tokens[position++];
  const expect = char => { if (take() !== char) throw new Error(`Expected "${char}".`); };
  const factorial = n => {
    if (!Number.isInteger(n) || n < 0 || n > 170) throw new Error("Factorial needs a whole number from 0 to 170.");
    let value = 1;
    for (let i = 2; i <= n; i++) value *= i;
    return value;
  };
  const functions = {
    sin: n => Math.sin(angleMode === "deg" ? n * Math.PI / 180 : n),
    cos: n => Math.cos(angleMode === "deg" ? n * Math.PI / 180 : n),
    tan: n => Math.tan(angleMode === "deg" ? n * Math.PI / 180 : n),
    asin: n => angleMode === "deg" ? Math.asin(n) * 180 / Math.PI : Math.asin(n),
    acos: n => angleMode === "deg" ? Math.acos(n) * 180 / Math.PI : Math.acos(n),
    atan: n => angleMode === "deg" ? Math.atan(n) * 180 / Math.PI : Math.atan(n),
    sqrt: Math.sqrt, log: Math.log10, ln: Math.log, abs: Math.abs, exp: Math.exp
  };
  const primary = () => {
    const token = take();
    if (token === undefined) throw new Error("Expression is incomplete.");
    if (token === "(") { const result = expression(); expect(")"); return result; }
    if (/^(?:\d|\.)/.test(token)) return Number(token);
    if (token === "π") return Math.PI;
    if (token === "e") return Math.E;
    if (Object.prototype.hasOwnProperty.call(functions, token)) {
      expect("(");
      const argument = expression();
      expect(")");
      const result = functions[token](argument);
      if (Number.isNaN(result)) throw new Error(`${token} is not defined for that value.`);
      return result;
    }
    throw new Error(`Unexpected value "${token}".`);
  };
  const power = () => {
    let value = postfix();
    if (peek() === "^") { take(); value = value ** unary(); }
    return value;
  };
  const postfix = () => {
    let value = primary();
    while (peek() === "!" || peek() === "%") {
      const operator = take();
      value = operator === "!" ? factorial(value) : value / 100;
    }
    return value;
  };
  const unary = () => {
    if (peek() === "+") { take(); return unary(); }
    if (peek() === "-") { take(); return -unary(); }
    return power();
  };
  const term = () => {
    let value = unary();
    while (["*", "/"].includes(peek())) {
      const op = take();
      const next = unary();
      if (op === "/" && next === 0) throw new Error("Cannot divide by zero.");
      value = op === "*" ? value * next : value / next;
    }
    return value;
  };
  const expression = () => {
    let value = term();
    while (peek() === "+" || peek() === "-") {
      const op = take();
      const next = term();
      value = op === "+" ? value + next : value - next;
    }
    return value;
  };
  if (!tokens.length) throw new Error("Enter a mathematical expression.");
  const result = expression();
  if (position < tokens.length) throw new Error(`Unexpected token "${peek()}".`);
  return result;
}

function renderCurrency() {
  const options = currencyCodes.map(code => ({ value: code, label: `${code} — ${currencies[code].name}` }));
  calculatorRoot.innerHTML = `
    <div class="calc-form">
      ${makeField("Amount", "currency-amount", "number", "100", 'min="0" required')}
      ${makeField("Rate source", "currency-source", "text", "Loading rate status...", "readonly")}
      <div class="conversion-row full-row">
        ${makeSelect("From", "currency-from", options, "USD")}
        <button class="swap-button" id="currency-swap" type="button" aria-label="Swap currencies">⇄</button>
        ${makeSelect("To", "currency-to", options, "INR")}
      </div>
      <div class="calc-actions"><button class="primary-button" id="currency-convert" type="button">Convert currency</button><span class="helper-text" id="currency-status" aria-live="polite"></span></div>
      <section class="result-box" id="currency-result" hidden>
        <div class="result-top"><div class="result-label">CONVERTED AMOUNT</div><button class="copy-button" id="currency-copy" type="button">Copy result</button></div>
        <div class="result-value" id="currency-value"></div><p class="result-note" id="currency-note"></p>
      </section>
    </div>`;
  const status = $("#currency-source");
  const statusMessage = $("#currency-status");
  const rates = Object.fromEntries(currencyCodes.map(code => [code, currencies[code].perUSD]));
  status.value = "Using offline estimates";
  const convert = async () => {
    const amount = Number($("#currency-amount").value);
    const from = $("#currency-from").value;
    const to = $("#currency-to").value;
    if ($("#currency-amount").value.trim() === "" || !Number.isFinite(amount) || amount < 0) { statusMessage.textContent = "Enter a valid non-negative amount."; return; }
    statusMessage.textContent = "Checking latest rates...";
    try {
      const response = await fetch(`https://api.frankfurter.app/latest?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`, { signal: AbortSignal.timeout(4500) });
      if (!response.ok) throw new Error(`Rate service returned ${response.status}.`);
      const data = await response.json();
      const rate = data.rates && data.rates[to];
      if (!Number.isFinite(rate) || rate <= 0) throw new Error("Rate service returned an invalid exchange rate.");
      status.value = `Live rate · ${data.date}`;
      $("#currency-value").textContent = `${formatNumber(amount * rate, 4)} ${to}`;
      $("#currency-note").textContent = `1 ${from} = ${formatNumber(rate, 6)} ${to} · Rate date: ${data.date}.`;
      statusMessage.textContent = "";
      $("#currency-result").hidden = false;
      addHistory("Currency converter", `${formatNumber(amount)} ${from} → ${to}`, `${formatNumber(amount * rate, 4)} ${to}`);
    } catch (error) {
      // The offline table is an estimate; show that distinction instead of implying a live quote.
      status.value = "Offline estimate · rates may vary";
      const rate = rates[to] / rates[from];
      const result = amount * rate;
      $("#currency-value").textContent = `${formatNumber(result, 4)} ${to}`;
      $("#currency-note").textContent = `Estimated rate: 1 ${from} ≈ ${formatNumber(rate, 6)} ${to}. Connect to the internet for a live rate.`;
      statusMessage.textContent = "";
      $("#currency-result").hidden = false;
      addHistory("Currency converter", `${formatNumber(amount)} ${from} → ${to}`, `${formatNumber(result, 4)} ${to} (estimate)`);
    }
  };
  $("#currency-convert").addEventListener("click", convert);
  $("#currency-swap").addEventListener("click", () => {
    const from = $("#currency-from");
    const to = $("#currency-to");
    [from.value, to.value] = [to.value, from.value];
  });
  $("#currency-copy").addEventListener("click", async event => {
    try {
      await navigator.clipboard.writeText($("#currency-value").textContent);
      event.currentTarget.textContent = "Copied!";
      window.setTimeout(() => { event.currentTarget.textContent = "Copy result"; }, 1500);
    } catch (error) { statusMessage.textContent = "Clipboard unavailable; select the result to copy it."; }
  });
}

function convertTemperature(value, from, to) {
  let celsius = value;
  if (from === "Fahrenheit") celsius = (value - 32) * 5 / 9;
  if (from === "Kelvin") celsius = value - 273.15;
  if (to === "Fahrenheit") return celsius * 9 / 5 + 32;
  if (to === "Kelvin") return celsius + 273.15;
  return celsius;
}

function renderUnits() {
  const categories = Object.keys(unitCategories);
  calculatorRoot.innerHTML = formMarkup(`
    ${makeSelect("Category", "unit-category", categories)}
    ${makeField("Amount", "unit-amount", "number", "1", "required")}
    <div class="conversion-row full-row">
      ${makeSelect("From", "unit-from", [])}
      <button class="swap-button" id="unit-swap" type="button" aria-label="Swap units">⇄</button>
      ${makeSelect("To", "unit-to", [])}
    </div>
  `, "Convert units");
  const category = $("#unit-category");
  const from = $("#unit-from");
  const to = $("#unit-to");
  const fillOptions = () => {
    const names = Object.keys(unitCategories[category.value].units);
    from.innerHTML = names.map(name => `<option>${name}</option>`).join("");
    to.innerHTML = names.map(name => `<option>${name}</option>`).join("");
    to.selectedIndex = Math.min(1, names.length - 1);
  };
  category.addEventListener("change", fillOptions);
  fillOptions();
  $("#unit-swap").addEventListener("click", () => { [from.value, to.value] = [to.value, from.value]; });
  attachForm(() => {
    const amount = Number($("#unit-amount").value);
    const kind = unitCategories[category.value].units;
    const result = category.value === "Temperature" ? convertTemperature(amount, from.value, to.value) : amount * kind[from.value] / kind[to.value];
    if (!Number.isFinite(result)) { reportError("That conversion is outside the supported range."); return; }
    showResult("CONVERTED VALUE", `${formatNumber(result)} ${to.value}`, `${formatNumber(amount)} ${from.value} = ${formatNumber(result)} ${to.value}`, `${amount} ${from.value} to ${to.value}`, "Unit converter");
  });
}

function renderDiscount() {
  const money = ["USD", "EUR", "GBP", "INR", "CAD", "AUD"];
  calculatorRoot.innerHTML = formMarkup(`
    ${makeField("Original price", "discount-price", "number", "100", 'min="0" required')}
    ${makeField("Discount (%)", "discount-percent", "number", "20", 'min="0" max="100" required')}
    ${makeField("Sales tax / GST (%)", "tax-percent", "number", "0", 'min="0" max="100" required')}
    ${makeSelect("Currency", "discount-currency", money, "USD")}
  `);
  attachForm(() => {
    const price = Number($("#discount-price").value);
    const discount = Number($("#discount-percent").value);
    const tax = Number($("#tax-percent").value);
    if (price < 0 || discount < 0 || discount > 100 || tax < 0) { reportError("Use a non-negative price and percentages from 0 to 100."); return; }
    const savings = price * discount / 100;
    const discounted = price - savings;
    const taxAmount = discounted * tax / 100;
    const total = discounted + taxAmount;
    const currency = $("#discount-currency").value;
    const moneyFormat = value => new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 2 }).format(value);
    showResult("TOTAL AFTER DISCOUNT & TAX", moneyFormat(total), `Sale price: ${moneyFormat(discounted)} · Tax: ${moneyFormat(taxAmount)} · You save: ${moneyFormat(savings)}.`, `${moneyFormat(price)} with ${discount}% discount and ${tax}% tax`, "Discount & tax");
  });
}

function renderLoan() {
  calculatorRoot.innerHTML = formMarkup(`
    ${makeField("Loan principal", "loan-principal", "number", "250000", 'min="0" required')}
    ${makeField("Annual interest rate (%)", "loan-rate", "number", "7.5", 'min="0" max="100" required')}
    ${makeField("Loan tenure (years)", "loan-years", "number", "20", 'min="0.1" max="100" required')}
    ${makeSelect("Currency", "loan-currency", ["USD", "EUR", "GBP", "INR", "CAD", "AUD"], "USD")}
  `);
  attachForm(() => {
    const principal = Number($("#loan-principal").value);
    const annualRate = Number($("#loan-rate").value);
    const months = Number($("#loan-years").value) * 12;
    if (principal <= 0 || months <= 0 || annualRate < 0) { reportError("Enter a positive principal and tenure, and a non-negative rate."); return; }
    const rate = annualRate / 1200;
    const emi = rate === 0 ? principal / months : principal * rate * (1 + rate) ** months / ((1 + rate) ** months - 1);
    const total = emi * months;
    const currency = $("#loan-currency").value;
    const moneyFormat = value => new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 2 }).format(value);
    showResult("MONTHLY EMI", moneyFormat(emi), `Total interest: ${moneyFormat(total - principal)} · Total payment: ${moneyFormat(total)} · ${months} monthly payments.`, `${moneyFormat(principal)} · ${annualRate}% · ${formatNumber(months / 12, 1)} years`, "Loan / EMI");
  });
}

function renderInterest() {
  calculatorRoot.innerHTML = formMarkup(`
    ${makeField("Initial principal", "interest-principal", "number", "10000", 'min="0" required')}
    ${makeField("Annual interest rate (%)", "interest-rate", "number", "5", 'min="0" max="100" required')}
    ${makeField("Time (years)", "interest-years", "number", "10", 'min="0" max="1000" required')}
    ${makeSelect("Compounding frequency", "compound-frequency", [{ value: "1", label: "Annually" }, { value: "2", label: "Semi-annually" }, { value: "4", label: "Quarterly" }, { value: "12", label: "Monthly" }, { value: "365", label: "Daily" }], "12")}
    <div class="field full-row"><label>Interest type</label><div class="mode-switch"><button type="button" class="selected" data-interest="compound">Compound interest</button><button type="button" data-interest="simple">Simple interest</button></div></div>
  `);
  let type = "compound";
  $$(".mode-switch button", calculatorRoot).forEach(button => button.addEventListener("click", () => {
    $$(".mode-switch button", calculatorRoot).forEach(item => item.classList.toggle("selected", item === button));
    type = button.dataset.interest;
  }));
  attachForm(() => {
    const principal = Number($("#interest-principal").value);
    const rate = Number($("#interest-rate").value) / 100;
    const years = Number($("#interest-years").value);
    const n = Number($("#compound-frequency").value);
    if (principal < 0 || rate < 0 || years < 0) { reportError("Enter non-negative values for principal, rate, and time."); return; }
    const total = type === "simple" ? principal * (1 + rate * years) : principal * (1 + rate / n) ** (n * years);
    const interest = total - principal;
    const formatted = new Intl.NumberFormat(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 2 });
    showResult("FUTURE VALUE", formatted.format(total), `${type === "simple" ? "Simple" : "Compound"} interest earned: ${formatted.format(interest)} over ${formatNumber(years, 2)} years.`, `${formatted.format(principal)} at ${formatNumber(rate * 100)}% for ${formatNumber(years, 2)} years`, "Interest & investment");
  });
}

function renderTip() {
  calculatorRoot.innerHTML = formMarkup(`
    ${makeField("Bill amount", "bill-amount", "number", "80", 'min="0" required')}
    ${makeField("Tip (%)", "tip-percent", "number", "18", 'min="0" max="100" required')}
    ${makeField("Number of people", "people-count", "number", "2", 'min="1" step="1" required')}
    ${makeSelect("Currency", "tip-currency", ["USD", "EUR", "GBP", "INR", "CAD", "AUD"], "USD")}
  `);
  attachForm(() => {
    const bill = Number($("#bill-amount").value);
    const tipPercent = Number($("#tip-percent").value);
    const people = Number($("#people-count").value);
    if (bill < 0 || tipPercent < 0 || people < 1 || !Number.isInteger(people)) { reportError("Enter a non-negative bill and tip, and a whole number of people."); return; }
    const tip = bill * tipPercent / 100;
    const total = bill + tip;
    const currency = $("#tip-currency").value;
    const money = value => new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 2 }).format(value);
    showResult("EACH PERSON PAYS", money(total / people), `Tip: ${money(tip)} · Total bill: ${money(total)} · Split ${people} way${people === 1 ? "" : "s"}.`, `${money(bill)} bill, ${tipPercent}% tip, ${people} people`, "Tip & split bill");
  });
}

function localDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  // UTC calendar arithmetic avoids date differences changing with local daylight-saving time.
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? date : null;
}

function renderAge() {
  const today = new Date();
  const todayString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  calculatorRoot.innerHTML = formMarkup(`${makeField("Date of birth", "birth-date", "date", "", "required")} ${makeField("Calculate age on", "age-asof", "date", todayString, "required")}`);
  attachForm(() => {
    const born = localDate($("#birth-date").value);
    const asOf = localDate($("#age-asof").value);
    if (!born || !asOf) { reportError("Enter valid calendar dates."); return; }
    if (born > asOf) { reportError("Date of birth must be on or before the calculation date."); return; }
    let years = asOf.getUTCFullYear() - born.getUTCFullYear();
    let months = asOf.getUTCMonth() - born.getUTCMonth();
    let days = asOf.getUTCDate() - born.getUTCDate();
    if (days < 0) {
      months--;
      days += new Date(Date.UTC(asOf.getUTCFullYear(), asOf.getUTCMonth(), 0)).getUTCDate();
    }
    if (months < 0) { years--; months += 12; }
    const result = `${years} years, ${months} months, ${days} days`;
    showResult("EXACT AGE", result, `Calculated as of ${$("#age-asof").value}.`, `Born ${$("#birth-date").value}`, "Age calculator");
  });
}

function renderDateDifference() {
  calculatorRoot.innerHTML = formMarkup(`${makeField("Start date", "date-start", "date", "", "required")} ${makeField("End date", "date-end", "date", "", "required")}`);
  attachForm(() => {
    const start = localDate($("#date-start").value);
    const end = localDate($("#date-end").value);
    if (!start || !end) { reportError("Enter valid calendar dates."); return; }
    const days = Math.abs(end.getTime() - start.getTime()) / 86400000;
    const weeks = Math.floor(days / 7);
    const remaining = days % 7;
    const first = start <= end ? start : end;
    const last = start <= end ? end : start;
    let years = last.getUTCFullYear() - first.getUTCFullYear();
    let months = last.getUTCMonth() - first.getUTCMonth();
    let calendarDays = last.getUTCDate() - first.getUTCDate();
    if (calendarDays < 0) {
      months--;
      calendarDays += new Date(Date.UTC(last.getUTCFullYear(), last.getUTCMonth(), 0)).getUTCDate();
    }
    if (months < 0) { years--; months += 12; }
    const result = `${formatNumber(days, 0)} days`;
    showResult("TIME BETWEEN DATES", result, `That's ${weeks} weeks and ${remaining} days, or ${years} years, ${months} months, and ${calendarDays} days by the calendar.`, `${$("#date-start").value} to ${$("#date-end").value}`, "Date difference");
  });
}

const timeZones = [
  "UTC", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles",
  "Europe/London", "Europe/Paris", "Europe/Berlin", "Asia/Dubai", "Asia/Kolkata",
  "Asia/Singapore", "Asia/Tokyo", "Australia/Sydney", "Pacific/Auckland"
];

function zoneOffsetMinutes(instant, zone) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(instant);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  const asUTC = Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day), Number(values.hour), Number(values.minute), Number(values.second));
  return (asUTC - Math.floor(instant.getTime() / 1000) * 1000) / 60000;
}

function localDateTimeInZone(value, zone) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const [, y, mo, d, h, mi] = match.map((v, index) => index ? Number(v) : v);
  const desired = Date.UTC(y, mo - 1, d, h, mi);
  let instant = new Date(desired);
  // Reapply the zone offset until the UTC instant represents the requested wall-clock time.
  for (let i = 0; i < 3; i++) instant = new Date(desired - zoneOffsetMinutes(instant, zone) * 60000);
  return instant;
}

function renderTimezone() {
  const zoneOptions = timeZones.map(zone => ({ value: zone, label: zone.replaceAll("_", " ") }));
  const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const nowLocal = new Date();
  const localInputValue = `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, "0")}-${String(nowLocal.getDate()).padStart(2, "0")}T${String(nowLocal.getHours()).padStart(2, "0")}:${String(nowLocal.getMinutes()).padStart(2, "0")}`;
  calculatorRoot.innerHTML = formMarkup(`
    ${makeField("Local date and time", "timezone-datetime", "datetime-local", localInputValue, "required")}
    ${makeSelect("From time zone", "timezone-from", zoneOptions, timeZones.includes(localZone) ? localZone : "UTC")}
    ${makeSelect("Convert to", "timezone-to", zoneOptions, "Asia/Kolkata")}
  `, "Convert time");
  attachForm(() => {
    const from = $("#timezone-from").value;
    const to = $("#timezone-to").value;
    try {
      const instant = localDateTimeInZone($("#timezone-datetime").value, from);
      if (!instant || Number.isNaN(instant.getTime())) { reportError("Enter a valid local date and time."); return; }
      const formatted = new Intl.DateTimeFormat(undefined, { timeZone: to, dateStyle: "full", timeStyle: "short" }).format(instant);
      showResult("CONVERTED LOCAL TIME", formatted, `${from.replaceAll("_", " ")} → ${to.replaceAll("_", " ")}. Daylight-saving transitions can make some local times ambiguous or invalid.`, `${$("#timezone-datetime").value} ${from} to ${to}`, "Time zone converter");
    } catch (error) {
      reportError("That time zone could not be processed. Choose a listed zone and try again.");
    }
  });
}

function renderBmi() {
  calculatorRoot.innerHTML = formMarkup(`
    <div class="field full-row"><label>Measurement system</label><div class="mode-switch"><button type="button" class="selected" data-system="metric">Metric · kg / cm</button><button type="button" data-system="imperial">Imperial · lb / in</button></div></div>
    ${makeField("Weight (kg)", "bmi-weight", "number", "70", 'min="0" required')}
    ${makeField("Height (cm)", "bmi-height", "number", "170", 'min="0" required')}
  `);
  $$(".mode-switch button", calculatorRoot).forEach(button => button.addEventListener("click", () => {
    $$(".mode-switch button", calculatorRoot).forEach(item => item.classList.toggle("selected", item === button));
    const imperial = button.dataset.system === "imperial";
    $('label[for="bmi-weight"]', calculatorRoot).textContent = imperial ? "Weight (lb)" : "Weight (kg)";
    $('label[for="bmi-height"]', calculatorRoot).textContent = imperial ? "Height (inches)" : "Height (cm)";
    $("#bmi-weight").value = imperial ? "154" : "70";
    $("#bmi-height").value = imperial ? "67" : "170";
  }));
  attachForm(() => {
    const weight = Number($("#bmi-weight").value);
    const height = Number($("#bmi-height").value);
    const imperial = $('[data-system="imperial"]', calculatorRoot).classList.contains("selected");
    if (weight <= 0 || height <= 0) { reportError("Height and weight must be greater than zero."); return; }
    const bmi = imperial ? weight / (height * height) * 703 : weight / ((height / 100) ** 2);
    const category = bmi < 18.5 ? "Below the typical adult range" : bmi < 25 ? "Within the typical adult range" : bmi < 30 ? "Above the typical adult range" : "In the higher adult range";
    showResult("BODY MASS INDEX", formatNumber(bmi, 1), `${category}. BMI is a screening measure, not a medical diagnosis.`, `BMI for ${weight} ${imperial ? "lb" : "kg"} and ${height} ${imperial ? "in" : "cm"}`, "BMI calculator");
  });
}

function renderBmr() {
  calculatorRoot.innerHTML = formMarkup(`
    <div class="field full-row"><label>Measurement system</label><div class="mode-switch"><button type="button" class="selected" data-system="metric">Metric · kg / cm</button><button type="button" data-system="imperial">Imperial · lb / in</button></div></div>
    ${makeField("Age (years)", "bmr-age", "number", "30", 'min="1" max="120" required')}
    ${makeSelect("Formula", "bmr-sex", [{ value: "male", label: "Male" }, { value: "female", label: "Female" }], "male")}
    ${makeField("Weight (kg)", "bmr-weight", "number", "70", 'min="0" required')}
    ${makeField("Height (cm)", "bmr-height", "number", "170", 'min="0" required')}
    ${makeSelect("Activity level", "activity-level", [
      { value: "1.2", label: "Sedentary · little exercise" },
      { value: "1.375", label: "Light · 1–3 days/week" },
      { value: "1.55", label: "Moderate · 3–5 days/week" },
      { value: "1.725", label: "Active · 6–7 days/week" },
      { value: "1.9", label: "Very active · intense daily exercise" }
    ], "1.2")}
  `);
  $$(".mode-switch button", calculatorRoot).forEach(button => button.addEventListener("click", () => {
    $$(".mode-switch button", calculatorRoot).forEach(item => item.classList.toggle("selected", item === button));
    const imperial = button.dataset.system === "imperial";
    $('label[for="bmr-weight"]', calculatorRoot).textContent = imperial ? "Weight (lb)" : "Weight (kg)";
    $('label[for="bmr-height"]', calculatorRoot).textContent = imperial ? "Height (inches)" : "Height (cm)";
    $("#bmr-weight").value = imperial ? "154" : "70";
    $("#bmr-height").value = imperial ? "67" : "170";
  }));
  attachForm(() => {
    const age = Number($("#bmr-age").value);
    const weightRaw = Number($("#bmr-weight").value);
    const heightRaw = Number($("#bmr-height").value);
    const imperial = $('[data-system="imperial"]', calculatorRoot).classList.contains("selected");
    const weight = imperial ? weightRaw * 0.45359237 : weightRaw;
    const height = imperial ? heightRaw * 2.54 : heightRaw;
    if (age <= 0 || age > 120 || weight <= 0 || height <= 0) { reportError("Enter a valid age, height, and weight."); return; }
    const base = 10 * weight + 6.25 * height - 5 * age;
    const bmr = base + ($("#bmr-sex").value === "male" ? 5 : -161);
    const daily = bmr * Number($("#activity-level").value);
    showResult("ESTIMATED DAILY CALORIES", `${formatNumber(daily, 0)} kcal/day`, `Estimated resting energy (BMR): ${formatNumber(bmr, 0)} kcal/day. Uses the Mifflin–St Jeor equation; this is a general estimate, not medical advice.`, `BMR estimate · age ${age}`, "BMR & calories");
  });
}

const renderers = {
  scientific: renderScientific, currency: renderCurrency, units: renderUnits,
  discount: renderDiscount, loan: renderLoan, interest: renderInterest,
  tip: renderTip, age: renderAge, "date-difference": renderDateDifference,
  timezone: renderTimezone, bmi: renderBmi, bmr: renderBmr
};

function openCalculator(id) {
  const tool = tools.find(item => item.id === id);
  if (!tool || !renderers[id]) return;
  $("#active-category").textContent = tool.category.toUpperCase();
  $("#active-title").textContent = tool.title;
  workspace.hidden = false;
  renderers[id]();
  workspace.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderTools(filter = "All", query = "") {
  const term = query.trim().toLowerCase();
  const matches = tools.filter(tool => (filter === "All" || tool.category === filter) &&
    `${tool.title} ${tool.category} ${tool.description} ${tool.tags.join(" ")}`.toLowerCase().includes(term));
  toolGrid.replaceChildren();
  matches.forEach((tool, index) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "tool-card";
    card.dataset.tool = tool.id;
    const icon = document.createElement("span");
    icon.className = `tool-icon tone-${index % 6}`;
    icon.textContent = tool.icon;
    const category = document.createElement("span");
    category.className = "tool-category";
    category.textContent = tool.category.toUpperCase();
    const title = document.createElement("strong");
    title.textContent = tool.title;
    const description = document.createElement("span");
    description.className = "tool-description";
    description.textContent = tool.description;
    const arrow = document.createElement("span");
    arrow.className = "tool-arrow";
    arrow.textContent = "↗";
    const tags = document.createElement("span");
    tags.className = "tool-tags";
    tool.tags.forEach(tag => {
      const chip = document.createElement("i");
      chip.textContent = tag;
      tags.append(chip);
    });
    card.append(icon, category, title, description, arrow, tags);
    card.addEventListener("click", () => openCalculator(tool.id));
    toolGrid.append(card);
  });
  $("#tool-count").textContent = `${matches.length} ${matches.length === 1 ? "calculator" : "calculators"}`;
  $("#no-results").hidden = matches.length > 0;
}

function setTheme(theme) {
  const dark = theme === "dark";
  document.body.classList.toggle("dark", dark);
  $("#theme-icon").textContent = dark ? "☀" : "☾";
  $("#theme-toggle").setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
  try { localStorage.setItem(THEME_KEY, dark ? "dark" : "light"); }
  catch (error) { console.warn("Could not save theme preference.", error); }
}

let activeCategory = "All";
$("#category-nav").addEventListener("click", event => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  $$(".nav-link").forEach(link => link.classList.toggle("active", link === button));
  activeCategory = button.dataset.category;
  $("#crumb-category").textContent = activeCategory === "All" ? "All calculators" : button.textContent.trim();
  $("#section-title").textContent = activeCategory === "All" ? "What are we figuring out?" : `${button.textContent.trim()} calculators`;
  renderTools(activeCategory, $("#search-input").value);
});
$("#search-input").addEventListener("input", () => renderTools(activeCategory, $("#search-input").value));
$("#theme-toggle").addEventListener("click", () => setTheme(document.body.classList.contains("dark") ? "light" : "dark"));
$("#close-workspace").addEventListener("click", () => { workspace.hidden = true; });
$("#clear-history").addEventListener("click", () => {
  history = [];
  saveHistory(history);
  renderHistory();
});
document.addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    $("#search-input").focus();
  }
  if (event.key === "Escape" && !workspace.hidden) workspace.hidden = true;
});

try {
  if (localStorage.getItem(THEME_KEY) === "dark") document.body.classList.add("dark");
} catch (error) {
  console.warn("Could not read saved theme preference.", error);
}
$("#theme-icon").textContent = document.body.classList.contains("dark") ? "☀" : "☾";
$("#theme-toggle").setAttribute("aria-label", document.body.classList.contains("dark") ? "Switch to light mode" : "Switch to dark mode");
renderTools();
renderHistory();
const requestedTool = new URLSearchParams(window.location.search).get("tool");
if (tools.some(tool => tool.id === requestedTool)) {
  document.body.classList.add("focused-calculator");
  $("#back-to-calculators").hidden = false;
  $("#crumb-category").textContent = tools.find(tool => tool.id === requestedTool).title;
  openCalculator(requestedTool);
}

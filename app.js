(function () {
  "use strict";

  const CURRENCIES = {
    INR: { symbol: "₹", locale: "en-IN" },
    USD: { symbol: "$", locale: "en-US" },
    EUR: { symbol: "€", locale: "de-DE" },
    GBP: { symbol: "£", locale: "en-GB" }
  };

  const THEME_KEY = "banktools-theme";
  const themeToggleBtn = document.getElementById("theme-toggle");
  const themeLabel = document.getElementById("theme-label");

  const RATE_LOW = 12.68;
  const RATE_HIGH = 13.52;

  const form = document.getElementById("gold-loan-form");
  const principalInput = document.getElementById("principal");
  const rateInput = document.getElementById("rate");
  const rateToggle = document.getElementById("rate-toggle");
  const rateSwitchGroup = document.querySelector(".rate-switch-group");
  const rateOptLow = document.getElementById("rate-opt-low");
  const rateOptHigh = document.getElementById("rate-opt-high");
  const currencySelect = document.getElementById("currency");
  const currencyPrefix = document.getElementById("currency-prefix");
  const resetBtn = document.getElementById("reset-btn");
  const copyBtn = document.getElementById("copy-btn");

  const principalError = document.getElementById("principal-error");
  const rateError = document.getElementById("rate-error");

  const principalOutput = document.getElementById("principal-output");
  const interestOutput = document.getElementById("interest-output");
  const totalOutput = document.getElementById("total-output");

  const barPrincipal = document.getElementById("bar-principal");
  const barInterest = document.getElementById("bar-interest");
  const ratioBar = document.getElementById("ratio-bar");
  const principalShareEl = document.getElementById("principal-share");
  const interestShareEl = document.getElementById("interest-share");

  const stepInterest = document.getElementById("step-interest");
  const stepTotal = document.getElementById("step-total");

  let lastSummaryText = "";
  let copyTimer = null;

  function getCurrencyConfig() {
    return CURRENCIES[currencySelect.value] || CURRENCIES.INR;
  }

  function formatNumber(value, locale) {
    return new Intl.NumberFormat(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  }

  function formatMoney(value) {
    const config = getCurrencyConfig();
    return config.symbol + formatNumber(value, config.locale);
  }

  function setFieldError(inputEl, errorEl, message) {
    const wrapper = inputEl.closest(".input-wrapper");
    if (message) {
      errorEl.textContent = message;
      wrapper.classList.add("has-error");
    } else {
      errorEl.textContent = "";
      wrapper.classList.remove("has-error");
    }
  }

  function renderEmptyState() {
    const config = getCurrencyConfig();
    const zero = config.symbol + "0.00";
    principalOutput.textContent = zero;
    interestOutput.textContent = zero;
    totalOutput.textContent = zero;

    barPrincipal.style.width = "0%";
    barInterest.style.width = "0%";
    ratioBar.setAttribute("aria-label", "No calculation yet");
    principalShareEl.textContent = "0%";
    interestShareEl.textContent = "0%";

    stepInterest.textContent = "I = P × R%";
    stepTotal.textContent = "Total = P + I";
    lastSummaryText = "";
  }

  function validateInputs() {
    let valid = true;
    const rawPrincipal = principalInput.value.trim();
    const rawRate = rateInput.value.trim();

    let principal = Number(rawPrincipal);
    let rate = Number(rawRate);

    if (rawPrincipal === "") {
      setFieldError(principalInput, principalError, "Enter a loan amount.");
      valid = false;
    } else if (!Number.isFinite(principal) || principal < 0) {
      setFieldError(principalInput, principalError, "Loan amount cannot be negative.");
      valid = false;
    } else {
      setFieldError(principalInput, principalError, "");
    }

    if (rawRate === "") {
      setFieldError(rateInput, rateError, "Enter an interest rate.");
      valid = false;
    } else if (!Number.isFinite(rate) || rate < 0) {
      setFieldError(rateInput, rateError, "Interest rate cannot be negative.");
      valid = false;
    } else {
      setFieldError(rateInput, rateError, "");
    }

    return { valid, principal, rate };
  }

  function calculate() {
    const config = getCurrencyConfig();
    currencyPrefix.textContent = config.symbol;

    const { valid, principal, rate } = validateInputs();
    if (!valid) {
      renderEmptyState();
      return;
    }

    // Core formula: I = P * R%
    const interest = principal * (rate / 100);
    const total = principal + interest;

    const formattedP = formatNumber(principal, config.locale);
    const formattedI = formatNumber(interest, config.locale);
    const moneyP = formatMoney(principal);
    const moneyI = formatMoney(interest);
    const moneyTotal = formatMoney(total);

    principalOutput.textContent = moneyP;
    interestOutput.textContent = moneyI;
    totalOutput.textContent = moneyTotal;

    if (total > 0) {
      const pShare = (principal / total) * 100;
      const iShare = (interest / total) * 100;
      barPrincipal.style.width = pShare.toFixed(2) + "%";
      barInterest.style.width = iShare.toFixed(2) + "%";
      principalShareEl.textContent = pShare.toFixed(1) + "%";
      interestShareEl.textContent = iShare.toFixed(1) + "%";
      ratioBar.setAttribute(
        "aria-label",
        `Principal ${pShare.toFixed(1)} percent, Interest ${iShare.toFixed(1)} percent`
      );
    } else {
      barPrincipal.style.width = "0%";
      barInterest.style.width = "0%";
      principalShareEl.textContent = "0%";
      interestShareEl.textContent = "0%";
      ratioBar.setAttribute("aria-label", "Principal 0 percent, Interest 0 percent");
    }

    stepInterest.textContent = `I = ${formattedP} × ${rate}% = ${moneyI}`;
    stepTotal.textContent = `Total = ${formattedP} + ${formattedI} = ${moneyTotal}`;

    lastSummaryText = [
      "Gold Loan Calculation",
      `Loan Amount (P): ${moneyP}`,
      `Interest Rate (R): ${rate}%`,
      `Interest Amount (I): ${moneyI}`,
      `Total Payable (P + I): ${moneyTotal}`
    ].join("\n");
  }

  function syncRateSwitchUI() {
    const rawRate = rateInput.value.trim();
    const numericRate = Number(rawRate);
    const isLow = rawRate !== "" && Math.abs(numericRate - RATE_LOW) < 0.0001;
    const isHigh = rawRate !== "" && Math.abs(numericRate - RATE_HIGH) < 0.0001;

    rateOptLow.classList.toggle("active", isLow);
    rateOptHigh.classList.toggle("active", isHigh);
    rateSwitchGroup.classList.toggle("is-custom", !isLow && !isHigh);

    if (isLow) {
      rateToggle.checked = false;
    } else if (isHigh) {
      rateToggle.checked = true;
    }
  }

  function setRateFromToggle(useHighRate) {
    rateToggle.checked = useHighRate;
    rateInput.value = (useHighRate ? RATE_HIGH : RATE_LOW).toFixed(2);
    syncRateSwitchUI();
    calculate();
  }

  function resetCalculator() {
    principalInput.value = "";
    rateToggle.checked = true;
    rateInput.value = RATE_HIGH.toFixed(2);
    setFieldError(principalInput, principalError, "");
    setFieldError(rateInput, rateError, "");
    syncRateSwitchUI();
    renderEmptyState();
    principalInput.focus();
  }

  async function copySummary() {
    if (!lastSummaryText) {
      return;
    }

    let copied = false;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(lastSummaryText);
        copied = true;
      } catch (err) {
        copied = false;
      }
    }

    if (!copied) {
      const textarea = document.createElement("textarea");
      textarea.value = lastSummaryText;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "absolute";
      textarea.style.left = "-9999px";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        copied = document.execCommand("copy");
      } catch (err) {
        copied = false;
      }
      document.body.removeChild(textarea);
    }

    if (copied) {
      copyBtn.textContent = "Copied!";
      copyBtn.classList.add("copied");
      clearTimeout(copyTimer);
      copyTimer = setTimeout(function () {
        copyBtn.textContent = "Copy";
        copyBtn.classList.remove("copied");
      }, 1800);
    }
  }

  function applyTheme(theme) {
    const isDark = theme === "dark";
    document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
    if (themeToggleBtn) {
      themeToggleBtn.setAttribute("aria-pressed", String(isDark));
      themeToggleBtn.setAttribute(
        "aria-label",
        isDark ? "Switch to day mode" : "Switch to night mode"
      );
    }
    if (themeLabel) {
      themeLabel.textContent = isDark ? "Day" : "Night";
    }
  }

  function initTheme() {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    applyTheme(current);

    if (themeToggleBtn) {
      themeToggleBtn.addEventListener("click", function () {
        const next =
          document.documentElement.getAttribute("data-theme") === "dark"
            ? "light"
            : "dark";
        applyTheme(next);
        try {
          localStorage.setItem(THEME_KEY, next);
        } catch (err) {
          // Ignore storage errors (e.g., restricted private mode)
        }
      });
    }
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    calculate();
  });

  principalInput.addEventListener("input", calculate);
  rateInput.addEventListener("input", function () {
    syncRateSwitchUI();
    calculate();
  });
  rateToggle.addEventListener("change", function () {
    setRateFromToggle(rateToggle.checked);
  });
  rateOptLow.addEventListener("click", function () {
    setRateFromToggle(false);
  });
  rateOptHigh.addEventListener("click", function () {
    setRateFromToggle(true);
  });
  currencySelect.addEventListener("change", calculate);
  resetBtn.addEventListener("click", resetCalculator);
  copyBtn.addEventListener("click", copySummary);

  // Initialize theme, rate switch, and default calculation
  initTheme();
  setRateFromToggle(rateToggle.checked);
})();

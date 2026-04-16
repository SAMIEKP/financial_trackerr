(() => {
  const domCache = {};

  function el(id) {
    if (!domCache[id]) domCache[id] = document.getElementById(id);
    return domCache[id];
  }

  function fmtCurrency(value, currencyCode) {
    const formatter = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currencyCode || "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    return formatter.format(Math.abs(Number(value) || 0));
  }

  function fmtDateLocalized(input, mode) {
    if (!input) return "";
    const parsed = new Date(input);
    if (Number.isNaN(parsed.getTime())) return "";
    if (mode === "iso") return input;
    if (mode === "long") {
      return new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", day: "numeric" }).format(parsed);
    }
    return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(parsed);
  }

  window.el = el;
  window.fmtCurrency = fmtCurrency;
  window.fmtDateLocalized = fmtDateLocalized;
})();

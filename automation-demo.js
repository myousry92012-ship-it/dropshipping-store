(() => {
  const runButton = document.getElementById("run-success");
  const duplicateButton = document.getElementById("run-duplicate");
  const invalidButton = document.getElementById("run-invalid");
  const failureButton = document.getElementById("run-failure");
  const resetButton = document.getElementById("reset-demo");
  const status = document.getElementById("demo-status");
  const timeline = document.getElementById("demo-timeline");
  const summary = document.getElementById("demo-summary");
  const jsonOutput = document.getElementById("demo-json");
  const buttons = [runButton, duplicateButton, invalidButton, failureButton];

  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));

  const labels = {
    success: "Successful order simulation",
    duplicate: "Duplicate webhook test",
    "invalid-signature": "Invalid payment signature test",
    "supplier-failure": "Supplier payment failure test"
  };

  function setBusy(busy) {
    buttons.forEach((button) => { button.disabled = busy; });
    status.textContent = busy ? "Running the test workflow…" : "Ready for a test run.";
  }

  function renderResult(result) {
    const successful = result.completed === true;
    const blocked = result.finalStatus === "payment_rejected" ||
      result.finalStatus === "supplier_payment_review";

    summary.innerHTML =
      '<div class="demo-result-heading ' + (successful ? "is-success" : blocked ? "is-warning" : "") + '">' +
      '<span class="demo-result-dot"></span><div><strong>' +
      (successful ? "Demo workflow completed" : blocked ? "Safety control worked as expected" : "Demo result") +
      '</strong><p>' + escapeHtml(result.finalStatus.replaceAll("_", " ")) + '</p></div></div>' +
      '<div class="demo-order-facts">' +
      '<div><span>Demo order</span><strong>' + escapeHtml(result.orderRef) + '</strong></div>' +
      '<div><span>Payment event</span><strong>' + escapeHtml(result.paymentEventId) + '</strong></div>' +
      '<div><span>Supplier reference</span><strong>' + escapeHtml(result.cjOrderId || "Not created") + '</strong></div>' +
      '</div><p class="demo-safety-line">' + escapeHtml(result.safety) + '</p>';

    timeline.innerHTML = result.trace.map((step, index) =>
      '<li class="timeline-step status-' + escapeHtml(step.status) + '">' +
      '<span class="timeline-number">' + String(index + 1).padStart(2, "0") + '</span>' +
      '<div class="timeline-copy"><div class="timeline-head"><strong>' + escapeHtml(step.title) +
      '</strong><span>' + escapeHtml(step.status) + '</span></div><p>' +
      escapeHtml(step.detail) + '</p></div></li>'
    ).join("");

    jsonOutput.textContent = JSON.stringify(result, null, 2);
    summary.classList.remove("is-empty");
  }

  async function runScenario(scenario) {
    setBusy(true);
    timeline.innerHTML = "";
    summary.classList.add("is-empty");
    summary.innerHTML = "";
    jsonOutput.textContent = "Waiting for the demo API…";
    try {
      const response = await fetch("/api/demo/workflow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario })
      });
      const result = await response.json();
      if (!response.ok || result.ok !== true) {
        throw new Error(result.error || "Demo endpoint returned " + response.status);
      }
      renderResult(result);
      status.textContent = labels[scenario] + " — finished.";
    } catch (error) {
      status.textContent = "Test failed: " + error.message;
      jsonOutput.textContent = error.stack || error.message;
    } finally {
      setBusy(false);
    }
  }

  runButton.addEventListener("click", () => runScenario("success"));
  duplicateButton.addEventListener("click", () => runScenario("duplicate"));
  invalidButton.addEventListener("click", () => runScenario("invalid-signature"));
  failureButton.addEventListener("click", () => runScenario("supplier-failure"));
  resetButton.addEventListener("click", () => {
    summary.innerHTML = "";
    summary.classList.add("is-empty");
    timeline.innerHTML = "";
    jsonOutput.textContent = "No demo run yet.";
    status.textContent = "Ready for a test run.";
  });
})();

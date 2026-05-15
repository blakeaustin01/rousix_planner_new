const TIERS = [
  { id: "basic", name: "Rousix Basic Tablet", shortName: "Basic Tablet", price: 1250, detail: "Secure participation device" },
  { id: "standard", name: "Rousix Standard", shortName: "Standard", price: 4100, detail: "Baseline participation path" },
  { id: "standardPlus", name: "Rousix Standard Plus", shortName: "Standard Plus", price: 8250, detail: "Expanded participation path" },
  { id: "premium", name: "Rousix Premium", shortName: "Premium", price: 12450, detail: "Lower-upfront serious planning path" },
  { id: "titan", name: "Rousix Titan", shortName: "Titan", price: 75000, detail: "Higher-upfront strategic planning path" },
  { id: "colossus", name: "Rousix Colossus", shortName: "Colossus", price: 150000, detail: "Large-scale cluster planning path" },
  { id: "olympus", name: "Rousix Olympus", shortName: "Olympus", price: 300000, detail: "Data-center-scale planning path" }
];

const TIMELINE_MONTHS = 36;
const DISPLAY_MULTIPLIER = 5;

// The sample notes use about $165,000 of input for a $1,000,000 goal.
// That is a 16.5% input target and an approximate 5x remaining-gap structure.
const SAMPLE_INPUT_RATIO = 0.165;
const EFFECTIVE_GAP_MULTIPLIER = (1 - SAMPLE_INPUT_RATIO) / SAMPLE_INPUT_RATIO;

let currentPlan = null;

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

function dollars(value) {
  const clean = Number.isFinite(value) ? Math.max(0, value) : 0;
  return clean.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}

function pct(value) {
  return `${Math.max(0, Math.min(100, value)).toFixed(0)}%`;
}

function numberFrom(selector, fallback = 0) {
  const node = $(selector);
  if (!node) return fallback;

  const value = parseFloat(node.value);
  return Number.isFinite(value) ? value : fallback;
}

function tierById(id) {
  return TIERS.find((tier) => tier.id === id) || TIERS[0];
}

function contributionStyleLabel(style) {
  return style === "lessMonthly"
    ? "more money upfront and less monthly payments"
    : "less money upfront and more monthly payments";
}

function suggestTier(targetPrice, contributionStyle) {
  if (contributionStyle === "lessMonthly") {
    if (targetPrice >= 750000) return tierById("titan");
    if (targetPrice >= 250000) return tierById("premium");
    if (targetPrice >= 100000) return tierById("standardPlus");
    if (targetPrice >= 25000) return tierById("standard");
    return tierById("basic");
  }

  if (targetPrice >= 750000) return tierById("premium");
  if (targetPrice >= 250000) return tierById("standard");
  if (targetPrice >= 50000) return tierById("standard");
  return tierById("basic");
}

function requiredInputTotal(targetPrice) {
  return Math.max(5, targetPrice * SAMPLE_INPUT_RATIO);
}

function recommendedStartingPoint(targetPrice, contributionStyle, suggestedTier) {
  const baselineStart = targetPrice / (DISPLAY_MULTIPLIER * 12);

  if (contributionStyle === "lessMonthly") {
    return Math.max(5, baselineStart, suggestedTier.price);
  }

  if (targetPrice >= 750000) {
    return Math.max(5, suggestedTier.price);
  }

  return Math.max(5, baselineStart);
}

function recommendedMonthlyPoint(targetPrice, startingContribution) {
  const remainingInput = Math.max(0, requiredInputTotal(targetPrice) - startingContribution);
  return Math.max(1, Math.floor(remainingInput / TIMELINE_MONTHS));
}

function buildPlan() {
  const personName = $("#personName").value.trim() || "Sample roadmap";
  const goalType = $("#goalType").value;
  const targetPrice = Math.max(100, numberFrom("#targetPrice", 100));
  const startingContribution = Math.max(0, numberFrom("#startingContribution", 0));
  const monthlyContribution = Math.max(0, numberFrom("#monthlyContribution", 0));
  const contributionStyle = $("#contributionStyle").value;
  const selectedTier = suggestTier(targetPrice, contributionStyle);

  const inputTarget = requiredInputTotal(targetPrice);
  const realisticStart = recommendedStartingPoint(targetPrice, contributionStyle, selectedTier);
  const realisticMonthly = recommendedMonthlyPoint(targetPrice, startingContribution);
  const monthlyAfterSuggestedStart = recommendedMonthlyPoint(targetPrice, realisticStart);
  const inputTotal = startingContribution + monthlyContribution * TIMELINE_MONTHS;
  const inputGap = Math.max(0, inputTarget - inputTotal);
  const surplusSupportValue = inputTotal * EFFECTIVE_GAP_MULTIPLIER;
  const sampleCoverageValue = inputTotal + surplusSupportValue;
  const pathwayCoveragePercent = targetPrice > 0 ? (sampleCoverageValue / targetPrice) * 100 : 0;
  const remainingGoalAfterInput = Math.max(0, targetPrice - inputTotal);
  const goalGapAfterSampleSupport = Math.max(0, targetPrice - sampleCoverageValue);
  const gapMultiplierNeeded = inputTotal > 0 ? remainingGoalAfterInput / inputTotal : Infinity;
  const tierStartGap = Math.max(0, selectedTier.price - startingContribution);

  const warnings = [];

  if (startingContribution < 5) {
    warnings.push({ type: "danger", text: "The starting contribution should be at least $5." });
  }

  if (monthlyContribution < 1) {
    warnings.push({ type: "danger", text: "The monthly contribution should be at least $1." });
  }

  if (startingContribution < realisticStart) {
    warnings.push({
      type: "caution",
      text: `For this goal and selected contribution style, a more realistic starting point is about ${dollars(realisticStart)}.`
    });
  }

  if (monthlyContribution < realisticMonthly) {
    warnings.push({
      type: "caution",
      text: `For this 36-month plan and current starting contribution, a more realistic monthly point is about ${dollars(realisticMonthly)}.`
    });
  }

  if (tierStartGap > 0 && contributionStyle === "lessMonthly") {
    warnings.push({
      type: "caution",
      text: `The more-upfront style usually needs the starting contribution reviewed against the ${selectedTier.shortName} path of about ${dollars(selectedTier.price)}.`
    });
  }

  if (inputGap > Math.max(100, inputTarget * 0.01)) {
    warnings.push({
      type: "caution",
      text: `The 36-month inputted amount is still about ${dollars(inputGap)} below the sample input target.`
    });
  }

  if (!$("#acknowledge").checked) {
    warnings.push({
      type: "danger",
      text: "The person should acknowledge the planning disclaimer before moving to a real next step."
    });
  }

  const hasDanger = warnings.some((warning) => warning.type === "danger");
  const status = hasDanger
    ? "Needs review"
    : pathwayCoveragePercent >= 99.9
      ? "On 36-month path"
      : pathwayCoveragePercent >= 85
        ? "Close, review details"
        : "Needs review";

  return {
    personName,
    goalType,
    targetPrice,
    startingContribution,
    monthlyContribution,
    contributionStyle,
    selectedTier,
    inputTarget,
    realisticStart,
    realisticMonthly,
    monthlyAfterSuggestedStart,
    inputTotal,
    inputGap,
    surplusSupportValue,
    sampleCoverageValue,
    pathwayCoveragePercent,
    remainingGoalAfterInput,
    goalGapAfterSampleSupport,
    gapMultiplierNeeded,
    tierStartGap,
    warnings,
    status
  };
}

function plainSummary(plan) {
  const goalName = plan.goalType.toLowerCase();
  const inputSentence = `The starting contribution is ${dollars(plan.startingContribution)} and the monthly contribution is ${dollars(plan.monthlyContribution)} for ${TIMELINE_MONTHS} months, creating a total inputted amount of about ${dollars(plan.inputTotal)}.`;
  const gapSentence = plan.goalGapAfterSampleSupport > 0
    ? `Under the 5x sample structure, this pathway still needs review because it is short by about ${dollars(plan.goalGapAfterSampleSupport)} toward the ${goalName} goal.`
    : `Under the 5x sample structure, this pathway reaches the sample coverage needed for the ${goalName} goal.`;

  return `${plan.personName}: The goal is to own or purchase a ${goalName} priced around ${dollars(plan.targetPrice)} using a fixed ${TIMELINE_MONTHS}-month roadmap. The selected contribution style is ${contributionStyleLabel(plan.contributionStyle)}. ${inputSentence} ${gapSentence} This is an educational roadmap only, not a promise of profit, return, timeline, ownership, or approval.`;
}

function renderPlan(plan) {
  currentPlan = plan;
  const summary = plainSummary(plan);

  $("#previewTitle").textContent = plan.personName;
  $("#previewTier").textContent = plan.selectedTier.shortName;
  $("#previewBase").textContent = dollars(plan.inputTotal);
  $("#previewGap").textContent = plan.goalGapAfterSampleSupport > 0 ? dollars(plan.goalGapAfterSampleSupport) : "$0";
  $("#previewStatus").textContent = plan.status;
  $("#previewSummary").textContent = summary;
  $("#progressText").textContent = pct(plan.pathwayCoveragePercent);
  $("#progressBar").style.width = pct(plan.pathwayCoveragePercent);

  $("#emptyRoadmap").classList.add("hidden");
  $("#roadmapContent").classList.remove("hidden");

  $("#roadGoal").textContent = plan.goalType;
  $("#roadPrice").textContent = dollars(plan.targetPrice);
  $("#roadTimeline").textContent = `${TIMELINE_MONTHS} months`;
  $("#roadTier").textContent = plan.selectedTier.shortName;
  $("#roadTitle").textContent = plan.personName;
  $("#roadSummary").textContent = summary;

  $("#roadInputs").textContent = `Goal: ${plan.goalType}. Price: ${dollars(plan.targetPrice)}. Starting contribution: ${dollars(plan.startingContribution)}. Monthly contribution: ${dollars(plan.monthlyContribution)}. Contribution style: ${contributionStyleLabel(plan.contributionStyle)}. Timeline: ${TIMELINE_MONTHS} months.`;

  $("#roadGapExplanation").textContent = `The sample 36-month input target is about ${dollars(plan.inputTarget)}. The current inputted amount is about ${dollars(plan.inputTotal)}, leaving ${dollars(plan.inputGap)} in input still to review. After the current input is counted, the remaining goal gap is about ${dollars(plan.remainingGoalAfterInput)}.`;

  $("#roadTierExplanation").textContent = `${plan.selectedTier.name} is shown as a suggested discussion tier because the roadmap is using the ${contributionStyleLabel(plan.contributionStyle)} style. ${plan.selectedTier.detail}. The person still needs to review the actual starting contribution, monthly contribution, and disclaimer before moving forward.`;

  const warningBox = $("#roadWarnings");
  warningBox.innerHTML = "";

  plan.warnings.forEach((warning) => {
    const item = document.createElement("p");
    item.className = warning.type === "danger" ? "danger" : "";
    item.textContent = warning.text;
    warningBox.appendChild(item);
  });

  $("#tierMath").innerHTML = `
    <div><span>Current inputted amount</span><strong>${dollars(plan.inputTotal)}</strong></div>
    <div><span>Sample input target</span><strong>${dollars(plan.inputTarget)}</strong></div>
    <div><span>Gap multiplier needed</span><strong>${Number.isFinite(plan.gapMultiplierNeeded) ? `${plan.gapMultiplierNeeded.toFixed(2)}x` : "Needs input"}</strong></div>
    <div><span>Realistic monthly point</span><strong>${dollars(plan.realisticMonthly)}</strong></div>
  `;
}

function updateHints() {
  const targetPrice = Math.max(100, numberFrom("#targetPrice", 100));
  const startingContribution = Math.max(0, numberFrom("#startingContribution", 0));
  const contributionStyle = $("#contributionStyle").value;
  const suggestedTier = suggestTier(targetPrice, contributionStyle);
  const recStart = recommendedStartingPoint(targetPrice, contributionStyle, suggestedTier);
  const recMonthly = recommendedMonthlyPoint(targetPrice, startingContribution);
  const recMonthlyAfterSuggestedStart = recommendedMonthlyPoint(targetPrice, recStart);

  $("#startHint").textContent = `Minimum starts at $5. For this goal and 5x structure, a more realistic starting point is about ${dollars(recStart)}.`;
  $("#monthlyHint").textContent = `Minimum recurring amount is $1. For this 36-month plan and current starting contribution, a more realistic monthly point is about ${dollars(recMonthly)}.`;
  $("#styleHint").textContent = `This keeps the roadmap at 5x over 36 months. With this style, a suggested starting point is about ${dollars(recStart)} and a suggested monthly point after that start is about ${dollars(recMonthlyAfterSuggestedStart)}.`;
}

function copyCurrentSummary(button) {
  if (!currentPlan) renderPlan(buildPlan());

  const text = plainSummary(currentPlan);

  if (!navigator.clipboard) {
    window.prompt("Copy this summary:", text);
    return;
  }

  navigator.clipboard.writeText(text).then(() => {
    const original = button.textContent;
    button.textContent = "Copied";

    setTimeout(() => {
      button.textContent = original;
    }, 1200);
  });
}

function setRoute() {
  const route = (window.location.hash || "#home").replace("#", "");

  $$(".view").forEach((view) => {
    view.classList.toggle("active", view.dataset.route === route);
  });

  $$(".nav a").forEach((link) => {
    link.classList.toggle("active", link.getAttribute("href") === `#${route}`);
  });

  document.body.classList.remove("menu-open");
  $(".nav-toggle").setAttribute("aria-expanded", "false");

  if (route === "roadmap" && !currentPlan) {
    $("#emptyRoadmap").classList.remove("hidden");
    $("#roadmapContent").classList.add("hidden");
  }
}

function init() {
  setRoute();
  updateHints();
  renderPlan(buildPlan());

  window.addEventListener("hashchange", setRoute);

  $(".nav-toggle").addEventListener("click", () => {
    const isOpen = document.body.classList.toggle("menu-open");
    $(".nav-toggle").setAttribute("aria-expanded", String(isOpen));
  });

  $("#plannerForm").addEventListener("submit", (event) => {
    event.preventDefault();
    renderPlan(buildPlan());
    window.location.hash = "roadmap";
  });

  [
    "#personName",
    "#goalType",
    "#targetPrice",
    "#startingContribution",
    "#monthlyContribution",
    "#contributionStyle",
    "#acknowledge"
  ].forEach((selector) => {
    $(selector).addEventListener("input", () => {
      updateHints();
      renderPlan(buildPlan());
    });

    $(selector).addEventListener("change", () => {
      updateHints();
      renderPlan(buildPlan());
    });
  });

  $("#copySummary").addEventListener("click", (event) => copyCurrentSummary(event.currentTarget));
  $("#copyRoadmap").addEventListener("click", (event) => copyCurrentSummary(event.currentTarget));
  $("#printRoadmap").addEventListener("click", () => window.print());
}

document.addEventListener("DOMContentLoaded", init);

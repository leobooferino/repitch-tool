import { analyzeRepitch, getRepitchOptions, getSourceOptions } from "./calculations.js";

const calcBtn = document.querySelector(".calc-btn");
const formError = document.querySelector(".form-error");

const targetResultSection = document.querySelector(".target-result-section");
const repitchOptionsSection = document.querySelector(".repitch-options-section");
const repitchOptionsBody = document.querySelector(".repitch-options-body");

const sourcePlaceholder = document.querySelector(".source-placeholder");
const sourceOptionsSection = document.querySelector(".source-options-section");
const sourceOptionsBody = document.querySelector(".source-options-body");
const sourceTargetOutput = document.querySelector(".source-target-output");
const halfDoubleHeading = document.querySelector(".half-double-heading");
const resultSections = [targetResultSection, repitchOptionsSection, sourcePlaceholder, sourceOptionsSection];

const toolModeInputs = document.querySelectorAll('input[name="tool-mode"]');
const noteLabel = document.querySelector(".note-label");
const wideShiftsInput = document.querySelector("#wide-shifts-inp");
const halfDoubleInput = document.querySelector("#half-double-inp");

const USUAL_MAX_SHIFT = 5;
const WIDE_MAX_SHIFT = 12;

const closestKeyOutput = document.querySelector(".closest-key-output");
const exactKeyBPMOutput = document.querySelector(".exact-key-bpm-output");
const stShiftOutput = document.querySelector(".exact-semitone-shift-output");
const ctsOffOutput = document.querySelector(".cents-off-output");
const interpretationOutput = document.querySelector(".interpretation-output");

calcBtn.addEventListener("click", calculate);

toolModeInputs.forEach((input) => input.addEventListener("change", applyToolMode));

// The checkboxes only change what the tables show, so update a visible table right away.
[wideShiftsInput, halfDoubleInput].forEach((input) => {
    input.addEventListener("change", () => {
        const tableIsVisible = [repitchOptionsSection, sourceOptionsSection]
            .some((section) => !section.classList.contains("hidden"));

        if (tableIsVisible) {
            calculate();
        }
    });
});

// Browsers can restore the selected mode on reload.
applyToolMode();

function calculate() {
    const inputValues = getInputValues();

    const validation = validateInputs(inputValues);

    if (!validation.isValid) {
        formError.innerText = validation.message;
        return;
    }

    formError.innerText = "";

    if (inputValues.toolMode === "target") {
        const options = getSourceOptions(
            inputValues.targetBPM,
            inputValues.note,
            inputValues.mode,
            inputValues.tolerance,
            -inputValues.maxShift,
            inputValues.maxShift
        );

        renderSourceOptions(options, inputValues);
    } else if (inputValues.hasTargetBPM) {
        const result = analyzeRepitch(
            inputValues.originalBPM,
            inputValues.note,
            inputValues.mode,
            inputValues.targetBPM
        );

        renderTargetResult(result);
    } else {
        const options = getRepitchOptions(
            inputValues.originalBPM,
            inputValues.note,
            inputValues.mode,
            -inputValues.maxShift,
            inputValues.maxShift
        );

        renderRepitchOptions(options);
    }
}

function getToolMode() {
    return document.querySelector('input[name="tool-mode"]:checked').value;
}

function applyToolMode() {
    const toolMode = getToolMode();

    document.querySelectorAll("[data-tool-mode]").forEach((element) => {
        element.classList.toggle("hidden", element.dataset.toolMode !== toolMode);
    });

    noteLabel.innerText = toolMode === "target" ? "Target Note:" : "Original Note:";
    formError.innerText = "";

    // Results from the other mode no longer match the form, so start fresh.
    [closestKeyOutput, exactKeyBPMOutput, stShiftOutput, ctsOffOutput, interpretationOutput]
        .forEach((output) => { output.innerText = ""; });

    showResultSection(toolMode === "target" ? sourcePlaceholder : targetResultSection);
}

function showResultSection(visibleSection) {
    resultSections.forEach((section) => {
        section.classList.toggle("hidden", section !== visibleSection);
    });
}

function getInputValues() {
    const originalBPMRaw = document.querySelector("#original-bpm-inp").value;
    const targetBPMRaw = document.querySelector("#trgt-bpm-inp").value;

    const originalBPM = Number(originalBPMRaw);
    const targetBPM = Number(targetBPMRaw);

    const toleranceRaw = document.querySelector("#tolerance-inp").value;

    // The original key in song mode, the target key in target mode.
    const note = document.querySelector("#original-note-inp").value;
    const mode = document.querySelector("#mode-inp").value;

    return {
        toolMode: getToolMode(),
        toleranceRaw,
        tolerance: Number(toleranceRaw),
        maxShift: wideShiftsInput.checked ? WIDE_MAX_SHIFT : USUAL_MAX_SHIFT,
        showHalfDouble: halfDoubleInput.checked,
        originalBPMRaw,
        targetBPMRaw,
        originalBPM,
        targetBPM,
        note,
        mode,
        hasTargetBPM: targetBPMRaw !== ""
    };
}

function validateInputs(inputValues) {
    if (inputValues.toolMode === "target") {
        return validateTargetInputs(inputValues);
    }

    if (!inputValues.originalBPMRaw || inputValues.originalBPM <= 0) {
        return {
            isValid: false,
            message: "Enter a valid original BPM."
        };
    }

    if (inputValues.hasTargetBPM && inputValues.targetBPM <= 0) {
        return {
            isValid: false,
            message: "Enter a valid target BPM."
        };
    }

    return {
        isValid: true,
        message: ""
    };
}

function validateTargetInputs(inputValues) {
    if (!inputValues.hasTargetBPM || inputValues.targetBPM <= 0) {
        return {
            isValid: false,
            message: "Enter a valid target BPM."
        };
    }

    if (inputValues.toleranceRaw === "" || inputValues.tolerance < 0 || inputValues.tolerance > 50) {
        return {
            isValid: false,
            message: "Enter a stretch tolerance between 0 and 50%."
        };
    }

    return {
        isValid: true,
        message: ""
    };
}

function renderTargetResult(result) {
    showResultSection(targetResultSection);

    closestKeyOutput.innerText = result.newKey;
    exactKeyBPMOutput.innerText = result.exactKeyBPM.toFixed(4);
    stShiftOutput.innerText = result.exactSemitones.toFixed(4);
    ctsOffOutput.innerText = result.centsOff.toFixed(2);

    const absCentsOff = Math.abs(result.centsOff);

    if (absCentsOff < 5) {
        interpretationOutput.innerText = "Very close to an exact semitone.";
    } else if (absCentsOff < 15) {
        interpretationOutput.innerText = "Reasonably close to an exact semitone.";
    } else {
        interpretationOutput.innerText = "Noticeably between semitones.";
    }
}

function renderRepitchOptions(options) {
    showResultSection(repitchOptionsSection);

    repitchOptionsBody.innerHTML = "";

    options.forEach((option) => {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${formatShift(option.semitoneShift)}</td>
            <td>${option.newKey}</td>
            <td>${option.exactBPM.toFixed(2)}</td>
            <td>${formatPercent(option.percentChange)}</td>
        `;

        styleShiftRow(row, option.semitoneShift);
        repitchOptionsBody.appendChild(row);
    });
}

function renderSourceOptions(options, { targetBPM, note, mode, tolerance, showHalfDouble }) {
    showResultSection(sourceOptionsSection);

    sourceTargetOutput.innerText = `${note} ${mode} at ${targetBPM} BPM`;
    halfDoubleHeading.classList.toggle("hidden", !showHalfDouble);
    sourceOptionsBody.innerHTML = "";

    options.forEach((option) => {
        const row = document.createElement("tr");

        const bpmRange = tolerance > 0
            ? `<span class="bpm-range">${option.minBPM.toFixed(1)}–${option.maxBPM.toFixed(1)}</span>`
            : "";

        const halfDoubleCell = showHalfDouble
            ? `<td class="secondary-cell">${option.halfTimeBPM.toFixed(2)} / ${option.doubleTimeBPM.toFixed(2)}</td>`
            : "";

        row.innerHTML = `
            <td>${formatShift(option.semitoneShift)}</td>
            <td class="source-key-cell">${option.sourceKey}</td>
            <td class="secondary-cell">${option.relativeKey}</td>
            <td>${option.sourceBPM.toFixed(2)}${bpmRange}</td>
            ${halfDoubleCell}
        `;

        styleShiftRow(row, option.semitoneShift);
        sourceOptionsBody.appendChild(row);
    });
}

function styleShiftRow(row, semitoneShift) {
    row.classList.toggle("current-key-row", semitoneShift === 0);
    row.classList.toggle("wide-shift-row", Math.abs(semitoneShift) > USUAL_MAX_SHIFT);
}

function formatShift(semitoneShift) {
    if (semitoneShift > 0) {
        return `+${semitoneShift}`;
    }

    return `${semitoneShift}`;
}

function formatPercent(percentChange) {
    const prefix = percentChange > 0 ? "+" : "";
    return `${prefix}${percentChange.toFixed(2)}%`;
}
import { analyzeRepitch, getRepitchOptions } from "./calculations.js";

const calcBtn = document.querySelector(".calc-btn");
const formError = document.querySelector(".form-error");

const targetResultSection = document.querySelector(".target-result-section");
const repitchOptionsSection = document.querySelector(".repitch-options-section");
const repitchOptionsBody = document.querySelector(".repitch-options-body");

const closestKeyOutput = document.querySelector(".closest-key-output");
const exactKeyBPMOutput = document.querySelector(".exact-key-bpm-output");
const stShiftOutput = document.querySelector(".exact-semitone-shift-output");
const ctsOffOutput = document.querySelector(".cents-off-output");
const interpretationOutput = document.querySelector(".interpretation-output");

calcBtn.addEventListener("click", () => {
    const inputValues = getInputValues();

    const validation = validateInputs(inputValues);

    if (!validation.isValid) {
        formError.innerText = validation.message;
        return;
    }

    formError.innerText = "";

    if(inputValues.hasTargetBPM) {
        const result = analyzeRepitch(
            inputValues.originalBPM,
            inputValues.originalNote,
            inputValues.mode,
            inputValues.targetBPM
        );

        renderTargetResult(result);
    } else {
        const options = getRepitchOptions(
            inputValues.originalBPM,
            inputValues.originalNote,
            inputValues.mode, 
            -5, 
            5
        );

        renderRepitchOptions(options);
    }
});

function getInputValues() {
    const originalBPMRaw = document.querySelector("#original-bpm-inp").value;
    const targetBPMRaw = document.querySelector("#trgt-bpm-inp").value;

    const originalBPM = Number(originalBPMRaw);
    const targetBPM = Number(targetBPMRaw);

    const originalNote = document.querySelector("#original-note-inp").value;
    const mode = document.querySelector("#mode-inp").value;

    return {
        originalBPMRaw,
        targetBPMRaw,
        originalBPM,
        targetBPM,
        originalNote,
        mode,
        hasTargetBPM: targetBPMRaw !== ""
    };
}

function validateInputs(inputValues) {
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

function renderTargetResult(result) {
    targetResultSection.classList.remove("hidden");
    repitchOptionsSection.classList.add("hidden");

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
    targetResultSection.classList.add('hidden');
    repitchOptionsSection.classList.remove('hidden');

    repitchOptionsBody.innerHTML = "";

    options.forEach((option) => {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${formatShift(option.semitoneShift)}</td>
            <td>${option.newKey}</td>
            <td>${option.exactBPM.toFixed(2)}</td>
            <td>${formatPercent(option.percentChange)}</td>
        `;

        if (option.semitoneShift === 0) {
            row.classList.add("current-key-row");
        }

        repitchOptionsBody.appendChild(row);
    });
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
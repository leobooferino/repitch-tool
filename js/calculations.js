// primary formula:
// newBPM = originalBPM * Math.pow(2, semitones / 12);

// secondary formula: 
// semitones = 12 * Math.log2(targetBPM / originalBPM);

export const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
export const NOTE_TO_INDEX = {
    C: 0,
    "C#": 1,
    Db: 1,
    D: 2,
    "D#": 3,
    Eb: 3,
    E: 4,
    F: 5,
    "F#": 6,
    Gb: 6,
    G: 7,
    "G#": 8,
    Ab: 8,
    A: 9,
    "A#": 10,
    Bb: 10,
    B: 11
};

export function bpmToSemitones(originalBPM, targetBPM) {
    return 12 * Math.log2(targetBPM / originalBPM);
}

export function semitonesToBPM(originalBPM, semitones) {
    return originalBPM * Math.pow(2, semitones / 12);
}

export function transposeNote(noteIndex, semitoneShift) {
    return ((noteIndex + semitoneShift) % 12 + 12) % 12;
}

export function getNearestSemitone(exactSemitones) {
    return Math.round(exactSemitones);
}

export function getCentsOff(exactSemitones, nearestSemitone) {
    return (exactSemitones - nearestSemitone) * 100;
}

export function getNoteIndex(noteName) {
    return NOTE_TO_INDEX[noteName];
}

export function analyzeRepitch(originalBPM, originalNote, mode, targetBPM) {
    const originalNoteIndex = getNoteIndex(originalNote);

    if (originalNoteIndex === undefined) {
        throw new Error(`Invalid note: ${originalNote}`);
    }

    const exactSemitones = bpmToSemitones(originalBPM, targetBPM);
    const nearestSemitone = getNearestSemitone(exactSemitones);
    const centsOff = getCentsOff(exactSemitones, nearestSemitone);

    const newNoteIndex = transposeNote(originalNoteIndex, nearestSemitone);
    const newNote = NOTES[newNoteIndex];
    const newKey = `${newNote} ${mode}`;

    const exactKeyBPM = semitonesToBPM(originalBPM, nearestSemitone);

    return {
        exactSemitones,
        nearestSemitone,
        centsOff,
        newNoteIndex,
        newNote,
        newKey, 
        exactKeyBPM
    };
}

export function getRepitchOptions(originalBPM, originalNote, mode, minShift = -12, maxShift = 12) {
    const originalNoteIndex = getNoteIndex(originalNote);

    if (originalNoteIndex === undefined) {
        throw new Error(`Invalid note: ${originalNote}`);
    }

    const options = [];

    for (let semitoneShift = maxShift; semitoneShift >= minShift; semitoneShift--) {
        const newNoteIndex = transposeNote(originalNoteIndex, semitoneShift);
        const newNote = NOTES[newNoteIndex];
        const exactBPM = semitonesToBPM(originalBPM, semitoneShift);

        options.push({
            semitoneShift,
            newKey: `${newNote} ${mode}`,
            exactBPM,
            percentChange: ((exactBPM / originalBPM) - 1) * 100
        });
    }

    return options;
}

// Minor -> relative major is 3 semitones up; major -> relative minor is 3 down.
export function getRelativeKey(noteIndex, mode) {
    return mode === "minor"
        ? `${NOTES[transposeNote(noteIndex, 3)]} major`
        : `${NOTES[transposeNote(noteIndex, -3)]} minor`;
}

// The reverse of getRepitchOptions: given where you want to land, find what
// each shift would have to start from. The key lands exactly, so
// tolerancePercent only widens the BPM (to be time-stretched afterwards).
export function getSourceOptions(targetBPM, targetNote, mode, tolerancePercent, minShift = -12, maxShift = 12) {
    const targetNoteIndex = getNoteIndex(targetNote);

    if (targetNoteIndex === undefined) {
        throw new Error(`Invalid note: ${targetNote}`);
    }

    const tolerance = tolerancePercent / 100;
    const options = [];

    for (let semitoneShift = maxShift; semitoneShift >= minShift; semitoneShift--) {
        const sourceNoteIndex = transposeNote(targetNoteIndex, -semitoneShift);
        const sourceBPM = semitonesToBPM(targetBPM, -semitoneShift);

        options.push({
            semitoneShift,
            sourceKey: `${NOTES[sourceNoteIndex]} ${mode}`,
            relativeKey: getRelativeKey(sourceNoteIndex, mode),
            sourceBPM,
            minBPM: sourceBPM * (1 - tolerance),
            maxBPM: sourceBPM * (1 + tolerance),
            halfTimeBPM: sourceBPM / 2,
            doubleTimeBPM: sourceBPM * 2
        });
    }

    return options;
}

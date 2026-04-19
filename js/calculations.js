// primary formula:
// newBPM = originalBPM * Math.pow(2, semitones / 12);

// secondary formula: 
// semitones = 12 * Math.log2(targetBPM / originalBPM);

const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

export function bpmToSemitones(originalBPM, targetBPM) {
    return 12 * Math.log2(targetBPM / originalBPM);
}

function semitonesToBPM(originalBPM, semitones) {
    return originalBPM * Math.pow(2, semitones / 12);
}

export function transposeNote(noteIndex, semitoneShift) {
    return (noteIndex + semitoneShift + 12) % 12;
}

function analyzeRepitch(originalBPM, originalNoteIndex, mode, targetBPM) {
    const exactSemitones = bpmToSemitones(originalBPM, targetBPM);
    const nearestSemitone = Math.round(exactSemitones);
    const centsOff = (exactSemitones - nearestSemitone) * 100;

    const newNoteIndex = transposeNote(originalNoteIndex, nearestSemitone);
    const newKey = `${NOTES[newNoteIndex]} ${mode}`;

    return {
        exactSemitones,
        nearestSemitone,
        centsOff,
        newKey
    };
}
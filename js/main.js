const calcBtn = document.querySelector(".calc-btn");

calcBtn.addEventListener("click", () => {
    const originalBPM = document.querySelector("#original-bpm-inp").value;
    const originalKey = document.querySelector("#original-key-inp").value;
    const targetBPM = document.querySelector("#trgt-bpm-inp").value;

    console.log(originalBPM, originalKey, targetBPM);
});
(function () {
  "use strict";

  const bias = 127;
  const significands = ["1", "1.01", "1.1", "1.001", "1.101", "1.011", "1.0001", "1.1011"];
  const limitCodes = [0, 1, 2, 3, 4, 251, 252, 253, 254, 255];
  const drills = {
    normalize: { count: 9 * significands.length, build: normalizationQuestion },
    bias: { count: 34, build: biasQuestion },
    sign: { count: 18 * significands.length, build: signQuestion },
    skip: { count: 4 * significands.length, build: skipQuestion },
    limits: { count: limitCodes.length, build: limitsQuestion },
  };

  function binaryMagnitude({ significand, exponent }) {
    const digits = significand.replace(".", "");
    const point = 1 + exponent;

    if (point <= 0) {
      return `0.${"0".repeat(-point)}${digits}`;
    }
    if (point >= digits.length) {
      return digits.padEnd(point, "0");
    }
    return `${digits.slice(0, point)}.${digits.slice(point)}`;
  }

  function normalizationQuestion(index) {
    const significand = significands[index % significands.length];
    const exponent = Math.floor(index / significands.length) - 4;
    const magnitude = binaryMagnitude({ significand, exponent });
    const steps = Math.abs(exponent);
    const places = steps === 1 ? "place" : "places";
    const movement = exponent === 0
      ? "The binary point stays in place."
      : `Move the binary point ${steps} ${places} ${exponent < 0 ? "right" : "left"}.`;

    return {
      prompt: `Normalize ${magnitude}₂. Give the binary significand and the actual exponent.`,
      fields: [
        { key: "significand", label: "Significand in binary", type: "binary", answer: significand,
          hint: "Move the point to leave one leading 1 before it." },
        { key: "exponent", label: "Actual exponent e", type: "integer", answer: exponent,
          hint: "Count the moves. Moving the point right gives a negative exponent." },
      ],
      explanation: `${movement} Multiplying ${significand}₂ by 2^${exponent} restores ${magnitude}₂.`,
    };
  }

  function biasQuestion(index) {
    const exponent = Math.floor(index / 2) - 8;
    const stored = exponent + bias;
    const bits = stored.toString(2).padStart(8, "0");

    if (index % 2 === 1) {
      return {
        prompt: `Write the eight stored exponent bits for a normal value with actual exponent e = ${exponent}.`,
        fields: [
          { key: "storedBits", label: "Stored exponent (8 bits)", type: "bits", answer: bits,
            hint: "Add the bias, then write the sum in eight binary digits." },
        ],
        explanation: `Add 127 to ${exponent} to get ${stored}. In eight bits, that's ${bits}.`,
      };
    }

    const scale = exponent < 0 ? `1/${2 ** -exponent}` : String(2 ** exponent);
    return {
      prompt: `A normal value has stored exponent bits ${bits}. Find the unsigned code and the actual exponent.`,
      fields: [
        { key: "stored", label: "Stored code B (decimal)", type: "integer", answer: stored,
          hint: "Read the eight bits as an unsigned binary integer." },
        { key: "exponent", label: "Actual exponent e", type: "integer", answer: exponent,
          hint: "Subtract the bias from the stored code." },
      ],
      explanation: `${bits}₂ is ${stored}. Subtract 127 to get e = ${exponent}, so the scale is ${scale}.`,
    };
  }

  function signQuestion(index) {
    const sign = index % 2;
    const magnitudeIndex = Math.floor(index / 2);
    const significand = significands[magnitudeIndex % significands.length];
    const exponent = Math.floor(magnitudeIndex / significands.length) - 4;
    const magnitude = binaryMagnitude({ significand, exponent });
    const prefix = sign === 1 ? "−" : "+";
    const stored = exponent + bias;

    return {
      prompt: `For ${prefix}${magnitude}₂, give the sign bit, actual exponent, and stored exponent code.`,
      fields: [
        { key: "sign", label: "Sign bit (0 or 1)", type: "integer", answer: sign,
          hint: "Use the sign of the displayed value." },
        { key: "exponent", label: "Actual exponent e", type: "integer", answer: exponent,
          hint: "Normalize the magnitude to find the exponent." },
        { key: "stored", label: "Stored code B (decimal)", type: "integer", answer: stored,
          hint: "Add the bias to the actual exponent." },
      ],
      explanation: `The sign ${prefix} gives bit ${sign}. The magnitude is ${significand}₂ × 2^${exponent}, `
        + `so B = ${exponent} + 127 = ${stored}. Reversing the sign would leave both exponents the same.`,
    };
  }

  function skipQuestion(index) {
    const significand = significands[index % significands.length];
    const exponent = -1 - Math.floor(index / significands.length);
    const magnitude = binaryMagnitude({ significand, exponent });
    const bits = magnitude.slice(2);
    const fraction = parseInt(bits, 2) / 2 ** bits.length;
    const value = 1 + fraction;
    const stored = exponent + bias;
    const storedFraction = (significand.split(".")[1] ?? "").padEnd(23, "0");

    return {
      prompt: `Try to store ${magnitude}₂ using sign bit 0, exponent code 127, and fraction bits ${bits} `
        + "followed by zeros. What decimal value does the decoder read? What code would store the target?",
      fields: [
        { key: "value", label: "Decoded value (decimal)", type: "decimal", answer: value,
          hint: "Code 127 supplies a leading 1 and uses a scale of 1." },
        { key: "stored", label: "Corrected stored code B (decimal)", type: "integer", answer: stored,
          hint: "Normalize the original fraction before adding the bias." },
      ],
      explanation: `Code 127 supplies the leading 1 and sets e = 0, so the decoder reads 1.${bits}₂ = ${value}. `
        + `Normalize the target to ${significand}₂ × 2^${exponent}. Store B = ${exponent} + 127 = ${stored} `
        + `and use ${storedFraction} as the 23 fraction bits.`,
    };
  }

  function limitsQuestion(index) {
    const stored = limitCodes[index];
    const prompt = `A binary32 word has stored exponent code ${stored}. Give its actual exponent, `
      + "or enter “special” if the normal rule does not apply.";
    const hint = "Check whether the code is reserved before subtracting 127.";

    if (stored === 0 || stored === 255) {
      const outcomes = stored === 0 ? "signed zero or a subnormal" : "signed infinity or NaN";
      return {
        prompt,
        fields: [{ key: "exponent", label: "Actual exponent or “special”", type: "exponent-or-special",
          answer: "special", hint }],
        explanation: `Code ${stored} is reserved. The fraction field determines whether it encodes ${outcomes}.`,
      };
    }

    const exponent = stored - bias;
    return {
      prompt,
      fields: [{ key: "exponent", label: "Actual exponent or “special”", type: "exponent-or-special",
        answer: exponent, hint }],
      explanation: `Code ${stored} is within the normal range, 1 through 254. Subtract 127 to get e = ${exponent}.`,
    };
  }

  function makeQuestion(kind, { random = Math.random, previousPrompt } = {}) {
    if (!Object.hasOwn(drills, kind)) {
      throw new RangeError(`Unknown practice drill: ${kind}`);
    }

    const { count, build } = drills[kind];
    const index = Math.floor(random() * count);
    const question = build(index);
    return question.prompt === previousPrompt ? build((index + 1) % count) : question;
  }

  function normalizeDecimal(input) {
    const unsigned = input.replace(/^[+-]/u, "");
    const [whole, fraction = ""] = unsigned.split(".");
    const integer = whole.replace(/^0+/u, "") || "0";
    const decimals = fraction.replace(/0+$/u, "");
    const sign = input.startsWith("-") && (integer !== "0" || decimals !== "") ? "-" : "";

    return decimals ? `${sign}${integer}.${decimals}` : `${sign}${integer}`;
  }

  function gradeAnswer({ type, answer }, userInput) {
    const input = userInput.trim().replace(/^−/u, "-");

    switch (type) {
      case "bits":
        return input.replace(/^0b/iu, "").replace(/\s/gu, "") === answer;
      case "binary": {
        const binary = input.replace(/^0b/iu, "").replace(/₂$/u, "");
        return /^1(?:\.[01]+)?$/u.test(binary) && binary.replace(/\.?0+$/u, "") === answer;
      }
      case "decimal":
        return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/u.test(input) && normalizeDecimal(input) === String(answer);
      case "exponent-or-special":
        if (answer === "special") {
          return /^(?:special|reserved)$/iu.test(input);
        }
        return /^[+-]?\d+$/u.test(input) && Number(input) === answer;
      case "integer":
        return /^[+-]?\d+$/u.test(input) && Number(input) === answer;
      default:
        return false;
    }
  }

  function makeAnswerField(field, kind) {
    const wrapper = document.createElement("div");
    wrapper.className = "practice-field";
    const label = document.createElement("label");
    const input = document.createElement("input");
    const feedback = document.createElement("small");

    input.id = `practice-${kind}-${field.key}`;
    input.name = field.key;
    input.autocomplete = "off";
    input.autocapitalize = "off";
    input.spellcheck = false;
    if (field.type === "bits") {
      input.inputMode = "numeric";
    }
    if (field.type === "binary" || field.type === "decimal") {
      input.inputMode = "decimal";
    }
    label.htmlFor = input.id;
    label.textContent = field.label;
    feedback.id = `${input.id}-feedback`;
    input.setAttribute("aria-describedby", feedback.id);

    function clearFeedback() {
      input.removeAttribute("aria-invalid");
      feedback.textContent = "";
    }

    input.addEventListener("input", clearFeedback);
    wrapper.append(label, input, feedback);
    return { field, wrapper, input, feedback };
  }

  function practiceButton(label, type) {
    const button = document.createElement("button");
    button.type = type;
    button.textContent = label;
    return button;
  }

  function mountPractice(card) {
    const kind = card.dataset.practice;
    const fallback = card.querySelector("[data-practice-fallback]");
    const form = document.createElement("form");
    const fieldset = document.createElement("fieldset");
    const prompt = document.createElement("legend");
    const fields = document.createElement("div");
    const actions = document.createElement("div");
    const check = practiceButton("Check answer", "submit");
    const solution = practiceButton("Show solution", "button");
    const next = practiceButton("New question", "button");
    const result = document.createElement("p");
    let question;
    let answerFields;

    function clearResult() {
      result.textContent = "";
    }

    function drawQuestion() {
      question = makeQuestion(kind, { previousPrompt: question?.prompt });
      answerFields = question.fields.map((field) => makeAnswerField(field, kind));
      prompt.textContent = question.prompt;
      fields.replaceChildren(...answerFields.map(({ wrapper }) => wrapper));
      clearResult();
    }

    function checkAnswers(event) {
      event.preventDefault();
      let firstIncorrect;

      for (const { field, input, feedback } of answerFields) {
        const correct = gradeAnswer(field, input.value);
        input.setAttribute("aria-invalid", String(!correct));
        feedback.textContent = correct ? "Correct." : `Try again. ${field.hint}`;
        if (!correct) {
          firstIncorrect ??= input;
        }
      }

      if (firstIncorrect) {
        result.textContent = "Review the marked answers and try again.";
        firstIncorrect.focus();
        return;
      }
      result.textContent = `Correct. ${question.explanation}`;
    }

    function showSolution() {
      result.textContent = `Solution. ${question.explanation}`;
    }

    function newQuestion() {
      drawQuestion();
      answerFields[0].input.focus();
    }

    form.className = "practice-ui";
    form.setAttribute("aria-label", card.querySelector("h3").textContent);
    fields.className = "practice-fields";
    actions.className = "practice-actions";
    result.className = "practice-result";
    result.setAttribute("role", "status");
    result.setAttribute("aria-atomic", "true");
    fieldset.append(prompt, fields);
    actions.append(check, solution, next);
    form.append(fieldset, actions, result);
    fields.addEventListener("input", clearResult);
    form.addEventListener("submit", checkAnswers);
    solution.addEventListener("click", showSolution);
    next.addEventListener("click", newQuestion);

    drawQuestion();
    fallback.after(form);
    fallback.hidden = true;
  }

  if (typeof module === "object" && module.exports) {
    module.exports = { makeQuestion, gradeAnswer };
  }

  if (typeof document !== "undefined") {
    for (const card of document.querySelectorAll("[data-practice]")) {
      mountPractice(card);
    }
  }
}());

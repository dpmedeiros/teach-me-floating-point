const assert = require("node:assert/strict");
const test = require("node:test");
const { makeQuestion, gradeAnswer } = require("../assets/practice.js");

const kinds = ["normalize", "bias", "sign", "skip", "limits"];
const bias = 127;

function seededRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

function sampleQuestions(kind) {
  return Array.from({ length: 96 }, function (_, index) {
    const random = seededRandom(Math.imul(index + 1, 0x9e3779b1));
    return makeQuestion(kind, { random });
  });
}

function answerFor(question, { key, type }) {
  const field = question.fields.find((candidate) => candidate.key === key);
  assert.ok(field, `expected the "${key}" field in "${question.prompt}"`);
  assert.equal(field.type, type);
  assert.ok(typeof field.label === "string" && field.label.trim(), `expected a label for "${key}"`);
  return field.answer;
}

function binaryTokens(prompt) {
  return prompt
    .replaceAll("₂", "")
    .match(/(?<![\p{L}\p{N}_.])[+−-]?(?:0b)?[01]+(?:\.[01]+)?(?![\p{L}\p{N}_]|\.\d)/giu) ?? [];
}

function binaryValue(token) {
  const negative = /^[-−]/u.test(token);
  const bits = token.replace(/^[+−-]?(?:0b)?/iu, "");
  const [whole, fraction = ""] = bits.split(".");
  return (negative ? -1 : 1) * parseInt(whole + fraction, 2) / 2 ** fraction.length;
}

function decimalValues(prompt) {
  const tokens = prompt.match(/(?<![\p{L}\p{N}_.])[+−-]?(?:\d+(?:\.\d+)?|\.\d+)f?(?![\p{L}\p{N}_]|\.\d)/giu) ?? [];
  return tokens.map((token) => Number(token.replace("−", "-").replace(/f$/iu, "")));
}

function storedCodes(prompt) {
  const bitFields = prompt.match(/(?<![\p{L}\p{N}_])(?:0b)?[01](?:[ _]?[01]){7}(?![\p{L}\p{N}_])/giu) ?? [];
  return [...decimalValues(prompt), ...bitFields.map((bits) => binaryValue(bits.replace(/[ _]/gu, "")))];
}

function constantRandomWithBudget() {
  let remaining = 128;
  return function next() {
    assert.ok(remaining-- > 0, "a constant random source should still produce a different question");
    return 0.25;
  };
}

for (const kind of kinds) {
  test(`Given seeded randomness, when drawing ${kind} questions, then they contain varied prompts and feedback`, function () {
    // Given
    const expectedPromptCount = 2;

    // When
    const questions = sampleQuestions(kind);

    // Then
    for (const { prompt, fields, explanation } of questions) {
      assert.ok(typeof prompt === "string" && prompt.trim(), "expected a learner prompt");
      assert.ok(typeof explanation === "string" && explanation.trim(), "expected answer feedback");
      assert.ok(Array.isArray(fields) && fields.length > 0, "expected at least one answer field");
    }
    assert.ok(new Set(questions.map(({ prompt }) => prompt)).size >= expectedPromptCount);
  });

  test(`Given repeated random draws, when drawing the next ${kind} question, then its prompt changes`, function () {
    // Given
    const first = makeQuestion(kind, { random: constantRandomWithBudget() });

    // When
    const next = makeQuestion(kind, { random: constantRandomWithBudget(), previousPrompt: first.prompt });

    // Then
    assert.notEqual(next.prompt, first.prompt);
  });
}

test("Given binary inputs, when asking for normalization, then answers reconstruct the input", function () {
  // Given
  const kind = "normalize";

  // When
  const questions = sampleQuestions(kind);

  // Then
  for (const question of questions) {
    const significand = answerFor(question, { key: "significand", type: "binary" });
    const exponent = answerFor(question, { key: "exponent", type: "integer" });
    assert.match(significand, /^1(?:\.[01]+)?$/u);
    assert.ok(Number.isInteger(exponent), "expected an integer exponent");
    const original = binaryValue(significand) * 2 ** exponent;
    assert.ok(binaryTokens(question.prompt).some((token) => binaryValue(token) === original), question.prompt);
  }
});

test("Given eight-bit exponent codes and actual exponents, when drawing bias questions, then both directions subtract or add 127", function () {
  // Given
  const kind = "bias";

  // When
  const questions = sampleQuestions(kind);

  // Then
  const exercisedModes = new Set(questions.map(checkBiasQuestion));
  assert.deepEqual(exercisedModes, new Set(["decode", "encode"]));
});

function checkBiasQuestion(question) {
  if (question.fields.some(({ key }) => key === "storedBits")) {
    const storedBits = answerFor(question, { key: "storedBits", type: "bits" });
    assert.match(storedBits, /^[01]{8}$/u);
    const stored = parseInt(storedBits, 2);
    assert.ok(stored > 0 && stored < 255, "expected a normal exponent code");
    assert.ok(decimalValues(question.prompt).includes(stored - bias), question.prompt);
    return "encode";
  }

  const exponent = answerFor(question, { key: "exponent", type: "integer" });
  assert.ok(Number.isInteger(exponent) && exponent >= -126 && exponent <= 127, "expected a normal exponent");
  assert.ok(storedCodes(question.prompt).includes(exponent + bias), question.prompt);
  return "decode";
}

test("Given a signed value, when drawing sign questions, then sign and biased exponent fit the displayed value", function () {
  // Given
  const kind = "sign";

  // When
  const questions = sampleQuestions(kind);

  // Then
  const signs = new Set(questions.map(checkSignQuestion));
  assert.deepEqual(signs, new Set([0, 1]));
});

function checkSignQuestion(question) {
  const sign = answerFor(question, { key: "sign", type: "integer" });
  const exponent = answerFor(question, { key: "exponent", type: "integer" });
  const stored = answerFor(question, { key: "stored", type: "integer" });
  assert.ok(sign === 0 || sign === 1, "expected one sign bit");
  assert.ok(Number.isInteger(exponent) && exponent >= -126 && exponent <= 127);
  assert.equal(stored, exponent + bias);

  const values = [...decimalValues(question.prompt), ...binaryTokens(question.prompt).map(binaryValue)];
  assert.ok(values.some(function matchesSignAndExponent(value) {
    const magnitude = Math.abs(value);
    return Number(value < 0) === sign && 2 ** exponent <= magnitude && magnitude < 2 ** (exponent + 1);
  }), question.prompt);
  return sign;
}

test("Given an unnormalized binary fraction, when drawing skip questions, then the two answers follow binary32 decoding", function () {
  // Given
  const kind = "skip";

  // When
  const questions = sampleQuestions(kind);

  // Then
  const targets = questions.map(checkSkipQuestion);
  assert.ok(targets.some((target) => target < 0.5), "expected a target that requires a shift of two or more places");
});

function checkSkipQuestion(question) {
  const fraction = binaryTokens(question.prompt).find((token) => /^(?:0b)?0\.[01]+$/iu.test(token));
  assert.ok(fraction, `expected a literal binary fraction in "${question.prompt}"`);
  const target = binaryValue(fraction);
  assert.ok(target > 0 && target < 1, "expected a positive fractional target");

  const decoded = answerFor(question, { key: "value", type: "decimal" });
  const stored = answerFor(question, { key: "stored", type: "integer" });
  assert.equal(decoded, 1 + target);
  assert.equal(stored, bias + Math.floor(Math.log2(target)));
  return target;
}

test("Given exponent codes near the limits, when drawing limits questions, then only the reserved codes are special", function () {
  // Given
  const kind = "limits";

  // When
  const questions = sampleQuestions(kind);

  // Then
  const codes = questions.map(checkLimitsQuestion);
  assert.ok(codes.includes(0) && codes.includes(255), "expected both reserved codes");
  assert.ok(codes.some((code) => code > 0 && code <= 8), "expected a normal code near the lower limit");
  assert.ok(codes.some((code) => code >= 247 && code < 255), "expected a normal code near the upper limit");
});

function checkLimitsQuestion(question) {
  const codes = storedCodes(question.prompt).filter((code) => Number.isInteger(code) && code >= 0 && code <= 255);
  assert.ok(codes.length, `expected a stored exponent code in "${question.prompt}"`);
  const exponent = answerFor(question, { key: "exponent", type: "exponent-or-special" });

  if (exponent === "special") {
    const reserved = codes.find((code) => code === 0 || code === 255);
    assert.notEqual(reserved, undefined, question.prompt);
    return reserved;
  }

  assert.ok(Number.isInteger(exponent) && exponent >= -126 && exponent <= 127);
  assert.ok(codes.includes(exponent + bias), question.prompt);
  return exponent + bias;
}

const gradingCases = [
  { type: "integer", answer: -4, accepted: ["-4", "−4", " -4 "], rejected: ["-5", "--4", "-4.0", "0-4", ""] },
  { type: "integer", answer: 4, accepted: ["4", "+4"], rejected: ["-4", "4+0"] },
  {
    type: "bits", answer: "01111100", accepted: ["01111100", "0b01111100", "0111 1100", "0b0111 1100"],
    rejected: ["1111100", "001111100", "01111101", "124", "0111 1102"],
  },
  {
    type: "binary", answer: "1.01", accepted: ["1.01", "0b1.01", "1.0100", "0b1.0100"],
    rejected: ["0.101", "01.01", "10.1", "1.10", "1.01 × 2^0"],
  },
  { type: "binary", answer: "1", accepted: ["1", "1.0", "0b1.00"], rejected: ["1.1", "0.1", "01"] },
  {
    type: "decimal", answer: 0.0009765625, accepted: [".0009765625", "0.0009765625000", " +0.0009765625 "],
    rejected: ["0.0009765625000001", "1/1024", "0x1", "NaN", ""],
  },
  {
    type: "decimal", answer: 1.625, accepted: ["1.6250"],
    rejected: ["1.625000000000000001", "1.624999999999999999"],
  },
  {
    type: "exponent-or-special", answer: "special", accepted: ["special", "SPECIAL", " Reserved "],
    rejected: ["0", "255", "specials", ""],
  },
  { type: "exponent-or-special", answer: -126, accepted: ["-126", "−126"], rejected: ["special", "reserved", "-127"] },
];

for (const { type, answer, accepted, rejected } of gradingCases) {
  const description = `${answer} as ${type}`;
  test(`Given ${description}, when grading equivalent spellings, then they are accepted`, function () {
    // Given
    const field = { key: "answer", label: "Answer", type, answer };

    // When
    const grades = accepted.map((input) => gradeAnswer(field, input));

    // Then
    assert.deepEqual(grades, accepted.map(() => true));
  });

  test(`Given ${description}, when grading wrong or malformed inputs, then they are rejected`, function () {
    // Given
    const field = { key: "answer", label: "Answer", type, answer };

    // When
    const grades = rejected.map((input) => gradeAnswer(field, input));

    // Then
    assert.deepEqual(grades, rejected.map(() => false));
  });
}

# Teaching notes

When introducing an IEEE format, distinguish the significand from the fraction field. Show the full multiplier, the fraction as a number, and the stored fraction bits using the same example. Define the actual exponent and the stored exponent alongside them. When a source uses *mantissa*, say which of the two it means.

When a lesson first converts a binary fraction, show the weights of its 1 bits and how they add up to the stated fraction.

When introducing exponent bias, show which normal exponent codes decode to negative, zero, and positive exponents. Explain that the exponent scales the magnitude and the sign bit sets the sign of the value. Put short practice beside the explanation so the learner can switch between normalization, encoding, and decoding before combining them in a full exercise.

When introducing normalization, show two equivalent significand and exponent pairs. Explain how choosing the normalized pair lets the format omit the known leading bit, then trace the decoder on an example that skipped normalization.

For short drills, give the learner a fresh question, let them submit an answer, and offer a worked explanation after they try. Include a static exercise with an answer for print or when JavaScript is disabled.

When teaching a numerical format’s range, derive each limit from the fields before giving the constants. Name the smallest positive normal, the smallest positive value, and the most negative finite value separately.

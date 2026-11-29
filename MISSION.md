# Mission: IEEE floating-point on x86

## Why

When a C program produces a surprising float, work from the source expression down to the stored bits and machine instructions to explain what happened. Use that understanding to write C whose numerical behavior can be predicted and tested.

## Success looks like

- Decode binary32 and binary64 objects from a debugger's hex dump and explain every field and special encoding.
- Predict results, rounding, and exception flags for representative operations, then verify the predictions in C.
- Identify where the format, C implementation, compiler options, and x86 instructions each affect a measured result.
- Implement a binary32 adder with integer operations and verify it against a reference implementation.
- Use the IEEE 754-2019 clauses to find rules for binary and decimal formats, advanced operations, and reproducibility.

The fixed-point lessons compare IEEE floating-point with C implementations that use a fixed scale. They also cover reading packed BCD at a hardware or record interface.

## Constraints

- Begin with binary place value. Use short lessons that assume familiarity with C and integer bit operations.
- Require a prediction or a small program in every lesson, with a way to check the answer.
- Start with Linux x86-64 C labs. Use worked vectors or software models for features the lab target cannot demonstrate.

## Out of scope

- Non-x86 processor instruction sets are outside the course.

# Floating-point resources

## Knowledge

- [IEEE 754-2019](https://standards.ieee.org/ieee/754/6210/) defines formats, rounding, operations, and exception handling. Start with §3.4 for binary interchange encodings. The [IEEE Xplore record](https://ieeexplore.ieee.org/document/8766229) provides access to the publication, and the [publisher's preview](https://store.accuristech.com/ieee/products/preview/2033371) includes the table of contents.
- [IEEE 754-2019 working group background](https://grouper.ieee.org/groups/msc/ANSI_IEEE-Std-754-2019/) explains the motivation for changes in the 2019 edition.
- [Intel architecture manual, Volume 1](https://cdrdv2.intel.com/v1/dl/getContent/671436) gives the format diagrams and encodings in Chapter 4 and documents x87 and the Streaming SIMD Extensions (SSE) in later chapters.
- [WG14 C11 committee draft N1570](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf) covers object representations (§6.2.6.1), floating-point constants (§6.4.4.2), hexadecimal output (§7.21.6.1), and C's binding to IEC 60559 (Annex F).
- [NIST Digital Library of Mathematical Functions, §3.1](https://dlmf.nist.gov/3.1) diagrams the interchange formats and gives the formula for normal finite values and their spacing near 1.

### Implementation and verification

- [Berkeley SoftFloat](https://www.jhauser.us/arithmetic/SoftFloat-3/doc/SoftFloat.html) is a software implementation to study and compare with the capstone's results.
- [Berkeley TestFloat](https://www.jhauser.us/arithmetic/TestFloat-3/doc/TestFloat-general.html) describes operand generation and verification of results and exception flags.
- [Berkeley HardFloat](https://www.jhauser.us/arithmetic/HardFloat-1/doc/HardFloat-Verilog.html) gives a documented hardware implementation in Verilog, including its arithmetic and rounding stages.
- [GCC optimization options](https://gcc.gnu.org/onlinedocs/gcc/Optimize-Options.html) documents options that affect floating-point observables, including excess precision, contraction, and fast-math assumptions.

### Fixed-point and BCD

- [GCC fixed-point types](https://gcc.gnu.org/onlinedocs/gcc/Fixed-Point.html) documents the target-dependent GNU C types and saturating qualifier.
- [Arm CMSIS-DSP vector multiplication](https://arm-software.github.io/CMSIS-DSP/v1.17.1/group__BasicMult.html) provides a real example of saturating Q31 multiplication.
- [NXP PCF85263A data sheet](https://www.nxp.com/docs/en/data-sheet/PCF85263A.pdf#page=14) gives a BCD seconds register with an oscillator-stop bit, an example of a field that also carries status.
- [IBM Enterprise COBOL for z/OS 6.5 data categories](https://www.ibm.com/docs/en/cobol-zos/6.5.0?topic=clause-data-categories-picture-rules) identifies the packed-decimal storage type <code>COMP-3</code>.
- [Intel architecture manual, Volume 2](https://cdrdv2-public.intel.com/835757/325383-sdm-vol-2abcd.pdf) specifies the mode limits of <code>DAA</code> and the x87 packed-decimal conversion instructions.

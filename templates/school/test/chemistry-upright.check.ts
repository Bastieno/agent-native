import { uprightChemistry } from "../shared/chemistry.js";

let failed = 0;
function check(input: string, expected: string) {
  const got = uprightChemistry(input);
  const ok = got === expected;
  if (!ok) failed++;
  console.log(`  ${ok ? "ok  " : "FAIL"}  ${input}  ->  ${got}`);
}

check("CH_2O", "\\ce{CH2O}");
check("C_6H_{12}O_6", "\\ce{C6H12O6}");
check("N_2", "\\ce{N2}");
check("Ca(NO_3)_2", "\\ce{Ca(NO3)2}");
check("CaCO_3 \\to CaO + CO_2", "\\ce{CaCO3 -> CaO + CO2}");
check("2H_2 + O_2 \\to 2H_2O", "\\ce{2H2 + O2 -> 2H2O}");
check("N_2 \\rightleftharpoons 2N", "\\ce{N2 <=> 2N}");
// Maths and already-chemistry stay as they are.
check("x_2", "x_2");
check("P_1", "P_1");
check("BC", "BC");
check("x^2 + y_2", "x^2 + y_2");
check("\\frac{1}{2}", "\\frac{1}{2}");
check("\\ce{H2O}", "\\ce{H2O}");
check("a_2 + b_2", "a_2 + b_2");

if (failed) {
  console.log(`\n${failed} failed`);
  process.exit(1);
}
console.log("\nall passed");

/**
 * Chemical formulas typed as maths, set as chemistry.
 *
 * `$CH_2O$` is maths to a typesetter: the letters come out slanted, as
 * variables do. A formula is upright, which `$\ce{CH2O}$` gives. The papers
 * were written both ways, so a span that is plainly a formula or an equation
 * is rewritten as chemistry when it is shown.
 *
 * It is narrow on purpose: every letter must be an element, there must be a
 * subscript of two or more (CH_2O, 2H_2 + O_2 \to 2H_2O), and nothing else may
 * be in the span, so `$x_2$`, `$P_1$` and `$BC$` are left as maths. A span it
 * cannot read is returned untouched.
 */
const ELEMENTS = new Set(
  (
    "H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni " +
    "Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I " +
    "Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt " +
    "Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu"
  ).split(" "),
);

const ARROWS: Record<string, string> = {
  "\\to": "->",
  "\\rightarrow": "->",
  "\\longrightarrow": "->",
  "\\rightleftharpoons": "<=>",
  "\\leftrightarrow": "<=>",
};

/** `_2` or `_{12}` at `i`: the digits and where they end, or null. */
function subscript(
  s: string,
  i: number,
): { digits: string; end: number } | null {
  if (s[i] !== "_") return null;
  if (s[i + 1] === "{") {
    const close = s.indexOf("}", i + 2);
    if (close < 0) return null;
    const digits = s.slice(i + 2, close);
    return /^\d+$/.test(digits) ? { digits, end: close + 1 } : null;
  }
  const m = /^\d/.exec(s.slice(i + 1));
  return m ? { digits: m[0], end: i + 2 } : null;
}

/** One species ("2H_2O", "Ca(NO_3)_2") as mhchem, and whether it has a subscript of 2+. */
function species(raw: string): { ce: string; scripted: boolean } | null {
  const s = raw.trim();
  let i = 0;
  let out = "";
  let scripted = false;
  const lead = /^\d+/.exec(s);
  if (lead) {
    out += lead[0];
    i = lead[0].length;
  }
  let groups = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === "(" || ch === ")") {
      out += ch;
      i++;
    } else if (/[A-Z]/.test(ch)) {
      const two = s.slice(i, i + 2);
      const symbol = /^[A-Z][a-z]$/.test(two) && ELEMENTS.has(two) ? two : ch;
      if (!ELEMENTS.has(symbol)) return null;
      out += symbol;
      i += symbol.length;
      groups++;
    } else {
      return null;
    }
    const sub = subscript(s, i);
    if (sub) {
      if (Number(sub.digits) >= 2) scripted = true;
      out += sub.digits;
      i = sub.end;
    }
  }
  return groups > 0 ? { ce: out, scripted } : null;
}

/** The span's TeX, as `\ce{...}` when it is a formula or equation, else unchanged. */
export function uprightChemistry(tex: string): string {
  if (tex.includes("\\ce{")) return tex;
  const parts = tex.split(
    /\s*(\\longrightarrow|\\rightleftharpoons|\\leftrightarrow|\\rightarrow|\\to|\+)\s*/,
  );
  const pieces: string[] = [];
  let scripted = false;
  for (let k = 0; k < parts.length; k++) {
    const part = parts[k];
    if (k % 2 === 1) {
      pieces.push(part === "+" ? "+" : ARROWS[part]);
      continue;
    }
    const sp = species(part);
    if (!sp) return tex;
    if (sp.scripted) scripted = true;
    pieces.push(sp.ce);
  }
  return scripted ? `\\ce{${pieces.join(" ")}}` : tex;
}

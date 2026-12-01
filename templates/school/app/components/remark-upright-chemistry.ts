import { uprightChemistry } from "@shared/chemistry";

/**
 * Formulas written as maths (`$CH_2O$`) shown as chemistry. The maths node
 * carries its text twice: as `value` and as the child the renderer reads, so
 * both are set.
 */
type Node = {
  type: string;
  value?: string;
  children?: Node[];
  data?: { hChildren?: { type: string; value?: string }[] };
};

export const remarkUprightChemistry = () => (tree: unknown) => {
  const walk = (node: Node) => {
    if (
      (node.type === "inlineMath" || node.type === "math") &&
      typeof node.value === "string"
    ) {
      const next = uprightChemistry(node.value);
      if (next !== node.value) {
        node.value = next;
        const child = node.data?.hChildren?.[0];
        if (child && child.type === "text") child.value = next;
      }
      return;
    }
    node.children?.forEach(walk);
  };
  walk(tree as Node);
};

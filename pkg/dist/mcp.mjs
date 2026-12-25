#!/usr/bin/env node

// mcp/server.ts
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

// src/core/notation.ts
var UNICODE_MAP = {
  "\u1D40": "^{\\top}",
  "\u2032": "'",
  "\u2033": "''",
  "\u207B": "^{-}",
  "\xB9": "^{1}",
  "\u2070": "^{0}",
  "\u207A": "^{+}",
  "\u207B\xB9": "^{-1}",
  "\u2211": "\\sum",
  "\u220F": "\\prod",
  "\u2207": "\\nabla",
  "\u211D": "\\mathbb{R}",
  "\u{1D53C}": "\\mathbb{E}",
  "\u2115": "\\mathbb{N}",
  "\u2124": "\\mathbb{Z}",
  "\u2264": "\\le",
  "\u2265": "\\ge",
  "\u2AAF": "\\preceq",
  "\u2AB0": "\\succeq",
  "\u2248": "\\approx",
  "\u2260": "\\neq",
  "\u2261": "\\equiv",
  "\xB7": "\\cdot",
  "\u2297": "\\otimes",
  "\u2299": "\\odot",
  "\u2298": "\\oslash",
  "\u2016": "\\|",
  "\u27E8": "\\langle",
  "\u27E9": "\\rangle",
  "\u221A": "\\sqrt",
  "\u2202": "\\partial",
  "\u2203": "\\exists",
  "\u2200": "\\forall",
  "\u2208": "\\in",
  "\u2209": "\\notin",
  "\u2282": "\\subset",
  "\u2286": "\\subseteq",
  "\u221E": "\\infty",
  "\u03C0": "\\pi",
  "\u03B1": "\\alpha",
  "\u03B2": "\\beta",
  "\u03B3": "\\gamma",
  "\u03B4": "\\delta",
  "\u03B5": "\\epsilon",
  "\u03B6": "\\zeta",
  "\u03B7": "\\eta",
  "\u03B8": "\\theta",
  "\u03B9": "\\iota",
  "\u03BA": "\\kappa",
  "\u03BB": "\\lambda",
  "\u03BC": "\\mu",
  "\u03BD": "\\nu",
  "\u03BE": "\\xi",
  "\u03C1": "\\rho",
  "\u03C3": "\\sigma",
  "\u03C4": "\\tau",
  "\u03C5": "\\upsilon",
  "\u03C6": "\\phi",
  "\u03D5": "\\varphi",
  "\u03C7": "\\chi",
  "\u03C8": "\\psi",
  "\u03C9": "\\omega",
  "\u0393": "\\Gamma",
  "\u0394": "\\Delta",
  "\u0398": "\\Theta",
  "\u039B": "\\Lambda",
  "\u039E": "\\Xi",
  "\u03A0": "\\Pi",
  "\u03A3": "\\Sigma",
  "\u03A6": "\\Phi",
  "\u03A8": "\\Psi",
  "\u03A9": "\\Omega",
  "\u2212": "-",
  "\u2013": "-",
  "\u2014": "-",
  "\u2192": "\\to",
  "\u2190": "\\leftarrow",
  "\u21D2": "\\Rightarrow",
  "\u21D0": "\\Leftarrow",
  "\u21D4": "\\iff",
  "\u27FA": "\\iff",
  "\u225C": ":=",
  "\u2254": ":=",
  "\u2236": ":",
  "\u2112": "\\mathcal{L}",
  "\u22C5": "\\cdot",
  "\u2218": "\\circ"
};
var ACCENTS = /* @__PURE__ */ new Set([
  "hat",
  "widehat",
  "bar",
  "overline",
  "tilde",
  "widetilde",
  "check",
  "dot",
  "ddot",
  "vec",
  "mathbf",
  "boldsymbol",
  "bm",
  "mathcal",
  "mathscr",
  "mathfrak",
  "mathrm",
  "mathsf",
  "mathtt",
  "mathbb",
  "text"
]);
var GLYPH_ACCENTS = /* @__PURE__ */ new Set([
  "hat",
  "widehat",
  "bar",
  "overline",
  "tilde",
  "widetilde",
  "check",
  "dot",
  "ddot",
  "vec",
  "mathbf",
  "boldsymbol",
  "bm",
  "mathscr",
  "mathfrak"
]);
var GREEK = /* @__PURE__ */ new Set([
  "alpha",
  "beta",
  "gamma",
  "delta",
  "epsilon",
  "varepsilon",
  "zeta",
  "eta",
  "theta",
  "vartheta",
  "iota",
  "kappa",
  "lambda",
  "mu",
  "nu",
  "xi",
  "pi",
  "varpi",
  "rho",
  "varrho",
  "sigma",
  "tau",
  "upsilon",
  "phi",
  "varphi",
  "chi",
  "psi",
  "omega",
  "Gamma",
  "Delta",
  "Theta",
  "Lambda",
  "Xi",
  "Pi",
  "Sigma",
  "Phi",
  "Psi",
  "Omega"
]);
function foldUnicode(input) {
  let out = "";
  for (const ch of input) {
    const mapped = UNICODE_MAP[ch];
    if (mapped !== void 0) {
      out += mapped;
      continue;
    }
    const sup = SUPERSCRIPTS[ch];
    if (sup !== void 0) {
      out += `^{${sup}}`;
      continue;
    }
    out += ch;
  }
  return out;
}
var SUPERSCRIPTS = {
  "\u2070": "0",
  "\xB9": "1",
  "\xB2": "2",
  "\xB3": "3",
  "\u2074": "4",
  "\u2075": "5",
  "\u2076": "6",
  "\u2077": "7",
  "\u2078": "8",
  "\u2079": "9",
  "\u1D43": "a",
  "\u1D47": "b",
  "\u1D9C": "c",
  "\u1D48": "d",
  "\u1D49": "e",
  "\u1DA0": "f",
  "\u1D4D": "g",
  "\u02B0": "h",
  "\u2071": "i",
  "\u02B2": "j",
  "\u1D4F": "k",
  "\u02E1": "l",
  "\u1D50": "m",
  "\u207F": "n",
  "\u1D52": "o",
  "\u1D56": "p",
  "\u02B3": "r",
  "\u02E2": "s",
  "\u1D57": "t",
  "\u1D58": "u",
  "\u1D5B": "v",
  "\u02B7": "w",
  "\u02E3": "x",
  "\u02B8": "y",
  "\u1DBB": "z"
};
function toDisplay(name) {
  let out = name;
  const map = [
    // an accent over a command, as in \\bar\\Sigma_t, before the command itself
    [/\\bar\{?(\\[A-Za-z]+)\}?/g, "$1\u0304"],
    [/\\hat\{?(\\[A-Za-z]+)\}?/g, "$1\u0302"],
    [/\\tilde\{?(\\[A-Za-z]+)\}?/g, "$1\u0303"],
    [/\\vec\{?(\\[A-Za-z]+)\}?/g, "$1\u20D7"],
    [/\\bar\{?([A-Za-z]+)\}?/g, "$1\u0304"],
    [/\\hat\{?([A-Za-z]+)\}?/g, "$1\u0302"],
    [/\\tilde\{?([A-Za-z]+)\}?/g, "$1\u0303"],
    [/\\vec\{?([A-Za-z]+)\}?/g, "$1\u20D7"],
    [/\\mathbb\{R\}/g, "\u211D"],
    [/\\mathbb\{E\}/g, "\u{1D53C}"],
    [/\\Sigma/g, "\u03A3"],
    [/\\Lambda/g, "\u039B"],
    [/\\Delta/g, "\u0394"],
    [/\\Phi/g, "\u03A6"],
    [/\\Theta/g, "\u0398"],
    [/\\Psi/g, "\u03A8"],
    [/\\Omega/g, "\u03A9"],
    [/\\Gamma/g, "\u0393"],
    [/\\Xi/g, "\u039E"],
    [/\\Pi/g, "\u03A0"],
    [/\\mu/g, "\u03BC"],
    [/\\sigma/g, "\u03C3"],
    [/\\Sigma/g, "\u03A3"],
    [/\\theta/g, "\u03B8"],
    [/\\phi/g, "\u03C6"],
    [/\\lambda/g, "\u03BB"],
    [/\\omega/g, "\u03C9"],
    [/\\alpha/g, "\u03B1"],
    [/\\beta/g, "\u03B2"],
    [/\\gamma/g, "\u03B3"],
    [/\\delta/g, "\u03B4"],
    [/\\epsilon/g, "\u03B5"],
    [/\\rho/g, "\u03C1"],
    [/\\kappa/g, "\u03BA"],
    [/\\tau/g, "\u03C4"],
    [/\\psi/g, "\u03C8"],
    [/\\chi/g, "\u03C7"],
    [/\\eta/g, "\u03B7"],
    [/\\nu/g, "\u03BD"],
    [/\\pi/g, "\u03C0"],
    [/\\varepsilon/g, "\u03B5"],
    [/\\varphi/g, "\u03C6"],
    [/\\top/g, "\u1D40"],
    [/\\partial/g, "\u2202"],
    [/\\nabla/g, "\u2207"],
    [/\\in/g, "\u2208"]
  ];
  for (const [re, sub2] of map) out = out.replace(re, sub2);
  return out;
}
function canonicalizeSymbol(raw) {
  let s = raw.replace(/\s+/g, "");
  let previous = "";
  while (previous !== s) {
    previous = s;
    s = s.replace(/\\(hat|bar|overline|tilde|widetilde|check|dot|ddot|vec|mathbf|boldsymbol|bm|mathcal|mathrm|mathsf|mathtt)\{([^{}]*)\}/g, "\\$1$2");
  }
  s = s.replace(/_\{([^{}]*)\}/g, "_$1");
  s = s.replace(/\^\{([^{}]*)\}/g, "^$1");
  return s;
}

// src/core/lex.ts
var DROP_COMMANDS = /* @__PURE__ */ new Set([
  "displaystyle",
  "textstyle",
  "scriptstyle",
  "limits",
  "nolimits",
  "left",
  "right",
  "big",
  "Big",
  "bigg",
  "Bigg",
  "bigl",
  "bigr",
  "Bigl",
  "Bigr",
  "mathstrut",
  "medspace",
  "thinspace",
  "negthinspace",
  "thickspace",
  "nobreak",
  "allowbreak",
  "protect",
  "ensuremath",
  "newcommand",
  "renewcommand",
  "DeclareMathOperator",
  "def",
  "let"
]);
var SPACE_COMMANDS = /* @__PURE__ */ new Set([",", ";", ":", "!", " ", "quad", "qquad", "thinspace", "negthinspace", "medspace", "thickspace", "enspace", "hfill"]);
var OPERATOR_CHARS = "+-*/=<>!:";
function tokenize(src) {
  const text = foldUnicode(src);
  const tokens = [];
  let i2 = 0;
  const n = text.length;
  const push = (type, value, from, to) => {
    tokens.push({ type, value, from, to });
  };
  while (i2 < n) {
    const ch = text[i2];
    if (ch === " " || ch === "	" || ch === "\n" || ch === "\r") {
      i2++;
      continue;
    }
    if (ch === "%") {
      while (i2 < n && text[i2] !== "\n") i2++;
      continue;
    }
    if (ch === "~") {
      i2++;
      continue;
    }
    if (ch === "\\") {
      const start = i2;
      i2++;
      if (i2 >= n) {
        push("csym", "\\", start, i2);
        break;
      }
      const c = text[i2];
      if (/[A-Za-z]/.test(c)) {
        let j = i2;
        while (j < n && /[A-Za-z]/.test(text[j])) j++;
        const name = text.slice(i2, j);
        i2 = j;
        if (name === "begin" || name === "end") {
          const env = readBracedName(text, i2);
          if (env) {
            i2 = env.next;
            push(name === "begin" ? "begin" : "end", env.name, start, i2);
            continue;
          }
        }
        if (SPACE_COMMANDS.has(name)) {
          continue;
        }
        if (name === "mid") {
          push("csym", "|", start, i2);
          continue;
        }
        if (name === "middle") {
          if (text[i2] === "|") {
            i2++;
            push("csym", "|", start, i2);
          }
          continue;
        }
        if (name === "lVert" || name === "rVert" || name === "Vert") {
          push("csym", "\\|", start, i2);
          continue;
        }
        if (name === "lvert" || name === "rvert") {
          push("csym", "|", start, i2);
          continue;
        }
        if (DROP_COMMANDS.has(name)) {
          continue;
        }
        if (/^([vh]?phantom|label|tag)$/.test(name)) {
          let j2 = i2;
          while (j2 < n && text[j2] !== "{") j2++;
          for (let depth = 0; j2 < n; j2++) {
            if (text[j2] === "{") depth++;
            if (text[j2] === "}" && --depth === 0) break;
          }
          i2 = Math.min(j2 + 1, n);
          continue;
        }
        push("cmd", name, start, i2);
        continue;
      }
      const sym = text[i2];
      i2 += 1;
      if (sym === "\\") {
        if (text[i2] === "\\") i2 += 1;
        push("nl", "\\\\", start, i2);
        continue;
      }
      if (sym === "{" || sym === "}") {
        push(sym === "{" ? "lbrace" : "rbrace", sym, start, i2);
        continue;
      }
      if (sym === "," || sym === ";" || sym === ":" || sym === "!" || sym === " ") continue;
      push("csym", sym === "|" ? "\\|" : sym, start, i2);
      continue;
    }
    if (ch === "{") {
      push("lbrace", ch, i2, i2 + 1);
      i2++;
      continue;
    }
    if (ch === "}") {
      push("rbrace", ch, i2, i2 + 1);
      i2++;
      continue;
    }
    if (ch === "(") {
      push("lparen", ch, i2, i2 + 1);
      i2++;
      continue;
    }
    if (ch === ")") {
      push("rparen", ch, i2, i2 + 1);
      i2++;
      continue;
    }
    if (ch === "[") {
      push("lbrack", ch, i2, i2 + 1);
      i2++;
      continue;
    }
    if (ch === "]") {
      push("rbrack", ch, i2, i2 + 1);
      i2++;
      continue;
    }
    if (ch === "^") {
      push("sup", ch, i2, i2 + 1);
      i2++;
      continue;
    }
    if (ch === "_") {
      push("sub", ch, i2, i2 + 1);
      i2++;
      continue;
    }
    if (ch === "&") {
      push("amp", ch, i2, i2 + 1);
      i2++;
      continue;
    }
    if (ch === ",") {
      push("comma", ch, i2, i2 + 1);
      i2++;
      continue;
    }
    if (ch === ";") {
      push("semi", ch, i2, i2 + 1);
      i2++;
      continue;
    }
    if (ch === "'") {
      push("csym", "'", i2, i2 + 1);
      i2++;
      continue;
    }
    if (OPERATOR_CHARS.includes(ch)) {
      push("op", ch, i2, i2 + 1);
      i2++;
      continue;
    }
    if (ch === "|") {
      push("csym", "|", i2, i2 + 1);
      i2++;
      continue;
    }
    if (/[0-9]/.test(ch) || ch === "." && /[0-9]/.test(text[i2 + 1] ?? "")) {
      let j = i2;
      while (j < n && /[0-9]/.test(text[j])) j++;
      if (text[j] === "." && /[0-9]/.test(text[j + 1] ?? "")) {
        j++;
        while (j < n && /[0-9]/.test(text[j])) j++;
      }
      push("num", text.slice(i2, j), i2, j);
      i2 = j;
      continue;
    }
    if (/[A-Za-z]/.test(ch)) {
      let j = i2;
      while (j < n && /[A-Za-z0-9]/.test(text[j])) j++;
      push("ident", text.slice(i2, j), i2, j);
      i2 = j;
      continue;
    }
    push("op", ch, i2, i2 + 1);
    i2++;
  }
  push("eof", "", n, n);
  return tokens;
}
function readBracedName(text, i2) {
  let j = i2;
  while (j < text.length && /\s/.test(text[j])) j++;
  if (text[j] !== "{") return null;
  const end = text.indexOf("}", j);
  if (end < 0) return null;
  return { name: text.slice(j + 1, end), next: end + 1 };
}
function renderTokens(tokens) {
  let out = "";
  let prev = null;
  for (const t of tokens) {
    const piece = renderToken(t);
    if (prev && needsSpace(prev, t)) out += " ";
    out += piece;
    prev = t;
  }
  return out;
}
function needsSpace(prev, next) {
  const prevWord = prev.type === "ident" || prev.type === "cmd";
  const nextWord = next.type === "ident" || next.type === "cmd";
  if (!prevWord || !nextWord) return false;
  if (prev.type === "cmd" && next.type === "cmd") return false;
  return true;
}
function renderToken(t) {
  switch (t.type) {
    case "cmd":
      return `\\${t.value}`;
    case "csym":
      return t.value;
    case "lbrace":
      return "{";
    case "rbrace":
      return "}";
    case "sup":
      return "^";
    case "sub":
      return "_";
    case "amp":
      return "&";
    case "nl":
      return "\\\\";
    case "eof":
      return "";
    default:
      return t.value;
  }
}

// src/core/rational.ts
function gcd(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    const t = a % b;
    a = b;
    b = t;
  }
  return a || 1;
}
function rat(n, d = 1) {
  if (d === 0) throw new Error("rational with zero denominator");
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}
function ratFromDecimal(text) {
  const s = text.trim();
  if (!/^\d*\.?\d+$/.test(s)) throw new Error(`not a decimal literal: ${text}`);
  const dot = s.indexOf(".");
  if (dot < 0) return rat(Number(s), 1);
  const whole = s.slice(0, dot) || "0";
  const frac = s.slice(dot + 1);
  const den = 10 ** frac.length;
  return rat(Number(whole) * den + Number(frac), den);
}

// src/core/indices.ts
var WORDS = /^(min|lim|sim|init|is|it)$/;
function indexList(text) {
  const out = [];
  for (const part of text.split(/[,|]/)) {
    if (/^\d+$/.test(part) || /[+-]/.test(part)) out.push(part);
    else if (/^[A-Za-z]{3,}$/.test(part) && !/^[i-np-t]+$/.test(part)) return [];
    else if (WORDS.test(part)) return [];
    else out.push(...part);
  }
  return out;
}
var cache = /* @__PURE__ */ new Map();
function indexedName(name) {
  let found = cache.get(name);
  if (found === void 0) {
    found = split(name);
    cache.set(name, found);
  }
  return found;
}
function split(name) {
  const m = /^(.+?)(?:_([^^]+))?(?:\^(.+))?$/.exec(name);
  if (!m) return null;
  let base2 = m[1];
  const indices = [];
  const isIndex = (text) => /^[A-Za-z0-9+\-,|]+$/.test(text) && /[A-Za-z0-9]$/.test(text);
  if (m[2] !== void 0) {
    if (isIndex(m[2])) indices.push(...indexList(m[2]));
    if (!indices.length) base2 += `_${m[2]}`;
  }
  if (m[3] !== void 0) {
    const inner2 = m[3].replace(/^\((.*)\)$/, "$1");
    const list = isIndex(inner2) ? indexList(inner2) : [];
    if (list.length) {
      indices.push(...list);
      base2 += "^";
    } else base2 += `^${m[3]}`;
  }
  return indices.length ? { base: base2, indices } : null;
}
function indexValue(expr, valueOf) {
  if (!/^([+-]?(\d+[A-Za-z]?|[A-Za-z]))+$/.test(expr)) return null;
  let total = 0;
  for (const [, sign2, digits, letter] of expr.matchAll(/([+-]?)(\d*)([A-Za-z]?)/g)) {
    if (!digits && !letter) continue;
    const value = letter ? valueOf(letter) : 1;
    if (value === void 0) return null;
    total += (sign2 === "-" ? -1 : 1) * (digits ? Number(digits) : 1) * value;
  }
  return total;
}
function mentionsIndex(name, isBound) {
  const parts = indexedName(name);
  return parts !== null && parts.indices.some((expr) => [...expr].some((ch) => /[A-Za-z]/.test(ch) && isBound(ch)));
}
function memberName(name, valueOf) {
  const parts = indexedName(name);
  if (!parts) return name;
  return `${parts.base}_${parts.indices.map((expr) => indexValue(expr, valueOf) ?? expr).join(",")}`;
}

// src/core/ir.ts
var ParseFailure = class extends Error {
  span;
  constructor(message, span) {
    super(message);
    this.span = span;
  }
};
function childrenOf(node) {
  switch (node.k) {
    case "op":
    case "call":
    case "expect":
      return node.args;
    case "deriv":
      return [node.f, ...node.wrt];
    case "bigop":
      return [node.lo, node.hi, node.body].filter((n) => n !== null);
    case "block":
      return node.rows.flat();
    case "piecewise":
      return node.cases.flatMap(({ condition, value }) => condition ? [value, condition] : [value]);
    case "cond":
      return [node.lhs, node.rhs];
    default:
      return [];
  }
}

// src/core/parse.ts
function readGroupText(text, i2) {
  while (i2 < text.length && /\s/.test(text[i2])) i2++;
  if (text[i2] !== "{") return null;
  let depth = 1;
  for (let j = i2 + 1; j < text.length; j++) {
    if (text[j] === "{") depth++;
    if (text[j] === "}") {
      depth--;
      if (depth === 0) return { text: text.slice(i2 + 1, j), end: j + 1 };
    }
  }
  return null;
}
function stripComments(src) {
  const lines = src.split("\n");
  const out = [];
  for (const line of lines) {
    let cut = -1;
    for (let j = 0; j < line.length; j++) {
      if (line[j] !== "%") continue;
      let slashes = 0;
      for (let k = j - 1; k >= 0 && line[k] === "\\"; k--) slashes++;
      if (slashes % 2 === 0) {
        cut = j;
        break;
      }
    }
    out.push(cut >= 0 ? line.slice(0, cut) : line);
  }
  return out.join("\n");
}
var MACRO_HEAD = /\\(?:(renewcommand|newcommand|DeclareMathOperator))\*?\s*/g;
function harvestMacros(src) {
  const out = /* @__PURE__ */ new Map();
  const text = stripComments(src);
  MACRO_HEAD.lastIndex = 0;
  let m;
  while (m = MACRO_HEAD.exec(text)) {
    const kind = m[1];
    const operator = kind === "DeclareMathOperator";
    let i2 = m.index + m[0].length;
    let name;
    if (text[i2] === "{") {
      const inner2 = readGroupText(text, i2);
      if (!inner2) continue;
      const nm = /^\\([A-Za-z]+)$/.exec(inner2.text.trim());
      if (!nm) continue;
      name = nm[1];
      i2 = inner2.end;
    } else if (text[i2] === "\\") {
      const nm = /^\\([A-Za-z]+)/.exec(text.slice(i2));
      if (!nm) continue;
      name = nm[1];
      i2 += nm[0].length;
    } else {
      continue;
    }
    let arity = 0;
    const opt = /^\s*\[(\d)\]/.exec(text.slice(i2));
    if (opt) {
      arity = Number(opt[1]);
      i2 += opt[0].length;
    }
    const body = readGroupText(text, i2);
    if (!body) continue;
    if (!operator && /#\d/.test(body.text) && arity === 0) continue;
    if (PROTECTED_COMMANDS.has(name) || GREEK.has(name) || ACCENTS.has(name)) continue;
    out.set(name, { name, arity, body: body.text.trim(), operator });
  }
  return out;
}
function expandMacroUses(tokens, macros, rowText) {
  if (!macros?.size) return tokens;
  const out = tokens.slice();
  let expansions = 0;
  for (let i2 = 0; i2 < out.length && expansions <= 64; i2++) {
    const t = out[i2];
    if (t.type !== "cmd") continue;
    const macro = macros.get(t.value);
    if (!macro) continue;
    const args = [];
    let j = i2 + 1;
    let end = t.to;
    for (let k = 0; k < macro.arity; k++) {
      const tok = out[j];
      if (!tok) break;
      if (tok.type === "lbrace") {
        let depth = 0;
        let z2 = j;
        for (; z2 < out.length; z2++) {
          if (out[z2].type === "lbrace") depth++;
          if (out[z2].type === "rbrace") {
            depth--;
            if (depth === 0) break;
          }
        }
        const close = out[z2];
        if (!close) break;
        args.push(rowText.slice(tok.from, close.to).slice(1, -1));
        end = close.to;
        j = z2 + 1;
        continue;
      }
      const operand2 = tok.type === "ident" || tok.type === "num" || tok.type === "cmd" || tok.type === "lparen";
      if (!operand2) break;
      args.push(rowText.slice(tok.from, tok.to));
      end = tok.to;
      j++;
    }
    if (args.length < macro.arity) {
      continue;
    }
    const body = macro.operator ? `\\operatorname{${macro.body}}` : macro.body.replace(/#(\d)/g, (_, n) => args[Number(n) - 1] ?? "");
    const spliced = tokenize(body).filter((tok) => tok.type !== "eof").map((tok) => ({ ...tok, from: t.from, to: end }));
    out.splice(i2, j - i2, ...spliced);
    expansions++;
    i2 -= 1;
  }
  return out;
}
function blankMacroDefinitions(text) {
  const clean = stripComments(text);
  if (!/\\(?:renewcommand|newcommand|DeclareMathOperator)/.test(clean)) return text;
  const chars = [...text];
  MACRO_HEAD.lastIndex = 0;
  let m;
  while (m = MACRO_HEAD.exec(clean)) {
    const start = m.index;
    let j = m.index + m[0].length;
    if (clean[j] === "{") {
      const inner2 = readGroupText(clean, j);
      if (!inner2) continue;
      j = inner2.end;
    } else if (clean[j] === "\\") {
      const nm = /^\\([A-Za-z]+)/.exec(clean.slice(j));
      if (!nm) continue;
      j += nm[0].length;
    } else {
      continue;
    }
    const opt = /^\s*\[(\d)\]/.exec(clean.slice(j));
    if (opt) j += opt[0].length;
    const body = readGroupText(clean, j);
    if (!body) continue;
    for (let k = start; k < body.end && k < chars.length; k++) chars[k] = " ";
  }
  return chars.join("");
}
var DEFAULT_FUNCTIONS = /* @__PURE__ */ new Set([
  "exp",
  "log",
  "ln",
  "sin",
  "cos",
  "tan",
  "tanh",
  "det",
  "tr",
  "trace",
  "sigmoid",
  "sigma",
  "relu",
  "softmax",
  "conj",
  "logdet",
  "norm",
  "abs",
  "sech",
  "sqrt",
  "var",
  "cov",
  "conj"
]);
var PROTECTED_COMMANDS = /* @__PURE__ */ new Set([
  "frac",
  "dfrac",
  "tfrac",
  "sqrt",
  "nabla",
  "partial",
  "sum",
  "prod",
  "langle",
  "rangle",
  "mathrm",
  "operatorname",
  "mathsf",
  "mathtt",
  "mathbb",
  "det",
  "exp",
  "log",
  "ln",
  "sin",
  "cos",
  "tan",
  "tanh",
  "sigmoid",
  "sigma",
  "relu",
  "softmax",
  "conj",
  "text",
  "begin",
  "end",
  "left",
  "right",
  "overbrace",
  "underbrace"
]);
var SYMBOL_COMMANDS = /* @__PURE__ */ new Set([
  "imath",
  "jmath",
  "ell",
  "hbar",
  "Re",
  "Im",
  "Pr",
  "varnothing",
  "aleph",
  "wp"
]);
var RELATION_COMMANDS = {
  le: "le",
  leq: "le",
  ge: "ge",
  geq: "ge",
  preceq: "le",
  succeq: "ge",
  approx: "approx",
  sim: "sim",
  simeq: "approx",
  equiv: "=",
  neq: "other",
  ne: "other",
  propto: "propto",
  coloneqq: ":=",
  Rightarrow: "=>",
  implies: "=>",
  iff: "<=>",
  Leftrightarrow: "<=>",
  to: "other",
  mapsto: "other",
  in: "other",
  notin: "other",
  subset: "other",
  subseteq: "other",
  supset: "other",
  supseteq: "other",
  models: "other",
  indep: "other",
  independent: "other"
};
var COEFFICIENTS = /* @__PURE__ */ new Set([
  "alpha",
  "beta",
  "gamma",
  "delta",
  "epsilon",
  "varepsilon",
  "eta",
  "theta",
  "kappa",
  "lambda",
  "nu",
  "rho",
  "tau",
  "omega"
]);
var ARGUMENT_ENDS = /* @__PURE__ */ new Set([
  "operatorname",
  "mathrm",
  "mathbb",
  "frac",
  "dfrac",
  "tfrac",
  "sum",
  "prod",
  "int",
  "nabla",
  "partial"
]);
var NON_OPERAND_COMMANDS = /* @__PURE__ */ new Set([
  ...Object.keys(RELATION_COMMANDS),
  "text",
  "nonumber",
  "notag",
  "label",
  "tag",
  "hline",
  "cline",
  "rangle"
]);
var EOF_TOKEN = { type: "eof", value: "", from: 0, to: 0 };
var DIVERGENCES = /* @__PURE__ */ new Set(["d", "kl", "d_kl", "dkl", "div", "chi"]);
function plainName(name) {
  return name.replace(/^(\\[A-Za-z]+)+/, "").toLowerCase();
}
var Parser = class _Parser {
  /** how far the parser has read: the tokens after it are the ones it did not use */
  pos = 0;
  /** is the next factor the first of its product? */
  firstFactor = false;
  /** is the parser inside the arguments of a divergence? */
  inDivergence = false;
  /** how many factors the last product had, so a quotient knows what it divides by */
  factors = 1;
  /** stop a product at a bar, so a call can read a condition */
  stopAtBar = false;
  /** The tokens of a \partial numerator after the operator, so a caller can tell a bare operator from one with an operand. */
  static tokensAfterPartial(numTokens) {
    let start = 0;
    if (numTokens[0]?.value === "partial") {
      start = 1;
      if (numTokens[start]?.type === "sup") start += 2;
    }
    return numTokens.slice(start).filter((t) => t.type !== "eof");
  }
  tokens;
  opts;
  constructor(tokens, _src, opts = {}) {
    this.tokens = tokens;
    this.opts = opts;
  }
  get cur() {
    return this.tokens[this.pos] ?? EOF_TOKEN;
  }
  /** The type of the current token, without narrowing the token itself. */
  kind() {
    return (this.tokens[this.pos] ?? EOF_TOKEN).type;
  }
  expect(type, what) {
    if (this.kind() !== type) {
      throw new ParseFailure(`expected ${what}`, { from: this.cur.from, to: this.cur.to });
    }
    const t = this.cur;
    this.pos++;
    return t;
  }
  // ---------------------------------------------------------------- symbols
  /**
   * Does this name look like a function?
   *
   * The known functions always do. A name that starts with a lowercase letter
   * usually does, because a capital name is a matrix in this notation.
   */
  looksLikeCall(name) {
    if (this.isFnName(name)) return true;
    if (this.opts.knownFns?.has(name)) return true;
    if (/^[nmkijNMK]$/.test(name) && this.groupIsCounting()) return false;
    if (this.firstFactor) return true;
    const first = name[0];
    return first !== void 0 && /[a-z]/.test(first);
  }
  /** Is the group ahead arithmetic on sizes and indices, such as (n+1)? */
  groupIsCounting() {
    let text = "";
    for (let i2 = this.pos + 1; i2 < this.tokens.length && this.tokens[i2].type !== "rparen"; i2++) {
      const t = this.tokens[i2];
      if (t.type === "cmd") return false;
      text += t.value;
    }
    return /^[nmkijNMK0-9+-]+$/.test(text) && /[0-9+-]/.test(text);
  }
  isFnName(name) {
    if (this.opts.knownFns?.has(name)) return true;
    return DEFAULT_FUNCTIONS.has(name);
  }
  makeSym(accents, base2, sub2, labelSup, span) {
    const prefix = accents.map((a) => `\\${a}`).join("");
    let name = prefix + base2;
    if (sub2) name += `_${sub2}`;
    if (labelSup) name += `^${labelSup}`;
    return { k: "sym", name, display: toDisplay(name), span };
  }
  /** Reads the body of a braced group as raw text, for subscripts and labels. */
  rawGroupText() {
    const open = this.expect("lbrace", "{");
    const start = this.pos;
    let depth = 1;
    let end = open.to;
    while (this.pos < this.tokens.length) {
      const t = this.cur;
      if (t.type === "lbrace") depth++;
      if (t.type === "rbrace") {
        depth--;
        if (depth === 0) {
          end = t.to;
          this.pos++;
          break;
        }
      }
      this.pos++;
    }
    const text = renderTokens(this.tokens.slice(start, this.pos - 1)).trim();
    return { text, span: { from: open.from, to: end } };
  }
  /**
   * Reads the two halves of a fraction.
   *
   * \frac{1}{2} is the usual form, but \frac12 is also common, where the two
   * digits share one token.
   */
  readFractionParts() {
    if (this.kind() === "lbrace") {
      const num2 = this.rawGroupText();
      const den2 = this.readGroupOrToken();
      return { num: num2, den: den2 };
    }
    const first = this.cur;
    if (first.type === "num" && first.value.length >= 2) {
      this.pos++;
      const numText = first.value.slice(0, 1);
      const denText = first.value.slice(1);
      return {
        num: { text: numText, span: { from: first.from, to: first.from + 1 } },
        den: { text: denText, span: { from: first.from + 1, to: first.to } }
      };
    }
    const num = this.readGroupOrToken();
    const den = this.readGroupOrToken();
    return { num, den };
  }
  /** Reads a group, or a single token when the group is omitted (\frac12). */
  readGroupOrToken() {
    if (this.kind() === "lbrace") return this.rawGroupText();
    const t = this.cur;
    this.pos++;
    return { text: t.type === "cmd" ? `\\${t.value}` : t.value, span: { from: t.from, to: t.to } };
  }
  /**
   * Reads the variable of a proportionality, the subscript of \\propto.
   *
   * It returns the name of the variable and how many tokens it took, so the
   * caller can drop them from the right hand side.
   */
  readProportionalityVariable() {
    const start = this.pos;
    this.pos++;
    const sub2 = this.readSubscript();
    return { name: sub2.text, tokens: this.pos - start };
  }
  /** Reads a subscript, which may be a group or a single token. */
  readSubscript() {
    if (this.kind() === "lbrace") return this.rawGroupText();
    const t = this.cur;
    this.pos++;
    return { text: t.value, span: { from: t.from, to: t.to } };
  }
  /** Reads a superscript, which may be a group or a single token. */
  readSuperscript() {
    if (this.kind() === "lbrace") {
      const start = this.pos;
      const { text: text2, span } = this.rawGroupText();
      const tokens = this.tokens.slice(start + 1, this.pos - 1);
      return { text: text2, tokens, span };
    }
    const t = this.cur;
    this.pos++;
    const text = t.type === "cmd" ? `\\${t.value}` : t.value;
    return { text, tokens: [t], span: { from: t.from, to: t.to } };
  }
  // --------------------------------------------------------------- scripts
  /**
   * Applies the sub and superscripts of a symbol.
   *
   * A superscript can mean transpose, inverse, a power, or nothing at all
   * (a label such as the plus in P^+). Only the first three change the
   * meaning of the expression.
   */
  applyScripts(base2, accents, baseLatex) {
    let sub2 = null;
    let labelSup = null;
    let spanEnd = base2.span.to;
    const scripts = [];
    let note;
    for (; ; ) {
      if (this.kind() === "sub" && sub2 === null) {
        this.pos++;
        const s = this.readSubscript();
        sub2 = s.text;
        spanEnd = s.span.to;
        continue;
      }
      if (this.kind() === "sup") {
        this.pos++;
        const sup = this.readSuperscript();
        const classified = classifySuperscript(sup.text);
        spanEnd = sup.span.to;
        if (classified.kind === "label") {
          const read = labelSup === null ? this.readExponent(sup, this.scriptedName(accents, baseLatex, sub2)) : null;
          if (read?.exponent) scripts.push({ kind: "power", exponent: read.exponent, note: read.note, to: sup.span.to });
          else {
            labelSup = sup.text;
            note = read?.note;
          }
          continue;
        }
        scripts.push({
          kind: classified.kind,
          text: classified.kind === "power" ? classified.powerText : void 0,
          to: sup.span.to
        });
        continue;
      }
      break;
    }
    let node = base2;
    if (node.k === "sym") {
      node = this.makeSym(accents, baseLatex, sub2, labelSup, {
        from: node.span.from,
        to: spanEnd
      });
      if (note) node.note = note;
    }
    for (const script of scripts) {
      const span = { from: node.span.from, to: script.to };
      if (script.kind === "dagger") {
        node = { k: "op", op: "dagger", args: [node], span };
      } else if (script.kind === "transpose") {
        node = { k: "op", op: "T", args: [node], span };
      } else if (script.kind === "inverse") {
        node = { k: "op", op: "inv", args: [node], span };
      } else if (script.kind === "inverseT") {
        node = { k: "op", op: "invT", args: [node], span };
      } else if (script.kind === "sqrtm") {
        node = { k: "op", op: "sqrtm", args: [node], span };
      } else if (script.kind === "invSqrtm") {
        node = { k: "op", op: "inv", args: [{ k: "op", op: "sqrtm", args: [node], span }], span };
      } else if (script.exponent) {
        node = { k: "op", op: "pow", args: [node, script.exponent], span };
        if (script.note) node.note = script.note;
      } else {
        node = makePower(node, powerValue(script.text ?? "2"), { from: node.span.from, to: script.to }, span);
      }
    }
    return node;
  }
  scriptedName(accents, base2, sub2) {
    const node = this.makeSym(accents, base2, sub2, null, { from: 0, to: 0 });
    return node.k === "sym" ? node.name : "";
  }
  /**
   * A superscript that may be an exponent: `x^n`, `a^{k+1}`, `(1+x)^i`.
   *
   * A star, a word, a parenthesised index and a capital word are labels, and
   * the answer is null. Anything on a base that is a value of the row is an
   * exponent. What is left, the `x^n` of a row that never writes x by itself,
   * is a label or the n-th x, and says so.
   */
  readExponent(sup, base2) {
    const text = sup.text.replace(/\s+/g, "");
    if (/^\(.*\)$|[+\-*]$|[,|'=<>]|[A-Za-z]{3,}(?<!\\[A-Za-z]+)/.test(text)) return null;
    if (/\\(star|ast|prime|circ|infty|perp|pi|mathrm|text|mathsf|mathbf|mathit|mathcal|rm|operatorname)\b/.test(text)) return null;
    let exponent;
    try {
      const inner2 = new _Parser(sup.tokens, "", this.opts);
      exponent = inner2.parseExpression();
      if (inner2.pos < sup.tokens.length && inner2.kind() !== "eof") return null;
    } catch {
      return null;
    }
    if (hasRaw(exponent)) return null;
    if (base2 === null) return { exponent };
    if (this.isDeclared(`${base2}^${sup.text}`)) return null;
    const names = [base2, indexedName(base2)?.base ?? base2];
    if (names.some((name) => this.isDeclared(name))) return { exponent };
    const shown = `${toDisplay(base2)}^${toDisplay(text)}`;
    const counting2 = /[0-9+\-*/]/.test(text) || /^[nmkijNMK]$/.test(text);
    if (names.some((name) => this.opts.bare?.has(name)) && counting2) return { exponent, note: `${shown} is read as a power` };
    if (!counting2) return null;
    return { note: `${shown} is read as a name, not as a power; declare ${toDisplay(base2)} to read it as a power` };
  }
  // ------------------------------------------------------------ expressions
  /** Parses a full expression at the lowest precedence level. */
  parseExpression() {
    return this.parseAdditive();
  }
  parseAdditive() {
    let left = this.parseRatio();
    for (; ; ) {
      const t = this.cur;
      if (t.type === "op" && (t.value === "+" || t.value === "-")) {
        this.pos++;
        const right = this.parseRatio();
        left = {
          k: "op",
          op: t.value === "+" ? "add" : "sub",
          args: [left, right],
          span: { from: left.span.from, to: right.span.to }
        };
        continue;
      }
      if (t.type === "csym" && (t.value === "+" || t.value === "-")) {
        this.pos++;
        const right = this.parseRatio();
        left = {
          k: "op",
          op: t.value === "+" ? "add" : "sub",
          args: [left, right],
          span: { from: left.span.from, to: right.span.to }
        };
        continue;
      }
      return left;
    }
  }
  parseRatio() {
    let left = this.parseProduct();
    while (this.kind() === "op" && this.cur.value === "/") {
      this.pos++;
      const right = this.parseProduct();
      const span = { from: left.span.from, to: right.span.to };
      const several = this.factors > 1;
      if (several && left.k === "num") {
        left = { k: "raw", text: "a number, a slash and a product: write \\frac{1}{2} x or 1/(2x), so there is one way to read it", span };
        continue;
      }
      left = { k: "op", op: "div", args: [left, right], span };
      if (several) left.note = "a/bc is read as a/(bc), everything after the slash is the denominator";
    }
    return left;
  }
  parseProduct() {
    this.firstFactor = true;
    let left = this.parseUnary();
    this.firstFactor = false;
    let factors = 1;
    for (; ; ) {
      const t = this.cur;
      let op = null;
      let note;
      if (t.type === "op" && t.value === "*") op = "mul";
      else if (t.type === "cmd" && t.value === "cdot") op = "dot";
      else if (t.type === "cmd" && t.value === "times") op = "cross";
      else if (t.type === "cmd" && t.value === "otimes") op = "kron";
      else if (t.type === "cmd" && t.value === "odot") op = "had";
      else if (t.type === "cmd" && t.value === "circ") {
        op = "had";
        note = "\\circ is read as the element wise product";
      } else if (t.type === "cmd" && (t.value === "oslash" || t.value === "ast")) {
        this.pos++;
        this.parseUnary();
        left = { k: "raw", text: `\\${t.value} is not read`, span: { from: left.span.from, to: t.to } };
        continue;
      }
      if (op) {
        this.pos++;
        let right = this.parseUnary();
        while (op === "dot" && this.startsOperand() && !this.startsProductOperator()) {
          const next = this.parseUnary();
          right = { k: "op", op: "mul", args: [right, next], span: { from: right.span.from, to: next.span.to } };
        }
        left = { k: "op", op, args: [left, right], span: { from: left.span.from, to: right.span.to } };
        if (note) left.note = note;
        factors++;
        continue;
      }
      if (this.startsOperand()) {
        const right = this.parseUnary();
        left = { k: "op", op: "mul", args: [left, right], span: { from: left.span.from, to: right.span.to } };
        factors++;
        continue;
      }
      this.factors = factors;
      return left;
    }
  }
  /** Is the current token an operator between two factors, like \\cdot? */
  startsProductOperator() {
    return this.cur.type === "cmd" && ["cdot", "times", "otimes", "odot", "circ", "oslash", "ast"].includes(this.cur.value);
  }
  /** Can the current token start an operand? */
  startsOperand() {
    const t = this.cur;
    switch (t.type) {
      case "num":
      case "ident":
      case "lbrace":
      case "lparen":
      case "lbrack":
      case "begin":
        return true;
      case "cmd":
        return !NON_OPERAND_COMMANDS.has(t.value) && !["left", "right"].includes(t.value) && t.value !== "nonumber";
      // A bar can start a norm or an absolute value. The parser finds the
      // matching bar before it parses what is inside, so the closing bar is
      // never mistaken for the start of another factor. In a call, the bar
      // is a condition and has to be left for parseArgs.
      case "op":
        return t.value === "." && this.tokens[this.pos + 1]?.value === "." && this.tokens[this.pos + 2]?.value === ".";
      case "csym":
        if (this.stopAtBar && (t.value === "|" || t.value === "\\|")) {
          return this.barAhead(t.value);
        }
        return t.value !== "'";
      default:
        return false;
    }
  }
  /** Is there a matching bar ahead, so this bar opens a norm or an absolute value? */
  barAhead(kind) {
    let depth = 0;
    for (let i2 = this.pos + 1; i2 < this.tokens.length; i2++) {
      const t = this.tokens[i2];
      if (t.type === "lparen" || t.type === "lbrack" || t.type === "lbrace") depth++;
      else if (t.type === "rparen" || t.type === "rbrack" || t.type === "rbrace") {
        if (depth > 0) depth--;
      } else if (depth === 0 && t.type === "csym" && t.value === kind) {
        return true;
      }
    }
    return false;
  }
  parseUnary() {
    const t = this.cur;
    if (t.type === "op" && t.value === "-") {
      this.pos++;
      const arg = this.parseUnary();
      return { k: "op", op: "neg", args: [arg], span: { from: t.from, to: this.closingParen(t.to, [arg]) } };
    }
    if (t.type === "op" && t.value === "+") {
      this.pos++;
      return this.parseUnary();
    }
    return this.parsePostfix();
  }
  parsePostfix() {
    let node = this.parsePrimary();
    for (; ; ) {
      const t = this.cur;
      if (t.type === "sup") {
        this.pos++;
        const sup = this.readSuperscript();
        const classified = classifySuperscript(sup.text);
        if (classified.kind === "dagger") {
          node = { k: "op", op: "dagger", args: [node], span: { from: node.span.from, to: sup.span.to } };
        } else if (classified.kind === "transpose") {
          node = { k: "op", op: "T", args: [node], span: { from: node.span.from, to: sup.span.to } };
        } else if (classified.kind === "inverse") {
          node = { k: "op", op: "inv", args: [node], span: { from: node.span.from, to: sup.span.to } };
        } else if (classified.kind === "inverseT") {
          node = { k: "op", op: "invT", args: [node], span: { from: node.span.from, to: sup.span.to } };
        } else if (classified.kind === "sqrtm") {
          node = { k: "op", op: "sqrtm", args: [node], span: { from: node.span.from, to: sup.span.to } };
        } else if (classified.kind === "invSqrtm") {
          const root = { k: "op", op: "sqrtm", args: [node], span: sup.span };
          node = { k: "op", op: "inv", args: [root], span: { from: node.span.from, to: sup.span.to } };
        } else if (classified.kind === "power") {
          node = makePower(node, powerValue(classified.powerText), sup.span, { from: node.span.from, to: sup.span.to });
        } else if (this.readExponent(sup, null)?.exponent) {
          const exponent = this.readExponent(sup, null).exponent;
          node = { k: "op", op: "pow", args: [node, exponent], span: { from: node.span.from, to: sup.span.to } };
        } else {
          node = {
            k: "raw",
            text: `superscript {${sup.text}} on a non symbol`,
            span: { from: node.span.from, to: sup.span.to }
          };
        }
        continue;
      }
      if (t.type === "sub") {
        this.pos++;
        const sub2 = this.readSubscript();
        node = {
          k: "raw",
          text: `subscript {${sub2.text}} on a non symbol`,
          span: { from: node.span.from, to: sub2.span.to }
        };
        continue;
      }
      if (t.type === "csym" && t.value === "'") {
        this.pos++;
        if (node.k === "sym") {
          node = this.makeSym([], node.name + "'", null, null, { from: node.span.from, to: t.to });
        } else {
          node = { k: "op", op: "T", args: [node], span: { from: node.span.from, to: t.to } };
        }
        continue;
      }
      if (t.type === "op" && t.value === "!") {
        this.pos++;
        const span = { from: node.span.from, to: t.to };
        if (node.k === "num" && node.value.d === 1 && node.value.n >= 0 && node.value.n <= 18) {
          let value = 1;
          for (let i2 = 2; i2 <= node.value.n; i2++) value *= i2;
          node = { k: "num", value: rat(value), span };
        } else {
          node = { k: "call", fn: "factorial", args: [node], span };
        }
        continue;
      }
      return node;
    }
  }
  parsePrimary() {
    const t = this.cur;
    switch (t.type) {
      case "num": {
        this.pos++;
        return { k: "num", value: ratFromDecimal(t.value), span: { from: t.from, to: t.to } };
      }
      case "ident": {
        this.pos++;
        if (t.value.length > 1 && !this.isFnName(t.value)) {
          const parts = [];
          for (let i2 = 0; i2 < t.value.length; i2++) {
            const ch = t.value[i2];
            const sym2 = this.makeSym([], ch, null, null, { from: t.from + i2, to: t.from + i2 + 1 });
            parts.push(i2 === t.value.length - 1 ? this.applyScripts(sym2, [], ch) : sym2);
          }
          return parts.reduce((a, b) => ({
            k: "op",
            op: "mul",
            args: [a, b],
            span: { from: a.span.from, to: b.span.to }
          }));
        }
        if (t.value === "e" && this.kind() === "sup") {
          this.pos++;
          const sup = this.readSuperscript();
          const inner2 = new _Parser(sup.tokens, "", this.opts).parseExpression();
          return { k: "call", fn: "exp", args: [inner2], span: { from: t.from, to: sup.span.to } };
        }
        if (t.value.length > 1 && t.value !== "sigma" && DEFAULT_FUNCTIONS.has(t.value) && !this.isDeclared(t.value)) {
          return this.parseFunction(t.value, t.from);
        }
        const sym = this.makeSym([], t.value, null, null, { from: t.from, to: t.to });
        const scripted = this.applyScripts(sym, [], t.value);
        const power2 = scripted.k === "op" && scripted.op === "pow" && scripted.args[0]?.k === "sym" ? scripted : null;
        const scriptedName = scripted.k === "sym" ? scripted.name : power2?.args[0]?.k === "sym" ? power2.args[0].name : "";
        const fIsFn = this.opts.knownFns?.has(scriptedName);
        if (this.kind() === "lparen" && (scripted.k === "sym" || power2) && (!this.opts.knownValues?.has(scriptedName) || fIsFn) && this.looksLikeCall(t.value)) {
          const wasDivergence = this.inDivergence;
          this.inDivergence = DIVERGENCES.has(plainName(t.value));
          const { args, unknown } = this.parseArgs();
          this.inDivergence = wasDivergence;
          const call = this.makeCall(t.value, t.from, args, unknown);
          const exponent = power2?.args[1];
          if (!exponent) return call;
          return { k: "op", op: "pow", args: [call, exponent], span: { from: call.span.from, to: call.span.to } };
        }
        return scripted;
      }
      case "lparen":
        return this.parseParenthesized();
      case "lbrace": {
        return this.parseGroupAsExpression();
      }
      case "op":
        if (t.value === "*") {
          if (!this.startsOperand()) {
            this.pos++;
            return { k: "raw", text: "a star", span: { from: t.from, to: t.to } };
          }
          this.pos++;
          const right = this.parseUnary();
          return {
            k: "op",
            op: "mul",
            args: [
              { k: "num", value: { n: 1, d: 1 }, span: { from: t.from, to: t.to } },
              right
            ],
            span: { from: t.from, to: right.span.to }
          };
        }
        if (t.value === "." && this.tokens[this.pos + 1]?.type === "op" && this.tokens[this.pos + 1]?.value === "." && this.tokens[this.pos + 2]?.type === "op" && this.tokens[this.pos + 2]?.value === ".") {
          const last = this.tokens[this.pos + 2];
          this.pos += 3;
          return { k: "raw", text: "an ellipsis", span: { from: t.from, to: last.to } };
        }
        if (t.value === ".") {
          this.pos++;
          return { k: "raw", text: "an evaluation bar", span: { from: t.from, to: t.to } };
        }
        break;
      case "lbrack":
        return this.parseBareBracket();
      case "cmd":
        return this.parseCommand();
      case "csym":
        if (t.value === "\\|") return this.parseNorm();
        if (t.value === "|") return this.parseBars();
        if (t.value === "\\") {
          this.pos++;
          return { k: "raw", text: "line break", span: { from: t.from, to: t.to } };
        }
        this.pos++;
        return { k: "raw", text: `\\${t.value}`, span: { from: t.from, to: t.to } };
      case "begin":
        return this.parseMatrixEnv();
      default:
        break;
    }
    throw new ParseFailure(`unexpected ${describeToken(t)}`, { from: t.from, to: t.to });
  }
  /** A parenthesised expression, a tuple, or a condition. */
  parseParenthesized() {
    const open = this.expect("lparen", "(");
    return this.parseDelimited(open, "rparen", ")");
  }
  /** A bracketed expression, a tuple, or an expectation argument. */
  parseBracketed() {
    const open = this.expect("lbrack", "[");
    return this.parseDelimited(open, "rbrack", "]");
  }
  /** One expression inside a group, stopped before a conditional bar. */
  parseGroupExpression() {
    const was = this.stopAtBar;
    this.stopAtBar = true;
    try {
      return this.parseExpression();
    } finally {
      this.stopAtBar = was;
    }
  }
  /**
   * Reads a delimited group.
   *
   * A group can hold a list, `(a, b)`, or a condition, `(x \mid y)`. Neither
   * is an expression of its own, so both become one named unknown instead of
   * a parse error.
   */
  parseDelimited(open, closeType, closeText) {
    const condition = this.groupRelation();
    if (condition) {
      const close2 = this.tokens[condition.close];
      this.pos = condition.close + 1;
      return { k: "raw", text: "a relation inside a group", span: { from: open.from, to: close2.to } };
    }
    const parts = [];
    if (this.kind() !== closeType) {
      parts.push(this.parseGroupExpression());
      while (this.kind() === "comma" || this.kind() === "semi") {
        this.pos++;
        parts.push(this.parseGroupExpression());
      }
      if (this.kind() === "csym" && (this.cur.value === "|" || this.cur.value === "\\|")) {
        this.pos++;
        this.skipToClose(closeType);
        if (this.kind() === closeType) {
          const close2 = this.cur;
          this.pos++;
          return { k: "raw", text: "a relation inside a group", span: { from: open.from, to: close2.to } };
        }
        return { k: "raw", text: "an unclosed group", span: { from: open.from, to: open.to } };
      }
    }
    if (this.kind() === "eof" || this.kind() === "end") {
      const last = this.tokens[Math.max(0, this.pos - 1)] ?? open;
      return { k: "raw", text: "an unclosed group", span: { from: open.from, to: last.to } };
    }
    const close = this.expect(closeType, closeText);
    if (parts.length > 1) {
      return { k: "raw", text: "a list", span: { from: open.from, to: close.to } };
    }
    if (!parts.length) {
      return { k: "raw", text: "an empty group", span: { from: open.from, to: close.to } };
    }
    return { ...parts[0], span: { from: open.from, to: close.to } };
  }
  /**
   * Finds a relation inside the group that starts at the previous token.
   *
   * A condition such as `(M > \sqrt{n})` or a set such as `\{x : x = 1\}`
   * is not an expression SAMOSA can evaluate, but it is not a parse error
   * either. The whole group becomes one named unknown.
   */
  groupRelation() {
    const open = this.tokens[this.pos - 1];
    if (!open) return null;
    const stack = [
      open.type === "lparen" ? "rparen" : open.type === "lbrack" ? "rbrack" : "rbrace"
    ];
    for (let i2 = this.pos; i2 < this.tokens.length; i2++) {
      const t = this.tokens[i2];
      if (t.type === "lparen") stack.push("rparen");
      else if (t.type === "lbrack") stack.push("rbrack");
      else if (t.type === "lbrace") stack.push("rbrace");
      else if (t.type === "rparen" || t.type === "rbrack" || t.type === "rbrace") {
        if (stack[stack.length - 1] !== t.type) return null;
        stack.pop();
        if (!stack.length) {
          return findRelations(this.tokens.slice(this.pos, i2)).length ? { close: i2 } : null;
        }
      }
    }
    return null;
  }
  parseGroupAsExpression() {
    const open = this.expect("lbrace", "{");
    return this.parseDelimited(open, "rbrace", "}");
  }
  parseBareBracket() {
    return this.parseBracketed();
  }
  /**
   * The end of a call.
   *
   * The closing bracket is part of the call, so the span of the call has to
   * cover it: an edit over the call replaces the whole of it.
   */
  closingParen(fallback, args) {
    const last = this.tokens[this.pos - 1];
    if (last && (last.type === "rparen" || last.type === "rbrack")) return last.to;
    return args.at(-1)?.span.to ?? fallback;
  }
  parseArgs(close = "rparen") {
    this.pos++;
    const closeText = close === "rparen" ? ")" : "]";
    const args = [];
    let unknown = null;
    if (this.kind() !== close) {
      for (; ; ) {
        args.push(this.parseArgExpression());
        if (this.atRelation()) {
          this.skipToClose(close);
          this.expect(close, closeText);
          unknown ??= "a relation inside a group";
          return { args, unknown };
        }
        if (this.kind() === "comma" || this.kind() === "semi") {
          this.pos++;
          continue;
        }
        if (this.kind() === "csym" && this.cur.value === "\\|" && this.inDivergence) {
          this.pos++;
          args.push(this.parseArgExpression());
          if (this.kind() === "comma" || this.kind() === "semi") {
            this.pos++;
            continue;
          }
          break;
        }
        if (this.kind() === "csym" && this.cur.value === "|") {
          this.pos++;
          unknown = "a conditional distribution";
          args.push(this.parseArgExpression());
          if (this.atRelation()) {
            this.skipToClose(close);
            this.expect(close, closeText);
            return { args, unknown };
          }
          if (this.kind() === "comma" || this.kind() === "semi") {
            this.pos++;
            continue;
          }
          break;
        }
        break;
      }
    }
    this.expect(close, closeText);
    return { args, unknown };
  }
  /**
   * One argument of a call.
   *
   * The bar is the separator of a conditional, so the product rule must not
   * swallow it as the start of another absolute value.
   */
  parseArgExpression() {
    const was = this.stopAtBar;
    this.stopAtBar = true;
    try {
      return this.parseExpression();
    } finally {
      this.stopAtBar = was;
    }
  }
  /** Is the next token a relation that the expression parser stopped at? */
  atRelation() {
    const t = this.cur;
    if (t.type === "op" && (t.value === "=" || t.value === "<" || t.value === ">" || t.value === ":")) return true;
    return t.type === "cmd" && RELATION_COMMANDS[t.value] !== void 0;
  }
  /** Moves to the closing delimiter of the group being read. */
  skipToClose(close) {
    let depth = 0;
    for (; this.pos < this.tokens.length; this.pos++) {
      const t = this.tokens[this.pos];
      if (t.type === "lparen" || t.type === "lbrack" || t.type === "lbrace") depth++;
      else if (t.type === "rparen" || t.type === "rbrack" || t.type === "rbrace") {
        if (depth === 0 && t.type === close) return;
        if (depth > 0) depth--;
      }
    }
  }
  /**
   * A call, unless its arguments hold a conditional bar. The engine has no
   * model of a conditional distribution, so the row is read and left
   * unchecked with that reason rather than guessed at.
   */
  makeCall(fn, from, args, unknown) {
    const span = { from, to: this.closingParen(from, args) };
    if (unknown) return { k: "raw", text: unknown, span };
    return { k: "call", fn, args, span };
  }
  /** Is this name a value of the derivation: declared, or defined by a row above? */
  isDeclared(name) {
    return this.opts.knownValues?.has(name) ?? false;
  }
  /** Does the parenthesis that starts here hold a list or a condition, the way only a call does? */
  groupHasSeparator() {
    let depth = 0;
    for (let i2 = this.pos; i2 < this.tokens.length; i2++) {
      const t = this.tokens[i2];
      if (t.type === "lparen" || t.type === "lbrack" || t.type === "lbrace") depth++;
      else if (t.type === "rparen" || t.type === "rbrack" || t.type === "rbrace") {
        depth--;
        if (depth === 0) return false;
      } else if (depth === 1 && (t.type === "comma" || t.type === "semi" || t.type === "csym" && t.value === "|")) {
        return true;
      }
    }
    return false;
  }
  /**
   * A function the engine knows, read from just after its name.
   *
   * It always takes an argument: `\log 6`, `\log|x|` and `\operatorname{tr}[A B]`
   * used to read the name as a variable, and the identities that are linear in
   * a variable, `\log 6 = 3 \log 2`, came back as checkmarks. Without brackets
   * the argument is the run of factors that follows, the way it is typeset:
   * `\log x y` is the log of the product, and a chip says so.
   */
  parseFunction(fn, from) {
    const raw = (text) => ({ k: "raw", text, span: { from, to: this.tokens[this.pos - 1]?.to ?? from } });
    let power2 = null;
    let base2 = null;
    while (this.kind() === "sup" || this.kind() === "sub") {
      if (this.kind() === "sup") {
        this.pos++;
        const sup = this.readSuperscript();
        const kind = classifySuperscript(sup.text);
        if (power2 || kind.kind !== "power" || !/^\d+$/.test(kind.powerText)) {
          return raw(`the superscript of \\${fn} is not read; put it on the argument or on the whole call`);
        }
        power2 = { value: powerValue(kind.powerText), span: sup.span };
      } else {
        this.pos++;
        const sub2 = this.readSubscript();
        if (base2 || fn !== "log") return raw(`the subscript of \\${fn} is not read`);
        base2 = new _Parser(tokenize(sub2.text), sub2.text, this.opts).parseExpression();
      }
    }
    let call;
    let note;
    if (this.kind() === "lparen" || this.kind() === "lbrack") {
      const { args, unknown } = this.parseArgs(this.kind() === "lbrack" ? "rbrack" : "rparen");
      call = this.makeCall(fn, from, args, unknown);
    } else {
      if (!this.startsOperand()) return raw(`\\${fn} without an argument`);
      let arg = this.parsePostfix();
      let factors = 1;
      while (this.startsOperand() && !this.endsArgument()) {
        const next = this.parsePostfix();
        arg = { k: "op", op: "mul", args: [arg, next], span: { from: arg.span.from, to: next.span.to } };
        factors++;
      }
      if (factors > 1) note = `the argument of \\${fn} is read as the whole product after it; use brackets to be sure`;
      else if (this.kind() === "lparen") note = `the argument of \\${fn} is read as ending before the bracket; use brackets to be sure`;
      call = { k: "call", fn, args: [arg], span: { from, to: arg.span.to } };
    }
    if (call.k === "raw") return call;
    if (base2) {
      const denominator = { k: "call", fn: "log", args: [base2], span: base2.span };
      call = { k: "op", op: "div", args: [call, denominator], span: call.span };
    }
    if (power2) call = makePower(call, power2.value, power2.span, call.span);
    return note ? { ...call, note } : call;
  }
  /** What ends the unbracketed argument of a function: a bracket, or another operator. */
  endsArgument() {
    const t = this.cur;
    if (t.type === "lparen" || t.type === "lbrack") return true;
    if (t.type === "ident") return t.value.length > 1 && this.isFnName(t.value);
    return t.type === "cmd" && (DEFAULT_FUNCTIONS.has(t.value) && t.value !== "sigma" || ARGUMENT_ENDS.has(t.value));
  }
  parseCommand() {
    const t = this.cur;
    const name = t.value;
    switch (name) {
      case "binom":
      case "dbinom":
      case "tbinom": {
        this.pos++;
        const { num, den } = this.readFractionParts();
        const args = [num, den].map(({ text }) => new _Parser(tokenize(text), text, this.opts).parseExpression());
        return { k: "call", fn: "binom", args, span: { from: t.from, to: den.span.to } };
      }
      case "frac":
      case "dfrac":
      case "tfrac": {
        this.pos++;
        const parts = this.readFractionParts();
        const numTokens = tokenize(parts.num.text);
        const denTokens = tokenize(parts.den.text);
        const numIsPartial = numTokens[0]?.type === "cmd" && numTokens[0].value === "partial";
        const denIsPartial = denTokens[0]?.type === "cmd" && denTokens[0].value === "partial";
        if (numIsPartial && denIsPartial && _Parser.tokensAfterPartial(numTokens).length === 0) {
          return this.parseDerivativeOperator(t, numTokens, denTokens);
        }
        return this.parseFraction(parts.num, parts.den, { from: t.from, to: parts.den.span.to }, numTokens, denTokens);
      }
      case "sqrt": {
        this.pos++;
        let index = null;
        if (this.kind() === "lbrack") {
          this.pos++;
          index = this.parseExpression();
          this.expect("rbrack", "]");
        }
        const arg = this.kind() === "lbrace" ? this.parseGroupAsExpression() : this.parsePrimary();
        if (index) {
          const two = index.k === "num" && index.value.n === 2 && index.value.d === 1;
          if (!two && index.k === "num" && index.value.d === 1 && index.value.n > 0) {
            const span = { from: t.from, to: this.closingParen(t.to, [arg]) };
            const exponent = { k: "num", value: rat(1, index.value.n), span: index.span };
            return { k: "op", op: "pow", args: [arg, exponent], span };
          }
          if (!two) {
            const reason = "the root with a symbolic index is not read; only a whole number index is";
            return {
              k: "raw",
              text: reason,
              span: { from: t.from, to: this.closingParen(t.to, [arg]) }
            };
          }
        }
        return { k: "call", fn: "sqrt", args: [arg], span: { from: t.from, to: this.closingParen(t.to, [arg]) } };
      }
      case "nabla": {
        this.pos++;
        return this.parseDerivativeAfterNabla(t);
      }
      case "partial": {
        this.pos++;
        return this.parseDerivativeAfterPartial(t);
      }
      case "sum":
      case "prod": {
        this.pos++;
        return this.parseBigOp(t);
      }
      case "langle":
      case "rangle": {
        this.pos++;
        if (name === "langle") {
          const a = this.parseExpression();
          if (this.kind() !== "comma") {
            const close2 = this.expect("cmd", "\\rangle");
            return { k: "raw", text: "an angle bracket with one argument", span: { from: t.from, to: close2.to } };
          }
          this.pos++;
          const b = this.parseExpression();
          const close = this.expect("cmd", "\\rangle");
          return { k: "op", op: "inner", args: [a, b], span: { from: t.from, to: close.to } };
        }
        break;
      }
      case "mathrm":
      case "operatorname":
      case "mathsf":
      case "mathtt": {
        this.pos++;
        if (name === "operatorname" && this.kind() === "op" && this.cur.value === "*") this.pos++;
        const g = this.kind() === "lbrace" ? this.rawGroupText() : (() => {
          const t2 = this.cur;
          this.pos++;
          return { text: t2.type === "cmd" ? `\\${t2.value}` : t2.value, span: { from: t2.from, to: t2.to } };
        })();
        const text = g.text.trim();
        if (text === "d") {
          const arg = this.parsePrimary();
          return {
            k: "deriv",
            f: arg,
            wrt: [],
            order: 1,
            form: "diff",
            span: { from: t.from, to: this.closingParen(t.to, [arg]) }
          };
        }
        const lower = text.toLowerCase();
        const expectation = lower === "e" || (lower === "var" || lower === "cov") && this.kind() === "lbrack";
        if (!expectation && lower !== "sigma" && DEFAULT_FUNCTIONS.has(lower) && !this.isDeclared(lower)) {
          return this.parseFunction(lower, t.from);
        }
        if (this.kind() === "lparen") {
          const { args, unknown } = this.parseArgs();
          return this.makeCall(text.toLowerCase(), t.from, args, unknown);
        }
        const sym = this.makeSym([name], text, null, null, { from: t.from, to: g.span.to });
        const scripted = this.applyScripts(sym, [name], text);
        if (text.toLowerCase() === "e" || text.toLowerCase() === "var" || text.toLowerCase() === "cov") {
          if (this.kind() === "lbrack") {
            return this.finishExpectation({ from: t.from, to: g.span.to }, text.toLowerCase());
          }
          return scripted;
        }
        if (scripted.k === "sym" && text.length > 1 && !this.isDeclared(scripted.name) && !this.isDeclared(text) && this.startsOperand()) {
          return { k: "raw", text: `the operator ${text} is not read`, span: scripted.span };
        }
        return scripted;
      }
      case "mathbb": {
        this.pos++;
        const g = this.kind() === "lbrace" ? this.rawGroupText() : (() => {
          const t2 = this.cur;
          this.pos++;
          return { text: t2.type === "cmd" ? `\\${t2.value}` : t2.value, span: { from: t2.from, to: t2.to } };
        })();
        const base2 = g.text.trim();
        const sym = this.makeSym(["mathbb"], base2, null, null, { from: t.from, to: g.span.to });
        if (base2 === "E" || base2 === "V") {
          return this.finishExpectation({ from: t.from, to: g.span.to }, base2 === "E" ? "E" : "Var");
        }
        if (base2 === "P" && this.kind() === "lparen") {
          const { args, unknown } = this.parseArgs();
          return this.makeCall("P", t.from, args, unknown);
        }
        return this.applyScripts(sym, ["mathbb"], base2);
      }
      case "det":
      case "exp":
      case "log":
      case "ln":
      case "sin":
      case "cos":
      case "tan":
      case "tanh":
      case "sigmoid":
      case "sigma":
      case "relu":
      case "softmax":
      case "conj": {
        this.pos++;
        if (name === "sigma") {
          if (this.kind() !== "lparen" || this.isDeclared("\\sigma")) {
            const sym = this.makeSym([], "\\sigma", null, null, { from: t.from, to: t.to });
            return this.applyScripts(sym, [], "\\sigma");
          }
          return this.parseFunction("sigmoid", t.from);
        }
        return this.parseFunction(name, t.from);
      }
      case "text": {
        this.pos++;
        const g = this.rawGroupText();
        return { k: "raw", text: g.text, span: { from: t.from, to: g.span.to } };
      }
      default:
        break;
    }
    if (GREEK.has(name) || SYMBOL_COMMANDS.has(name)) {
      this.pos++;
      const sym = this.makeSym([], `\\${name}`, null, null, { from: t.from, to: t.to });
      const scripted = this.applyScripts(sym, [], `\\${name}`);
      const power2 = scripted.k === "op" && scripted.op === "pow" && scripted.args[0]?.k === "sym" ? scripted : null;
      const scriptedName = scripted.k === "sym" ? scripted.name : `\\${name}`;
      const factor = !this.opts.knownFns?.has(scriptedName) && (this.isDeclared(scriptedName) || COEFFICIENTS.has(name) && !this.groupHasSeparator());
      if (factor && this.kind() === "lparen" && !this.isDeclared(scriptedName)) {
        return { ...scripted, note: `\\${name}(...) is read as a product; declare \\${name} as a function if it is one` };
      }
      if (this.kind() === "lparen" && !factor && (scripted.k === "sym" || power2)) {
        const { args, unknown } = this.parseArgs();
        const call = this.makeCall(`\\${name}`, t.from, args, unknown);
        const exponent = power2?.args[1];
        if (!exponent) return call;
        return { k: "op", op: "pow", args: [call, exponent], span: { from: call.span.from, to: call.span.to } };
      }
      return scripted;
    }
    if (ACCENTS.has(name)) {
      const accentSpan = { from: t.from, to: t.to };
      this.pos++;
      const base2 = this.parseAccentBase(name, accentSpan);
      if (base2.k === "sym" && this.kind() === "lparen") {
        const density = base2.name.match(/^\\mathcal([NU])$/);
        if (density) {
          const { args, unknown } = this.parseArgs();
          return this.makeCall(
            density[1] === "N" ? "normalDensity" : "uniformDensity",
            base2.span.from,
            args,
            unknown
          );
        }
        const plain = base2.name.startsWith(`\\${name}`) ? base2.name.slice(name.length + 1) : plainName(base2.name);
        if ((!this.opts.knownValues?.has(base2.name) || this.opts.knownFns?.has(base2.name)) && this.looksLikeCall(plain)) {
          const { args, unknown } = this.parseArgs();
          return this.makeCall(base2.name, base2.span.from, args, unknown);
        }
      }
      return base2;
    }
    if (name === "begin") {
      return this.parseMatrixEnv();
    }
    this.pos++;
    return { k: "raw", text: `unknown macro \\${name}`, span: { from: t.from, to: t.to } };
  }
  /** Reads the base of an accent: a letter, a single symbol, or a one item group. */
  parseAccentBase(accent, accentSpan) {
    let baseLatex;
    let span = { from: accentSpan.from, to: accentSpan.to };
    let accents = [];
    if (this.kind() === "ident") {
      const t = this.cur;
      this.pos++;
      baseLatex = t.value;
      span = { from: accentSpan.from, to: t.to };
    } else if (this.kind() === "lbrace") {
      const g = this.rawGroupText();
      span = { from: accentSpan.from, to: g.span.to };
      const inner2 = new _Parser(tokenize(g.text), g.text, this.opts);
      const node = inner2.parsePrimary();
      if (node.k === "sym") {
        baseLatex = node.name;
        span = { from: g.span.from, to: g.span.to };
      } else {
        return { k: "raw", text: `\\${accent}{...}`, span };
      }
    } else if (this.kind() === "cmd") {
      if (GREEK.has(this.cur.value) || SYMBOL_COMMANDS.has(this.cur.value)) {
        const t = this.cur;
        this.pos++;
        baseLatex = `\\${t.value}`;
        span = { from: accentSpan.from, to: t.to };
      } else {
        const sub2 = this.parseCommand();
        if (sub2.k === "sym") {
          baseLatex = sub2.name;
          span = { from: sub2.span.from, to: sub2.span.to };
        } else {
          return { k: "raw", text: `\\${accent}{...}`, span };
        }
      }
    } else {
      const t = this.cur;
      this.pos++;
      baseLatex = t.value;
      span = { from: accentSpan.from, to: t.to };
    }
    if (baseLatex.startsWith("\\") && GLYPH_ACCENTS.has(baseLatex.slice(1).split("{")[0])) {
      const innerAccent = baseLatex.slice(1).split("{")[0];
      const rest = baseLatex.slice(1 + innerAccent.length).replace(/^\{|\}$/g, "");
      accents = [innerAccent];
      baseLatex = rest;
    }
    const sym = this.makeSym([accent], baseLatex, null, null, span);
    const scripted = this.applyScripts(sym, [accent, ...accents], baseLatex);
    return scripted;
  }
  /** \frac{...}{...}: either an ordinary fraction or a derivative. */
  parseFraction(num, den, span, numTokens, denTokens) {
    numTokens ??= tokenize(num.text);
    denTokens ??= tokenize(den.text);
    const numIsPartial = numTokens[0]?.type === "cmd" && numTokens[0].value === "partial";
    const denIsPartial = denTokens[0]?.type === "cmd" && denTokens[0].value === "partial";
    if (numIsPartial || denIsPartial) {
      return this.buildDerivative(numTokens, denTokens, span);
    }
    const numParser = new _Parser(numTokens, num.text, this.opts);
    const denParser = new _Parser(denTokens, den.text, this.opts);
    const numerator = numParser.parseExpression();
    const denominator = denParser.parseExpression();
    return {
      k: "op",
      op: "div",
      args: [numerator, denominator],
      span
    };
  }
  /** Builds a derivative node from a numerator and denominator token slice. */
  buildDerivative(numTokens, denTokens, span) {
    let order = 1;
    let numStart = 0;
    if (numTokens[0]?.value === "partial") {
      numStart = 1;
      if (numTokens[numStart]?.type === "sup") {
        const text = numTokens[numStart + 1]?.value ?? "";
        if (text === "2") order = 2;
        numStart += 2;
      }
    }
    const numParser = new _Parser(numTokens.slice(numStart), "", this.opts);
    const f = numParser.parseExpression();
    const { wrt, denOrder } = this.readWrt(denTokens);
    if (order === 1 && denOrder === 2) order = 2;
    const form = order === 2 ? "hess" : "grad";
    return { k: "deriv", f, wrt, order, form, span };
  }
  /**
   * The derivative operator written as a fraction, `\frac{\partial}{\partial
   * \beta}`: its operand is the expression that follows, the way `\nabla`
   * works.
   */
  parseDerivativeOperator(t, numTokens, denTokens) {
    let order = 1;
    if (numTokens[0]?.value === "partial" && numTokens[1]?.type === "sup") {
      const text = numTokens[2]?.value ?? "";
      if (text === "2") order = 2;
    }
    const { wrt, denOrder } = this.readWrt(denTokens);
    if (order === 1 && denOrder === 2) order = 2;
    const f = this.parseExpression();
    return {
      k: "deriv",
      f,
      wrt,
      order,
      form: order === 2 ? "hess" : "grad",
      span: { from: t.from, to: f.span.to }
    };
  }
  /** The symbols a derivative is taken with respect to, from `\partial \beta \Sigma`. */
  readWrt(denTokens) {
    const wrt = [];
    let denOrder = 1;
    let i2 = 0;
    while (i2 < denTokens.length) {
      const t = denTokens[i2];
      if (t.type === "cmd" && t.value === "partial") {
        i2++;
        let nameEnd = i2;
        let text = "";
        if (denTokens[i2]?.type === "ident") {
          text = denTokens[i2].value;
          nameEnd = i2 + 1;
        } else if (denTokens[i2]?.type === "cmd" && (GREEK.has(denTokens[i2].value) || SYMBOL_COMMANDS.has(denTokens[i2].value))) {
          text = `\\${denTokens[i2].value}`;
          nameEnd = i2 + 1;
        } else if (denTokens[i2]?.type === "lbrace") {
          let depth = 1;
          let j = i2 + 1;
          while (j < denTokens.length && depth > 0) {
            if (denTokens[j].type === "lbrace") depth++;
            if (denTokens[j].type === "rbrace") {
              depth--;
              if (depth === 0) break;
            }
            j++;
          }
          text = renderTokens(denTokens.slice(i2 + 1, j));
          nameEnd = j;
        }
        let sub2 = null;
        let k = nameEnd;
        while (k < denTokens.length && (denTokens[k].type === "sub" || denTokens[k].type === "sup")) {
          if (denTokens[k].type === "sub") {
            k++;
            if (denTokens[k]?.type === "lbrace") {
              let depth = 1;
              let j = k + 1;
              while (j < denTokens.length && depth > 0) {
                if (denTokens[j].type === "lbrace") depth++;
                if (denTokens[j].type === "rbrace") {
                  depth--;
                  if (depth === 0) break;
                }
                j++;
              }
              sub2 = renderTokens(denTokens.slice(k + 1, j));
              k = j + 1;
            } else if (denTokens[k]) {
              sub2 = denTokens[k].value;
              k += 1;
            }
          } else {
            const sup = denTokens[k + 1];
            const supText = sup?.value ?? "";
            if (supText === "2") denOrder = 2;
            k += 2;
          }
        }
        wrt.push({
          k: "sym",
          name: sub2 ? `${text}_${sub2}` : text,
          display: toDisplay(sub2 ? `${text}_${sub2}` : text),
          span: { from: t.from, to: k > 0 ? denTokens[Math.min(k, denTokens.length) - 1].to : t.to }
        });
        i2 = k;
        continue;
      }
      i2++;
    }
    if (wrt.length >= 2) denOrder = 2;
    return { wrt, denOrder };
  }
  parseDerivativeAfterNabla(t) {
    const wrt = [];
    if (this.kind() === "sub") {
      this.pos++;
      const s = this.readSubscript();
      wrt.push({ k: "sym", name: s.text, display: toDisplay(s.text), span: s.span });
    }
    let order = 1;
    if (this.kind() === "sup") {
      this.pos++;
      const sup = this.readSuperscript();
      if (sup.text === "2") order = 2;
    }
    const f = this.parsePrimary();
    return {
      k: "deriv",
      f,
      wrt,
      order,
      form: order === 2 ? "hess" : "grad",
      span: { from: t.from, to: f.span.to }
    };
  }
  parseDerivativeAfterPartial(t) {
    const f = this.parsePrimary();
    return {
      k: "deriv",
      f,
      wrt: [],
      order: 1,
      form: "grad",
      span: { from: t.from, to: f.span.to }
    };
  }
  finishExpectation(span, kind) {
    let over = [];
    let idxText = null;
    if (this.kind() === "sub") {
      this.pos++;
      const s = this.readSubscript();
      idxText = s.text;
    }
    if (idxText) {
      const m = idxText.match(/([A-Za-z]+)\s*~/);
      if (m) over = [m[1]];
    }
    const op = kind === "var" ? "Var" : kind === "cov" ? "Cov" : "E";
    if (this.kind() === "lbrack") {
      this.pos++;
      const args = [];
      if (this.kind() !== "rbrack") {
        for (; ; ) {
          args.push(this.parseArgExpression());
          if (this.atRelation()) {
            this.skipToClose("rbrack");
            const close2 = this.expect("rbrack", "]");
            return { k: "raw", text: "a relation inside a group", span: { from: span.from, to: close2.to } };
          }
          if (this.kind() === "comma") {
            this.pos++;
            continue;
          }
          if (this.kind() === "csym" && this.cur.value === "|") {
            this.pos++;
            for (; ; ) {
              args.push(this.parseArgExpression());
              if (this.atRelation()) {
                this.skipToClose("rbrack");
                const close3 = this.expect("rbrack", "]");
                return { k: "raw", text: "a conditional expectation", span: { from: span.from, to: close3.to } };
              }
              if (this.kind() === "comma") {
                this.pos++;
                continue;
              }
              break;
            }
            const close2 = this.expect("rbrack", "]");
            return { k: "raw", text: "a conditional expectation", span: { from: span.from, to: close2.to } };
          }
          break;
        }
      }
      const close = this.expect("rbrack", "]");
      return { k: "expect", op, args, over, span: { from: span.from, to: close.to } };
    }
    return { k: "raw", text: "expectation without an argument list", span };
  }
  parseBigOp(t) {
    let idx = "i";
    let idxTail = [];
    let lo = null;
    let hi = null;
    if (this.kind() === "sub") {
      this.pos++;
      const g = this.readGroupOrToken();
      const m = g.text.match(/^\s*([A-Za-z]+)\s*=\s*(.*)$/);
      if (m) {
        idx = m[1];
        const loText = m[2];
        if (loText.trim()) {
          const p = new _Parser(tokenize(loText), loText, this.opts);
          try {
            lo = p.parseExpression();
          } catch {
            lo = null;
          }
        }
      } else {
        const multi = g.text.trim().match(/^([A-Za-z]{2,4})$/);
        if (multi) {
          const letters = multi[1].split("");
          idx = letters[0];
          idxTail = letters.slice(1);
        } else {
          idx = g.text.trim() || "i";
        }
      }
    }
    if (this.kind() === "sup") {
      this.pos++;
      const g = this.readGroupOrToken();
      const p = new _Parser(tokenize(g.text), g.text, this.opts);
      try {
        hi = p.parseExpression();
      } catch {
        hi = null;
      }
    }
    let body = this.parseProduct();
    for (const extra of idxTail.reverse()) {
      body = { k: "bigop", kind: t.value === "sum" ? "sum" : "prod", idx: extra, lo: null, hi: null, body, span: body.span };
    }
    return {
      k: "bigop",
      kind: t.value === "sum" ? "sum" : "prod",
      idx,
      lo,
      hi,
      body,
      span: { from: t.from, to: body.span.to }
    };
  }
  /**
   * \begin{cases} value & condition \ ... \end{cases}, a piecewise function.
   *
   * Conditions have to be relations over scalars or an otherwise branch:
   * anything else is named and the row is left unchecked, which is honest.
   */
  parseCases(t) {
    const cases = [];
    let value = null;
    let condition = null;
    for (; ; ) {
      if (this.kind() === "end" || this.kind() === "eof") break;
      if (this.kind() === "nl") {
        this.pos++;
        if (value !== null) cases.push({ condition, value });
        value = null;
        condition = null;
        continue;
      }
      if (this.kind() === "amp") {
        this.pos++;
        condition = this.parseCaseCondition();
        continue;
      }
      const cell = this.parseExpression();
      if (value === null) value = cell;
      else value = cell;
    }
    if (value !== null) cases.push({ condition, value });
    const endTok = this.kind() === "end" ? this.cur : null;
    if (endTok) this.pos++;
    return { k: "piecewise", cases, span: { from: t.from, to: endTok ? endTok.to : t.to } };
  }
  /** The condition of a case: a relation, or the otherwise branch. */
  parseCaseCondition() {
    const t = this.cur;
    if (t.type === "cmd" && (t.value === "text" || t.value === "mathrm" || t.value === "mbox")) {
      this.pos++;
      const g = this.rawGroupText();
      if (/otherwise|else|default/i.test(g.text)) return null;
      throw new ParseFailure("a case condition SAMOSA does not read", { from: g.span.from, to: g.span.to });
    }
    const lhs = this.parseExpression();
    const rel = this.readRelationToken();
    const rhs = this.parseExpression();
    return { k: "cond", lhs, relation: rel, rhs, span: { from: lhs.span.from, to: rhs.span.to } };
  }
  /** The relation token of a case condition. */
  readRelationToken() {
    const t = this.cur;
    const advance = () => {
      this.pos++;
    };
    if (t.type === "op") {
      if (t.value === "=") return this.take(advance, "=");
      if (t.value === "<") return this.take(advance, "lt");
      if (t.value === ">") return this.take(advance, "gt");
    }
    if (t.type === "cmd") {
      if (t.value === "le" || t.value === "leq" || t.value === "leqq") return this.take(advance, "le");
      if (t.value === "ge" || t.value === "geq" || t.value === "geqq") return this.take(advance, "ge");
      if (t.value === "lt") return this.take(advance, "lt");
      if (t.value === "gt") return this.take(advance, "gt");
    }
    throw new ParseFailure("a case condition is a relation", { from: t.from, to: t.to });
  }
  take(advance, value) {
    advance();
    return value;
  }
  parseMatrixEnv() {
    const t = this.cur;
    this.pos++;
    const env = t.value;
    if (env === "cases") {
      return this.parseCases(t);
    }
    if ((env === "array" || env === "alignedat") && this.kind() === "lbrace") {
      this.rawGroupText();
    }
    const rows = [];
    let row = [];
    let blank = false;
    let cellIsEmpty = true;
    const endCell = () => {
      if (cellIsEmpty) {
        const at = { from: this.cur.from, to: this.cur.from };
        row.push({ k: "num", value: rat(0), span: at });
        blank = true;
      }
      cellIsEmpty = true;
    };
    while (this.kind() !== "end" && this.kind() !== "eof") {
      if (this.kind() === "amp") {
        endCell();
        this.pos++;
        continue;
      }
      if (this.kind() === "nl") {
        endCell();
        this.pos++;
        rows.push(row);
        row = [];
        continue;
      }
      cellIsEmpty = false;
      if (this.startsRelation()) {
        row.push(this.skipCell());
        continue;
      }
      row.push(this.parseExpression());
      if (this.kind() === "amp" || this.kind() === "nl") continue;
      if (this.kind() === "end" || this.kind() === "eof") break;
      if (this.startsRelation()) {
        row.push(this.skipCell());
        continue;
      }
      if (this.kind() === "comma" || this.kind() === "semi") {
        this.pos++;
        continue;
      }
      break;
    }
    if (row.length) {
      endCell();
      rows.push(row);
    }
    const endTok = this.kind() === "end" ? this.cur : null;
    if (endTok) this.pos++;
    const span = { from: t.from, to: endTok ? endTok.to : t.to };
    if (rows.some((r) => r.length !== rows[0].length)) {
      return { k: "raw", text: "the rows of this matrix have different lengths", span };
    }
    const block2 = { k: "block", rows, span };
    if (blank) block2.note = "an empty cell of a matrix is read as zero";
    if (env === "vmatrix") return { k: "op", op: "det", args: [block2], span };
    if (env === "Vmatrix") return { k: "raw", text: "the Vmatrix environment is not read", span };
    return block2;
  }
  /** Does the current token begin a relation or a condition? */
  startsRelation() {
    const t = this.cur;
    if (t.type === "op" && ["=", "<", ">", "!", ":"].includes(t.value)) return true;
    return t.type === "cmd" && RELATION_COMMANDS[t.value] !== void 0;
  }
  /** Consumes the rest of a cases cell, up to `&`, `\\\\` or the end. */
  skipCell() {
    const first = this.cur;
    let depth = 0;
    let last = first;
    while (this.pos < this.tokens.length) {
      const t = this.cur;
      if (depth === 0 && (t.type === "amp" || t.type === "nl" || t.type === "end" || t.type === "eof")) break;
      if (t.type === "lparen" || t.type === "lbrack" || t.type === "lbrace") depth++;
      else if (t.type === "rparen" || t.type === "rbrack" || t.type === "rbrace") {
        if (depth > 0) depth--;
      }
      last = t;
      this.pos++;
    }
    return { k: "raw", text: "a relation inside a group", span: { from: first.from, to: last.to } };
  }
  /**
   * A norm: \|x\| and \|A\|_F.
   *
   * A squared norm is a sum of squares, so it is exact. The unsquared ones
   * are not rational, so they are left unsupported rather than approximated.
   *
   * The matching bar is found before the inside is parsed. Otherwise the
   * product rule sees the closing bar and starts another norm, and a norm on
   * the right of a product, as in `2\|x\|`, is never read.
   */
  parseNorm() {
    const open = this.cur;
    this.pos++;
    const closeIndex = this.barClose("\\|");
    if (closeIndex < 0) {
      this.pos = this.tokens.length;
      return { k: "raw", text: "an unbalanced norm", span: { from: open.from, to: open.to } };
    }
    const inner2 = this.parseInside(open, closeIndex);
    const close = this.tokens[closeIndex];
    this.pos = closeIndex + 1;
    let kind = "";
    let spanEnd = close.to;
    if (this.kind() === "sub") {
      this.pos++;
      const sub2 = this.readSubscript();
      kind = sub2.text.replace(/^\\/, "");
      spanEnd = sub2.span.to;
    }
    const span = { from: open.from, to: spanEnd };
    const frobenius = kind === "F" || kind === "f";
    if (kind === "1") return { k: "call", fn: "norm1", args: [inner2], span };
    if (kind === "infty") return { k: "call", fn: "normInf", args: [inner2], span };
    if (kind !== "" && kind !== "2" && !frobenius) return { k: "raw", text: `the norm \\|.\\|_${kind} is not read`, span };
    const sup = this.kind() === "sup" ? this.tokens[this.pos + 1] : void 0;
    const from = this.pos;
    if (sup) {
      this.pos++;
      const { text, span: supSpan } = this.readSuperscript();
      if (/^\d+$/.test(text) && Number(text) > 0 && Number(text) % 2 === 0) {
        const whole = { from: open.from, to: supSpan.to };
        const square = { k: "op", op: frobenius ? "frob" : "norm2", args: [inner2], span: whole };
        return text === "2" ? square : makePower(square, rat(Number(text) / 2), supSpan, whole);
      }
      this.pos = from;
    }
    return { k: "op", op: frobenius ? "normF" : "norm", args: [inner2], span };
  }
  parseBars() {
    const open = this.cur;
    this.pos++;
    const closeIndex = this.barClose("|");
    if (closeIndex < 0) {
      this.pos = this.tokens.length;
      return { k: "raw", text: "unbalanced |", span: { from: open.from, to: open.to } };
    }
    const inner2 = this.parseInside(open, closeIndex);
    const close = this.tokens[closeIndex];
    this.pos = closeIndex + 1;
    return { k: "op", op: "abs", args: [inner2], span: { from: open.from, to: close.to } };
  }
  /** The next bar of the same kind at the top level, or -1. */
  barClose(kind) {
    let depth = 0;
    for (let i2 = this.pos; i2 < this.tokens.length; i2++) {
      const t = this.tokens[i2];
      if (t.type === "lparen" || t.type === "lbrack" || t.type === "lbrace") depth++;
      else if (t.type === "rparen" || t.type === "rbrack" || t.type === "rbrace") {
        if (depth > 0) depth--;
      } else if (depth === 0 && t.type === "csym" && t.value === kind) {
        return i2;
      }
    }
    return -1;
  }
  /** Parses the tokens between an opening delimiter and its match. */
  parseInside(open, closeIndex) {
    const inner2 = this.tokens.slice(this.pos, closeIndex);
    const parser = new _Parser(inner2, "", this.opts);
    try {
      return parser.parseExpression();
    } catch {
      const last = inner2.at(-1) ?? open;
      return { k: "raw", text: "an unreadable group", span: { from: open.to, to: last.to } };
    }
  }
};
function describeToken(t) {
  switch (t.type) {
    case "eof":
      return "end of input";
    case "ident":
      return `identifier ${t.value}`;
    case "num":
      return `number ${t.value}`;
    case "cmd":
      return `command \\${t.value}`;
    case "op":
      return `operator ${t.value}`;
    default:
      return t.type;
  }
}
function makePower(base2, value, expSpan, span) {
  if (value.d === 1 && value.n < 0) {
    const positive = value.n === -1 ? base2 : { k: "op", op: "pow", args: [base2, { k: "num", value: rat(-value.n), span: expSpan }], span };
    return { k: "op", op: "inv", args: [positive], span };
  }
  return { k: "op", op: "pow", args: [base2, { k: "num", value: rat(value.n, value.d), span: expSpan }], span };
}
function powerValue(text) {
  const m = /^(-?)(\d+)\/(\d+)$/.exec(text);
  if (!m) return ratFromDecimal(text);
  const sign2 = m[1] ? -1 : 1;
  return rat(sign2 * Number(m[2]), Number(m[3]));
}
function classifySuperscript(text) {
  const s = text.replace(/\s+/g, "");
  if (s === "\\top" || s === "T" || s === "\\mathsf{T}" || s === "\\intercal" || s === "^\\top") {
    return { kind: "transpose" };
  }
  if (s === "-1") return { kind: "inverse" };
  if (s === "\\dagger" || s === "\u2020" || s === "H" || s === "\\mathsf{H}") return { kind: "dagger" };
  if (s === "-\\top" || s === "-T" || s === "-\\mathsf{T}") return { kind: "inverseT" };
  if (s === "1/2" || s === "\\frac{1}{2}" || s === "\\frac12") return { kind: "sqrtm" };
  if (s === "-1/2" || s === "-\\frac{1}{2}" || s === "-\\frac12") return { kind: "invSqrtm" };
  if (/^\d+$/.test(s)) return { kind: "power", powerText: s };
  if (/^-\d+$/.test(s)) return { kind: "power", powerText: `${s}/1` };
  const frac = /^(-?)(?:(\d+)\/(\d+)|\\[dt]?frac\{(\d+)\}\{(\d+)\}|\\[dt]?frac(\d)(\d))$/.exec(s);
  if (frac) {
    const n = frac[2] ?? frac[4] ?? frac[6];
    const d = frac[3] ?? frac[5] ?? frac[7];
    if (Number(d) !== 0) return { kind: "power", powerText: `${frac[1]}${n}/${d}` };
  }
  return { kind: "label" };
}
function hasRelationInEnv(tokens) {
  let inEnv = 0;
  for (const t of tokens) {
    if (t.type === "begin") {
      inEnv++;
      continue;
    }
    if (t.type === "end") {
      if (inEnv > 0) inEnv--;
      continue;
    }
    if (inEnv === 0) continue;
    if (t.type === "op" && ["=", "<", ">"].includes(t.value)) return true;
    if (t.type === "cmd" && RELATION_COMMANDS[t.value] !== void 0) return true;
  }
  return false;
}
function findRelations(tokens) {
  const out = [];
  let depth = 0;
  let inEnv = 0;
  for (let i2 = 0; i2 < tokens.length; i2++) {
    const t = tokens[i2];
    if (t.type === "begin") {
      inEnv++;
      continue;
    }
    if (t.type === "end") {
      if (inEnv > 0) inEnv--;
      continue;
    }
    if (inEnv > 0) continue;
    if (t.type === "cmd" && t.value === "text") {
      let braces = 0;
      let j = i2;
      for (; j < tokens.length; j++) {
        if (tokens[j].type === "lbrace") braces++;
        else if (tokens[j].type === "rbrace") {
          braces--;
          if (braces === 0) break;
        }
      }
      i2 = j;
      continue;
    }
    if (t.type === "lbrace" || t.type === "lparen" || t.type === "lbrack") {
      depth++;
      continue;
    }
    if (t.type === "rbrace" || t.type === "rparen" || t.type === "rbrack") {
      depth--;
      continue;
    }
    if (depth > 0) continue;
    if (t.type === "op" && t.value === "=") {
      out.push({ index: i2, relation: "=", text: "=", length: 1 });
      continue;
    }
    if (t.type === "op" && t.value === ":" && tokens[i2 + 1]?.type === "op" && tokens[i2 + 1]?.value === "=") {
      out.push({ index: i2, relation: ":=", text: ":=", length: 2 });
      i2++;
      continue;
    }
    if (t.type === "op" && t.value === "<") {
      out.push({ index: i2, relation: "lt", text: "<", length: 1 });
      continue;
    }
    if (t.type === "op" && t.value === ">") {
      out.push({ index: i2, relation: "gt", text: ">", length: 1 });
      continue;
    }
    if (t.type === "cmd") {
      const rel = RELATION_COMMANDS[t.value];
      if (rel) out.push({ index: i2, relation: rel, text: `\\${t.value}`, length: 1 });
    }
  }
  return out;
}
function clauseSplits(tokens) {
  const separators = [];
  let depth = 0;
  let inEnv = 0;
  for (let i2 = 0; i2 < tokens.length; i2++) {
    const t = tokens[i2];
    if (t.type === "begin") {
      inEnv++;
      continue;
    }
    if (t.type === "end") {
      if (inEnv > 0) inEnv--;
      continue;
    }
    if (inEnv > 0) continue;
    if (t.type === "lbrace" || t.type === "lparen" || t.type === "lbrack") {
      depth++;
      continue;
    }
    if (t.type === "rbrace" || t.type === "rparen" || t.type === "rbrack") {
      if (depth > 0) depth--;
      continue;
    }
    if (depth > 0) continue;
    if (t.type === "comma" || t.type === "semi" || t.type === "op" && t.value === ".") {
      separators.push(i2);
    }
  }
  if (!separators.length) return [];
  const bounds = [-1, ...separators, tokens.length];
  const claims = bounds.slice(0, -1).map((b, k) => findRelations(tokens.slice(b + 1, bounds[k + 1])).length > 0);
  const splits = [];
  for (let k = 0; k < separators.length; k++) {
    if (claims[k] && claims[k + 1]) splits.push(separators[k]);
  }
  if (!splits.length) return [];
  const clauses = [];
  let from = 0;
  for (const split2 of splits) {
    clauses.push({ start: from, end: split2 });
    from = split2 + 1;
  }
  clauses.push({ start: from, end: tokens.length });
  return clauses;
}
function bareSymbols(tokens) {
  const out = /* @__PURE__ */ new Set();
  tokens.forEach((t, i2) => {
    const scripted = tokens[i2 + 1]?.type === "sup" || tokens[i2 + 1]?.type === "sub";
    if (t.type === "cmd" && !scripted) out.add(`\\${t.value}`);
    if (t.type === "ident") for (const letter of scripted ? t.value.slice(0, -1) : t.value) out.add(letter);
  });
  return out;
}
function hasRaw(node) {
  return node.k === "raw" || childrenOf(node).some(hasRaw);
}
function parseRow(_src, rowText, offset, index, knownFns, macros, knownValues) {
  const opts = { knownFns, macros, knownValues };
  let tokens = tokenize(blankMacroDefinitions(rowText));
  tokens = expandMacroUses(tokens, macros, rowText);
  for (; ; ) {
    const at = tokens.length - 2;
    const last = tokens[at];
    if (!last) break;
    if (last.type === "comma" || last.type === "semi" || last.type === "op" && last.value === ".") {
      tokens = [...tokens.slice(0, at), tokens[tokens.length - 1]];
      continue;
    }
    break;
  }
  const annotation = extractAnnotation(tokens);
  tokens = stripAnnotation(tokens);
  tokens = blankAlignmentMarkers(tokens);
  opts.bare = bareSymbols(tokens);
  const rels = findRelations(tokens);
  if (rels.length === 0) {
    if (hasRelationInEnv(tokens)) {
      return {
        index,
        span: { from: offset, to: offset + rowText.length },
        parts: [],
        annotation,
        error: new ParseFailure("a relation inside an environment", {
          from: offset,
          to: offset + rowText.length
        })
      };
    }
    return {
      index,
      span: { from: offset, to: offset + rowText.length },
      parts: [],
      annotation,
      prose: true
    };
  }
  const clauses = clauseSplits(tokens);
  if (clauses.length > 1) {
    const merged = [];
    for (const clause of clauses) {
      const first = tokens[clause.start];
      const last = tokens[clause.end - 1];
      if (!first || !last) continue;
      const parsed = parseRow(_src, rowText.slice(first.from, last.to), offset + first.from, index, knownFns, macros, knownValues);
      if (parsed.prose) continue;
      if (parsed.error) {
        return {
          index,
          span: { from: offset, to: offset + rowText.length },
          parts: [],
          annotation,
          error: parsed.error
        };
      }
      merged.push(...parsed.parts);
    }
    if (merged.length) {
      return { index, span: { from: offset, to: offset + rowText.length }, parts: merged, annotation };
    }
  }
  const parts = [];
  const impIndex = rels.findIndex((r) => r.relation === "=>" || r.relation === "<=>");
  const failure = (error) => ({
    index,
    span: { from: offset, to: offset + rowText.length },
    parts: [],
    annotation,
    error: error instanceof ParseFailure ? { message: error.message, span: { from: offset + error.span.from, to: offset + error.span.to } } : { message: String(error?.message ?? error), span: { from: offset, to: offset + rowText.length } }
  });
  if (impIndex >= 0) {
    const imp = rels[impIndex];
    const premiseTokens = tokens.slice(0, imp.index);
    const conclusionTokens = tokens.slice(imp.index + imp.length);
    let premise;
    let conclusion;
    try {
      premise = splitAssertion(premiseTokens, opts);
      conclusion = splitAssertion(conclusionTokens, opts);
    } catch (error) {
      return failure(error);
    }
    const part = {
      relation: imp.relation,
      relText: imp.text,
      span: { from: offset, to: offset + rowText.length },
      premise: premise ?? void 0,
      conclusion: conclusion ?? void 0
    };
    parts.push(part);
    return { index, span: { from: offset, to: offset + rowText.length }, parts, annotation };
  }
  const bounds = [];
  let start = 0;
  for (const r of rels) {
    bounds.push(start, r.index);
    start = r.index + r.length;
  }
  bounds.push(start, tokens.length);
  for (let i2 = 0; i2 < rels.length; i2++) {
    const rel = rels[i2];
    const lhsSeg = i2 === 0 ? tokens.slice(bounds[0], bounds[1]) : [];
    let rhsSeg = tokens.slice(bounds[2 * i2 + 2], bounds[2 * i2 + 3]);
    let proportionalTo;
    if (rel.relation === "propto" && rhsSeg[0]?.type === "sub") {
      const parser = new Parser(rhsSeg, "", opts);
      const read = parser.readProportionalityVariable();
      proportionalTo = read.name;
      rhsSeg = rhsSeg.slice(read.tokens);
    }
    let lhs;
    let rhs;
    try {
      lhs = (lhsSeg.length ? parseNode(lhsSeg, opts) : null) ?? void 0;
      rhs = (rhsSeg.length ? parseNode(rhsSeg, opts) : null) ?? void 0;
    } catch (error) {
      return failure(error);
    }
    parts.push({
      lhs,
      relation: rel.relation,
      relText: rel.text,
      rhs,
      span: { from: offset, to: offset + rowText.length },
      lhsSpan: lhs?.span,
      rhsSpan: rhs?.span,
      proportionalTo
    });
  }
  return { index, span: { from: offset, to: offset + rowText.length }, parts, annotation };
}
function splitAssertion(tokens, opts = {}) {
  const rels = findRelations(tokens);
  if (!rels.length) {
    const node = parseNode(tokens, opts);
    if (!node) return null;
    return { lhs: node, relation: "other", relText: "", lhsSpan: node.span };
  }
  const r0 = rels[0];
  const lhsSeg = tokens.slice(0, r0.index);
  const rhsSeg = tokens.slice(r0.index + 1);
  const lhs = (lhsSeg.length ? parseNode(lhsSeg, opts) : null) ?? void 0;
  const rhs = (rhsSeg.length ? parseNode(rhsSeg, opts) : null) ?? void 0;
  return {
    lhs,
    relation: r0.relation,
    relText: r0.text,
    rhs,
    lhsSpan: lhs?.span,
    rhsSpan: rhs?.span
  };
}
function parseNode(tokens, opts = {}) {
  if (!tokens.length) return null;
  const parser = new Parser(tokens, "", opts);
  const node = parser.parseExpression();
  let rest = parser.pos;
  while (rest < tokens.length && !tokens[rest].value) rest++;
  if (rest < tokens.length) {
    const leftover = tokens[rest];
    const closing = leftover.type === "rparen" || leftover.type === "rbrace" || leftover.type === "rbrack";
    const what = closing ? "unbalanced" : "unexpected";
    throw new ParseFailure(
      `${what} \`${leftover.value}\` at column ${leftover.from + 1}`,
      { from: leftover.from, to: leftover.to }
    );
  }
  return node;
}
function blankAlignmentMarkers(tokens) {
  let depth = 0;
  return tokens.map((token) => {
    if (token.type === "lbrace" || token.type === "lparen" || token.type === "lbrack") depth++;
    else if (token.type === "rbrace" || token.type === "rparen" || token.type === "rbrack") depth--;
    else if (depth === 0 && token.value === "&") return { ...token, value: "" };
    return token;
  });
}
function trailingText(tokens) {
  const eof = tokens.length - 1;
  for (let i2 = eof; i2 >= 0; i2--) {
    if (tokens[i2].type !== "cmd" || tokens[i2].value !== "text") continue;
    const next = tokens[i2 + 1];
    if (!next || next.type !== "lbrace") continue;
    let depth = 1;
    let j = i2 + 2;
    while (j < tokens.length && depth > 0) {
      const t = tokens[j];
      if (t.type === "lbrace") depth++;
      else if (t.type === "rbrace") {
        depth--;
        if (depth === 0) break;
      }
      j++;
    }
    if (depth !== 0) continue;
    if (j !== eof - 1) continue;
    return { at: i2, close: j };
  }
  return null;
}
function extractAnnotation(tokens) {
  const range = trailingText(tokens);
  return range ? renderTokens(tokens.slice(range.at + 2, range.close)).trim() : void 0;
}
function stripAnnotation(tokens) {
  const range = trailingText(tokens);
  if (!range) return tokens;
  return [...tokens.slice(0, range.at), tokens[tokens.length - 1]];
}

// src/core/steps.ts
var MATH_ENVS = /* @__PURE__ */ new Set([
  "align",
  "align*",
  "aligned",
  "alignat",
  "alignat*",
  "gather",
  "gather*",
  "gathered",
  "split",
  "equation",
  "equation*",
  "multline",
  "multline*",
  "eqnarray",
  "eqnarray*",
  "displaymath",
  "array",
  "flalign",
  "flalign*"
]);
var MATRIX_ENVS = /* @__PURE__ */ new Set([
  "matrix",
  "bmatrix",
  "pmatrix",
  "vmatrix",
  "Bmatrix",
  "Vmatrix",
  "smallmatrix",
  "cases"
]);
var VERBATIM_ENVS = /* @__PURE__ */ new Set(["verbatim", "verbatim*", "lstlisting", "minted", "comment", "filecontents"]);
function splitRows(src) {
  const rows = [];
  const prose = [];
  let i2 = 0;
  const len = src.length;
  const flushProse = (text) => {
    const t = text.trim();
    if (t) prose.push(t);
  };
  while (i2 < len) {
    const ifIdx = nextOutsideComment(src, "\\iffalse", i2);
    const beginIdx = nextOutsideComment(src, "\\begin{", i2);
    const dollarIdx = nextOutsideComment(src, "$$", i2);
    const bracketIdx = nextOutsideComment(src, "\\[", i2);
    const candidates = [ifIdx, beginIdx, dollarIdx, bracketIdx].filter((v) => v >= 0);
    if (!candidates.length) {
      flushProse(src.slice(i2));
      break;
    }
    const next = Math.min(...candidates);
    flushProse(src.slice(i2, next));
    if (next === ifIdx) {
      const fi = endOfFalse(src, ifIdx);
      i2 = fi >= 0 ? fi : len;
      continue;
    }
    if (next === beginIdx) {
      const env = readEnvName(src, beginIdx + 6);
      if (!env) {
        flushProse(src.slice(next, next + 7));
        i2 = next + 7;
        continue;
      }
      const envName = env.name;
      const endIdx = findEnvEnd(src, beginIdx, envName);
      const contentStart2 = env.next;
      const contentEnd2 = endIdx >= 0 ? endIdx : len;
      if (MATH_ENVS.has(envName) || ROW_GROUP_ENVS.has(envName)) {
        rows.push(...splitMathContent(src, contentStart2, contentEnd2, `${envName}@${beginIdx}`));
        i2 = endIdx >= 0 ? endIdx + 1 : len;
        continue;
      }
      if (MATRIX_ENVS.has(envName)) {
        i2 = endIdx >= 0 ? endIdx + envName.length + 6 : len;
        continue;
      }
      if (VERBATIM_ENVS.has(envName)) {
        flushProse(src.slice(contentStart2, contentEnd2));
        i2 = endIdx >= 0 ? endIdx + 1 : len;
        continue;
      }
      flushProse(src.slice(next, contentStart2));
      i2 = contentStart2;
      continue;
    }
    if (next === dollarIdx) {
      const end2 = nextOutsideComment(src, "$$", dollarIdx + 2);
      const contentStart2 = dollarIdx + 2;
      const contentEnd2 = end2 >= 0 ? end2 : len;
      rows.push(...splitMathContent(src, contentStart2, contentEnd2, `$$@${dollarIdx}`));
      i2 = end2 >= 0 ? end2 + 2 : len;
      continue;
    }
    const end = nextOutsideComment(src, "\\]", bracketIdx + 2);
    const contentStart = bracketIdx + 2;
    const contentEnd = end >= 0 ? end : len;
    rows.push(...splitMathContent(src, contentStart, contentEnd, `\\[@${bracketIdx}`));
    i2 = end >= 0 ? end + 2 : len;
  }
  if (!rows.length) {
    let offset = 0;
    for (const line of src.split("\n")) {
      const trimmed = line.trim();
      const envStart = /^\\begin\{([^}]+)\}/.exec(trimmed);
      const opensMatrix = envStart !== null && MATRIX_ENVS.has(envStart[1]);
      if (trimmed && !trimmed.startsWith("%") && (!trimmed.startsWith("\\begin{") || opensMatrix) && !trimmed.startsWith("\\end{")) {
        const from = offset + line.indexOf(trimmed);
        rows.push({ text: cleanRow(line), from, to: from + trimmed.length, where: "line" });
      }
      offset += line.length + 1;
    }
  }
  return rows;
}
function readEnvName(src, i2) {
  if (src[i2] !== "{") return null;
  const end = src.indexOf("}", i2);
  if (end < 0) return null;
  return { name: src.slice(i2 + 1, end), next: end + 1 };
}
function inComment(src, at) {
  const lineStart = src.lastIndexOf("\n", at - 1) + 1;
  for (let j = lineStart; j < at; j++) {
    if (src[j] !== "%") continue;
    let slashes = 0;
    for (let k = j - 1; k >= lineStart && src[k] === "\\"; k--) slashes++;
    if (slashes % 2 === 0) return true;
  }
  return false;
}
function nextOutsideComment(src, marker, from) {
  let at = src.indexOf(marker, from);
  while (at >= 0 && inComment(src, at)) at = src.indexOf(marker, at + 1);
  return at;
}
var IF_WORDS = /* @__PURE__ */ new Set([
  "if",
  "iftrue",
  "iffalse",
  "ifcase",
  "ifx",
  "ifnum",
  "ifdim",
  "ifodd",
  "ifhmode",
  "ifvmode",
  "ifmmode",
  "ifinner",
  "ifvoid",
  "ifhbox",
  "ifvbox",
  "ifeof",
  "ifdefined",
  "ifcsname",
  "ifincsname",
  "ifprimitive",
  "iffontchar"
]);
function endOfFalse(src, at) {
  let depth = 1;
  let i2 = at + 8;
  while (i2 < src.length) {
    if (src[i2] !== "\\") {
      i2 += 1;
      continue;
    }
    const word = /^\\([a-zA-Z]+)/.exec(src.slice(i2, i2 + 40));
    if (!word) {
      i2 += 2;
      continue;
    }
    const name = word[1];
    if (name === "fi") {
      depth--;
      if (depth === 0) return i2 + word[0].length;
    } else if (IF_WORDS.has(name)) {
      depth++;
    }
    i2 += word[0].length;
  }
  return -1;
}
function findEnvEnd(src, start, envName) {
  let depth = 1;
  let i2 = start + 1;
  const open = `\\begin{${envName}}`;
  const close = `\\end{${envName}}`;
  while (i2 < src.length) {
    const openIdx = nextOutsideComment(src, open, i2);
    const closeIdx = nextOutsideComment(src, close, i2);
    if (closeIdx < 0) return -1;
    if (openIdx >= 0 && openIdx < closeIdx) {
      depth++;
      i2 = openIdx + open.length;
      continue;
    }
    depth--;
    if (depth === 0) return closeIdx;
    i2 = closeIdx + close.length;
  }
  return -1;
}
var ROW_GROUP_ENVS = /* @__PURE__ */ new Set(["aligned", "gathered", "split"]);
function splitMathContent(src, from, to, where) {
  const rows = [];
  const content = src.slice(from, to);
  let braceDepth = 0;
  let envDepth = 0;
  let rowStart = 0;
  const chars = content.split("");
  for (let i2 = 0; i2 < content.length; i2++) {
    const ch = chars[i2];
    if (ch === "\\") {
      const next = chars.slice(i2, i2 + 8).join("");
      if (next.startsWith("\\begin{")) {
        const name = readEnvName(content, i2 + 6)?.name;
        const open = `\\begin{${name}}`;
        if (name && ROW_GROUP_ENVS.has(name)) {
          for (let j = i2; j < i2 + open.length && j < content.length; j++) chars[j] = " ";
          i2 += open.length - 1;
          continue;
        }
        envDepth++;
        const closeBrace = content.indexOf("}", i2);
        i2 = closeBrace >= 0 ? closeBrace + 1 : i2 + 7;
        continue;
      }
      if (next.startsWith("\\end{")) {
        const name = readEnvName(content, i2 + 4)?.name;
        const close = `\\end{${name}}`;
        if (name && ROW_GROUP_ENVS.has(name)) {
          for (let j = i2; j < i2 + close.length && j < content.length; j++) chars[j] = " ";
          i2 += close.length - 1;
          continue;
        }
        envDepth = Math.max(0, envDepth - 1);
        const closeBrace = content.indexOf("}", i2);
        i2 = closeBrace >= 0 ? closeBrace + 1 : i2 + 5;
        continue;
      }
      if (next.startsWith("\\iffalse")) {
        const fi = endOfFalse(content, i2);
        const stop = fi >= 0 ? fi : content.length;
        for (let j = i2; j < stop; j++) chars[j] = " ";
        i2 = stop - 1;
        continue;
      }
      if (next.startsWith("\\\\")) {
        if (envDepth === 0 && (braceDepth === 0 || bracesStayOpen(content, i2, braceDepth))) {
          braceDepth = 0;
          const seg2 = chars.slice(rowStart, i2).join("");
          pushRow(rows, seg2, from + rowStart, where);
          rowStart = i2 + 2;
          i2 += 1;
          continue;
        }
        i2 += 1;
        continue;
      }
      if (next.startsWith("\\label{") || next.startsWith("\\tag{")) {
        const end = content.indexOf("}", i2);
        if (end > 0) {
          for (let j = i2; j < end; j++) chars[j] = " ";
          i2 = end;
          continue;
        }
      }
      i2 += 1;
      continue;
    }
    if (ch === "{") braceDepth++;
    else if (ch === "}") braceDepth--;
    else if (ch === "&" && braceDepth === 0 && envDepth === 0) {
      chars[i2] = " ";
    }
  }
  const seg = chars.slice(rowStart).join("");
  pushRow(rows, seg, from + rowStart, where);
  return rows;
}
function bracesStayOpen(content, at, depth) {
  let d = depth;
  for (let j = at + 2; j < content.length; j++) {
    const ch = content[j];
    if (ch === "\\") {
      if (content[j + 1] === "\\") return true;
      j++;
      continue;
    }
    if (ch === "{") d++;
    else if (ch === "}") {
      d--;
      if (d <= 0) return false;
    }
  }
  return true;
}
function pushRow(rows, segment, offset, where) {
  const text = cleanRow(segment);
  if (!text.trim()) return;
  const lead = segment.length - segment.trimStart().length;
  const from = offset + lead;
  rows.push({ text, from, to: from + text.trimEnd().length, where });
}
function cleanRow(text) {
  return text.replace(/\\nonumber\b/g, "").replace(/\\notag\b/g, "").replace(/\\\\\s*$/, "").trim();
}
var SYM_SRC = String.raw`(?:\\[A-Za-z][A-Za-z0-9]*(?:\{[A-Za-z0-9_]+\}|_[A-Za-z0-9]+)?|[A-Za-z][A-Za-z0-9_]*)`;
var ADJECTIVES = [
  [/symmetric positive definite/i, "spd"],
  [/symmetric positive semidefinite/i, "psd"],
  [/symmetric/i, "sym"],
  [/positive semidefinite/i, "psd"],
  [/positive definite/i, "spd"],
  [/orthogonal/i, "orth"],
  [/diagonal/i, "diag"],
  [/skew[- ]symmetric/i, "skew"],
  [/idempotent/i, "idem"],
  [/projection/i, "proj"],
  [/stochastic/i, "stoch"]
];
function sizeOf(dim) {
  const t = dim.replace(/\s/g, "").replace(/\\times/g, "x");
  const m = t.match(/^([0-9a-zA-Z]+)x([0-9a-zA-Z]+)$/);
  if (m) {
    if (/^[0-9a-zA-Z]+$/.test(m[1]) && /^[0-9a-zA-Z]+$/.test(m[2])) return `${m[1]}\xD7${m[2]}`;
    return null;
  }
  if (/^[0-9a-zA-Z]+$/.test(t)) return t;
  return null;
}
function harvestProseDeclsDetailed(proseLines) {
  const found = [];
  const push = (decl, name, line, sentence) => {
    if (found.some((f) => f.name === name)) return;
    found.push({ decl, name, line, sentence });
  };
  for (const { line, text } of proseLines) {
    const trigger = text.match(/\b(where|let|given|for|with|suppose|assume|denote|consider)\b([\s\S]*)$/i);
    if (!trigger) continue;
    const rest = trigger[2] ?? "";
    const sentence = text.trim();
    const maths = [];
    for (const pattern of [/\$([^$]+)\$/g, /\\\(([^)]+)\\\)/g]) {
      for (const m of rest.matchAll(pattern)) {
        maths.push({ text: m[1].trim(), from: m.index ?? 0 });
      }
    }
    for (const math of maths) {
      const assignMatch = math.text.match(new RegExp(`^(${SYM_SRC})\\s*=[\\s\\S]*?\\\\in\\s*\\\\mathbb\\{R\\}\\^\\s*\\{?\\s*([0-9a-zA-Z]+(?:\\s*\\\\times\\s*[0-9a-zA-Z]+)?)\\s*\\}?`));
      const inMatch = assignMatch ?? math.text.match(new RegExp(`(${SYM_SRC})\\s*\\\\in\\s*\\\\mathbb\\{R\\}\\^\\s*\\{?\\s*([0-9a-zA-Z]+(?:\\s*\\\\times\\s*[0-9a-zA-Z]+)?)\\s*\\}?`));
      if (inMatch) {
        const size = sizeOf(inMatch[2]);
        if (size) {
          push(`${inMatch[1]}: ${size}`, inMatch[1], line, sentence);
          continue;
        }
      }
      const simMatch = math.text.match(new RegExp(`(${SYM_SRC})\\s*\\\\sim\\s*\\\\mathcal\\{N\\}\\(([^)]*)\\)`));
      if (simMatch) {
        push(`${simMatch[1]} ~ N(${simMatch[2]})`, simMatch[1], line, sentence);
        continue;
      }
      const succMatch = math.text.match(new RegExp(`(${SYM_SRC})\\s*\\\\succ(?:eq)?\\s*0`));
      if (succMatch) {
        push(`${succMatch[1]}: spd n`, succMatch[1], line, sentence);
        continue;
      }
    }
    const adjMatches = [...rest.matchAll(new RegExp(`([A-Za-z][A-Za-z ]+?)\\s*\\$(${SYM_SRC})\\$`, "g"))];
    for (const m of adjMatches) {
      for (const [pattern, prop] of ADJECTIVES) {
        if (pattern.test(m[1])) {
          push(`${m[2]}: ${prop} n`, m[2], line, sentence);
          break;
        }
      }
    }
    if (!found.some((f) => f.line === line)) {
      for (const [pattern, prop] of ADJECTIVES) {
        if (!pattern.test(rest)) continue;
        for (const math of maths) {
          const bare = math.text.match(new RegExp(`^(${SYM_SRC})$`));
          if (bare) {
            push(`${bare[1]}: ${prop} n`, bare[1], line, sentence);
            break;
          }
        }
      }
    }
  }
  return found;
}
function harvestDeclsDetailed(src) {
  const comments = [];
  const proseLines = [];
  const lines = src.split("\n");
  for (let i2 = 0; i2 < lines.length; i2++) {
    const trimmed = lines[i2].trim();
    const comment = trimmed.match(/%\s*samosa:\s*(.+)$/);
    if (comment) {
      comments.push(comment[1].trim());
      continue;
    }
    if (!trimmed || trimmed.startsWith("%")) continue;
    if (/\b(where|let|given|for|with|suppose|assume|denote|consider)\b/i.test(trimmed)) {
      proseLines.push({ line: i2 + 1, text: trimmed });
    }
  }
  const detailed = harvestProseDeclsDetailed(proseLines);
  return { decls: [...comments, ...detailed.map((d) => d.decl)], fromProse: detailed };
}

// src/core/decl.ts
var PROP_WORDS = {
  sym: "sym",
  symmetric: "sym",
  spd: "spd",
  psd: "psd",
  orth: "orth",
  orthogonal: "orth",
  rot: "rot",
  rotation: "rot",
  diag: "diag",
  diagonal: "diag",
  triu: "triu",
  tril: "tril",
  skew: "skew",
  idem: "idem",
  idempotent: "idem",
  proj: "proj",
  projector: "proj",
  unit: "unit",
  unitary: "unitary",
  complex: "complex",
  hermitian: "hermitian",
  stoch: "stoch",
  stochastic: "stoch",
  ones: "ones",
  ident: "ident",
  identity: "ident",
  zero: "zero",
  zeroes: "zero",
  pos: "pos",
  positive: "pos",
  int: "int",
  integer: "int"
};
function emptyDeclResult() {
  return { decls: [], pinned: {}, errors: [] };
}
function parseDeclarations(text) {
  const result = emptyDeclResult();
  if (!text.trim()) return result;
  const latexItems = splitLatexItems(text);
  for (const item of latexItems) {
    if (!item.trim()) continue;
    if (!parseLatexItem(item, result)) {
      const compact = parseCompactItem(item, result);
      if (!compact) result.errors.push(`could not read the declaration: ${item.trim()}`);
    }
  }
  return result;
}
function splitLatexItems(text) {
  const out = [];
  let current = "";
  let depth = 0;
  for (let i2 = 0; i2 < text.length; i2++) {
    const ch = text[i2];
    if (ch === "{") depth++;
    if (ch === "}") depth--;
    if (depth === 0 && (ch === "\n" || ch === ";")) {
      if (current.trim()) out.push(current.trim());
      current = "";
      continue;
    }
    if (depth === 0 && ch === "," && looksLikeLatexList(text, i2)) {
      current += ch;
      continue;
    }
    current += ch;
  }
  if (current.trim()) out.push(current.trim());
  return out;
}
function looksLikeLatexList(text, commaIndex) {
  const after = text.slice(commaIndex + 1).trimStart();
  return /^[A-Za-z\\][A-Za-z0-9_^{}\\]*(\s*,\s*[A-Za-z\\][A-Za-z0-9_^{}\\]*)*\s*(\\in|\\sim|\\succ|\\succeq|>:=|=|>)/.test(after);
}
function parseLatexItem(item, result) {
  const text = item.trim();
  const defMatch = text.match(/^(.+?)\s*:=\s*([\s\S]+)$/);
  if (defMatch && !text.includes("\\in")) {
    const name = canonicalizeSymbol(defMatch[1].trim());
    if (name && !name.includes("\\")) {
      result.decls.push({
        name,
        display: toDisplay(name),
        kind: "matrix",
        props: [],
        def: defMatch[2].trim(),
        source: "declared"
      });
      return true;
    }
  }
  const inR = text.match(/^(.+?)\s*\\in\s*\\mathbb\{R\}\s*\^\s*\{([^}]*)\}/);
  if (inR) {
    const names = splitNames(inR[1]);
    const dims = parseDims(inR[2]);
    for (const name of names) {
      result.decls.push({
        name,
        display: toDisplay(name),
        kind: dims.length === 1 ? "vector" : "matrix",
        rows: dims[0],
        cols: dims.length > 1 ? dims[1] : 1,
        props: [],
        source: "declared"
      });
    }
    return true;
  }
  const inS = text.match(/^(.+?)\s*\\in\s*\\mathbb\{S\}\s*\^\s*\{?(\w+)\}?\s*_\s*\{(\+\+|\+)\}/);
  if (inS) {
    const names = splitNames(inS[1]);
    for (const name of names) {
      result.decls.push({
        name,
        display: toDisplay(name),
        kind: "matrix",
        rows: parseDim(inS[2]) ?? void 0,
        cols: parseDim(inS[2]) ?? void 0,
        props: [inS[3] === "++" ? "spd" : "psd", "sym"],
        source: "declared"
      });
    }
    return true;
  }
  const inRPlain = text.match(/^(.+?)\s*\\in\s*\\mathbb\{R\}\s*\^\s*(\w+)/);
  if (inRPlain) {
    const names = splitNames(inRPlain[1]);
    for (const name of names) {
      result.decls.push({
        name,
        display: toDisplay(name),
        kind: "vector",
        rows: parseDim(inRPlain[2]) ?? void 0,
        cols: 1,
        props: [],
        source: "declared"
      });
    }
    return true;
  }
  const spd = text.match(/^(.+?)\s*\\succ\s*0$/);
  if (spd) {
    const names = splitNames(spd[1]);
    for (const name of names) {
      result.decls.push({
        name,
        display: toDisplay(name),
        kind: "matrix",
        props: ["spd", "sym"],
        source: "declared"
      });
    }
    return true;
  }
  const psd = text.match(/^(.+?)\s*\\succeq\s*0$/);
  if (psd) {
    const names = splitNames(psd[1]);
    for (const name of names) {
      result.decls.push({
        name,
        display: toDisplay(name),
        kind: "matrix",
        props: ["psd", "sym"],
        source: "declared"
      });
    }
    return true;
  }
  const orth = text.match(/^(.+?)\s*\^\s*\\top\s*(.+?)\s*=\s*I\s*$/);
  if (orth) {
    const a = canonicalizeSymbol(orth[1].trim());
    const b = canonicalizeSymbol(orth[2].trim());
    for (const name of [a, b]) {
      result.decls.push({
        name,
        display: toDisplay(name),
        kind: "matrix",
        props: ["orth"],
        source: "declared"
      });
    }
    return true;
  }
  const sym = text.match(/^(.+?)\s*=\s*(.+?)\s*\^\s*\\top\s*$/);
  if (sym && canonicalizeSymbol(sym[1].trim()) === canonicalizeSymbol(sym[2].trim())) {
    const name = canonicalizeSymbol(sym[1].trim());
    result.decls.push({
      name,
      display: toDisplay(name),
      kind: "matrix",
      props: ["sym"],
      source: "declared"
    });
    return true;
  }
  const idem = text.match(/^(.+?)\s*\^\s*\{?2\}?\s*=\s*(.+?)$/);
  if (idem && canonicalizeSymbol(idem[1].trim()) === canonicalizeSymbol(idem[2].trim())) {
    const name = canonicalizeSymbol(idem[1].trim());
    result.decls.push({
      name,
      display: toDisplay(name),
      kind: "matrix",
      props: ["idem", "proj"],
      source: "declared"
    });
    return true;
  }
  const rank = text.match(/\\operatorname\{rank\}\s*\(\s*(.+?)\s*\)\s*=\s*(.+)$/);
  if (rank) {
    const name = canonicalizeSymbol(rank[1].trim());
    const k = parseDim(rank[2].trim());
    if (k !== null) {
      result.decls.push({
        name,
        display: toDisplay(name),
        kind: "matrix",
        props: [{ rank: k }],
        source: "declared"
      });
      return true;
    }
  }
  const simN = text.match(/^(.+?)\s*\\sim\s*\\mathcal\{N\}\s*\(([^)]*)\)/);
  if (simN) {
    const name = canonicalizeSymbol(simN[1].trim());
    const args = splitNames(simN[2]);
    result.decls.push({
      name,
      display: toDisplay(name),
      kind: "random",
      props: [],
      dist: { kind: "normal", mu: args[0] ?? "0", sigma: args[1] ?? "I" },
      source: "declared"
    });
    return true;
  }
  const simU = text.match(/^(.+?)\s*\\sim\s*\\mathcal\{U\}\s*\(([^)]*)\)/);
  if (simU) {
    const name = canonicalizeSymbol(simU[1].trim());
    const args = splitNames(simU[2]);
    result.decls.push({
      name,
      display: toDisplay(name),
      kind: "random",
      props: [],
      dist: { kind: "uniform", a: args[0] ?? "0", b: args[1] ?? "1" },
      source: "declared"
    });
    return true;
  }
  const simB = text.match(/^(.+?)\s*\\sim\s*\\mathrm\{Bern\}\s*\(([^)]*)\)/);
  if (simB) {
    const name = canonicalizeSymbol(simB[1].trim());
    result.decls.push({
      name,
      display: toDisplay(name),
      kind: "random",
      props: [],
      dist: { kind: "bernoulli", p: simB[2].trim() },
      source: "declared"
    });
    return true;
  }
  const fn = text.match(/^(.+?)\s*:\s*\\mathbb\{R\}\s*\^\s*\{?([^}]*)\}?\s*\\to\s*\\mathbb\{R\}\s*\^\s*\{?([^}]*)\}?$/);
  if (fn) {
    const name = canonicalizeSymbol(fn[1].trim());
    result.decls.push({
      name,
      display: toDisplay(name),
      kind: "function",
      dom: parseDims(fn[2]),
      cod: parseDim(fn[3].trim()) ?? void 0,
      props: [],
      source: "declared"
    });
    return true;
  }
  const pos = text.match(/^(.+?)\s*>\s*0$/);
  if (pos) {
    const name = canonicalizeSymbol(pos[1].trim());
    result.decls.push({
      name,
      display: toDisplay(name),
      kind: "scalar",
      props: ["pos"],
      source: "declared"
    });
    return true;
  }
  return false;
}
function parseCompactItem(item, result) {
  const text = item.trim();
  const def = text.match(/^(.+?)\s*:=\s*([\s\S]+)$/);
  if (def) {
    const name = canonicalizeSymbol(def[1].trim());
    result.decls.push({
      name,
      display: toDisplay(name),
      kind: "matrix",
      props: [],
      def: def[2].trim(),
      source: "declared"
    });
    return true;
  }
  const dist = text.match(/^(.+?)\s*~\s*(.+)$/);
  if (dist) {
    const names = splitNames(dist[1]);
    const d = parseDist(dist[2].trim());
    if (d) {
      for (const name of names) {
        result.decls.push({
          name,
          display: toDisplay(name),
          kind: "random",
          props: [],
          dist: d,
          source: "declared"
        });
      }
      return true;
    }
  }
  const typed = text.match(/^(.+?)\s*:\s*(.+)$/);
  if (typed) {
    const names = splitNames(typed[1]);
    const type = typed[2].trim();
    for (const name of names) {
      const decl = parseType(name, type);
      if (decl) {
        result.decls.push(decl);
        continue;
      }
      result.errors.push(`the type of ${name} is not read: ${type}`);
    }
    if (names.length) return true;
  }
  const pinned = text.match(/^([A-Za-z]\w*)\s*=\s*(\d+)$/);
  if (pinned) {
    result.pinned[pinned[1]] = Number(pinned[2]);
    return true;
  }
  return false;
}
function parseType(name, type) {
  const base2 = { name, display: toDisplay(name), source: "declared" };
  if (type === "scalar") return { ...base2, kind: "scalar", props: [] };
  if (type === "pos") return { ...base2, kind: "scalar", props: ["pos"] };
  if (type === "int") return { ...base2, kind: "scalar", props: ["int"] };
  const fn = type.match(/^fn\s*(.+?)\s*(?:->|→)\s*(.+)$/);
  if (fn) {
    return {
      ...base2,
      kind: "function",
      dom: parseDims(fn[1]),
      cod: parseDim(fn[2]) ?? void 0,
      props: []
    };
  }
  const words = type.split(/\s+/);
  const props = [];
  const dims = [];
  let scalarKind = false;
  let i2 = 0;
  for (; i2 < words.length; i2++) {
    const w = words[i2].toLowerCase();
    if (w === "scalar" || w === "number") {
      scalarKind = true;
      continue;
    }
    if (w === "rank") {
      const k = parseDim(words[++i2] ?? "");
      if (k === null) return null;
      props.push({ rank: k });
      continue;
    }
    if (PROP_WORDS[w]) {
      props.push(PROP_WORDS[w]);
      continue;
    }
    break;
  }
  if (scalarKind) return { ...base2, kind: "scalar", props };
  const rest = words.slice(i2).join(" ");
  const dimText2 = rest.replace(/[x×]|\bby\b/gi, "\xD7");
  const parts = dimText2.split("\xD7").map((p) => p.trim()).filter(Boolean);
  for (const p of parts) {
    const d = parseDim(p);
    if (d === null) return null;
    dims.push(d);
  }
  if (!dims.length) {
    if (!props.length) return null;
    return { ...base2, kind: "matrix", props };
  }
  if (dims.length === 1) {
    const matrixish = props.some(
      (p) => typeof p === "string" && ["sym", "spd", "psd", "orth", "rot", "diag", "triu", "tril", "skew", "idem", "proj", "stoch", "zero", "ident"].includes(p)
    );
    return {
      ...base2,
      kind: matrixish ? "matrix" : "vector",
      rows: dims[0],
      cols: matrixish ? dims[0] : 1,
      props
    };
  }
  return {
    ...base2,
    kind: "matrix",
    rows: dims[0],
    cols: dims[1],
    props
  };
}
function parseDist(text) {
  const m = text.match(/^N\s*\((.*)\)$/);
  if (m) {
    const args = splitNames(m[1]);
    return { kind: "normal", mu: args[0] ?? "0", sigma: args[1] ?? "I" };
  }
  const u = text.match(/^U\s*\((.*)\)$/);
  if (u) {
    const args = splitNames(u[1]);
    return { kind: "uniform", a: args[0] ?? "0", b: args[1] ?? "1" };
  }
  const b = text.match(/^Bern\s*\((.*)\)$/);
  if (b) return { kind: "bernoulli", p: b[1].trim() };
  const c = text.match(/^Cat\s*\((.*)\)$/);
  if (c) return { kind: "categorical", p: c[1].trim() };
  return null;
}
function splitNames(text) {
  return text.split(",").map((s) => canonicalizeSymbol(s.trim())).filter(Boolean);
}
function parseDim(text) {
  const t = text.trim().replace(/^\\mathbb\{[A-Za-z]+\}$/, "");
  if (/^\d+$/.test(t)) return Number(t);
  if (/^[A-Za-z]\w*$/.test(t)) return { v: t };
  return null;
}
function parseDims(text) {
  const parts = text.replace(/\\times/g, "\xD7").replace(/\s+/g, "").split("\xD7").map((p) => parseDim(p)).filter((d) => d !== null);
  return parts;
}

// src/core/presets.ts
var PRESETS = [
  {
    id: "kalman-thrun",
    label: "Kalman (Thrun)",
    hint: "Q is the measurement noise, R is the process noise",
    decls: "x_t, \\bar\\mu_t, \\mu_t: n; z_t: m; C_t: m\xD7n; Q_t: spd m; \\bar\\Sigma_t, \\Sigma_t: spd n; K_t: n\xD7m"
  },
  {
    id: "kalman-hpr",
    label: "Kalman (H, P, R)",
    hint: "H is the measurement matrix, P the covariance, R the noise",
    decls: "x, \\hat x, \\mu: n; z: m; H: m\xD7n; R: spd m; P, \\bar P: spd n; K: n\xD7m"
  },
  {
    id: "linreg",
    label: "Linear regression",
    hint: "y = Xw + b, with the normal equations",
    decls: "X: n\xD7p; w: p; b: scalar; y: n; \\beta: p; \\lambda: pos"
  },
  {
    id: "logreg",
    label: "Logistic regression",
    hint: "p = sigmoid(Xw + b)",
    decls: "X: n\xD7p; w: p; b: scalar; y: n; p: n; \\lambda: pos"
  },
  {
    id: "mlp",
    label: "MLP backprop",
    hint: "one hidden layer, W1, W2 and the deltas",
    decls: "x: d; W_1: h\xD7d; b_1: h; h_1: h; W_2: k\xD7h; b_2: k; y: k; \\delta_1: h; \\delta_2: k"
  },
  {
    id: "attention",
    label: "Attention",
    hint: "softmax(QK^T / sqrt(d) V)",
    decls: "Q, K, V: n\xD7d; d_k: scalar; A: n\xD7n; O: n\xD7d"
  },
  {
    id: "gauss-cond",
    label: "Gaussian conditioning",
    hint: "joint Gaussian, its precision matrix and the conditional mean",
    decls: "x: n; y: m; \\Sigma_{xx}: spd n; \\Sigma_{yy}: spd m; \\Sigma_{xy}: n\xD7m; \\mu_x: n; \\mu_y: m"
  },
  {
    id: "lqr",
    label: "LQR",
    hint: "the Riccati recursion",
    decls: "A: n\xD7n; B: n\xD7m; Q: spd n; R: spd m; P: spd n; K: m\xD7n"
  },
  {
    id: "pca",
    label: "PCA",
    hint: "eigen decomposition of a covariance matrix",
    decls: "\\Sigma: spd n; U: n\xD7n; \\Lambda: n\xD7n; x: n"
  }
];
function getPreset(id) {
  if (!id) return void 0;
  return PRESETS.find((p) => p.id === id);
}
function presetDecls(id) {
  const preset = getPreset(id);
  if (!preset) return [];
  return parseDeclarations(preset.decls).decls;
}

// src/core/types.ts
var ZERO_DEG = { n: 0, d: 0 };
var LEAF_DEG = { n: 1, d: 0 };
function sizeNames(size) {
  return size.match(/[^+*()]+/g)?.filter((part) => !/^\d+$/.test(part)) ?? [];
}
var Dims = class {
  parent = /* @__PURE__ */ new Map();
  rank = /* @__PURE__ */ new Map();
  find(v) {
    const p = this.parent.get(v);
    if (p === void 0) {
      this.parent.set(v, v);
      return v;
    }
    if (p !== v) {
      const root = this.find(p);
      this.parent.set(v, root);
      return root;
    }
    return v;
  }
  union(a, b) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra === rb) return;
    for (const [built, fresh] of [[ra, rb], [rb, ra]]) {
      if (/[+*]/.test(built) && /^#\d/.test(fresh) && !this.mentions(built, fresh)) {
        this.parent.set(fresh, built);
        return;
      }
    }
    const rankA = this.rank.get(ra) ?? 0;
    const rankB = this.rank.get(rb) ?? 0;
    if (rankA < rankB) this.parent.set(ra, rb);
    else if (rankA > rankB) this.parent.set(rb, ra);
    else {
      this.parent.set(rb, ra);
      this.rank.set(ra, rankA + 1);
    }
  }
  /** Is this built size made from that root, directly or through another? */
  mentions(built, root) {
    return sizeNames(built).some((name) => {
      const r = this.find(name);
      return r === root || r === built || /[+*]/.test(r) && this.mentions(r, root);
    });
  }
  /** The dimension variables in a stable order. */
  all() {
    const roots = /* @__PURE__ */ new Set();
    for (const key of this.parent.keys()) roots.add(this.find(key));
    return [...roots].sort();
  }
};
function createContext(decls, layout = "denominator", pinned = {}) {
  const map = /* @__PURE__ */ new Map();
  for (const d of decls) map.set(d.name, d);
  for (const d of decls) {
    if (d.kind !== "random" || d.rows) continue;
    const dist = d.dist;
    if (!dist) continue;
    const meanName = dist.kind === "normal" ? dist.mu : dist.kind === "uniform" ? dist.a : null;
    if (!meanName) continue;
    const mean = map.get(canonicalizeSymbol(meanName));
    if (mean && mean.rows) {
      d.rows = mean.rows;
      d.cols = mean.cols;
    }
  }
  const dimVars = [];
  for (const d of decls) {
    for (const dim of [d.rows, d.cols, d.cod, ...d.dom ?? []]) {
      if (dim && typeof dim !== "number" && !dimVars.includes(dim.v)) dimVars.push(dim.v);
    }
  }
  return {
    decls: map,
    defs: /* @__PURE__ */ new Map(),
    inferring: /* @__PURE__ */ new Set(),
    dims: new Dims(),
    symbols: /* @__PURE__ */ new Map(),
    chips: [],
    errors: [],
    shapeConflicts: [],
    dimVars,
    freshCount: 0,
    bound: /* @__PURE__ */ new Set(),
    indices: /* @__PURE__ */ new Set(),
    whole: /* @__PURE__ */ new Set(),
    ranges: /* @__PURE__ */ new Map(),
    layout,
    pinned,
    fixed: /* @__PURE__ */ new Set()
  };
}
function fixedSize(ctx, root) {
  for (const k of ctx.fixed) if (ctx.dims.find(`#fixed${k}`) === root) return k;
  return void 0;
}
function freshDim(ctx) {
  ctx.freshCount += 1;
  const v = `#${ctx.freshCount}`;
  ctx.dims.union(v, v);
  return { v };
}
function dimName(d) {
  return typeof d === "number" ? String(d) : d.v;
}
function unifyDim(ctx, a, b, what, span) {
  if (typeof a === "number" && typeof b === "number") {
    if (a !== b) {
      ctx.errors.push({ message: `${what}: the sizes ${a} and ${b} do not match`, span });
      return null;
    }
    return a;
  }
  if (typeof a === "number") {
    ctx.dims.union(b.v, `#fixed${a}`);
    return a;
  }
  if (typeof b === "number") {
    ctx.dims.union(a.v, `#fixed${b}`);
    return b;
  }
  const av = a.v;
  const bv = b.v;
  if (av !== bv && !isFreshDim(av) && !isFreshDim(bv)) {
    ctx.errors.push({
      message: `${what}: the sizes ${av} and ${bv} do not match`,
      span
    });
    ctx.shapeConflicts.push({ what, a: av, b: bv });
  }
  ctx.dims.union(av, bv);
  return a;
}
function isFreshDim(v) {
  return v.startsWith("#");
}
function isMatrix(t) {
  return t.t === "mat";
}
function isScalar(t) {
  return t.t === "scalar";
}
function addNote(ctx, message, span) {
  if (ctx.chips.some((c) => c.id === "reading" && c.message === message)) return;
  ctx.chips.push({ id: "reading", message, span });
}
var CONSTANTS = /* @__PURE__ */ new Set(["e", "pi", "\\pi", "i", "j"]);
function inferType(ctx, node) {
  if (node.note) addNote(ctx, node.note, node.span);
  switch (node.k) {
    case "num":
      return { t: "scalar" };
    case "sym":
      return symbolType(ctx, node.name, node.span);
    case "op":
      return opType(ctx, node);
    case "call":
      return callType(ctx, node.fn, node.args, node.span);
    case "deriv":
      return derivType(ctx, node);
    case "expect":
      return expectType(ctx, node);
    case "bigop": {
      const saved = new Set(ctx.bound);
      ctx.bound.add(node.idx);
      ctx.indices.add(node.idx);
      const t = inferType(ctx, node.body);
      ctx.bound = saved;
      if (node.lo === null && node.hi === null) {
        const hint = inferIndexBound(ctx, node.body, node.idx, node.span);
        if (hint) {
          node.lo = { k: "num", value: { n: 1, d: 1 }, span: node.span };
          node.hi = hint.hi;
          ctx.chips.push({
            id: "index-bound",
            span: node.span,
            message: hint.message
          });
        }
      }
      for (const end of [node.lo, node.hi]) {
        if (!end) continue;
        inferType(ctx, end);
        markWhole(ctx, end, true);
      }
      return t;
    }
    case "block": {
      const types = /* @__PURE__ */ new Map();
      for (const row of node.rows) for (const cell of row) types.set(cell, inferType(ctx, cell));
      const rowsOf = (t) => t.t === "mat" ? t.r : 1;
      const colsOf = (t) => t.t === "mat" ? t.c : 1;
      const heights = [];
      for (const row of node.rows) {
        let h = null;
        for (const cell of row) {
          const t = types.get(cell);
          if (!t || isZeroCell(cell)) continue;
          h = h === null ? rowsOf(t) : unifyDim(ctx, h, rowsOf(t), "a block row", node.span) ?? h;
        }
        heights.push(h ?? 1);
      }
      const widths = [];
      for (let j = 0; j < (node.rows[0]?.length ?? 0); j++) {
        let w = null;
        for (const row of node.rows) {
          const t = types.get(row[j]);
          if (!t || isZeroCell(row[j])) continue;
          w = w === null ? colsOf(t) : unifyDim(ctx, w, colsOf(t), "a block column", node.span) ?? w;
        }
        widths.push(w ?? 1);
      }
      let r = null;
      for (const h of heights) r = r === null ? h : addDim(r, h);
      let c = null;
      for (const w of widths) c = c === null ? w : addDim(c, w);
      return { t: "mat", r: r ?? 0, c: c ?? 0 };
    }
    case "piecewise": {
      let ty = { t: "poly" };
      for (const { value } of node.cases) {
        const t = inferType(ctx, value);
        if (t.t === "mat" && ty.t === "poly") ty = t;
        else if (t.t === "mat" && ty.t === "mat") {
          unifyDim(ctx, ty.r, t.r, "the branches of a piecewise", node.span);
          unifyDim(ctx, ty.c, t.c, "the branches of a piecewise", node.span);
        } else if (t.t === "scalar" && ty.t === "poly") ty = t;
      }
      return ty;
    }
    case "cond": {
      inferType(ctx, node.lhs);
      inferType(ctx, node.rhs);
      return { t: "scalar" };
    }
    case "raw":
      return { t: "poly" };
  }
}
function isWhole(ctx, name) {
  return ctx.whole.has(name) || ctx.dimVars.includes(name);
}
function isWholeNode(ctx, node) {
  if (node.k === "num") return node.value.d === 1;
  if (node.k === "sym") return isWhole(ctx, node.name) || ctx.indices.has(node.name);
  if (node.k !== "op" || !["add", "sub", "neg", "mul", "dot", "div"].includes(node.op)) return false;
  return node.args.every((arg) => isWholeNode(ctx, arg));
}
function markWhole(ctx, node, declared) {
  if (node.k === "sym") {
    const info = ctx.symbols.get(node.name);
    const size = info?.ty.t === "scalar" && (declared || info.props.some((p) => p === "size"));
    if (size && !ctx.bound.has(node.name) && !ctx.defs.has(node.name)) ctx.whole.add(node.name);
  }
  if (node.k === "op") for (const arg of node.args) markWhole(ctx, arg, declared);
}
function isZeroCell(cell) {
  return cell.k === "num" && cell.value.n === 0;
}
function symbolType(ctx, name, span) {
  const existing = ctx.symbols.get(name);
  if (existing) return existing.ty;
  const def = ctx.defs.get(name);
  if (def && !ctx.inferring.has(name)) {
    ctx.inferring.add(name);
    const ty = inferType(ctx, def);
    ctx.inferring.delete(name);
    ctx.symbols.set(name, {
      name,
      display: toDisplay(name),
      ty,
      props: [],
      source: "declared",
      guessed: false,
      assumption: `${toDisplay(name)} is the symbol that was defined earlier`
    });
    return ty;
  }
  const decl = ctx.decls.get(name);
  if (decl) {
    const ty = declType(decl, ctx.decls);
    ctx.symbols.set(name, {
      name,
      display: decl.display || toDisplay(name),
      ty,
      props: decl.props,
      source: decl.source,
      guessed: false
    });
    return ty;
  }
  const component = componentOf(ctx, name);
  if (component) {
    symbolType(ctx, indexedName(name).base, span);
    ctx.symbols.set(name, {
      name,
      display: toDisplay(name),
      ty: component.ty,
      props: ["component"],
      source: "inferred",
      guessed: false,
      assumption: component.assumption
    });
    return component.ty;
  }
  const family = familyDecl(ctx, name);
  if (family) {
    const ty = declType(family, ctx.decls);
    const assumption = `${toDisplay(name)} has the shape declared for ${toDisplay(family.name)}`;
    ctx.symbols.set(name, { name, display: toDisplay(name), ty, props: family.props, source: "inferred", guessed: false, assumption });
    addNote(ctx, assumption, span);
    return ty;
  }
  const base2 = baseLetter(name);
  const guess = guessType(ctx, name, base2);
  ctx.symbols.set(name, {
    name,
    display: toDisplay(name),
    ty: guess.ty,
    props: guess.props,
    source: "inferred",
    guessed: true,
    assumption: guess.assumption
  });
  if (guess.chip) ctx.chips.push({ ...guess.chip, span, symbol: name });
  return guess.ty;
}
function declType(decl, decls) {
  if (decl.kind === "scalar") return { t: "scalar" };
  if (decl.kind === "function") {
    return { t: "fn", dom: (decl.dom ?? []).map((d) => ({ t: "mat", r: d, c: d })), cod: { t: "scalar" } };
  }
  if (decl.kind === "random") {
    const of = decl.rows ? { t: "mat", r: decl.rows, c: decl.cols ?? decl.rows } : rvShape(decl.dist, decls, decl.name);
    return { t: "rv", of, dist: decl.dist ?? { kind: "normal", mu: "0", sigma: "1" } };
  }
  const r = decl.rows ?? freshDimCtx(decl);
  const c = decl.cols ?? r;
  return { t: "mat", r, c };
}
function freshDimCtx(decl) {
  return { v: `#${decl.name}` };
}
function rvShape(dist, decls, name) {
  const literal2 = (text) => /^-?[0-9]+(\/[0-9]+)?$/.test(text.trim());
  if (dist?.kind === "normal") {
    const muText = dist.mu.trim();
    const sigmaText = dist.sigma.trim();
    if (literal2(muText) && literal2(sigmaText)) return { t: "scalar" };
    const lookup = (text) => decls?.get(text) ?? decls?.get(canonicalizeSymbol(text));
    const mu = literal2(muText) ? void 0 : lookup(muText);
    if (mu) {
      if (mu.kind === "scalar") return { t: "scalar" };
      if (mu.kind === "vector") return { t: "mat", r: mu.rows ?? freshDimCtx(mu), c: 1 };
      if (mu.kind === "matrix") return { t: "mat", r: mu.rows ?? freshDimCtx(mu), c: mu.cols ?? 1 };
    }
    const sigma = sigmaText === "I" ? void 0 : lookup(sigmaText);
    if (sigma?.rows) return { t: "mat", r: sigma.rows, c: 1 };
    return { t: "mat", r: { v: `#${name}` }, c: 1 };
  }
  return { t: "scalar" };
}
function baseLetter(name) {
  const stripped = name.replace(/^(\\[A-Za-z]+)+/, "");
  const m = stripped.match(/^([A-Za-z]+)/);
  return m ? m[1] : stripped;
}
function inferIndexBound(ctx, body, idx, span) {
  let answer = null;
  const visit = (node) => {
    if (!node || answer) return;
    if (node.k === "sym") {
      const parts = indexedName(node.name);
      if (!parts) return;
      const { base: base2 } = parts;
      const pos = parts.indices.indexOf(idx);
      if (pos < 0) return;
      const decl = ctx.decls.get(base2);
      const info = ctx.symbols.get(base2);
      const ty = info?.ty ?? (decl ? declType(decl, ctx.decls) : void 0);
      if (ty?.t !== "mat") return;
      const dim = pos === 0 ? ty.r : ty.c;
      const hi = dimNode(dim, span);
      if (!hi) return;
      const name = hi.k === "sym" ? hi.name : String(dim);
      answer = { hi, message: `the range of ${idx} is 1..${name}, from the shape of ${name}` };
      return;
    }
    if (node.k === "bigop") {
      visit(node.body);
      if (node.lo) visit(node.lo);
      if (node.hi) visit(node.hi);
      return;
    }
    if (node.k === "deriv") {
      visit(node.f);
      for (const w of node.wrt) visit(w);
      return;
    }
    if (node.k === "expect") {
      for (const arg of node.args) visit(arg);
      return;
    }
    if (node.k === "block") {
      for (const row of node.rows) for (const cell of row) visit(cell);
      return;
    }
    if ("args" in node && Array.isArray(node.args)) {
      for (const arg of node.args) visit(arg);
    }
  };
  visit(body);
  return answer;
}
function dimNode(d, span) {
  if (typeof d === "number") return { k: "num", value: { n: d, d: 1 }, span };
  if (d.v.startsWith("#")) return null;
  return { k: "sym", name: d.v, display: toDisplay(d.v), span };
}
function componentOf(ctx, name) {
  const parts = indexedName(name);
  if (!parts) return null;
  const { base: base2, indices } = parts;
  const decl = ctx.decls.get(base2);
  const def = ctx.defs.get(base2);
  const ty = ctx.symbols.get(base2)?.ty ?? (decl ? declType(decl, ctx.decls) : def ? symbolType(ctx, base2, def.span) : void 0);
  if (!ty || ty.t !== "mat") return null;
  const count = ty.c !== 1 && indices.length === 1 && /^\d\d$/.test(indices[0]) ? 2 : indices.length;
  if (count !== (ty.c === 1 ? 1 : 2)) return null;
  return { ty: { t: "scalar" }, assumption: `${toDisplay(name)} is a component of ${toDisplay(base2)}` };
}
function familyDecl(ctx, name) {
  const parts = indexedName(name);
  if (!parts) return null;
  for (const [declared, decl] of ctx.decls) {
    const pattern = indexedName(declared);
    if (!pattern || decl.kind === "random" || decl.kind === "function") continue;
    if (pattern.base !== parts.base || pattern.indices.length !== parts.indices.length) continue;
    if (pattern.indices.every((expr) => /^[A-Za-z]$/.test(expr))) return decl;
  }
  return null;
}
function guessType(ctx, name, base2) {
  if (base2 === "I" && !name.includes("_")) {
    const d = freshDim(ctx);
    return {
      ty: { t: "mat", r: d, c: d },
      props: ["ident"],
      assumption: "I is the identity matrix"
    };
  }
  const sized = /^I_([a-zA-Z]|\d+)$/.exec(name);
  if (sized && !ctx.bound.has(sized[1])) {
    const d = /^\d/.test(sized[1]) ? Number(sized[1]) : { v: sized[1] };
    if (typeof d !== "number") ctx.whole.add(d.v);
    return { ty: { t: "mat", r: d, c: d }, props: ["ident"], assumption: `${toDisplay(name)} is the identity matrix of size ${sized[1]}` };
  }
  if (base2 === "0" && !name.includes("_")) {
    return {
      ty: { t: "mat", r: freshDim(ctx), c: freshDim(ctx) },
      props: ["zero"],
      assumption: "0 is the zero matrix"
    };
  }
  if (name === "\\mathbf{1}" || name === "\\mathbf1" || base2 === "\\mathbf1") {
    return {
      ty: { t: "mat", r: freshDim(ctx), c: freshDim(ctx) },
      props: ["ones"],
      assumption: "the ones vector"
    };
  }
  if (CONSTANTS.has(name) || CONSTANTS.has(base2)) {
    if (!name.includes("_")) {
      return { ty: { t: "scalar" }, props: [], assumption: `${name} is a constant` };
    }
  }
  if (isWhole(ctx, name)) return { ty: { t: "scalar" }, props: ["size"], assumption: `${name} is a size` };
  if (/^[nmdkNTTP]$/.test(base2) && !name.includes("_")) {
    return { ty: { t: "scalar" }, props: ["size"], assumption: `${name} is a size` };
  }
  if (ctx.bound.has(name)) {
    return { ty: { t: "scalar" }, props: [], assumption: `${name} is an index` };
  }
  const isGreek = GREEK.has(base2) || /\\[a-zA-Z]+$/.test(name);
  const isCapital = /^[A-Z]/.test(base2);
  if (isGreek || isCapital) {
    const props = [];
    if (base2 === "Sigma" || base2 === "Lambda" || base2 === "\\Sigma" || base2 === "\\Lambda") props.push("sym");
    return {
      ty: { t: "mat", r: freshDim(ctx), c: freshDim(ctx) },
      props,
      assumption: `${name} is a matrix${props.length ? " (symmetric)" : ""}`,
      chip: {
        id: "shape-guess",
        message: `${name} is treated as a matrix${props.length ? " with symmetric structure" : ""}. Declare it to be sure.`,
        options: [
          { label: "matrix", value: "matrix" },
          { label: "vector", value: "vector" },
          { label: "scalar", value: "scalar" }
        ]
      }
    };
  }
  return {
    ty: { t: "scalar" },
    props: [],
    assumption: `${name} is a scalar`,
    chip: {
      id: "shape-guess",
      message: `${name} is treated as a scalar. Declare it to be sure.`,
      options: [
        { label: "scalar", value: "scalar" },
        { label: "vector", value: "vector" },
        { label: "matrix", value: "matrix" }
      ]
    }
  };
}
function opType(ctx, node) {
  const args = node.args.map((a) => {
    const t = inferType(ctx, a);
    return t.t === "rv" ? t.of : t;
  });
  switch (node.op) {
    case "add":
    case "sub": {
      const a = args[0];
      const b = args[1];
      if (a.t === "poly" || b.t === "poly") return { t: "poly" };
      if (isScalar(a) && isScalar(b)) return { t: "scalar" };
      if (isScalar(a) && isMatrix(b)) return b;
      if (isMatrix(a) && isScalar(b)) return a;
      if (isMatrix(a) && isMatrix(b)) {
        const rows = unifyDim(ctx, a.r, b.r, "in a sum", node.span);
        const cols = unifyDim(ctx, a.c, b.c, "in a sum", node.span);
        return { t: "mat", r: rows ?? a.r, c: cols ?? a.c };
      }
      ctx.errors.push({ message: "these two terms do not have the same shape", span: node.span });
      return { t: "poly" };
    }
    case "neg": {
      const a = args[0];
      return a;
    }
    case "cross": {
      const a = args[0];
      const b = args[1];
      if (isMatrix(a) && isMatrix(b) && a.c === 1 && b.c === 1) {
        unifyDim(ctx, a.r, 3, "in a cross product", node.span);
        unifyDim(ctx, b.r, 3, "in a cross product", node.span);
        ctx.fixed.add(3);
        return { t: "mat", r: 3, c: 1 };
      }
      node.op = "mul";
      return productType(ctx, a, b, node.span);
    }
    case "dot": {
      const a = args[0];
      const b = args[1];
      const vectors = isMatrix(a) && isMatrix(b) && a.c === 1 && b.c === 1 && a.r !== 1 && b.r !== 1;
      node.op = vectors ? "inner" : "mul";
      if (!vectors) return productType(ctx, a, b, node.span);
      unifyDim(ctx, a.r, b.r, "in an inner product", node.span);
      return { t: "scalar" };
    }
    case "mul":
      return productType(ctx, args[0], args[1], node.span);
    case "div": {
      const a = args[0];
      const b = args[1];
      if (isScalar(a) && isScalar(b)) return { t: "scalar" };
      if (isMatrix(a) && isScalar(b)) return a;
      if (isMatrix(a) && isMatrix(b)) {
        unifyDim(ctx, a.c, b.r, "in a quotient", node.span);
        return { t: "mat", r: a.r, c: a.c };
      }
      return { t: "poly" };
    }
    case "pow": {
      const a = args[0];
      if (node.args[1]) markWhole(ctx, node.args[1], false);
      if (isMatrix(a) && !isWideMatrix(a) && a.r !== a.c) {
        ctx.errors.push({ message: "a power of a vector is not read", span: node.span, kind: "unknown-function" });
      }
      return a;
    }
    case "inv": {
      const a = args[0];
      if (isMatrix(a)) {
        unifyDim(ctx, a.r, a.c, "in an inverse", node.span);
        return a;
      }
      return { t: "scalar" };
    }
    case "invT": {
      const a = args[0];
      if (isMatrix(a)) {
        unifyDim(ctx, a.r, a.c, "in an inverse", node.span);
        return { t: "mat", r: a.c, c: a.r };
      }
      return { t: "scalar" };
    }
    case "T": {
      const a = args[0];
      if (isMatrix(a)) return { t: "mat", r: a.c, c: a.r };
      return { t: "scalar" };
    }
    case "dagger": {
      const a = args[0];
      if (isMatrix(a)) return { t: "mat", r: a.c, c: a.r };
      return { t: "scalar" };
    }
    case "tr":
    case "det":
    case "frob":
    case "normF":
      return { t: "scalar" };
    case "norm2":
    case "norm": {
      if (isWideMatrix(args[0])) {
        addNote(ctx, "the norm of a matrix is read as the spectral norm; write \\|A\\|_F for the Frobenius norm", node.span);
        if (node.op === "norm2") {
          const norm = { k: "op", op: "norm", args: node.args, span: node.span };
          const two = { k: "num", value: { n: 2, d: 1 }, span: node.span };
          Object.assign(node, { op: "pow", args: [norm, two] });
        }
      }
      return { t: "scalar" };
    }
    case "abs": {
      const a = args[0];
      if (isMatrix(a) && isWideMatrix(a)) {
        addNote(ctx, "the bars around a matrix are read as its determinant", node.span);
        unifyDim(ctx, a.r, a.c, "in a determinant", node.span);
        node.op = "det";
      } else if (isMatrix(a) && !(a.r === 1 && a.c === 1)) {
        ctx.errors.push({ message: "the bars around a vector are not read; write \\|x\\| for its norm", span: node.span, kind: "unknown-function" });
      }
      return { t: "scalar" };
    }
    case "adj": {
      const a = args[0];
      if (isMatrix(a)) {
        unifyDim(ctx, a.r, a.c, "in an adjugate", node.span);
        return a;
      }
      return { t: "scalar" };
    }
    case "kron": {
      const a = args[0];
      const b = args[1];
      if (isMatrix(a) && isMatrix(b)) {
        return { t: "mat", r: mulDim(a.r, b.r), c: mulDim(a.c, b.c) };
      }
      return { t: "poly" };
    }
    case "had": {
      const a = args[0];
      const b = args[1];
      if (isMatrix(a) && isMatrix(b)) {
        const rows = unifyDim(ctx, a.r, b.r, "in an element wise product", node.span);
        const cols = unifyDim(ctx, a.c, b.c, "in an element wise product", node.span);
        return { t: "mat", r: rows ?? a.r, c: cols ?? a.c };
      }
      return { t: "poly" };
    }
    case "inner":
      return { t: "scalar" };
    case "vec": {
      const a = args[0];
      if (isMatrix(a)) return { t: "mat", r: mulDim(a.r, a.c), c: 1 };
      return { t: "scalar" };
    }
    case "diag": {
      const a = args[0];
      if (isMatrix(a)) return { t: "mat", r: a.r, c: a.r };
      return { t: "scalar" };
    }
    case "sqrtm": {
      const a = args[0];
      return a;
    }
    case "conj": {
      const a = args[0];
      return a;
    }
  }
}
function isWideMatrix(t) {
  return isMatrix(t) && t.r !== 1 && t.c !== 1;
}
function builtDim(parts, sign2) {
  const names = parts.map(dimName).map((n) => sign2 === "*" && n.includes("+") ? `(${n})` : n);
  return { v: names.sort().join(sign2) };
}
function mulDim(a, b) {
  if (typeof a === "number" && typeof b === "number") return a * b;
  if (a === 1) return b;
  if (b === 1) return a;
  return builtDim([a, b], "*");
}
function addDim(a, b) {
  if (typeof a === "number" && typeof b === "number") return a + b;
  return builtDim([a, b], "+");
}
function productType(ctx, a, b, span) {
  if (a.t === "poly" || b.t === "poly") return { t: "poly" };
  if (isScalar(a) && isScalar(b)) return { t: "scalar" };
  if (isScalar(a) && isMatrix(b)) return b;
  if (isMatrix(a) && isScalar(b)) return a;
  if (isMatrix(a) && isMatrix(b)) {
    unifyDim(ctx, a.c, b.r, "in a product", span);
    return { t: "mat", r: a.r, c: b.c };
  }
  ctx.errors.push({ message: "these two factors do not have compatible shapes", span });
  return { t: "poly" };
}
function callType(ctx, fn, args, span) {
  const types = args.map((a) => inferType(ctx, a));
  switch (fn) {
    case "det":
    case "tr":
    case "trace":
    case "norm":
    case "logdet":
    case "norm1":
    case "normInf":
      return { t: "scalar" };
    case "factorial":
    case "binom":
      for (const arg of args) markWhole(ctx, arg, true);
      return { t: "scalar" };
    case "var": {
      const a = types[0];
      if (a && isMatrix(a) && !(a.c === 1 && a.r === 1)) return { t: "mat", r: a.r, c: a.r };
      return { t: "scalar" };
    }
    case "cov": {
      const a = types[0];
      const b = types[1];
      if (a && b && isMatrix(a) && isMatrix(b)) return { t: "mat", r: a.r, c: b.r };
      return { t: "scalar" };
    }
    case "exp":
    case "log":
    case "ln":
    case "sqrt":
    case "sin":
    case "cos":
    case "tan":
    case "tanh":
    case "sigmoid":
    case "relu":
    case "softmax":
    case "conj":
      return types[0] ?? { t: "scalar" };
    case "normalDensity":
    case "uniformDensity":
      return { t: "scalar" };
    default: {
      const decl = ctx.decls.get(fn);
      if (decl && decl.kind === "function") {
        return {
          t: "fn",
          dom: (decl.dom ?? []).map((d) => ({ t: "mat", r: d, c: d })),
          cod: { t: "scalar" }
        };
      }
      const def = ctx.defs.get(fn);
      if (def) {
        if (ctx.inferring.has(fn)) return { t: "poly" };
        ctx.inferring.add(fn);
        const ty = inferType(ctx, def);
        ctx.inferring.delete(fn);
        return ty;
      }
      ctx.errors.push({ message: `unknown function ${fn}`, span, kind: "unknown-function" });
      return { t: "poly" };
    }
  }
}
function derivType(ctx, node) {
  const f = inferType(ctx, node.f);
  const wrtTypes = node.wrt.map((w2) => inferType(ctx, w2));
  if (node.form === "diff") return { t: "scalar" };
  if (node.order === 2) {
    const w2 = wrtTypes[0];
    if (w2 && isMatrix(w2)) {
      unifyDim(ctx, w2.r, w2.c, "in a second derivative", node.span);
      return { t: "mat", r: w2.r, c: w2.c };
    }
    return { t: "scalar" };
  }
  const scalarish = f.t === "scalar" || f.t === "mat" && f.r === 1 && f.c === 1;
  if (scalarish) {
    const w2 = wrtTypes[0];
    if (w2 && isMatrix(w2)) {
      if (ctx.layout === "numerator") return { t: "mat", r: w2.c, c: w2.r };
      return { t: "mat", r: w2.r, c: w2.c };
    }
    return { t: "scalar" };
  }
  const out = f.t === "rv" ? f.of : f;
  const w = wrtTypes[0];
  if (isMatrix(out) && w && isMatrix(w)) {
    return { t: "mat", r: out.r, c: w.c };
  }
  return { t: "poly" };
}
function expectType(ctx, node) {
  const types = node.args.map((a) => inferType(ctx, a));
  const body = types[0] ?? { t: "scalar" };
  if (node.op === "E") return body;
  if (node.op === "Var") {
    if (isMatrix(body)) return { t: "mat", r: body.r, c: body.r };
    return { t: "scalar" };
  }
  const second = types[1];
  if (isMatrix(body) && second && isMatrix(second)) {
    return { t: "mat", r: body.r, c: second.r };
  }
  return { t: "scalar" };
}
function degreeOf(ctx, node, sizes, defs) {
  switch (node.k) {
    case "num":
      return ZERO_DEG;
    case "sym": {
      const def = defs?.get(node.name);
      if (def) return degreeOf(ctx, def, sizes, defs);
      if (isWhole(ctx, node.name) || ctx.ranges.has(node.name)) return ZERO_DEG;
      const info = ctx.symbols.get(node.name);
      if (info && info.source !== "inferred") {
        const deg = recipeDegree(ctx, node.name, info.props, sizes);
        if (deg) return deg;
      }
      if (isConstantSymbol(node.name)) return ZERO_DEG;
      return LEAF_DEG;
    }
    case "op": {
      const args = node.args.map((a) => degreeOf(ctx, a, sizes, defs));
      switch (node.op) {
        case "add":
        case "sub": {
          const a = args[0];
          const b = args[1];
          let n;
          if (a.d === 0 && b.d === 0) n = Math.max(a.n, b.n);
          else n = Math.max(a.n + b.d, b.n + a.d);
          return { n, d: a.d + b.d };
        }
        case "neg":
          return args[0];
        case "mul":
        case "dot":
        case "cross":
        case "kron":
        case "had":
          return { n: args[0].n + args[1].n, d: args[0].d + args[1].d };
        case "div":
          return { n: args[0].n + args[1].d, d: args[0].d + args[1].n };
        case "pow": {
          const [lo, hi] = wholeRange(ctx, node.args[1], sizes);
          const up = Math.max(hi, 0);
          const down = Math.max(-lo, 0);
          return {
            n: Math.max(args[0].n * up, args[0].d * down),
            d: Math.max(args[0].d * up, args[0].n * down)
          };
        }
        case "inv": {
          const size = matrixSize(ctx, node.args[0], sizes);
          return { n: args[0].d + (size - 1) * args[0].n, d: size * args[0].n };
        }
        case "invT": {
          const size = matrixSize(ctx, node.args[0], sizes);
          return { n: args[0].d + (size - 1) * args[0].n, d: size * args[0].n };
        }
        case "T":
        case "dagger":
        case "conj":
        case "tr":
        case "vec":
        case "diag":
          return args[0];
        case "adj": {
          const size = matrixSize(ctx, node.args[0], sizes);
          return { n: (size - 1) * args[0].n, d: (size - 1) * args[0].d };
        }
        case "det": {
          const size = matrixSize(ctx, node.args[0], sizes);
          return { n: size * args[0].n, d: size * args[0].d };
        }
        case "norm2":
        case "frob":
        case "norm":
        case "normF":
        case "abs":
        case "inner":
          return { n: 2 * args[0].n, d: 2 * args[0].d };
        case "sqrtm":
          return { n: Math.ceil(args[0].n / 2), d: Math.ceil(args[0].d / 2) };
      }
      return args[0] ?? ZERO_DEG;
    }
    case "call": {
      const arg = node.args[0] ? degreeOf(ctx, node.args[0], sizes, defs) : ZERO_DEG;
      if (node.fn === "det") {
        const size = matrixSize(ctx, node.args[0], sizes);
        return { n: size * arg.n, d: size * arg.d };
      }
      if (node.fn === "tr" || node.fn === "trace") return arg;
      if (node.fn === "var" || node.fn === "cov") {
        return { n: 2 * arg.n, d: 2 * arg.d };
      }
      return ZERO_DEG;
    }
    case "deriv": {
      const fnDef = node.f.k === "sym" ? defs?.get(node.f.name) : void 0;
      const base2 = fnDef ? degreeOf(ctx, fnDef, sizes, defs) : LEAF_DEG;
      return { n: base2.n + 1, d: base2.d + 1 };
    }
    case "expect": {
      const body = node.args[0] ? degreeOf(ctx, node.args[0], sizes, defs) : ZERO_DEG;
      if (node.op === "E") return body;
      return { n: 2 * body.n, d: 2 * body.d };
    }
    case "bigop": {
      const m = bigopTerms(ctx, node, sizes);
      const before = ctx.ranges.get(node.idx);
      const first = node.lo ? wholeRange(ctx, node.lo, sizes)[0] : 1;
      ctx.ranges.set(node.idx, [first, node.hi ? wholeRange(ctx, node.hi, sizes)[1] : first]);
      const body = degreeOf(ctx, node.body, sizes, defs);
      if (before) ctx.ranges.set(node.idx, before);
      else ctx.ranges.delete(node.idx);
      if (node.kind === "sum") {
        return body.d === 0 ? body : { n: body.n + Math.max(0, m - 1) * body.d, d: m * body.d };
      }
      return { n: m * body.n, d: m * body.d };
    }
    case "block": {
      let best = ZERO_DEG;
      for (const row of node.rows) {
        for (const cell of row) {
          const deg = degreeOf(ctx, cell, sizes, defs);
          if (deg.n + deg.d > best.n + best.d) best = deg;
        }
      }
      return best;
    }
    case "piecewise": {
      let best = ZERO_DEG;
      for (const { value } of node.cases) {
        const deg = degreeOf(ctx, value, sizes, defs);
        if (deg.n + deg.d > best.n + best.d) best = deg;
      }
      return best;
    }
    case "cond":
      return ZERO_DEG;
    case "raw":
      return ZERO_DEG;
  }
}
function isConstantSymbol(name) {
  return name === "e" || name === "\\pi" || name === "pi";
}
function recipeDegree(ctx, name, props, sizes) {
  const has = (p) => props.some((x2) => typeof x2 === "string" ? x2 === p : false);
  const info = ctx.symbols.get(name);
  const size = info && isMatrix(info.ty) ? dimSize(ctx, info.ty.r, sizes) : 3;
  if (has("orth") || has("rot")) return { n: size, d: size };
  if (has("idem") || has("proj")) return { n: 2 * size, d: size };
  if (has("unit")) return { n: 2, d: 2 };
  return null;
}
var UNROLL_CAP = 1e3;
function bigopTerms(ctx, node, sizes) {
  if (!node.hi) return UNROLL_CAP + 1;
  const first = node.lo ? wholeRange(ctx, node.lo, sizes)[0] : 1;
  return Math.max(0, wholeRange(ctx, node.hi, sizes)[1] - first + 1);
}
function wholeRange(ctx, node, sizes) {
  const unknown = [-UNROLL_CAP, UNROLL_CAP];
  if (!node) return unknown;
  if (node.k === "num") return [node.value.n / node.value.d, node.value.n / node.value.d];
  if (node.k === "sym") {
    const range = ctx.ranges.get(node.name);
    if (range) return range;
    if (!isWhole(ctx, node.name) && !sizes.has(node.name)) return unknown;
    const size = dimSize(ctx, { v: node.name }, sizes);
    return [size, size];
  }
  if (node.k !== "op") return unknown;
  const [a, b] = node.args.map((arg) => wholeRange(ctx, arg, sizes));
  if (node.op === "neg") return [-a[1], -a[0]];
  if (node.op === "add") return [a[0] + b[0], a[1] + b[1]];
  if (node.op === "sub") return [a[0] - b[1], a[1] - b[0]];
  if (node.op === "mul" || node.op === "dot") {
    const products = a.flatMap((x2) => b.map((y) => x2 * y));
    return [Math.min(...products), Math.max(...products)];
  }
  return unknown;
}
function dimSize(ctx, d, sizes) {
  if (typeof d === "number") return d;
  const root = ctx.dims.find(d.v);
  const pinned = ctx.pinned[root];
  if (pinned !== void 0) return pinned;
  const fixed = fixedSize(ctx, root);
  if (fixed !== void 0) return fixed;
  const size = sizes.get(root);
  if (size !== void 0) return size;
  if (/[+*]/.test(root)) {
    return builtSize(root, (name) => ctx.dims.find(name) === root ? 3 : dimSize(ctx, { v: name }, sizes));
  }
  return 3;
}
function builtSize(text, valueOf) {
  const parts = text.match(/[^+*()]+|[+*()]/g) ?? [];
  let at = 0;
  const factor = () => {
    const t = parts[at++] ?? "1";
    if (t !== "(") return /^\d+$/.test(t) ? Number(t) : valueOf(t);
    const inside = sum2();
    at++;
    return inside;
  };
  const product = () => {
    let acc = factor();
    while (parts[at] === "*") {
      at++;
      acc *= factor();
    }
    return acc;
  };
  const sum2 = () => {
    let acc = product();
    while (parts[at] === "+") {
      at++;
      acc += product();
    }
    return acc;
  };
  return sum2();
}
function matrixSize(ctx, node, sizes) {
  if (node.k === "sym") {
    const info = ctx.symbols.get(node.name);
    if (info && isMatrix(info.ty)) return dimSize(ctx, info.ty.r, sizes);
  }
  if (node.k === "op" && (node.op === "T" || node.op === "inv" || node.op === "invT")) {
    return matrixSize(ctx, node.args[0], sizes);
  }
  const ty = inferType(ctx, node);
  if (ty.t === "mat") return dimSize(ctx, ty.r, sizes);
  if (ty.t === "rv" && ty.of.t === "mat") return dimSize(ctx, ty.of.r, sizes);
  if (ty.t === "scalar" || ty.t === "poly") return 1;
  return 3;
}
function dimSizeOf(ctx, d, sizes) {
  return dimSize(ctx, d, sizes);
}

// src/core/linalg.ts
var DomainError = class extends Error {
};
function mat(r, c, fill) {
  const d = new Array(r * c);
  for (let i2 = 0; i2 < r; i2++) for (let j = 0; j < c; j++) d[i2 * c + j] = fill(i2, j);
  return { r, c, d };
}
function zeros(r, c, z2) {
  return mat(r, c, () => z2);
}
function identity(n, one, zero) {
  return mat(n, n, (i2, j) => i2 === j ? one : zero);
}
function matAdd(f, a, b) {
  if (a.r !== b.r || a.c !== b.c) throw new Error(`shape mismatch in add: ${a.r}x${a.c} vs ${b.r}x${b.c}`);
  const d = new Array(a.r * a.c);
  for (let i2 = 0; i2 < d.length; i2++) d[i2] = f.add(a.d[i2], b.d[i2]);
  return { r: a.r, c: a.c, d };
}
function matSub(f, a, b) {
  if (a.r !== b.r || a.c !== b.c) throw new Error(`shape mismatch in sub: ${a.r}x${a.c} vs ${b.r}x${b.c}`);
  const d = new Array(a.r * a.c);
  for (let i2 = 0; i2 < d.length; i2++) d[i2] = f.sub(a.d[i2], b.d[i2]);
  return { r: a.r, c: a.c, d };
}
function matScale(f, s, a) {
  const d = new Array(a.r * a.c);
  for (let i2 = 0; i2 < d.length; i2++) d[i2] = f.mul(s, a.d[i2]);
  return { r: a.r, c: a.c, d };
}
function matMul(f, a, b) {
  if (a.c !== b.r) throw new Error(`shape mismatch in mul: ${a.r}x${a.c} times ${b.r}x${b.c}`);
  const out = new Array(a.r * b.c).fill(f.zero);
  for (let i2 = 0; i2 < a.r; i2++) {
    for (let k = 0; k < a.c; k++) {
      const aik = a.d[i2 * a.c + k];
      if (f.isZero(aik)) continue;
      for (let j = 0; j < b.c; j++) {
        out[i2 * b.c + j] = f.add(out[i2 * b.c + j], f.mul(aik, b.d[k * b.c + j]));
      }
    }
  }
  return { r: a.r, c: b.c, d: out };
}
function transpose(a) {
  const d = new Array(a.r * a.c);
  for (let i2 = 0; i2 < a.r; i2++) for (let j = 0; j < a.c; j++) d[j * a.r + i2] = a.d[i2 * a.c + j];
  return { r: a.c, c: a.r, d };
}
function trace(f, a) {
  if (a.r !== a.c) throw new Error("trace of a non square matrix");
  let s = f.zero;
  for (let i2 = 0; i2 < a.r; i2++) s = f.add(s, a.d[i2 * a.c + i2]);
  return s;
}
function matTrace(f, a) {
  return trace(f, a);
}
function matInv(f, a) {
  const n = a.r;
  if (n !== a.c) throw new DomainError("inverse of a non square matrix");
  const m = mat(n, 2 * n, (i2, j) => j < n ? a.d[i2 * n + j] : i2 === j - n ? f.one : f.zero);
  for (let c = 0; c < n; c++) {
    let pivot = -1;
    for (let r = c; r < n; r++) {
      if (!f.isZero(m.d[r * 2 * n + c])) {
        pivot = r;
        break;
      }
    }
    if (pivot < 0) throw new DomainError("singular matrix");
    if (pivot !== c) {
      for (let j = 0; j < 2 * n; j++) {
        const tmp = m.d[c * 2 * n + j];
        m.d[c * 2 * n + j] = m.d[pivot * 2 * n + j];
        m.d[pivot * 2 * n + j] = tmp;
      }
    }
    const piv = m.d[c * 2 * n + c];
    const inv = f.inv(piv);
    for (let j = 0; j < 2 * n; j++) m.d[c * 2 * n + j] = f.mul(m.d[c * 2 * n + j], inv);
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const factor = m.d[r * 2 * n + c];
      if (f.isZero(factor)) continue;
      for (let j = 0; j < 2 * n; j++) {
        m.d[r * 2 * n + j] = f.sub(m.d[r * 2 * n + j], f.mul(factor, m.d[c * 2 * n + j]));
      }
    }
  }
  return mat(n, n, (i2, j) => m.d[i2 * 2 * n + n + j]);
}
function matDet(f, a) {
  const n = a.r;
  if (n !== a.c) throw new DomainError("determinant of a non square matrix");
  const m = a.d.slice();
  let det = f.one;
  for (let c = 0; c < n; c++) {
    let pivot = -1;
    let best = null;
    for (let r = c; r < n; r++) {
      const v = m[r * n + c];
      if (f.isZero(v)) continue;
      if (pivot === -1) {
        pivot = r;
        try {
          best = f.abs(v);
        } catch {
          best = null;
        }
        continue;
      }
      if (best === null) continue;
      try {
        const mag = f.abs(v);
        if (f.cmp(mag, best) > 0) {
          best = mag;
          pivot = r;
        }
      } catch {
        break;
      }
    }
    if (pivot === -1) return f.zero;
    if (pivot !== c) {
      for (let j = 0; j < n; j++) {
        const tmp = m[c * n + j];
        m[c * n + j] = m[pivot * n + j];
        m[pivot * n + j] = tmp;
      }
      det = f.neg(det);
    }
    det = f.mul(det, m[c * n + c]);
    for (let r = c + 1; r < n; r++) {
      const factor = f.div(m[r * n + c], m[c * n + c]);
      for (let j = c; j < n; j++) {
        m[r * n + j] = f.sub(m[r * n + j], f.mul(factor, m[c * n + j]));
      }
    }
  }
  return det;
}
function matSolve(f, a, b) {
  return matMul(f, matInv(f, a), b);
}
function kron(f, a, b) {
  const r = a.r * b.r;
  const c = a.c * b.c;
  const d = new Array(r * c);
  for (let i2 = 0; i2 < a.r; i2++) {
    for (let j = 0; j < a.c; j++) {
      for (let p = 0; p < b.r; p++) {
        for (let q = 0; q < b.c; q++) {
          d[(i2 * b.r + p) * c + (j * b.c + q)] = f.mul(a.d[i2 * a.c + j], b.d[p * b.c + q]);
        }
      }
    }
  }
  return { r, c, d };
}
function hadamard(f, a, b) {
  if (a.r !== b.r || a.c !== b.c) throw new Error("shape mismatch in hadamard");
  const d = new Array(a.r * a.c);
  for (let i2 = 0; i2 < d.length; i2++) d[i2] = f.mul(a.d[i2], b.d[i2]);
  return { r: a.r, c: a.c, d };
}
function matNorm(f, a) {
  if (a.c === 1) {
    return f.sqrt(inner(f, a, a));
  }
  const at = transpose(a);
  const g = matMul(f, at, a);
  let v = { r: g.r, c: 1, d: new Array(g.r).fill(f.one) };
  const initialNorm = f.sqrt(inner(f, v, v));
  if (initialNorm === 0) return f.zero;
  v = matScale(f, f.inv(initialNorm), v);
  let lambda = f.zero;
  let converged = false;
  let lambdaPrev = null;
  for (let i2 = 0; i2 < 500; i2++) {
    const gv = matMul(f, g, v);
    const gvNorm = f.sqrt(inner(f, gv, gv));
    if (gvNorm === 0) {
      return f.zero;
    }
    const vNew = matScale(f, f.inv(gvNorm), gv);
    const lambdaNew = inner(f, vNew, matMul(f, g, vNew));
    v = vNew;
    const residual = norm2(f, matSub(f, matMul(f, g, v), matScale(f, lambdaNew, v)));
    const delta = lambdaPrev === null ? null : f.abs(f.sub(lambdaNew, lambdaPrev));
    lambdaPrev = lambdaNew;
    lambda = lambdaNew;
    if (delta !== null && f.eq(delta, f.zero)) {
      converged = true;
      break;
    }
    let tiny = f.one;
    for (let k = 0; k < (f.name === "f64" ? 13 : 37); k++) tiny = f.mul(tiny, f.fromRational(1, 10));
    if (i2 > 10 && f.cmp(residual, f.mul(f.abs(lambda), tiny)) <= 0) {
      converged = true;
      break;
    }
  }
  if (!converged) {
    throw new DomainError("the spectral norm did not converge");
  }
  return f.sqrt(lambda);
}
function inner(f, a, b) {
  if (a.r !== b.r || a.c !== b.c) throw new Error("shape mismatch in inner");
  let s = f.zero;
  for (let i2 = 0; i2 < a.d.length; i2++) s = f.add(s, f.mul(a.d[i2], b.d[i2]));
  return s;
}
function norm2(f, a) {
  return inner(f, a, a);
}
function vec(a) {
  return { r: a.r * a.c, c: 1, d: a.d.slice() };
}
function diag(f, v) {
  const n = v.r * v.c;
  const d = new Array(n * n).fill(f.zero);
  for (let i2 = 0; i2 < n; i2++) d[i2 * n + i2] = v.d[i2];
  return { r: n, c: n, d };
}
function block(rows) {
  const r = rows.reduce((s, row) => s + row[0].r, 0);
  const c = rows[0].reduce((s, blk) => s + blk.c, 0);
  for (const row of rows) {
    const h = row[0].r;
    for (const blk of row) {
      if (blk.r !== h) throw new DomainError("the blocks of one row do not agree in height");
    }
    const width = row.reduce((s, blk) => s + blk.c, 0);
    if (width !== c) throw new DomainError("the blocks of one row do not agree in width");
  }
  const d = new Array(r * c);
  let oi = 0;
  for (const row of rows) {
    let oj = 0;
    for (const blk of row) {
      for (let bi = 0; bi < blk.r; bi++) {
        for (let bj = 0; bj < blk.c; bj++) {
          d[(oi + bi) * c + (oj + bj)] = blk.d[bi * blk.c + bj];
        }
      }
      oj += blk.c;
    }
    oi += row[0].r;
  }
  return { r, c, d };
}
function matPow(f, a, k) {
  if (k === 0) return identity(a.r, f.one, f.zero);
  let result = identity(a.r, f.one, f.zero);
  let base2 = a;
  let e = k;
  while (e > 0) {
    if (e & 1) result = matMul(f, result, base2);
    e >>= 1;
    if (e > 0) base2 = matMul(f, base2, base2);
  }
  return result;
}
function matSqrtm(f, a) {
  if (a.r !== a.c) throw new DomainError("square root of a non square matrix");
  const n = a.r;
  if (n === 0) return a;
  let x2 = a;
  let y = identity(n, f.one, f.zero);
  const half = f.fromRational(1, 2);
  let diff = Infinity;
  let scale = 0;
  let prevRatio = Infinity;
  let stalled = 0;
  for (let i2 = 0; i2 < 120; i2++) {
    const xi = matInv(f, x2);
    const yi = matInv(f, y);
    const nx = matScale(f, half, matAdd(f, x2, yi));
    const ny = matScale(f, half, matAdd(f, y, xi));
    diff = 0;
    scale = 0;
    for (let k = 0; k < n * n; k++) {
      const step = f.toNumber(f.abs(f.sub(nx.d[k], x2.d[k])));
      diff = Math.max(diff, step);
      scale = Math.max(scale, Math.abs(f.toNumber(nx.d[k])));
    }
    x2 = nx;
    y = ny;
    const ratio = diff / Math.max(scale, 1);
    if (ratio <= 1e-42) return x2;
    if (ratio <= 1e-12 && ratio >= 0.5 * prevRatio) {
      stalled += 1;
      if (stalled >= 2) return x2;
    } else {
      stalled = 0;
    }
    prevRatio = ratio;
  }
  if (diff / Math.max(scale, 1) <= 1e-36) return x2;
  throw new DomainError("the matrix square root did not converge");
}

// src/core/dims.ts
function collectDimVarsFor(ctx, lhs, rhs, defs) {
  const names = /* @__PURE__ */ new Set();
  const collect = (node) => {
    if (!node) return;
    if (node.k === "sym") names.add(node.name);
    for (const child of childrenOf(node)) collect(child);
  };
  collect(lhs);
  collect(rhs);
  for (const name of [...names]) {
    const def = defs.get(name);
    if (def) collect(def);
  }
  const roots = /* @__PURE__ */ new Set();
  for (const name of names) {
    if (defs.has(name)) continue;
    const info = ctx.symbols.get(name);
    if (!info) continue;
    if (info.ty.t === "mat") {
      for (const d of [info.ty.r, info.ty.c]) {
        if (typeof d !== "number" && ctx.pinned[ctx.dims.find(d.v)] === void 0 && fixedSize(ctx, ctx.dims.find(d.v)) === void 0) {
          for (const part of sizeNames(ctx.dims.find(d.v))) {
            const root = ctx.dims.find(part);
            if (ctx.pinned[root] === void 0 && fixedSize(ctx, root) === void 0) roots.add(root);
          }
        }
      }
      continue;
    }
    if (info.ty.t === "scalar" && (isWhole(ctx, name) || info.props.some((p) => p === "size"))) {
      const root = ctx.dims.find(name);
      if (ctx.pinned[root] === void 0 && fixedSize(ctx, root) === void 0) roots.add(root);
    }
  }
  const named = /* @__PURE__ */ new Map();
  for (const declared of ctx.dimVars) {
    const root = ctx.dims.find(declared);
    if (!named.has(root)) named.set(root, declared);
  }
  const out = [];
  for (const declared of ctx.dimVars) {
    const root = ctx.dims.find(declared);
    if (roots.has(root) && !out.includes(declared)) out.push(declared);
  }
  for (const root of roots) {
    const name = named.get(root) ?? root;
    if (!out.includes(name) && !name.startsWith("#")) out.push(name);
  }
  return out;
}
function countsWithSize(ctx, nodes, defs) {
  const seen = /* @__PURE__ */ new Set();
  const visit = (node) => {
    if (node.k === "sym") {
      if (isWhole(ctx, node.name)) return true;
      const def = defs.get(node.name);
      if (!def || seen.has(node.name)) return false;
      seen.add(node.name);
      return visit(def);
    }
    return node.k === "bigop" ? visit(node.body) : childrenOf(node).some(visit);
  };
  return nodes.some(visit);
}

// src/core/value.ts
function scalar(v) {
  return { k: "s", v };
}
function isScalarVal(val) {
  return val.k === "s";
}
function isMatrixVal(val) {
  return val.k === "m";
}

// src/core/quadrature.ts
var GAUSS2 = {
  atoms: [rat(1), rat(-1)],
  weights: [rat(1, 2), rat(1, 2)],
  degree: 3
};
var GAUSS5 = {
  atoms: [rat(0), rat(1), rat(-1), rat(2), rat(-2)],
  weights: [rat(1, 2), rat(1, 6), rat(1, 6), rat(1, 12), rat(1, 12)],
  degree: 5
};
var GAUSS7 = {
  atoms: [rat(0), rat(1), rat(-1), rat(2), rat(-2), rat(3), rat(-3)],
  weights: [rat(7, 18), rat(1, 4), rat(1, 4), rat(1, 20), rat(1, 20), rat(1, 180), rat(1, 180)],
  degree: 7
};
var SIMPSON = {
  atoms: [rat(0), rat(1, 2), rat(1)],
  weights: [rat(1, 6), rat(2, 3), rat(1, 6)],
  degree: 3
};
var BOOLE = {
  atoms: [rat(0), rat(1, 4), rat(1, 2), rat(3, 4), rat(1)],
  weights: [rat(7, 90), rat(32, 90), rat(12, 90), rat(32, 90), rat(7, 90)],
  degree: 5
};
var BERNOULLI = {
  atoms: [rat(0), rat(1)],
  weights: [rat(1), rat(0)],
  degree: 0
};
function ruleFor(rule, degree) {
  const family = [GAUSS2, GAUSS5, GAUSS7];
  if (!family.includes(rule)) return rule;
  return family.find((r) => r.degree >= degree) ?? rule;
}
var NODE_BUDGET = 1e5;
function degreeInVar(node, name) {
  switch (node.k) {
    case "num":
      return 0;
    case "sym":
      return node.name === name ? 1 : 0;
    case "op": {
      switch (node.op) {
        case "add":
        case "sub":
          return Math.max(degreeInVar(node.args[0], name), degreeInVar(node.args[1], name));
        case "neg":
          return degreeInVar(node.args[0], name);
        case "mul":
        case "dot":
        case "cross":
        case "kron":
        case "had":
          return degreeInVar(node.args[0], name) + degreeInVar(node.args[1], name);
        case "div":
          return Infinity;
        case "pow": {
          const k = node.args[1]?.k === "num" ? node.args[1].value.n : Infinity;
          if (degreeInVar(node.args[0], name) === 0 && degreeInVar(node.args[1], name) === 0) return 0;
          return degreeInVar(node.args[0], name) * k;
        }
        case "T":
        case "tr":
        case "vec":
        case "diag":
        case "adj":
          return degreeInVar(node.args[0], name);
        case "det":
          return Infinity;
        case "inner":
          return degreeInVar(node.args[0], name) + degreeInVar(node.args[1], name);
        default:
          return Infinity;
      }
    }
    case "call":
      return Infinity;
    case "deriv":
      return Infinity;
    case "expect":
      return Infinity;
    case "bigop": {
      const body = degreeInVar(node.body, name);
      if (node.kind === "sum" || body === 0) return body;
      return Infinity;
    }
    case "block":
      return Infinity;
    case "piecewise":
      return Infinity;
    case "cond":
      return Infinity;
    case "raw":
      return Infinity;
  }
}
function evaluateExpectation(f, body, vars, evaluate) {
  const perVar = vars.map((v) => Math.pow(v.rule.atoms.length, Math.max(1, v.dim)));
  const total = perVar.reduce((n, k) => n * k, 1);
  if (total > NODE_BUDGET) {
    throw new Error("the quadrature would need too many nodes");
  }
  let acc = null;
  for (let index = 0; index < total; index++) {
    const values = /* @__PURE__ */ new Map();
    let weight = f.one;
    let rest = index;
    for (let v = 0; v < vars.length; v++) {
      const local = rest % perVar[v];
      rest = Math.floor(rest / perVar[v]);
      const rule = vars[v].rule;
      const k = rule.atoms.length;
      const dim = Math.max(1, vars[v].dim);
      const atoms = [];
      let local2 = local;
      for (let d = 0; d < dim; d++) {
        const i2 = local2 % k;
        local2 = Math.floor(local2 / k);
        atoms.push(rule.atoms[i2]);
        weight = f.mul(weight, f.fromRational(rule.weights[i2].n, rule.weights[i2].d));
      }
      values.set(vars[v].name, atomValue(f, vars[v], atoms));
    }
    const value = evaluate(body, values);
    const scaled = isScalarVal(value) ? scalar(f.mul(value.v, weight)) : { k: "m", m: matScale(f, weight, value.m) };
    acc = acc === null ? scaled : addValues(f, acc, scaled);
  }
  if (!acc) return scalar(f.zero);
  return acc;
}
function atomValue(f, v, atoms) {
  const z2 = { r: atoms.length, c: 1, d: atoms.map((a) => f.fromRational(a.n, a.d)) };
  if (v.root) {
    const product = matMul(f, v.root, z2);
    if (isScalarVal(v.mean)) {
      return { k: "m", m: matAdd(f, product, { r: product.r, c: 1, d: [v.mean.v] }) };
    }
    return { k: "m", m: matAdd(f, product, v.mean.m) };
  }
  if (v.bounds) {
    const [a, b] = v.bounds;
    const value = f.fromRational(atoms[0].n, atoms[0].d);
    const lo = f.fromRational(a.n, a.d);
    const hi = f.fromRational(b.n, b.d);
    const scaled = f.add(f.mul(lo, f.sub(f.one, value)), f.mul(hi, value));
    return isScalarVal(v.mean) ? scalar(scaled) : { k: "m", m: matScale(f, scaled, v.mean.m) };
  }
  return isScalarVal(v.mean) ? scalar(f.mul(v.mean.v, z2.d[0])) : v.mean;
}
function addValues(f, a, b) {
  if (isScalarVal(a) && isScalarVal(b)) return scalar(f.add(a.v, b.v));
  if (isMatrixVal(a) && isMatrixVal(b)) return { k: "m", m: matAdd(f, a.m, b.m) };
  if (isMatrixVal(a) && isScalarVal(b)) return { k: "m", m: matAdd(f, a.m, matScale(f, b.v, a.m)) };
  if (isScalarVal(a) && isMatrixVal(b)) return { k: "m", m: matAdd(f, matScale(f, a.v, b.m), b.m) };
  return a;
}

// src/core/fields/gfp.ts
var GFpField = class {
  name = "GF(p)";
  eps = 1e-9;
  zero = 0;
  one = 1;
  /** pi is not in a finite field, so this is a rational approximation of it */
  pi;
  p;
  /** structural discriminator, so a field is recognized even across a duplicate instance of this class */
  isGFp = true;
  constructor(p) {
    this.p = p;
    this.pi = this.mul(314159265, this.inv(1e8));
  }
  /** Reduce to the canonical representative in [0, p). */
  mod(a) {
    const r = a % this.p;
    return r < 0 ? r + this.p : r;
  }
  add(a, b) {
    const r = a + b;
    return r >= this.p ? r - this.p : r;
  }
  sub(a, b) {
    const r = a - b;
    return r < 0 ? r + this.p : r;
  }
  neg(a) {
    return a === 0 ? 0 : this.p - a;
  }
  mul(a, b) {
    const p = this.p;
    const hi = b >>> 16 & 65535;
    const lo = b & 65535;
    const t = a * hi % p * 65536 + a * lo;
    return this.mod(t);
  }
  inv(a) {
    if (a === 0) throw new Error("inverse of zero in GF(p)");
    let result = 1;
    let base2 = a;
    let e = this.p - 2;
    while (e > 0) {
      if (e & 1) result = this.mul(result, base2);
      base2 = this.mul(base2, base2);
      e = Math.floor(e / 2);
    }
    return result;
  }
  div(a, b) {
    return this.mul(a, this.inv(b));
  }
  fromRational(n, d) {
    const nn = this.mod(n);
    if (d === 1) return nn;
    const dd = this.mod(d);
    if (dd === 0) throw new Error("rational with denominator 0 mod p");
    return this.mul(nn, this.inv(dd));
  }
  isZero(a) {
    return a === 0;
  }
  eq(a, b) {
    return a === b;
  }
  cmp(a, b) {
    return a === b ? 0 : a < b ? -1 : 1;
  }
  abs(_a2) {
    return this.transcendental("abs");
  }
  transcendental(op) {
    throw new Error(`${op} is not available in GF(p); this step needs numeric mode`);
  }
  sqrt(_a2) {
    return this.transcendental("sqrt");
  }
  exp(_a2) {
    return this.transcendental("exp");
  }
  log(_a2) {
    return this.transcendental("log");
  }
  sin(_a2) {
    return this.transcendental("sin");
  }
  cos(_a2) {
    return this.transcendental("cos");
  }
  tanh(_a2) {
    return this.transcendental("tanh");
  }
  toNumber(a) {
    return a;
  }
  random(rng) {
    const hi = Math.floor(rng() * 65536) % 65536;
    const lo = Math.floor(rng() * 65536) % 65536;
    return (hi * 65536 + lo) % this.p;
  }
  normal(_rng) {
    throw new Error("GF(p) has no normal distribution");
  }
};
var P1 = 2147483647;
var P2 = 2147483629;
function isGFpField(f) {
  return typeof f?.isGFp === "boolean" && f.isGFp === true;
}

// src/core/fields/gfp2.ts
var GFp2Field = class {
  name = "GF(p^2)";
  eps = 1e-9;
  /** the base field, doing the exact arithmetic */
  base;
  p;
  zero;
  one;
  /** the element i */
  i;
  /** a rational image of pi, as the field can represent one */
  pi;
  /** structural discriminator, so a field is recognized even across a duplicate instance of this class */
  isGFp2 = true;
  constructor(p) {
    this.base = new GFpField(p);
    this.p = p;
    this.zero = { a: this.base.zero, b: this.base.zero };
    this.one = { a: this.base.one, b: this.base.zero };
    this.i = { a: this.base.zero, b: this.base.one };
    this.pi = { a: this.base.fromRational(314159265, 1e8), b: this.base.zero };
  }
  add(x2, y) {
    return { a: this.base.add(x2.a, y.a), b: this.base.add(x2.b, y.b) };
  }
  sub(x2, y) {
    return { a: this.base.sub(x2.a, y.a), b: this.base.sub(x2.b, y.b) };
  }
  neg(x2) {
    return { a: this.base.neg(x2.a), b: this.base.neg(x2.b) };
  }
  mul(x2, y) {
    const ac = this.base.mul(x2.a, y.a);
    const bd = this.base.mul(x2.b, y.b);
    const ad = this.base.mul(x2.a, y.b);
    const bc = this.base.mul(x2.b, y.a);
    return { a: this.base.sub(ac, bd), b: this.base.add(ad, bc) };
  }
  /** The complex conjugate: a + bi becomes a - bi. */
  conj(x2) {
    return { a: x2.a, b: this.base.neg(x2.b) };
  }
  /** The norm a^2 + b^2, as a base field element. */
  norm(x2) {
    const aa = this.base.mul(x2.a, x2.a);
    const bb = this.base.mul(x2.b, x2.b);
    return { a: this.base.add(aa, bb), b: this.base.zero };
  }
  inv(x2) {
    if (this.isZero(x2)) throw new Error("inverse of zero in GF(p^2)");
    const n = this.norm(x2);
    const invNorm = this.base.inv(n.a);
    const c = this.conj(x2);
    return { a: this.base.mul(c.a, invNorm), b: this.base.mul(c.b, invNorm) };
  }
  div(x2, y) {
    return this.mul(x2, this.inv(y));
  }
  fromRational(n, d) {
    return { a: this.base.fromRational(n, d), b: this.base.zero };
  }
  isZero(x2) {
    return this.base.isZero(x2.a) && this.base.isZero(x2.b);
  }
  eq(x2, y) {
    return this.base.eq(x2.a, y.a) && this.base.eq(x2.b, y.b);
  }
  /** A consistent but arbitrary order; this field has none. Used where a stable pivot is needed. */
  cmp(x2, y) {
    if (this.base.cmp(x2.a, y.a) !== 0) return this.base.cmp(x2.a, y.a);
    return this.base.cmp(x2.b, y.b);
  }
  abs(_x) {
    throw new Error("abs is not available in GF(p^2); this step needs an ordered field");
  }
  sqrt(_x) {
    throw new Error("sqrt is not available in GF(p^2)");
  }
  exp(_x) {
    throw new Error("exp is not available in GF(p^2)");
  }
  log(_x) {
    throw new Error("log is not available in GF(p^2)");
  }
  sin(_x) {
    throw new Error("sin is not available in GF(p^2)");
  }
  cos(_x) {
    throw new Error("cos is not available in GF(p^2)");
  }
  tanh(_x) {
    throw new Error("tanh is not available in GF(p^2)");
  }
  toNumber(x2) {
    return this.base.toNumber(x2.a);
  }
  random(rng) {
    return { a: this.base.random(rng), b: this.base.random(rng) };
  }
  normal(_rng) {
    throw new Error("GF(p^2) has no normal distribution");
  }
  pow(x2, k) {
    let acc = this.one;
    let base2 = x2;
    let e = k;
    while (e > 0) {
      if (e & 1) acc = this.mul(acc, base2);
      base2 = this.mul(base2, base2);
      e = Math.floor(e / 2);
    }
    return acc;
  }
};
var P1_2 = 2147483647;
var P2_2 = 2147483587;
function isGFp2Field(f) {
  return typeof f?.isGFp2 === "boolean" && f.isGFp2 === true;
}

// src/core/verdict/shared.ts
function collectSymbols(node, into) {
  if (!node) return;
  if (node.k === "sym") into.add(node.name);
  for (const child of childrenOf(node)) collectSymbols(child, into);
}
function rawReason(node) {
  if (!node) return void 0;
  if (node.k === "raw") return node.text;
  switch (node.k) {
    case "op":
    case "call":
      for (const a of node.args) {
        const r = rawReason(a);
        if (r) return r;
      }
      return void 0;
    case "deriv":
      return rawReason(node.f);
    case "expect":
      for (const a of node.args) {
        const r = rawReason(a);
        if (r) return r;
      }
      return void 0;
    case "bigop":
      return rawReason(node.lo ?? void 0) ?? rawReason(node.hi ?? void 0) ?? rawReason(node.body);
    case "block":
      for (const row of node.rows) {
        for (const cell of row) {
          const r = rawReason(cell);
          if (r) return r;
        }
      }
      return void 0;
    default:
      return void 0;
  }
}
function freeVariables(step) {
  const out = /* @__PURE__ */ new Set();
  const add2 = (node) => {
    if (node && node.k === "deriv") {
      for (const w of node.wrt) if (w.k === "sym") out.add(w.name);
    }
  };
  add2(step.lhs);
  add2(step.rhs);
  if (step.premise) {
    add2(step.premise.lhs);
    add2(step.premise.rhs);
  }
  if (step.conclusion) {
    add2(step.conclusion.lhs);
    add2(step.conclusion.rhs);
  }
  return out;
}
function stepNodes(step) {
  const out = [];
  if (step.lhs) out.push(step.lhs);
  if (step.rhs) out.push(step.rhs);
  if (step.premise?.lhs) out.push(step.premise.lhs);
  if (step.premise?.rhs) out.push(step.premise.rhs);
  if (step.conclusion?.lhs) out.push(step.conclusion.lhs);
  if (step.conclusion?.rhs) out.push(step.conclusion.rhs);
  return out;
}
function defNameOf(lhs, ctx) {
  if (!lhs) return void 0;
  if (lhs.k === "sym") {
    const caret = lhs.name.lastIndexOf("^");
    if (caret >= 0 && /^[+-]?[\d.]/.test(lhs.name.slice(caret + 1))) return void 0;
    return lhs.name;
  }
  if (lhs.k === "call") {
    const decl = ctx.decls.get(lhs.fn);
    if (decl && decl.kind === "function") return lhs.fn;
    if (DEFAULT_FUNCTIONS.has(lhs.fn) || /^(normal|uniform)Density$|^norm(1|Inf)$|^(factorial|binom)$/.test(lhs.fn)) return void 0;
    return lhs.fn;
  }
  return void 0;
}
function isFunctionName(ctx, name) {
  const decl = ctx.decls.get(name);
  return decl?.kind === "function";
}
function hasExpectation(step) {
  const check2 = (node) => {
    if (!node) return false;
    if (node.k === "expect") return true;
    if (node.k === "op" || node.k === "call") return node.args.some(check2);
    if (node.k === "deriv") return check2(node.f);
    if (node.k === "bigop") return check2(node.body);
    if (node.k === "block") return node.rows.flat().some(check2);
    return false;
  };
  return stepNodes(step).some(check2);
}
function fieldClose(field, a, b) {
  if (isGFpField(field)) return field.eq(a, b);
  const x2 = field.toNumber(a);
  const y = field.toNumber(b);
  const scale = Math.max(1, Math.abs(x2), Math.abs(y));
  return Math.abs(x2 - y) <= 1e-12 * scale;
}
function settingKey(setting) {
  return [...setting.entries()].map(([k, v]) => `${k}=${v}`).join(",");
}
function isSingular(field, m) {
  if (m.r !== m.c) return false;
  try {
    matInv(field, m);
    return false;
  } catch {
    return true;
  }
}
function singularByDesign(props, r, c, corner) {
  const has = (target) => props.some((x2) => typeof x2 === "string" && x2 === target);
  if (has("zero")) return true;
  if (has("idem") || has("proj")) {
    const rank = corner === 0 ? Math.min(r, c) : Math.max(1, Math.min(r, c) - 1);
    return rank < Math.min(r, c);
  }
  if (has("skew")) return r === c && r % 2 === 1;
  return false;
}
function valuesEqual(field, a, b) {
  if (a.k === "s" && b.k === "s") return field.eq(a.v, b.v);
  if (a.k === "m" && b.k === "s" && a.m.r === 1 && a.m.c === 1) return field.eq(a.m.d[0], b.v);
  if (a.k === "s" && b.k === "m" && b.m.r === 1 && b.m.c === 1) return field.eq(a.v, b.m.d[0]);
  if (a.k === "m" && b.k === "m") {
    if (a.m.r !== b.m.r || a.m.c !== b.m.c) return false;
    for (let i2 = 0; i2 < a.m.d.length; i2++) if (!field.eq(a.m.d[i2], b.m.d[i2])) return false;
    return true;
  }
  return false;
}
function sampledNames(step, defs, free = /* @__PURE__ */ new Set()) {
  const names = /* @__PURE__ */ new Set();
  for (const node of stepNodes(step)) collectSymbols(node, names);
  for (const name of [...names]) {
    const def = defs.get(name);
    if (def) collectSymbols(def, names);
  }
  for (const name of [...names]) {
    const parts = indexedName(name);
    if (parts) names.add(parts.base);
  }
  return [...names].filter((name) => !(defs.has(name) && !free.has(name)));
}
function sampleFor(ctx, step, defs, setting, sampler, free = /* @__PURE__ */ new Set(), variety = 0) {
  const values = /* @__PURE__ */ new Map();
  const quad = /* @__PURE__ */ new Map();
  const ints = /* @__PURE__ */ new Map();
  const names = sampledNames(step, defs, free);
  const pegs = new Map(names.map((n, i2) => [n, i2]));
  for (const name of names) {
    if (values.has(name)) continue;
    const info = ctx.symbols.get(name);
    if (!info) continue;
    if (info.props.some((p) => p === "component")) continue;
    const peg = pegs.get(name) ?? 0;
    if (info.ty.t === "rv") {
      const dist = info.ty.dist;
      const f = sampler.field;
      const literalNumber = (text) => {
        const match = text.trim().match(/^(-?\d+)(?:\/(\d+))?$/);
        if (!match) return null;
        const denominator = match[2] ? Number(match[2]) : 1;
        if (!denominator) return null;
        return [Number(match[1]), denominator];
      };
      const sigma = dist.kind === "normal" ? dist.sigma : "";
      const identityLiteral = sigma === "I" || sigma === "1";
      const muLiteral = dist.kind === "normal" && dist.mu.trim() !== "0" ? literalNumber(dist.mu) : null;
      const sigmaLiteral = dist.kind === "normal" && !identityLiteral ? literalNumber(sigma) : null;
      const size = info.ty.of.t === "mat" ? dimSizeOf(ctx, info.ty.of.r, setting) : 1;
      if (muLiteral !== null && size !== 1) return "unknown";
      if (sigmaLiteral !== null) return "unknown";
      let mean;
      if (dist.kind === "normal" && dist.mu !== "0") {
        if (muLiteral !== null) {
          mean = { k: "m", m: { r: 1, c: 1, d: [f.fromRational(muLiteral[0], muLiteral[1])] } };
        } else {
          const existing = values.get(dist.mu);
          if (existing) {
            mean = existing;
          } else {
            mean = { k: "m", m: sampler.sampleGeneral(size, 1) };
            values.set(dist.mu, mean);
          }
        }
      } else if (dist.kind === "normal") {
        const f02 = sampler.field;
        mean = { k: "m", m: { r: size, c: 1, d: new Array(size).fill(f02.zero) } };
      } else {
        mean = { k: "m", m: sampler.sampleGeneral(size, 1) };
      }
      const root = dist.kind === "normal" && identityLiteral ? { r: size, c: size, d: Array.from({ length: size * size }, (_, i2) => Math.floor(i2 / size) === i2 % size ? f.one : f.zero) } : sampler.sampleGeneral(size, size);
      const f0 = sampler.field;
      if (dist.kind === "normal" && !identityLiteral) {
        values.set(dist.sigma, { k: "m", m: matMul(f0, root, transpose(root)) });
      }
      const z2 = sampler.sampleGeneral(size, 1);
      const meanMat = isMatrixVal(mean) ? mean.m : { r: size, c: 1, d: new Array(size).fill(f.zero) };
      values.set(name, { k: "m", m: matAdd(f, meanMat, matMul(f, root, z2)) });
      values.set(`__mean_${name}`, mean);
      quad.set(name, { name, mean, root, dim: size, rule: GAUSS7 });
      continue;
    }
    if (info.ty.t === "scalar" && isWhole(ctx, name)) {
      const size = dimSizeOf(ctx, { v: name }, setting);
      ints.set(name, size);
      values.set(name, scalar(sampler.field.fromRational(size, 1)));
      continue;
    }
    const constant = info.ty.t === "scalar" && !ctx.decls.has(name) ? constantValue(sampler.field, name) : null;
    if (constant) {
      values.set(name, constant);
      continue;
    }
    const drawn = instance(name, info, variety, peg);
    if (drawn === "unknown") return "unknown";
    if (drawn) values.set(name, drawn);
  }
  function instance(name, info, corner, peg) {
    if (info.ty.t === "scalar") {
      return scalar(
        info.props.some((p) => p === "pos") ? sampler.samplePositiveScalar() : sampler.sampleScalar(corner, peg)
      );
    }
    if (info.ty.t !== "mat") return null;
    const r = dimSizeOf(ctx, info.ty.r, setting);
    const c = dimSizeOf(ctx, info.ty.c, setting);
    const forced = singularByDesign(info.props, r, c, corner >> peg & 1);
    for (let attempt = 0; attempt < 20; attempt++) {
      const val = sampler.sample({ name, r, c, props: info.props, variety: corner >> peg & 1 });
      if (!val) continue;
      if (val.k === "m" && !forced && isSingular(sampler.field, val.m)) continue;
      return val;
    }
    return "unknown";
  }
  const written = new Map(names.map((name) => [memberName(name, () => void 0), name]));
  for (const name of names) if (!isFreeIn(step, defs, name)) values.delete(name);
  let members = 0;
  const draw = (name, key) => {
    const known = values.get(written.get(key) ?? key);
    if (known) return known;
    const info = ctx.symbols.get(name);
    const parent = ctx.symbols.get(indexedName(name)?.base ?? "");
    if (!info || parent?.ty.t === "mat" && !ctx.decls.has(name)) return null;
    const val = instance(name, info, variety, members++ % 3);
    if (!val || val === "unknown") return null;
    values.set(key, val);
    return val;
  };
  return { values, quad, ints, draw };
}
function bindSample(env, sample) {
  for (const [name, value] of sample.values) env.values.set(name, value);
  for (const [name, value] of sample.quad) env.quad.set(name, value);
  for (const [name, value] of sample.ints) env.ints.set(name, value);
  env.draw = sample.draw;
}
function constantValue(field, name) {
  if (isGFpField(field) || isGFp2Field(field)) return null;
  if (name === "e") return scalar(field.exp(field.one));
  if (name === "\\pi") return scalar(field.pi);
  return null;
}
function isFreeIn(step, defs, name) {
  if (!indexedName(name)) return true;
  const visit = (node, bound) => {
    if (node.k === "sym") return node.name === name && !mentionsIndex(name, (letter) => bound.has(letter));
    const inner2 = node.k === "bigop" ? /* @__PURE__ */ new Set([...bound, node.idx]) : bound;
    return childrenOf(node).some((child) => visit(child, inner2));
  };
  return [...stepNodes(step), ...defs.values()].some((node) => visit(node, /* @__PURE__ */ new Set()));
}
function collectAssumptions(ctx, step) {
  const out = /* @__PURE__ */ new Set();
  for (const name of step.symbols) {
    const info = ctx.symbols.get(name);
    if (!info) continue;
    if (isWhole(ctx, name)) {
      out.add(`${info.display || name} is a whole number, checked at the sizes listed and not for every one`);
      continue;
    }
    if (info.assumption) out.add(info.assumption);
    const props = info.props.map((p) => typeof p === "string" ? PROP_WORDS2[p] : p && "rank" in p ? `of rank ${p.rank}` : null).filter((p) => Boolean(p));
    const alreadySaid = info.props.every(
      (p) => typeof p === "string" && (p === "ident" || p === "zero" || p === "ones")
    );
    if (props.length && !(info.assumption && alreadySaid)) {
      out.add(`${info.display || name} is ${props.join(" and ")}`);
    }
  }
  if (!out.size) out.add("every symbol was declared");
  return [...out];
}
function collectDimVars(ctx, step, defs) {
  const lhs = step.lhs;
  const rhs = step.rhs;
  if (step.premise?.lhs || step.conclusion?.lhs) {
    return collectDimVarsFor(ctx, step.conclusion?.lhs ?? lhs, step.conclusion?.rhs ?? rhs, defs);
  }
  return collectDimVarsFor(ctx, lhs, rhs, defs);
}
function buildCounterexample(_ctx, _step, setting, sampled, lhs, rhs, field) {
  const dims = {};
  for (const [k, v] of setting) dims[k] = v;
  const residues = {};
  for (const [name, val] of sampled) {
    residues[name] = val.k === "s" ? val.v : val.m.d;
  }
  const lhsVal = lhs.k === "s" ? lhs.v : lhs.m.d;
  const rhsVal = rhs.k === "s" ? rhs.v : rhs.m.d;
  const diff = lhs.k === "s" && rhs.k === "s" ? field.sub(lhs.v, rhs.v) : lhs.k === "m" && rhs.k === "m" ? lhs.m.d.map((x2, i2) => field.sub(x2, rhs.m.d[i2])) : null;
  return {
    dims,
    values: {},
    lhs: null,
    rhs: null,
    diff: null,
    numpy: "",
    julia: "",
    matlab: "",
    debug: { residues, lhs: lhsVal, rhs: rhsVal, diff }
  };
}
function asScalar(_field, val) {
  if (isScalarVal(val)) return val.v;
  if (val.m.r === 1 && val.m.c === 1) return val.m.d[0];
  return null;
}
var PROP_WORDS2 = {
  sym: "symmetric",
  spd: "symmetric positive definite",
  psd: "symmetric positive semi definite",
  orth: "orthogonal",
  rot: "a rotation",
  diag: "diagonal",
  triu: "upper triangular",
  tril: "lower triangular",
  skew: "skew symmetric",
  idem: "idempotent",
  proj: "a projector",
  unit: "unit length",
  unitary: "unitary",
  complex: "complex",
  hermitian: "Hermitian",
  stoch: "stochastic",
  pos: "positive",
  int: "an integer",
  ident: "the identity",
  zero: "zero",
  ones: "ones"
};

// src/core/verdict/plan.ts
function planMode(step, ctx, defs) {
  const nodes = [];
  if (step.lhs) nodes.push(step.lhs);
  if (step.rhs) nodes.push(step.rhs);
  for (const node of nodes) {
    if (!isRational(node, ctx, defs, /* @__PURE__ */ new Set())) return "numeric";
  }
  return "exact";
}
function isRational(node, ctx, defs, seen) {
  switch (node.k) {
    case "num":
      return true;
    case "sym": {
      const def = defs.get(node.name);
      if (def) {
        if (seen.has(node.name)) return true;
        seen.add(node.name);
        return isRational(def, ctx, defs, seen);
      }
      const info = ctx.symbols.get(node.name);
      if (info && info.ty.t === "rv") return false;
      return true;
    }
    case "op": {
      if (node.op === "abs" || node.op === "sqrtm") return false;
      if (node.op === "norm" || node.op === "normF") return false;
      if (node.op === "dagger" || node.op === "conj") return node.args.every((a) => isRational(a, ctx, defs, seen));
      if (node.op === "pow" && node.args[1] && !isWholeNode(ctx, node.args[1])) return false;
      return node.args.every((a) => isRational(a, ctx, defs, seen));
    }
    case "call": {
      const def = defs.get(node.fn);
      if (def) return isRational(def, ctx, defs, seen);
      return node.fn === "det" || node.fn === "tr" || node.fn === "trace" || node.fn === "var" || node.fn === "cov" || node.fn === "conj" || node.fn === "binom" || node.fn === "factorial";
    }
    case "deriv":
      return isRational(node.f, ctx, defs, seen);
    case "expect":
      return true;
    case "bigop":
      return (!node.lo || isRational(node.lo, ctx, defs, seen)) && (!node.hi || isRational(node.hi, ctx, defs, seen)) && isRational(node.body, ctx, defs, seen);
    case "block":
      return node.rows.every((row) => row.every((cell) => isRational(cell, ctx, defs, seen)));
    case "piecewise":
      return false;
    case "cond":
      return isRational(node.lhs, ctx, defs, seen) && isRational(node.rhs, ctx, defs, seen);
    case "raw":
      return false;
  }
}
function cornerCount(step, ctx, defs) {
  let k = 0;
  for (const name of sampledNames(step, defs)) {
    const info = ctx.symbols.get(name);
    if (!info || info.ty.t !== "mat") continue;
    const has = (target) => info.props.some((x2) => typeof x2 === "string" && x2 === target);
    if (has("orth") || has("idem") || has("proj") || has("rot")) k++;
  }
  return k;
}
function sizeSettings(dimVars, counted = false) {
  if (dimVars.length === 0) return [/* @__PURE__ */ new Map()];
  if (counted) {
    const steps = [1, 5, 7, 11];
    return Array.from({ length: 12 }, (_, t) => new Map(dimVars.map((v, i2) => [v, 2 + (t * steps[i2 % 4] + i2) % 12])));
  }
  if (dimVars.length === 1) {
    return [2, 3, 4].map((n) => /* @__PURE__ */ new Map([[dimVars[0], n]]));
  }
  if (dimVars.length === 2) {
    const [a, b] = dimVars;
    return [
      /* @__PURE__ */ new Map([[a, 3], [b, 2]]),
      /* @__PURE__ */ new Map([[a, 2], [b, 3]]),
      /* @__PURE__ */ new Map([[a, 4], [b, 3]])
    ];
  }
  const cycle = [2, 3, 4, 5];
  const out = [];
  for (let shift = 0; shift < 3; shift++) {
    const m = /* @__PURE__ */ new Map();
    dimVars.forEach((v, i2) => m.set(v, cycle[(i2 + shift) % cycle.length]));
    out.push(m);
  }
  return out;
}
function rowUsesComplexNumbers(ctx, step) {
  const walkAll = (node) => {
    const out = [];
    const stack = [node];
    while (stack.length) {
      const n = stack.pop();
      out.push(n);
      if ("args" in n && Array.isArray(n.args)) {
        for (const arg of n.args) stack.push(arg);
      }
      if (n.k === "bigop") {
        stack.push(n.body);
        if (n.lo) stack.push(n.lo);
        if (n.hi) stack.push(n.hi);
      }
      if (n.k === "deriv") {
        stack.push(n.f);
        for (const w of n.wrt) stack.push(w);
      }
      if (n.k === "block") for (const row of n.rows) for (const cell of row) stack.push(cell);
      if (n.k === "expect") for (const arg of n.args) stack.push(arg);
    }
    return out;
  };
  for (const node of [step.lhs, step.rhs]) {
    if (!node) continue;
    for (const n of walkAll(node)) {
      if (n.k === "op" && (n.op === "dagger" || n.op === "conj")) return true;
      if (n.k === "call" && n.fn === "conj") return true;
    }
  }
  for (const [, info] of ctx.symbols) {
    if (info.props.some((p) => p === "unitary" || p === "complex")) return true;
  }
  return false;
}

// src/core/prng.ts
function sfc32(a, b, c, d) {
  let s0 = a >>> 0;
  let s1 = b >>> 0;
  let s2 = c >>> 0;
  let s3 = d >>> 0;
  return function next() {
    s0 >>>= 0;
    s1 >>>= 0;
    s2 >>>= 0;
    s3 >>>= 0;
    let t = s0 + s0 | 0;
    s0 = s1 ^ s1 >>> 9;
    s1 = s2 + (s2 << 3) | 0;
    s2 = s2 << 21 | s2 >>> 11;
    s3 = s3 + 1 | 0;
    t = t + s3 | 0;
    s2 = s2 + t | 0;
    const r = (t >>> 0) / 4294967296;
    return r;
  };
}
function hashString(text) {
  let h = 2166136261;
  for (let i2 = 0; i2 < text.length; i2++) {
    h ^= text.charCodeAt(i2);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function hashSeed(...parts) {
  let h = 2654435769;
  for (const part of parts) {
    const text = typeof part === "number" ? part.toString(36) : part;
    h = Math.imul(h ^ hashString(text), 2246822507) >>> 0 ^ h >>> 13;
    h = h >>> 0;
  }
  return h >>> 0;
}
function rngFor(...parts) {
  const h = hashSeed(...parts);
  return sfc32(h, h ^ 2654435769, h ^ 2246822507, h ^ 3266489909);
}
function randField(rng, p) {
  const hi = Math.floor(rng() * 65536) % 65536;
  const lo = Math.floor(rng() * 65536) % 65536;
  return (hi * 65536 + lo) % p;
}

// src/core/sample.ts
var Sampler = class {
  field;
  rng;
  constructor(field, rng) {
    this.field = field;
    this.rng = rng;
  }
  /** Samples one symbol. Returns null when the constraints cannot be met. */
  sample(spec) {
    const { r, c, props } = spec;
    const has = (p) => props.some((x2) => typeof x2 === "string" ? x2 === p : false);
    if (has("ident")) return { k: "m", m: identity(r, this.field.one, this.field.zero) };
    if (has("zero")) return { k: "m", m: zeros(r, c, this.field.zero) };
    if (has("ones")) return { k: "m", m: this.mat(r, c, () => this.field.one) };
    if (has("rot")) return { k: "m", m: this.sampleOrthogonal(r, false) };
    if (has("orth")) return { k: "m", m: this.sampleOrthogonal(r, (spec.variety & 1) === 1) };
    if (has("idem") || has("proj")) {
      const rank = (spec.variety & 1) === 0 ? Math.min(r, c) : Math.max(1, Math.min(r, c) - 1);
      return { k: "m", m: this.sampleIdempotent(r, c, rank) };
    }
    if (has("unit")) return { k: "m", m: this.sampleUnit(r, c) };
    if (has("unitary")) return { k: "m", m: this.sampleUnitary(r, spec.variety) };
    if (has("stoch")) return { k: "m", m: this.sampleStochastic(r, c) };
    if (has("diag")) return { k: "m", m: this.sampleDiagonal(r, c) };
    if (has("triu")) return { k: "m", m: this.sampleTriangular(r, c, true) };
    if (has("tril")) return { k: "m", m: this.sampleTriangular(r, c, false) };
    if (has("skew")) return { k: "m", m: this.sampleSkew(r, c) };
    if (has("spd") && !isGFpField(this.field)) {
      const f = this.field;
      const b = this.sampleGeneral(r, r);
      const bb = matMul(f, b, transpose(b));
      const eye = identity(r, f.one, f.zero);
      const scaled = matScale(f, f.fromRational(r, 1), eye);
      return { k: "m", m: matAdd(f, bb, scaled) };
    }
    if (has("sym") || has("spd") || has("psd")) return { k: "m", m: this.sampleSymmetric(r, c) };
    return { k: "m", m: this.sampleGeneral(r, c) };
  }
  mat(r, c, f) {
    const d = new Array(r * c);
    for (let i2 = 0; i2 < r; i2++) for (let j = 0; j < c; j++) d[i2 * c + j] = f(i2, j);
    return { r, c, d };
  }
  /** A GFp2 matrix, built by a generator. */
  matG(r, c, f) {
    const d = new Array(r * c);
    for (let i2 = 0; i2 < r; i2++) for (let j = 0; j < c; j++) d[i2 * c + j] = f(i2, j);
    return { r, c, d };
  }
  /** One random element of the field. */
  element() {
    const f = this.field;
    if (isGFpField(f)) return randField(this.rng, f.p);
    if (f instanceof GFp2Field) return f.random(this.rng);
    return f.normal(this.rng);
  }
  norm() {
    const f = this.field;
    if (f instanceof GFp2Field) return f.random(this.rng);
    return f.normal(this.rng);
  }
  /** iid entries. */
  sampleGeneral(r, c) {
    return this.mat(r, c, () => this.element());
  }
  /** The upper triangle is mirrored. */
  sampleSymmetric(r, c) {
    const upper = this.sampleGeneral(r, c);
    return this.mat(r, c, (i2, j) => i2 <= j ? upper.d[i2 * c + j] : upper.d[j * c + i2]);
  }
  /** A diagonal matrix. */
  sampleDiagonal(r, c) {
    return this.mat(r, c, (i2, j) => i2 === j ? this.element() : this.field.zero);
  }
  /** Upper or lower triangular. */
  sampleTriangular(r, c, upper) {
    return this.mat(r, c, (i2, j) => {
      if (i2 === j) return this.element();
      const inUpper = i2 < j;
      return inUpper === upper ? this.element() : this.field.zero;
    });
  }
  /** Skew symmetric: the transpose is the negative. */
  sampleSkew(r, c) {
    const f = this.field;
    const upper = this.sampleGeneral(r, c);
    return this.mat(r, c, (i2, j) => i2 === j ? f.zero : i2 < j ? upper.d[i2 * c + j] : f.neg(upper.d[j * c + i2]));
  }
  /**
   * An orthogonal matrix.
   *
   * Over a finite field the Cayley transform is exact: Q = (I - S)(I + S)^-1
   * with S skew gives Q^T Q = I as an identity, not as an approximation.
   *
   * The component is a corner (section 3.1 of the review): with the
   * reflection flag false this is a rotation and its determinant is one,
   * with it true ONE column is negated, which flips the determinant and
   * keeps the orthogonality. Both corners of O(n) have to be drawn, or an
   * identity about det(Q) is decided by half the truth.
   */
  sampleOrthogonal(n, reflect = false) {
    const f = this.field;
    if (isGFpField(f)) {
      const g = f;
      const s = this.sampleSkew(n, n);
      const eye = identity(n, g.one, g.zero);
      const plus = matAdd(g, eye, s);
      const minus = matSub(g, eye, s);
      const inv = matInv(g, plus);
      const q2 = matMul(g, minus, inv);
      if (!reflect) return q2;
      return this.mat(n, n, (i2, j) => j === 0 ? g.neg(q2.d[i2 * n]) : q2.d[i2 * n + j]);
    }
    const q = this.qrHaar(this.sampleGeneral(n, n));
    if (!reflect) return q;
    return this.mat(n, n, (i2, j) => j === 0 ? f.neg(q.d[i2 * n]) : q.d[i2 * n + j]);
  }
  /** Gram-Schmidt with the sign correction, which gives a Haar measure. */
  qrHaar(a) {
    const f = this.field;
    const n = a.r;
    let cols = [];
    for (let j = 0; j < n; j++) {
      const v = { r: n, c: 1, d: new Array(n) };
      for (let i2 = 0; i2 < n; i2++) v.d[i2] = a.d[i2 * n + j];
      cols.push(v);
    }
    for (let pass = 0; pass < 2; pass++) {
      const next = [];
      for (let j = 0; j < n; j++) {
        const v = { r: n, c: 1, d: [...cols[j].d] };
        for (const q of next) {
          let proj = f.zero;
          for (let i2 = 0; i2 < n; i2++) proj = f.add(proj, f.mul(q.d[i2], v.d[i2]));
          for (let i2 = 0; i2 < n; i2++) v.d[i2] = f.sub(v.d[i2], f.mul(proj, q.d[i2]));
        }
        let norm = f.zero;
        for (let i2 = 0; i2 < n; i2++) norm = f.add(norm, f.mul(v.d[i2], v.d[i2]));
        let scale = f.sqrt(norm);
        if (f.toNumber(scale) < 1e-9) scale = f.one;
        if (f.toNumber(v.d[n - 1]) < 0) scale = f.neg(scale);
        for (let i2 = 0; i2 < n; i2++) v.d[i2] = f.div(v.d[i2], scale);
        next.push(v);
      }
      cols = next;
    }
    return this.mat(n, n, (i2, j) => cols[j].d[i2]);
  }
  /** An idempotent matrix of the given rank: U (V^T U)^-1 V^T. */
  sampleIdempotent(r, c, rank) {
    const f = this.field;
    const k = rank;
    const u = this.sampleGeneral(r, k);
    const v = this.sampleGeneral(c, k);
    const vtu = matMul(f, transpose(v), u);
    const inv = matInv(f, vtu);
    return matMul(f, matMul(f, u, inv), transpose(v));
  }
  /**
   * A random unitary matrix over GF(p^2).
   *
   * The Cayley form of a unitary matrix: for a skew-Hermitian S (S* = -S),
   * the matrix U = (I - S)(I + S)^{-1} is unitary whenever I + S is
   * invertible. S = A - A* for a random complex A is skew-Hermitian, and
   * I + S is invertible with overwhelming probability; S is redrawn when it
   * is not. Over the reals this recipe gives a rotation-like orthogonal
   * matrix, but unitary matrices over GF(p^2) are what this prop declares.
   */
  sampleUnitary(n, variety = 0) {
    const f = this.field;
    if (isGFpField(f)) {
      return this.sampleOrthogonal(n, (variety & 1) === 1);
    }
    if (!(f instanceof GFp2Field)) {
      return this.sampleOrthogonal(n, false);
    }
    const f2 = f;
    const rng = this.rng;
    const c1 = f2.one;
    const c0 = f2.zero;
    for (let attempt = 0; attempt < 40; attempt++) {
      const a = this.matG(n, n, () => f2.random(rng));
      const aDag = this.matG(n, n, (i2, j) => f2.conj(a.d[j * n + i2]));
      const s = this.matG(n, n, (i2, j) => f2.sub(a.d[i2 * n + j], aDag.d[i2 * n + j]));
      const eye = identity(n, c1, c0);
      const plus = matAdd(f2, eye, s);
      let inv;
      try {
        inv = matInv(f2, plus);
      } catch {
        continue;
      }
      const minus = matSub(f2, eye, s);
      const u = matMul(f2, minus, inv);
      if ((variety & 1) === 1) {
        return this.mat(n, n, (i2, j) => j === 0 ? f2.neg(u.d[i2 * n]) : u.d[i2 * n + j]);
      }
      return u;
    }
    return this.mat(n, n, (i2, j) => i2 === j ? f.one : f.zero);
  }
  /** A unit vector: a normalized Gaussian, or a stereographic point. */
  sampleUnit(r, c) {
    const f = this.field;
    if (isGFpField(f)) {
      const k = Math.max(r - 1, 0);
      const t = this.sampleGeneral(k, c);
      const sq = new Array(c).fill(f.zero);
      const inv = new Array(c);
      for (let j = 0; j < c; j++) {
        let s2 = f.zero;
        for (let i2 = 0; i2 < k; i2++) s2 = f.add(s2, f.mul(t.d[i2 * c + j], t.d[i2 * c + j]));
        sq[j] = s2;
        inv[j] = f.inv(f.add(s2, f.one));
      }
      return this.mat(r, c, (i2, j) => {
        if (i2 === r - 1) return f.mul(f.sub(sq[j], f.one), inv[j]);
        return f.mul(f.mul(f.fromRational(2, 1), t.d[i2 * c + j]), inv[j]);
      });
    }
    const v = this.sampleGeneral(r, c);
    let norm = f.zero;
    for (const x2 of v.d) norm = f.add(norm, f.mul(x2, x2));
    const s = Math.sqrt(f.toNumber(norm)) || 1;
    const scale = f.fromRational(Math.round(s * 1e9), 1e9);
    return this.mat(r, c, (i2, j) => f.div(v.d[i2 * c + j], scale));
  }
  /** Row stochastic: the rows are positive and sum to one. */
  sampleStochastic(r, c) {
    const f = this.field;
    const raw = this.sampleGeneral(r, c);
    return this.mat(r, c, (i2, j) => {
      let sum2 = f.zero;
      for (let k = 0; k < c; k++) sum2 = f.add(sum2, raw.d[i2 * c + k]);
      if (f.isZero(sum2)) return f.zero;
      return f.div(raw.d[i2 * c + j], sum2);
    });
  }
  /**
   * A scalar drawn from the field.
   *
   * Over a finite field every element is as good as any other. Over the
   * reals the samples have to span what the step distinguishes: the sign
   * comes from a bit of the trial index, and the magnitude cycles through a
   * tiny, a unit and a large class, so the samples cover the line without
   * being random about the coverage (section 3.4 of the review). A sign
   * that never turns negative is how |x| = x used to look true.
   */
  sampleScalar(variety = 0, index = 0) {
    const f = this.field;
    if (isGFpField(f)) return randField(this.rng, f.p);
    if (f instanceof GFp2Field) return f.random(this.rng);
    const z2 = this.norm();
    const negative = index < 3 ? (variety >> index & 1) === 1 : this.rng() < 0.5;
    const sign2 = negative ? -1 : 1;
    const cls = (variety + index) % 3;
    const magnitude = cls === 0 ? f.mul(f.abs(z2), f.fromRational(1, 10)) : cls === 1 ? f.abs(z2) : f.mul(f.abs(z2), f.fromRational(5, 1));
    return sign2 < 0 ? f.neg(magnitude) : magnitude;
  }
  /** A strictly positive scalar over the reals; the pos property is a real order, so GF(p) cannot have it. */
  samplePositiveScalar() {
    const f = this.field;
    if (isGFpField(f)) return randField(this.rng, f.p);
    if (f instanceof GFp2Field) return f.random(this.rng);
    return f.add(f.abs(this.norm()), f.fromRational(5, 100));
  }
};

// src/core/fields/dual.ts
var DualField = class {
  name;
  eps = 1e-13;
  zero;
  one;
  pi;
  base;
  constructor(base2) {
    this.base = base2;
    this.name = `dual(${base2.name})`;
    this.zero = { v: base2.zero, t: base2.zero };
    this.one = { v: base2.one, t: base2.zero };
    this.pi = { v: base2.pi, t: base2.zero };
  }
  add(a, b) {
    return { v: this.base.add(a.v, b.v), t: this.base.add(a.t, b.t) };
  }
  sub(a, b) {
    return { v: this.base.sub(a.v, b.v), t: this.base.sub(a.t, b.t) };
  }
  mul(a, b) {
    return {
      v: this.base.mul(a.v, b.v),
      t: this.base.add(this.base.mul(a.t, b.v), this.base.mul(a.v, b.t))
    };
  }
  div(a, b) {
    const inv = this.base.inv(b.v);
    return {
      v: this.base.mul(a.v, inv),
      t: this.base.mul(this.base.sub(a.t, this.base.mul(a.v, this.base.div(b.t, b.v))), inv)
    };
  }
  neg(a) {
    return { v: this.base.neg(a.v), t: this.base.neg(a.t) };
  }
  inv(a) {
    const inv = this.base.inv(a.v);
    return {
      v: inv,
      t: this.base.mul(this.base.neg(a.t), this.base.mul(inv, inv))
    };
  }
  fromRational(n, d) {
    return { v: this.base.fromRational(n, d), t: this.base.zero };
  }
  isZero(a) {
    return this.base.isZero(a.v) && this.base.isZero(a.t);
  }
  eq(a, b) {
    return this.base.eq(a.v, b.v) && this.base.eq(a.t, b.t);
  }
  cmp(a, b) {
    return this.base.cmp(a.v, b.v);
  }
  abs(a) {
    return { v: this.base.abs(a.v), t: this.base.mul(a.t, this.base.cmp(a.v, this.base.zero) < 0 ? this.base.neg(this.base.one) : this.base.one) };
  }
  sqrt(a) {
    const s = this.base.sqrt(a.v);
    return { v: s, t: this.base.div(a.t, this.base.mul(this.base.one, s).mul(2)) };
  }
  exp(a) {
    const e = this.base.exp(a.v);
    return { v: e, t: this.base.mul(a.t, e) };
  }
  log(a) {
    return { v: this.base.log(a.v), t: this.base.div(a.t, a.v) };
  }
  sin(a) {
    return { v: this.base.sin(a.v), t: this.base.mul(a.t, this.base.cos(a.v)) };
  }
  cos(a) {
    return { v: this.base.cos(a.v), t: this.base.mul(a.t, this.base.neg(this.base.sin(a.v))) };
  }
  tanh(a) {
    const t = this.base.tanh(a.v);
    const d = this.base.sub(this.base.one, this.base.mul(t, t));
    return { v: t, t: this.base.div(a.t, d) };
  }
  toNumber(a) {
    return this.base.toNumber(a.v);
  }
  random(rng) {
    return { v: this.base.random(rng), t: this.base.zero };
  }
  normal(rng) {
    return { v: this.base.normal(rng), t: this.base.zero };
  }
};

// src/core/fields/hyperdual.ts
var HyperDualField = class {
  name;
  eps = 1e-9;
  zero;
  one;
  pi;
  base;
  constructor(base2) {
    this.base = base2;
    this.name = `hyperdual(${base2.name})`;
    this.zero = { v: base2.zero, e1: base2.zero, e2: base2.zero, e12: base2.zero };
    this.one = { v: base2.one, e1: base2.zero, e2: base2.zero, e12: base2.zero };
    this.pi = { v: base2.pi, e1: base2.zero, e2: base2.zero, e12: base2.zero };
  }
  add(a, b) {
    return {
      v: this.base.add(a.v, b.v),
      e1: this.base.add(a.e1, b.e1),
      e2: this.base.add(a.e2, b.e2),
      e12: this.base.add(a.e12, b.e12)
    };
  }
  sub(a, b) {
    return {
      v: this.base.sub(a.v, b.v),
      e1: this.base.sub(a.e1, b.e1),
      e2: this.base.sub(a.e2, b.e2),
      e12: this.base.sub(a.e12, b.e12)
    };
  }
  mul(a, b) {
    return {
      v: this.base.mul(a.v, b.v),
      e1: this.base.add(this.base.mul(a.e1, b.v), this.base.mul(a.v, b.e1)),
      e2: this.base.add(this.base.mul(a.e2, b.v), this.base.mul(a.v, b.e2)),
      e12: this.base.add(
        this.base.add(this.base.mul(a.e12, b.v), this.base.mul(a.v, b.e12)),
        this.base.add(this.base.mul(a.e1, b.e2), this.base.mul(a.e2, b.e1))
      )
    };
  }
  div(a, b) {
    const inv = this.base.inv(b.v);
    const q = this.base.mul(a.v, inv);
    return {
      v: q,
      e1: this.base.mul(this.base.sub(a.e1, this.base.mul(q, b.e1)), inv),
      e2: this.base.mul(this.base.sub(a.e2, this.base.mul(q, b.e2)), inv),
      e12: this.base.mul(
        this.base.sub(
          this.base.sub(a.e12, this.base.mul(q, b.e12)),
          this.base.add(this.base.mul(a.e1, b.e2), this.base.mul(a.e2, b.e1))
        ),
        inv
      )
    };
  }
  neg(a) {
    return {
      v: this.base.neg(a.v),
      e1: this.base.neg(a.e1),
      e2: this.base.neg(a.e2),
      e12: this.base.neg(a.e12)
    };
  }
  inv(a) {
    const inv = this.base.inv(a.v);
    const inv2 = this.base.mul(inv, inv);
    return {
      v: inv,
      e1: this.base.mul(this.base.neg(a.e1), inv2),
      e2: this.base.mul(this.base.neg(a.e2), inv2),
      e12: this.base.mul(this.base.neg(a.e12), inv2)
    };
  }
  fromRational(n, d) {
    return { v: this.base.fromRational(n, d), e1: this.base.zero, e2: this.base.zero, e12: this.base.zero };
  }
  isZero(a) {
    return this.base.isZero(a.v) && this.base.isZero(a.e1) && this.base.isZero(a.e2) && this.base.isZero(a.e12);
  }
  eq(a, b) {
    return this.base.eq(a.v, b.v) && this.base.eq(a.e1, b.e1) && this.base.eq(a.e2, b.e2) && this.base.eq(a.e12, b.e12);
  }
  cmp(a, b) {
    return this.base.cmp(a.v, b.v);
  }
  abs(a) {
    const sign2 = this.base.cmp(a.v, this.base.zero) < 0 ? this.base.neg(this.base.one) : this.base.one;
    return {
      v: this.base.abs(a.v),
      e1: this.base.mul(a.e1, sign2),
      e2: this.base.mul(a.e2, sign2),
      e12: this.base.mul(a.e12, sign2)
    };
  }
  sqrt(a) {
    const s = this.base.sqrt(a.v);
    const twoS = this.base.mul(this.base.fromRational(2, 1), s);
    return {
      v: s,
      e1: this.base.div(a.e1, twoS),
      e2: this.base.div(a.e2, twoS),
      e12: this.base.div(this.base.sub(a.e12, this.base.mul(this.base.div(a.e1, twoS), this.base.div(a.e2, twoS))), twoS)
    };
  }
  exp(a) {
    const e = this.base.exp(a.v);
    return {
      v: e,
      e1: this.base.mul(a.e1, e),
      e2: this.base.mul(a.e2, e),
      e12: this.base.add(this.base.mul(a.e12, e), this.base.mul(a.e1, this.base.mul(a.e2, e)))
    };
  }
  log(a) {
    const inv = this.base.inv(a.v);
    return {
      v: this.base.log(a.v),
      e1: this.base.mul(a.e1, inv),
      e2: this.base.mul(a.e2, inv),
      e12: this.base.mul(this.base.sub(a.e12, this.base.mul(a.e1, this.base.mul(a.e2, inv))), inv)
    };
  }
  sin(a) {
    const c = this.base.cos(a.v);
    return {
      v: this.base.sin(a.v),
      e1: this.base.mul(a.e1, c),
      e2: this.base.mul(a.e2, c),
      e12: this.base.add(this.base.mul(a.e12, c), this.base.mul(this.base.mul(a.e1, this.base.neg(this.base.sin(a.v))), a.e2))
    };
  }
  cos(a) {
    const s = this.base.sin(a.v);
    return {
      v: this.base.cos(a.v),
      e1: this.base.mul(a.e1, this.base.neg(s)),
      e2: this.base.mul(a.e2, this.base.neg(s)),
      e12: this.base.add(this.base.mul(a.e12, this.base.neg(s)), this.base.mul(this.base.mul(a.e1, this.base.neg(s)), a.e2))
    };
  }
  tanh(a) {
    const t = this.base.tanh(a.v);
    const d = this.base.sub(this.base.one, this.base.mul(t, t));
    return {
      v: t,
      e1: this.base.div(a.e1, d),
      e2: this.base.div(a.e2, d),
      e12: this.base.div(this.base.sub(a.e12, this.base.mul(this.base.div(a.e1, d), this.base.div(a.e2, d))), d)
    };
  }
  toNumber(a) {
    return this.base.toNumber(a.v);
  }
  random(rng) {
    return { v: this.base.random(rng), e1: this.base.zero, e2: this.base.zero, e12: this.base.zero };
  }
  normal(rng) {
    return { v: this.base.normal(rng), e1: this.base.zero, e2: this.base.zero, e12: this.base.zero };
  }
};

// src/core/evaluate.ts
var EvalError = class extends Error {
  where;
  constructor(message, where) {
    super(message);
    this.where = where;
  }
};
function makeEnv(field, random2) {
  return { field, values: /* @__PURE__ */ new Map(), defs: /* @__PURE__ */ new Map(), memo: /* @__PURE__ */ new Map(), quad: /* @__PURE__ */ new Map(), sizes: /* @__PURE__ */ new Map(), index: /* @__PURE__ */ new Map(), ints: /* @__PURE__ */ new Map(), random: random2 };
}
function evalCondition(f, node, env) {
  if (node.k !== "cond") {
    throw new EvalError("a case condition is a relation");
  }
  const l = evalNode(f, node.lhs, env);
  const r = evalNode(f, node.rhs, env);
  const left = isScalarVal(l) ? l.v : isMatrixVal(l) && l.m.r === 1 && l.m.c === 1 ? l.m.d[0] : null;
  const right = isScalarVal(r) ? r.v : isMatrixVal(r) && r.m.r === 1 && r.m.c === 1 ? r.m.d[0] : null;
  if (left === null || right === null) {
    throw new EvalError("a case condition has to compare scalars");
  }
  const cmp = f.cmp(left, right);
  switch (node.relation) {
    case "=":
      return cmp === 0;
    case "lt":
      return cmp < 0;
    case "gt":
      return cmp > 0;
    case "le":
      return cmp <= 0;
    case "ge":
      return cmp >= 0;
    default:
      throw new EvalError("a case condition is = \\le \\ge < or >");
  }
}
function letterValue(env, letter) {
  return env.index.get(letter) ?? env.ints.get(letter) ?? env.sizes.get(letter);
}
function wholeValue(node, env) {
  if (!node) return null;
  if (node.k === "num") return node.value.d === 1 ? node.value.n : null;
  if (node.k === "sym") return letterValue(env, node.name) ?? null;
  if (node.k !== "op") return null;
  const [a, b] = node.args.map((arg) => wholeValue(arg, env));
  if (a === null || b === null) return null;
  switch (node.op) {
    case "neg":
      return -a;
    case "add":
      return a + b;
    case "sub":
      return a - b;
    case "mul":
    case "dot":
      return a * b;
    case "div":
      return b !== 0 && a % b === 0 ? a / b : null;
    default:
      return null;
  }
}
function withIndex(env, name, value, run) {
  const { values, index } = env;
  const before = values.get(name);
  const indexBefore = index.get(name);
  values.set(name, scalar(env.field.fromRational(value, 1)));
  index.set(name, value);
  try {
    return run();
  } finally {
    if (before) values.set(name, before);
    else values.delete(name);
    if (indexBefore === void 0) index.delete(name);
    else index.set(name, indexBefore);
  }
}
function usesIndex(node, env, seen = /* @__PURE__ */ new Set()) {
  if (node.k === "sym") {
    if (env.index.has(node.name) || mentionsIndex(node.name, (letter) => env.index.has(letter))) return true;
    const def = env.defs.get(node.name);
    if (!def || seen.has(node.name)) return false;
    seen.add(node.name);
    return usesIndex(def, env, seen);
  }
  return childrenOf(node).some((child) => usesIndex(child, env, seen));
}
function memberValue(f, name, env) {
  const value = (letter) => letterValue(env, letter);
  const parts = indexedName(name);
  for (const [defined, body] of env.defs) {
    const pattern = indexedName(defined);
    if (!pattern || pattern.base !== parts.base || pattern.indices.length !== parts.indices.length) continue;
    if (!pattern.indices.every((letter) => /^[A-Za-z]$/.test(letter))) continue;
    const at = parts.indices.map((expr) => indexValue(expr, value));
    if (at.some((v) => v === null)) continue;
    const run = pattern.indices.reduceRight(
      (inner2, letter, i2) => () => withIndex(env, letter, at[i2], inner2),
      () => evalNode(f, body, env)
    );
    return run();
  }
  const key = memberName(name, value);
  const member = env.values.get(key) ?? env.draw?.(name, key);
  if (member) return member;
  const fixed = mentionsIndex(name, (letter) => env.index.has(letter)) ? void 0 : env.values.get(name);
  if (fixed) return fixed;
  if (env.quad.has(name)) throw new EvalError(`a sum over the random variables ${name} is not read`);
  throw new EvalError(`the family ${name} is not read here; declare ${name}`);
}
function componentValue(f, node, env) {
  const parts = indexedName(node.name);
  if (!parts) return null;
  const { base: base2, indices } = parts;
  const baseVal = env.values.get(base2) ?? (env.defs.has(base2) ? evalNode(f, { ...node, name: base2 }, env) : void 0);
  if (!baseVal || baseVal.k !== "m") return null;
  const mat2 = baseVal.m;
  const list = mat2.c !== 1 && indices.length === 1 && /^\d\d$/.test(indices[0]) ? [...indices[0]] : indices;
  if (list.length !== (mat2.c === 1 ? 1 : 2)) return null;
  const at = list.map((expr) => indexValue(expr, (letter) => letterValue(env, letter)));
  const [row, col = 1] = at;
  if (row === null || col === null) return null;
  if (row < 1 || row > mat2.r || col < 1 || col > mat2.c) {
    throw new DomainError(`${base2} has no entry ${at.join(", ")} at this size`);
  }
  return scalar(mat2.d[(row - 1) * mat2.c + col - 1]);
}
function requireMatrix(val, what) {
  if (isMatrixVal(val)) return val.m;
  throw new EvalError(`${what} needs a matrix, but got a scalar`);
}
function requireScalar(val, what) {
  if (isScalarVal(val)) return val.v;
  throw new EvalError(`${what} needs a scalar, but got a ${val.m.r} by ${val.m.c} matrix`);
}
function cellMatrix(val) {
  if (isScalarVal(val)) return { r: 1, c: 1, d: [val.v] };
  return requireMatrix(val, "a matrix entry");
}
function evalNode(f, node, env) {
  switch (node.k) {
    case "num":
      return scalar(f.fromRational(node.value.n, node.value.d));
    case "sym": {
      const member = mentionsIndex(node.name, (letter) => env.index.has(letter) || env.ints.has(letter));
      const direct = member ? void 0 : env.values.get(node.name);
      if (direct) return direct;
      const def = env.defs.get(node.name);
      if (def) {
        const varies = env.index.size > 0 && usesIndex(def, env);
        const cached = varies ? void 0 : env.memo.get(node.name);
        if (cached) return cached;
        const value = evalNode(f, def, env);
        if (!varies) env.memo.set(node.name, value);
        return value;
      }
      const component = componentValue(f, node, env);
      if (component) return component;
      if (member) return memberValue(f, node.name, env);
      throw new EvalError(`no value for ${node.name}`);
    }
    case "op":
      if (node.op === "pow" && node.args[1]?.k === "num" && node.args[1].value.d !== 1) {
        return rationalPower(f, evalNode(f, node.args[0], env), node.args[1].value);
      }
      if (node.op === "pow") return power(f, node, env);
      return evalOp(f, node.op, node.args.map((a) => evalNode(f, a, env)), env);
    case "call": {
      if (node.fn === "var" || node.fn === "cov") {
        const over = node.args[0]?.k === "sym" ? [node.args[0].name] : [];
        return evalExpect(f, { k: "expect", op: node.fn === "var" ? "Var" : "Cov", args: node.args, over, span: node.span }, env);
      }
      if (node.fn === "factorial" || node.fn === "binom") return counting(f, node, env);
      return evalCall(f, node.fn, node.args.map((a) => evalNode(f, a, env)), env);
    }
    case "deriv":
      throw new EvalError("a derivative is checked by the verdict engine, not evaluated directly");
    case "expect":
      return evalExpect(f, node, env);
    case "bigop": {
      const bound = (node2) => {
        const value = wholeValue(node2, env);
        if (value === null) throw new EvalError("the range of the sum is not read as whole numbers");
        return value;
      };
      if (node.hi === null) {
        throw new EvalError("the range of the sum is not given");
      }
      const lo = node.lo ? bound(node.lo) : 1;
      const hi = bound(node.hi);
      const UNROLL_CAP2 = 1e3;
      if (hi - lo > UNROLL_CAP2) {
        throw new EvalError(`the sum from ${lo} to ${hi} is too long to unroll`);
      }
      if (hi < lo - 1) {
        throw new EvalError(`the sum from ${lo} to ${hi} runs backwards`);
      }
      let acc = null;
      for (let i2 = lo; i2 <= hi; i2++) {
        const term = withIndex(env, node.idx, i2, () => evalNode(f, node.body, env));
        acc = acc === null ? term : evalOp(f, node.kind === "prod" ? "mul" : "add", [acc, term], env);
      }
      if (!acc) return scalar(node.kind === "prod" ? f.one : f.zero);
      return acc;
    }
    case "piecewise": {
      if (isGFpField(f)) {
        throw new EvalError("a piecewise expression is checked over the reals only");
      }
      for (const branch of node.cases) {
        if (branch.condition === null) {
          return evalNode(f, branch.value, env);
        }
        if (evalCondition(f, branch.condition, env)) {
          return evalNode(f, branch.value, env);
        }
      }
      throw new EvalError("no case of the piecewise applies");
    }
    case "cond":
      throw new EvalError("a case condition is not a value");
    case "block": {
      const mats = node.rows.map((row) => row.map((cell) => isZeroCell(cell) ? null : cellMatrix(evalNode(f, cell, env))));
      const height = (i2) => mats[i2].find((m) => m)?.r ?? 1;
      const width = (j) => mats.map((row) => row[j]).find((m) => m)?.c ?? 1;
      return { k: "m", m: block(mats.map((row, i2) => row.map((m, j) => m ?? zeros(height(i2), width(j), f.zero)))) };
    }
    case "raw":
      throw new EvalError(`unsupported construct: ${node.text}`);
  }
}
var POWER_CAP = 1e3;
function power(f, node, env) {
  const base2 = evalNode(f, node.args[0], env);
  const k = wholeValue(node.args[1], env);
  if (k !== null) {
    if (Math.abs(k) > POWER_CAP) throw new EvalError(`the power ${k} is not read, it is too high`);
    const raised = evalOp(f, "pow", [base2, scalar(f.fromRational(Math.abs(k), 1))], env, Math.abs(k));
    return k < 0 ? evalOp(f, "inv", [raised], env) : raised;
  }
  const x2 = scalarOf(base2);
  const y = scalarOf(evalNode(f, node.args[1], env));
  if (x2 === null || y === null) throw new EvalError("a matrix to a power that is not a whole number is not read");
  if (isGFpField(f) || isGFp2Field(f)) throw new EvalError("a real power is not read over a finite field");
  if (f.cmp(x2, f.zero) <= 0) throw new DomainError("a real power of a number that is not positive");
  return scalar(f.exp(f.mul(y, f.log(x2))));
}
function counting(f, node, env) {
  const [n, k] = node.args.map((arg) => wholeValue(arg, env));
  const what = node.fn === "binom" ? "a binomial coefficient" : "a factorial";
  if (n === null || k === null) throw new EvalError(`${what} is not read for anything but whole numbers`);
  if (n < 0 || n > POWER_CAP) throw new DomainError(`${what} of ${n}`);
  let acc = f.one;
  if (node.fn === "factorial") {
    for (let i2 = 2; i2 <= n; i2++) acc = f.mul(acc, f.fromRational(i2, 1));
    return scalar(acc);
  }
  if (k < 0 || k > n) return scalar(f.zero);
  for (let i2 = 1; i2 <= k; i2++) acc = f.div(f.mul(acc, f.fromRational(n - k + i2, 1)), f.fromRational(i2, 1));
  return scalar(acc);
}
function rationalPower(f, base2, r) {
  const x2 = scalarOf(base2);
  if (x2 === null) throw new EvalError(`the matrix power ${r.n}/${r.d} is not read; only the square root is`);
  const sign2 = f.cmp(x2, f.zero);
  if (sign2 === 0) {
    if (r.n > 0) return scalar(f.zero);
    throw new DomainError("a negative power of zero");
  }
  const magnitude = f.exp(f.mul(f.fromRational(r.n, r.d), f.log(f.abs(x2))));
  if (sign2 > 0) return scalar(magnitude);
  if (r.d % 2 === 0) throw new DomainError("an even root of a negative number");
  return scalar(Math.abs(r.n) % 2 === 0 ? magnitude : f.neg(magnitude));
}
function scalarOf(val) {
  if (isScalarVal(val)) return val.v;
  if (val.m.r === 1 && val.m.c === 1) return val.m.d[0];
  return null;
}
function evalExpect(f, node, env) {
  const names = node.over.length ? node.over : [...env.quad.keys()];
  const vars = [];
  for (const name of names) {
    const v = env.quad.get(name);
    if (!v) throw new EvalError(`the distribution of ${name} is not known`);
    vars.push(v);
  }
  if (!vars.length) throw new EvalError("an expectation needs a random variable");
  const integrate = (body) => {
    const sized = vars.map((v) => {
      const degree = degreeInVar(body, v.name);
      const rule = Number.isFinite(degree) ? ruleFor(v.rule, degree) : v.rule;
      if (!Number.isFinite(degree) || degree > rule.degree) {
        throw new EvalError(`the expectation of ${v.name} is not a polynomial of degree at most ${rule.degree}`);
      }
      return { ...v, rule };
    });
    return evaluateExpectation(f, body, sized, (n, values) => {
      const merged = new Map(env.values);
      for (const [name, value] of values) merged.set(name, value);
      return evalNode(f, n, { ...env, values: merged, memo: /* @__PURE__ */ new Map() });
    });
  };
  const first = node.args[0];
  if (!first) throw new EvalError("an expectation needs something to average");
  if (node.op === "E") return integrate(first);
  const second = node.op === "Cov" ? node.args[1] : first;
  if (!second) throw new EvalError("a covariance needs two variables");
  const transposed = { k: "op", op: "T", args: [second], span: second.span };
  const outer = { k: "op", op: "mul", args: [first, transposed], span: node.span };
  const both = integrate(outer);
  const meanFirst = integrate(first);
  const meanSecond = first === second ? meanFirst : integrate(second);
  const product = evalOp(f, "mul", [meanFirst, evalOp(f, "T", [meanSecond], env)], env);
  return evalOp(f, "sub", [both, product], env);
}
function evalOp(f, op, args, _env, exponent = 2) {
  switch (op) {
    case "add":
    case "sub": {
      const a = args[0];
      const b = args[1];
      const sa = scalarOf(a);
      const sb = scalarOf(b);
      const bothTiny = isMatrixVal(a) && isMatrixVal(b) && a.m.r === 1 && b.m.r === 1;
      if (sa !== null && sb !== null && (isScalarVal(a) || isScalarVal(b) || bothTiny)) {
        return scalar(op === "add" ? f.add(sa, sb) : f.sub(sa, sb));
      }
      if (sa !== null && isMatrixVal(b)) {
        const d = b.m.d.slice();
        for (let i2 = 0; i2 < d.length; i2++) d[i2] = op === "add" ? f.add(sa, d[i2]) : f.sub(sa, d[i2]);
        return { k: "m", m: { r: b.m.r, c: b.m.c, d } };
      }
      if (sb !== null && isMatrixVal(a)) {
        const d = a.m.d.slice();
        for (let i2 = 0; i2 < d.length; i2++) d[i2] = op === "add" ? f.add(d[i2], sb) : f.sub(d[i2], sb);
        return { k: "m", m: { r: a.m.r, c: a.m.c, d } };
      }
      const ma = requireMatrix(a, "a sum");
      const mb = requireMatrix(b, "a sum");
      if (ma.r !== mb.r || ma.c !== mb.c) {
        throw new EvalError(`shape mismatch in a sum: ${ma.r} by ${ma.c} and ${mb.r} by ${mb.c}`);
      }
      return { k: "m", m: op === "add" ? matAdd(f, ma, mb) : matSub(f, ma, mb) };
    }
    case "neg": {
      const a = args[0];
      if (isScalarVal(a)) return scalar(f.neg(a.v));
      return { k: "m", m: matScale(f, f.neg(f.one), requireMatrix(a, "a negation")) };
    }
    case "mul": {
      const a = args[0];
      const b = args[1];
      const sa = scalarOf(a);
      const sb = scalarOf(b);
      const bothTiny = isMatrixVal(a) && isMatrixVal(b) && a.m.r === 1 && b.m.r === 1;
      if (sa !== null && sb !== null && (isScalarVal(a) || isScalarVal(b) || bothTiny)) {
        return scalar(f.mul(sa, sb));
      }
      if (sa !== null && isMatrixVal(b)) return { k: "m", m: matScale(f, sa, b.m) };
      if (sb !== null && isMatrixVal(a)) return { k: "m", m: matScale(f, sb, a.m) };
      const ma = requireMatrix(a, "a product");
      const mb = requireMatrix(b, "a product");
      if (ma.c !== mb.r) {
        throw new EvalError(`shape mismatch in a product: ${ma.r} by ${ma.c} times ${mb.r} by ${mb.c}`);
      }
      return { k: "m", m: matMul(f, ma, mb) };
    }
    case "div": {
      const a = args[0];
      const b = args[1];
      const sa = scalarOf(a);
      const sb = scalarOf(b);
      const bothTiny = isMatrixVal(a) && isMatrixVal(b) && a.m.r === 1 && b.m.r === 1;
      if (sa !== null && sb !== null && (isScalarVal(a) || isScalarVal(b) || bothTiny)) {
        return scalar(f.div(sa, sb));
      }
      if (isMatrixVal(a) && sb !== null) {
        return { k: "m", m: matScale(f, f.inv(sb), a.m) };
      }
      const ma = requireMatrix(a, "a quotient");
      const mb = requireMatrix(b, "a quotient");
      const inv = matInv(f, mb);
      return { k: "m", m: matMul(f, ma, inv) };
    }
    case "pow": {
      const a = args[0];
      const k = exponent;
      if (isScalarVal(a)) {
        let acc = f.one;
        for (let i2 = 0; i2 < k; i2++) acc = f.mul(acc, a.v);
        return scalar(acc);
      }
      return { k: "m", m: matPow(f, requireMatrix(a, "a power"), k) };
    }
    case "inv": {
      const a = args[0];
      if (isScalarVal(a)) return scalar(f.inv(a.v));
      return { k: "m", m: matInv(f, requireMatrix(a, "an inverse")) };
    }
    case "invT": {
      const a = requireMatrix(args[0], "an inverse transpose");
      return { k: "m", m: matInv(f, transpose(a)) };
    }
    case "dagger": {
      const a = args[0];
      const conjugated = conjVal(f, a);
      if (isScalarVal(conjugated)) return conjugated;
      return { k: "m", m: transpose(conjugated.m) };
    }
    case "T": {
      const a = args[0];
      if (isScalarVal(a)) return scalar(a.v);
      return { k: "m", m: transpose(a.m) };
    }
    case "tr":
      return scalar(matTrace(f, requireMatrix(args[0], "a trace")));
    case "det":
      return scalar(matDet(f, requireMatrix(args[0], "a determinant")));
    case "adj": {
      const a = requireMatrix(args[0], "an adjugate");
      const n = a.r;
      const cofactors = zeros(n, n, f.zero);
      for (let i2 = 0; i2 < n; i2++) {
        for (let j = 0; j < n; j++) {
          const minor = zeros(n - 1, n - 1, f.zero);
          for (let r = 0; r < n - 1; r++) {
            for (let c = 0; c < n - 1; c++) {
              const sr = r < i2 ? r : r + 1;
              const sc = c < j ? c : c + 1;
              minor.d[r * (n - 1) + c] = a.d[sr * n + sc];
            }
          }
          const det = n === 1 ? f.one : matDet(f, minor);
          cofactors.d[j * n + i2] = (i2 + j) % 2 === 0 ? det : f.neg(det);
        }
      }
      return { k: "m", m: cofactors };
    }
    case "dot":
      return evalOp(f, args.every((a) => isMatrixVal(a) && a.m.c === 1 && a.m.r > 1) ? "inner" : "mul", args, _env);
    case "cross": {
      const a = args[0];
      const b = args[1];
      if (isMatrixVal(a) && isMatrixVal(b) && a.m.r === 3 && a.m.c === 1 && b.m.r === 3 && b.m.c === 1) {
        const [a1, a2, a3] = a.m.d;
        const [b1, b2, b3] = b.m.d;
        const d = [
          f.sub(f.mul(a2, b3), f.mul(a3, b2)),
          f.sub(f.mul(a3, b1), f.mul(a1, b3)),
          f.sub(f.mul(a1, b2), f.mul(a2, b1))
        ];
        return { k: "m", m: { r: 3, c: 1, d } };
      }
      return evalOp(f, "mul", args, _env);
    }
    case "kron":
      return { k: "m", m: kron(f, requireMatrix(args[0], "a Kronecker product"), requireMatrix(args[1], "a Kronecker product")) };
    case "had":
      return { k: "m", m: hadamard(f, requireMatrix(args[0], "an element wise product"), requireMatrix(args[1], "an element wise product")) };
    case "inner":
      return scalar(inner(f, requireMatrix(args[0], "an inner product"), requireMatrix(args[1], "an inner product")));
    case "norm2":
      return scalar(norm2(f, requireMatrix(args[0], "a squared norm")));
    case "frob":
      return scalar(norm2(f, requireMatrix(args[0], "a Frobenius norm")));
    case "norm":
      return scalar(matNorm(f, requireMatrix(args[0], "a norm")));
    case "normF":
      return scalar(f.sqrt(norm2(f, requireMatrix(args[0], "a Frobenius norm"))));
    case "vec":
      return { k: "m", m: vec(requireMatrix(args[0], "a vectorisation")) };
    case "diag":
      return { k: "m", m: diag(f, requireMatrix(args[0], "a diagonal")) };
    case "abs": {
      const a = args[0];
      if (isScalarVal(a)) return scalar(f.abs(a.v));
      const one = scalarOf(a);
      if (one === null) throw new EvalError("the bars around a matrix are its determinant, not an absolute value");
      return scalar(f.abs(one));
    }
    case "sqrtm": {
      const a = args[0];
      if (isScalarVal(a)) return scalar(f.sqrt(a.v));
      return { k: "m", m: matSqrtm(f, requireMatrix(a, "a matrix square root")) };
    }
    default:
      throw new EvalError(`unknown operation ${op}`);
  }
}
function evalCall(f, fn, args, env) {
  const a0 = args[0];
  switch (fn) {
    case "sqrt": {
      if (isMatrixVal(a0)) return { k: "m", m: matSqrtm(f, a0.m) };
      return scalar(f.sqrt(requireScalar(a0, "a square root")));
    }
    case "exp":
    case "log":
    case "ln":
    case "sin":
    case "cos":
    case "tan":
    case "tanh":
    case "sigmoid":
    case "relu": {
      const unary = (x2) => {
        if (fn === "exp") return f.exp(x2);
        if (fn === "log" || fn === "ln") return f.log(x2);
        if (fn === "sin") return f.sin(x2);
        if (fn === "cos") return f.cos(x2);
        if (fn === "tan") return f.div(f.sin(x2), f.cos(x2));
        if (fn === "tanh") return f.tanh(x2);
        if (fn === "sigmoid") return f.div(f.one, f.add(f.one, f.exp(f.neg(x2))));
        return f.cmp(x2, f.zero) > 0 ? x2 : f.zero;
      };
      if (isScalarVal(a0)) return scalar(unary(a0.v));
      const m = a0.m;
      return { k: "m", m: { r: m.r, c: m.c, d: m.d.map(unary) } };
    }
    case "softmax": {
      const m = requireMatrix(a0, "a softmax");
      const max2 = m.d.reduce((acc, v) => f.cmp(v, acc) > 0 ? v : acc, f.neg(f.one));
      let sum2 = f.zero;
      const exps = m.d.map((v) => f.exp(f.sub(v, max2)));
      for (const e of exps) sum2 = f.add(sum2, e);
      return { k: "m", m: { r: m.r, c: m.c, d: exps.map((e) => f.div(e, sum2)) } };
    }
    case "conj":
      return conjVal(f, a0);
    case "det":
      return scalar(matDet(f, requireMatrix(a0, "a determinant")));
    case "tr":
    case "trace":
      return scalar(matTrace(f, requireMatrix(a0, "a trace")));
    case "logdet": {
      const m = requireMatrix(a0, "a log determinant");
      return scalar(f.log(matDet(f, m)));
    }
    case "norm1":
    case "normInf": {
      const m = cellMatrix(a0);
      if (m.r > 1 && m.c > 1) throw new EvalError("this norm is not read for a matrix, only for a vector");
      return scalar(
        m.d.map((x2) => f.abs(x2)).reduce((acc, x2) => fn === "norm1" ? f.add(acc, x2) : f.cmp(x2, acc) > 0 ? x2 : acc, f.zero)
      );
    }
    case "normalDensity": {
      if (args.length !== 3) throw new EvalError("a Gaussian density is not read without its point, its mean and its covariance");
      const [x2, mu, sigma] = args.map((a) => cellMatrix(a));
      const diff = matSub(f, x2, mu);
      const quad = inner(f, diff, matMul(f, matInv(f, sigma), diff));
      const logDet = f.add(f.log(matDet(f, sigma)), f.mul(f.fromRational(x2.r, 1), f.log(f.mul(f.fromRational(2, 1), f.pi))));
      return scalar(f.exp(f.mul(f.fromRational(-1, 2), f.add(logDet, quad))));
    }
    case "uniformDensity":
      throw new EvalError("the uniform density is not read");
    default: {
      const body = env.defs.get(fn);
      if (body) {
        const params = env.defs.params?.get(fn) ?? [];
        if (params.length !== args.length) {
          throw new EvalError(`${fn} takes ${params.length} arguments, got ${args.length}`);
        }
        const saved = /* @__PURE__ */ new Map();
        params.forEach((param, i2) => {
          saved.set(param, env.values.get(param));
          env.memo.delete(param);
          env.values.set(param, args[i2]);
        });
        try {
          return evalNode(f, body, env);
        } finally {
          params.forEach((param) => {
            const before = saved.get(param);
            if (before === void 0) env.values.delete(param);
            else env.values.set(param, before);
            env.memo.delete(param);
          });
        }
      }
      throw new EvalError(`unknown function ${fn}`);
    }
  }
}
function conjScalarVal(f, x2) {
  if (isGFp2Field(f)) return f.conj(x2);
  return x2;
}
function conjVal(f, v) {
  if (isScalarVal(v)) return { k: "s", v: conjScalarVal(f, v.v) };
  return { k: "m", m: { r: v.m.r, c: v.m.c, d: v.m.d.map((x2) => conjScalarVal(f, x2)) } };
}
function toDual(f, m) {
  return { r: m.r, c: m.c, d: m.d.map((x2) => ({ v: x2, t: f.zero })) };
}
function toHyperDual(f, m) {
  return {
    r: m.r,
    c: m.c,
    d: m.d.map((x2) => ({ v: x2, e1: f.zero, e2: f.zero, e12: f.zero }))
  };
}
function lifted(env, lift) {
  return (name, key) => {
    const val = env.draw?.(name, key);
    if (!val) return null;
    return isScalarVal(val) ? scalar(lift(val.v)) : { k: "m", m: { ...val.m, d: val.m.d.map(lift) } };
  };
}
function dualEnv(env, dual) {
  const values = /* @__PURE__ */ new Map();
  for (const [name, val] of env.values) {
    if (isScalarVal(val)) values.set(name, scalar({ v: val.v, t: dual.base.zero }));
    else values.set(name, { k: "m", m: toDual(dual.base, val.m) });
  }
  return { field: dual, values, defs: env.defs, memo: /* @__PURE__ */ new Map(), quad: /* @__PURE__ */ new Map(), sizes: env.sizes, index: new Map(env.index), ints: env.ints, draw: lifted(env, (v) => ({ v, t: dual.base.zero })), random: env.random };
}
function hyperEnv(env, hyper) {
  const values = /* @__PURE__ */ new Map();
  for (const [name, val] of env.values) {
    if (isScalarVal(val)) {
      values.set(name, scalar({ v: val.v, e1: hyper.base.zero, e2: hyper.base.zero, e12: hyper.base.zero }));
    } else {
      values.set(name, { k: "m", m: toHyperDual(hyper.base, val.m) });
    }
  }
  return { field: hyper, values, defs: env.defs, memo: /* @__PURE__ */ new Map(), quad: /* @__PURE__ */ new Map(), sizes: env.sizes, index: new Map(env.index), ints: env.ints, draw: lifted(env, (v) => ({ v, e1: hyper.base.zero, e2: hyper.base.zero, e12: hyper.base.zero })), random: env.random };
}
function directionalDerivative(base2, fnNode, env, wrtName, baseValue, direction) {
  const dual = new DualField(base2);
  const dEnv = dualEnv(env, dual);
  if (isScalarVal(baseValue) && isScalarVal(direction)) {
    dEnv.values.set(wrtName, scalar({ v: baseValue.v, t: direction.v }));
  } else {
    const bm = isMatrixVal(baseValue) ? baseValue.m : { r: 1, c: 1, d: [baseValue.v] };
    const dm = isMatrixVal(direction) ? direction.m : { r: 1, c: 1, d: [direction.v] };
    const dMat = toDual(base2, bm);
    for (let i2 = 0; i2 < dMat.d.length; i2++) dMat.d[i2] = { v: dMat.d[i2].v, t: dm.d[i2] };
    dEnv.values.set(wrtName, { k: "m", m: dMat });
  }
  const result = evalNode(dual, fnNode, dEnv);
  if (isScalarVal(result)) return scalar(result.v.t);
  return { k: "m", m: { r: result.m.r, c: result.m.c, d: result.m.d.map((x2) => x2.t) } };
}
function mixedSecondDerivative(base2, fnNode, env, wrtName, baseValue, v, w) {
  const hyper = new HyperDualField(base2);
  const hEnv = hyperEnv(env, hyper);
  if (isScalarVal(baseValue) && isScalarVal(v) && isScalarVal(w)) {
    hEnv.values.set(
      wrtName,
      scalar({ v: baseValue.v, e1: v.v, e2: w.v, e12: base2.zero })
    );
  } else {
    const bm = isMatrixVal(baseValue) ? baseValue.m : { r: 1, c: 1, d: [baseValue.v] };
    const vm = isMatrixVal(v) ? v.m : { r: 1, c: 1, d: [v.v] };
    const wm = isMatrixVal(w) ? w.m : { r: 1, c: 1, d: [w.v] };
    const hMat = toHyperDual(base2, bm);
    for (let i2 = 0; i2 < hMat.d.length; i2++) {
      hMat.d[i2] = { v: hMat.d[i2].v, e1: vm.d[i2], e2: wm.d[i2], e12: base2.zero };
    }
    hEnv.values.set(wrtName, { k: "m", m: hMat });
  }
  const result = evalNode(hyper, fnNode, hEnv);
  if (isScalarVal(result)) return scalar(result.v.e12);
  return { k: "m", m: { r: result.m.r, c: result.m.c, d: result.m.d.map((x2) => x2.e12) } };
}

// src/core/verdict/derivative.ts
function compareDerivative(field, deriv, claimed, env, sampler) {
  const wrt = deriv.wrt[0];
  if (!wrt || wrt.k !== "sym") return { kind: "unknown", message: "SAMOSA does not know what to differentiate with respect to" };
  const pivotName = wrt.name;
  const pivot = env.values.get(pivotName);
  if (!pivot) {
    return { kind: "unknown", message: `no value for ${pivotName}` };
  }
  const fnNode = deriv.f;
  if (fnNode.k !== "sym") {
    return { kind: "unknown", message: "SAMOSA can only differentiate a named function" };
  }
  const def = env.defs.get(fnNode.name);
  if (!def) {
    return { kind: "unknown", message: `${fnNode.name} is not defined, so its derivative cannot be computed` };
  }
  const isScalarPivot = isScalarVal(pivot);
  const n = isScalarPivot ? 1 : pivot.m.r;
  const c = isScalarPivot ? 1 : pivot.m.c;
  const direction = isScalarPivot ? scalar(sampler.sampleScalar()) : { k: "m", m: sampler.sampleGeneral(n, c) };
  if (deriv.order === 2) {
    const w = isScalarPivot ? scalar(sampler.sampleScalar()) : { k: "m", m: sampler.sampleGeneral(n, c) };
    const mixed = mixedSecondDerivative(field, def, env, pivotName, pivot, direction, w);
    const claimedVal2 = evalNode(field, claimed, env);
    if (isMatrixVal(claimedVal2)) {
      const value = isScalarPivot ? field.mul(
        field.mul(
          direction.v,
          claimedVal2.m.d[0]
        ),
        w.v
      ) : quadraticForm(field, direction.m, claimedVal2.m, w.m);
      const mixedScalar = asScalar(field, mixed);
      if (mixedScalar === null) {
        return {
          kind: "different",
          lhs: mixed,
          rhs: claimedVal2,
          message: "the claimed Hessian is not the Hessian of that function"
        };
      }
      if (field.eq(value, mixedScalar)) return { kind: "equal" };
      return {
        kind: "different",
        lhs: scalar(mixedScalar),
        rhs: scalar(value),
        message: "the claimed Hessian is not the Hessian of that function"
      };
    }
    return { kind: "unknown", message: "the right hand side of a Hessian claim has to be a matrix" };
  }
  const tangent = directionalDerivative(field, def, env, pivotName, pivot, direction);
  const claimedVal = evalNode(field, claimed, env);
  const tangentScalar = asScalar(field, tangent);
  if (tangentScalar !== null && isMatrixVal(claimedVal) && !isScalarPivot) {
    const inner2 = innerProduct(field, claimedVal.m, direction.m);
    if (fieldClose(field, inner2, tangentScalar)) return { kind: "equal" };
    const dirMat = direction.m;
    if (claimedVal.m.r === dirMat.c && claimedVal.m.c === dirMat.r) {
      const flipped = innerProduct(field, transposeMat(claimedVal.m), dirMat);
      if (field.eq(flipped, tangentScalar)) {
        return {
          kind: "different",
          lhs: scalar(tangentScalar),
          rhs: scalar(flipped),
          message: "this is the numerator layout gradient; SAMOSA uses the denominator layout",
          layoutHint: "The gradient has the shape of the variable it is taken with respect to. Transpose it."
        };
      }
    }
    return {
      kind: "different",
      lhs: scalar(tangentScalar),
      rhs: scalar(inner2),
      message: "the claimed gradient is not the gradient of that function"
    };
  }
  if (tangentScalar !== null && isScalarVal(claimedVal) && isScalarPivot) {
    const expected = field.mul(claimedVal.v, direction.v);
    if (fieldClose(field, tangentScalar, expected)) return { kind: "equal" };
    return {
      kind: "different",
      lhs: tangent,
      rhs: claimedVal,
      message: "the claimed derivative is not the derivative of that function"
    };
  }
  if (isMatrixVal(tangent) && isMatrixVal(claimedVal) && isMatrixVal(direction)) {
    const product = matMul(field, claimedVal.m, direction.m);
    if (product.r === tangent.m.r && product.c === tangent.m.c) {
      let same = true;
      for (let i2 = 0; i2 < product.d.length; i2++) {
        if (!fieldClose(field, product.d[i2], tangent.m.d[i2])) {
          same = false;
          break;
        }
      }
      if (same) return { kind: "equal" };
    }
    return {
      kind: "different",
      lhs: tangent,
      rhs: claimedVal,
      message: "the claimed Jacobian is not the Jacobian of that function"
    };
  }
  return { kind: "unknown", message: "the two sides of this derivative claim do not have comparable shapes" };
}
function innerProduct(field, g, v) {
  let sum2 = field.zero;
  for (let i2 = 0; i2 < g.r; i2++) {
    for (let j = 0; j < g.c; j++) {
      sum2 = field.add(sum2, field.mul(g.d[i2 * g.c + j], v.d[i2 * v.c + j]));
    }
  }
  return sum2;
}
function quadraticForm(field, v, h, w) {
  let sum2 = field.zero;
  for (let i2 = 0; i2 < v.r; i2++) {
    for (let j = 0; j < h.c; j++) {
      sum2 = field.add(
        sum2,
        field.mul(field.mul(v.d[i2 * v.c], h.d[i2 * h.c + j]), w.d[j * w.c])
      );
    }
  }
  return sum2;
}
function transposeMat(m) {
  const d = new Array(m.r * m.c);
  for (let i2 = 0; i2 < m.r; i2++) for (let j = 0; j < m.c; j++) d[j * m.r + i2] = m.d[i2 * m.c + j];
  return { r: m.c, c: m.r, d };
}

// src/core/verdict/sides.ts
function compareSides(field, lhs, rhs, env, sampler) {
  return evaluateSides(field, lhs, rhs, env, sampler);
}
function evaluateSides(field, lhsNode, rhsNode, env, sampler) {
  const derivNode = lhsNode.k === "deriv" ? lhsNode : void 0;
  try {
    if (derivNode) {
      return compareDerivative(field, derivNode, rhsNode, env, sampler);
    }
    const lhs = evalNode(field, lhsNode, env);
    const rhs = evalNode(field, rhsNode, env);
    const realMatrix = (v) => v.k === "m" && !(v.m.r === 1 && v.m.c === 1);
    const zeroScalar = (v) => v.k === "s" && field.eq(v.v, field.zero);
    if (realMatrix(lhs) && rhs.k === "s") {
      if (zeroScalar(rhs) && lhs.k === "m") {
        const zero = { k: "m", m: zeros(lhs.m.r, lhs.m.c, field.zero) };
        if (valuesEqual(field, lhs, zero)) return { kind: "equal" };
        return { kind: "different", lhs, rhs: zero, message: "the two sides are not equal" };
      }
      return { kind: "unknown", message: "a matrix on the left, a scalar on the right", shape: true };
    }
    if (lhs.k === "s" && realMatrix(rhs)) {
      if (zeroScalar(lhs) && rhs.k === "m") {
        const zero = { k: "m", m: zeros(rhs.m.r, rhs.m.c, field.zero) };
        if (valuesEqual(field, zero, rhs)) return { kind: "equal" };
        return { kind: "different", lhs: zero, rhs, message: "the two sides are not equal" };
      }
      return { kind: "unknown", message: "a scalar on the left, a matrix on the right", shape: true };
    }
    if (valuesEqual(field, lhs, rhs)) return { kind: "equal" };
    return { kind: "different", lhs, rhs, message: "the two sides are not equal" };
  } catch (error) {
    if (error instanceof EvalError) {
      const domain = /singular|non square|domain/i.test(error.message);
      const shape = /shape mismatch|not square|non square/i.test(error.message);
      return { kind: "unknown", message: error.message, domain, shape };
    }
    if (error instanceof DomainError) {
      return { kind: "unknown", message: error.message, domain: true };
    }
    const detail = error instanceof Error ? error.message : String(error);
    return { kind: "unknown", message: `SAMOSA could not evaluate this step: ${detail}` };
  }
}

// src/core/verdict/exact.ts
function checkExact(step, ctx, defs, opts, card) {
  const dimVars = collectDimVars(ctx, step, defs);
  const settings = sizeSettings(dimVars, countsWithSize(ctx, stepNodes(step), defs));
  const complex = rowUsesComplexNumbers(ctx, step);
  const primes = complex ? [P1_2, P2_2] : [P1, P2];
  const corners = cornerCount(step, ctx, defs);
  if (corners > 7) {
    const message = "this step has too many structured symbols to draw every corner of";
    return {
      id: step.id,
      row: step.row,
      span: step.span,
      text: step.text,
      relation: step.relation,
      verdict: "unchecked",
      card: { ...card, assumptions: collectAssumptions(ctx, step) },
      message,
      reason: message,
      annotation: step.annotation
    };
  }
  const trialsNeeded = Math.max(2 ** corners, Math.min(opts.trials * 2 ** corners, 64));
  const mask = corners > 0 ? (1 << corners) - 1 : 0;
  let worstBound = 0;
  let worstDegree = 0;
  const working = [];
  const sizes = [];
  const assumptions = collectAssumptions(ctx, step);
  for (const setting of settings) {
    const perCorner = /* @__PURE__ */ new Map([
      [primes[0], new Array(1 << corners).fill(0)],
      [primes[1], new Array(1 << corners).fill(0)]
    ]);
    for (let trial = 0; trial < trialsNeeded; trial++) {
      for (const p of primes) {
        const rng = rngFor(opts.seed, step.id, settingKey(setting), trial, p);
        const outcome = complex ? runExactTrial(step, ctx, defs, setting, p, rng, trial, (q) => new GFp2Field(q)) : runExactTrial(step, ctx, defs, setting, p, rng, trial, (q) => new GFpField(q));
        if (outcome.kind === "ok") {
          perCorner.get(p)[trial & mask]++;
          continue;
        }
        if (outcome.kind === "unknown") {
          if (outcome.domain) {
            continue;
          }
          return {
            id: step.id,
            row: step.row,
            span: step.span,
            text: step.text,
            lhsSpan: step.lhs?.span,
            rhsSpan: step.rhs?.span,
            relation: step.relation,
            verdict: outcome.shape ? "shape" : "unchecked",
            card: { ...card, sizes, primes, assumptions },
            message: outcome.message,
            reason: outcome.message,
            annotation: step.annotation
          };
        }
        return {
          id: step.id,
          row: step.row,
          span: step.span,
          text: step.text,
          lhsSpan: step.lhs?.span,
          rhsSpan: step.rhs?.span,
          relation: step.relation,
          verdict: "wrong",
          mode: "exact",
          card: { ...card, sizes, primes, degree: worstDegree, bound: worstBound, assumptions },
          message: outcome.message,
          reason: outcome.message,
          counterexample: outcome.counterexample,
          layoutHint: outcome.layoutHint,
          annotation: step.annotation
        };
      }
    }
    const ranP1 = Math.min(...perCorner.get(primes[0]));
    const ranP2 = Math.min(...perCorner.get(primes[1]));
    if (ranP1 > 0 && ranP2 > 0) {
      working.push({ setting, ranP1, ranP2 });
    }
  }
  if (!working.length) {
    const message = "this step could not be evaluated at any size";
    return {
      id: step.id,
      row: step.row,
      span: step.span,
      relation: step.relation,
      verdict: "unchecked",
      card: { ...card, sizes, primes, assumptions },
      message,
      reason: message,
      annotation: step.annotation
    };
  }
  for (const { setting, ranP1, ranP2 } of working) {
    sizes.push(Object.fromEntries(setting));
    const errorsAt = ctx.errors.length;
    const dl = degreeOf(ctx, step.lhs, setting, defs);
    const dr = degreeOf(ctx, step.rhs, setting, defs);
    ctx.errors.length = errorsAt;
    const d = Math.max(dl.n + dr.d, dr.n + dl.d);
    worstDegree = Math.max(worstDegree, d);
    const bound = Math.pow(d / P1, ranP1) * Math.pow(d / P2, ranP2);
    worstBound = Math.max(worstBound, bound);
  }
  const stepSymbols = /* @__PURE__ */ new Set();
  collectSymbols(step.lhs, stepSymbols);
  collectSymbols(step.rhs, stepSymbols);
  const sampled = [...stepSymbols].some((name) => !isWhole(ctx, name) && !ctx.indices.has(name));
  if (worstDegree === 0 && sampled) {
    const message = "the degree bound of this step came out as 0 although symbols were sampled, which is an engine gap; SAMOSA claims nothing here";
    return {
      id: step.id,
      row: step.row,
      span: step.span,
      text: step.text,
      lhsSpan: step.lhs?.span,
      rhsSpan: step.rhs?.span,
      relation: step.relation,
      verdict: "inconclusive",
      card: { ...card, sizes, primes, assumptions },
      message,
      reason: message,
      annotation: step.annotation
    };
  }
  return {
    id: step.id,
    row: step.row,
    span: step.span,
    text: step.text,
    lhsSpan: step.lhs?.span,
    rhsSpan: step.rhs?.span,
    relation: step.relation,
    verdict: "ok",
    mode: hasExpectation(step) ? "quadrature" : "exact",
    card: {
      ...card,
      trialsPerSize: trialsNeeded,
      sizes,
      primes,
      degree: worstDegree,
      bound: worstBound,
      assumptions
    },
    message: "holds at every size tested",
    annotation: step.annotation
  };
}
function runExactTrial(step, ctx, defs, setting, p, rng, trial, makeField) {
  const field = makeField(p);
  const sampler = new Sampler(field, rng);
  const env = makeEnv(field, rng);
  env.defs = defs;
  env.sizes = new Map(setting);
  const free = freeVariables(step);
  const sampled = sampleFor(ctx, step, defs, setting, sampler, free, trial);
  if (sampled === "unknown") {
    return { kind: "unknown", message: "SAMOSA could not sample an instance of these objects" };
  }
  bindSample(env, sampled);
  const sides = evaluateSides(field, step.lhs, step.rhs, env, sampler);
  if (sides.kind === "unknown") {
    return { kind: "unknown", message: sides.message, domain: sides.domain, shape: sides.shape };
  }
  if (sides.kind === "equal") return { kind: "ok" };
  return {
    kind: "wrong",
    message: sides.message,
    layoutHint: sides.layoutHint,
    counterexample: buildCounterexample(ctx, step, setting, sampled.values, sides.lhs, sides.rhs, field)
  };
}

// src/core/fields/f64.ts
var F64Field = class {
  name = "f64";
  eps = 1e-13;
  zero = 0;
  one = 1;
  pi = Math.PI;
  add(a, b) {
    return a + b;
  }
  sub(a, b) {
    return a - b;
  }
  mul(a, b) {
    return a * b;
  }
  div(a, b) {
    return a / b;
  }
  neg(a) {
    return -a;
  }
  inv(a) {
    return 1 / a;
  }
  fromRational(n, d) {
    return n / d;
  }
  isZero(a) {
    return a === 0;
  }
  eq(a, b) {
    return a === b;
  }
  cmp(a, b) {
    return a === b ? 0 : a < b ? -1 : 1;
  }
  abs(a) {
    return Math.abs(a);
  }
  sqrt(a) {
    return Math.sqrt(a);
  }
  exp(a) {
    return Math.exp(a);
  }
  log(a) {
    return Math.log(a);
  }
  sin(a) {
    return Math.sin(a);
  }
  cos(a) {
    return Math.cos(a);
  }
  tanh(a) {
    return Math.tanh(a);
  }
  toNumber(a) {
    return a;
  }
  random(rng) {
    return rng() * 2 - 1;
  }
  normal(rng) {
    const u = Math.max(rng(), 1e-12);
    const v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
};

// node_modules/.pnpm/decimal.js@10.6.0/node_modules/decimal.js/decimal.mjs
var EXP_LIMIT = 9e15;
var MAX_DIGITS = 1e9;
var NUMERALS = "0123456789abcdef";
var LN10 = "2.3025850929940456840179914546843642076011014886287729760333279009675726096773524802359972050895982983419677840422862486334095254650828067566662873690987816894829072083255546808437998948262331985283935053089653777326288461633662222876982198867465436674744042432743651550489343149393914796194044002221051017141748003688084012647080685567743216228355220114804663715659121373450747856947683463616792101806445070648000277502684916746550586856935673420670581136429224554405758925724208241314695689016758940256776311356919292033376587141660230105703089634572075440370847469940168269282808481184289314848524948644871927809676271275775397027668605952496716674183485704422507197965004714951050492214776567636938662976979522110718264549734772662425709429322582798502585509785265383207606726317164309505995087807523710333101197857547331541421808427543863591778117054309827482385045648019095610299291824318237525357709750539565187697510374970888692180205189339507238539205144634197265287286965110862571492198849978748873771345686209167058";
var PI = "3.1415926535897932384626433832795028841971693993751058209749445923078164062862089986280348253421170679821480865132823066470938446095505822317253594081284811174502841027019385211055596446229489549303819644288109756659334461284756482337867831652712019091456485669234603486104543266482133936072602491412737245870066063155881748815209209628292540917153643678925903600113305305488204665213841469519415116094330572703657595919530921861173819326117931051185480744623799627495673518857527248912279381830119491298336733624406566430860213949463952247371907021798609437027705392171762931767523846748184676694051320005681271452635608277857713427577896091736371787214684409012249534301465495853710507922796892589235420199561121290219608640344181598136297747713099605187072113499999983729780499510597317328160963185950244594553469083026425223082533446850352619311881710100031378387528865875332083814206171776691473035982534904287554687311595628638823537875937519577818577805321712268066130019278766111959092164201989380952572010654858632789";
var DEFAULTS = {
  // These values must be integers within the stated ranges (inclusive).
  // Most of these values can be changed at run-time using the `Decimal.config` method.
  // The maximum number of significant digits of the result of a calculation or base conversion.
  // E.g. `Decimal.config({ precision: 20 });`
  precision: 20,
  // 1 to MAX_DIGITS
  // The rounding mode used when rounding to `precision`.
  //
  // ROUND_UP         0 Away from zero.
  // ROUND_DOWN       1 Towards zero.
  // ROUND_CEIL       2 Towards +Infinity.
  // ROUND_FLOOR      3 Towards -Infinity.
  // ROUND_HALF_UP    4 Towards nearest neighbour. If equidistant, up.
  // ROUND_HALF_DOWN  5 Towards nearest neighbour. If equidistant, down.
  // ROUND_HALF_EVEN  6 Towards nearest neighbour. If equidistant, towards even neighbour.
  // ROUND_HALF_CEIL  7 Towards nearest neighbour. If equidistant, towards +Infinity.
  // ROUND_HALF_FLOOR 8 Towards nearest neighbour. If equidistant, towards -Infinity.
  //
  // E.g.
  // `Decimal.rounding = 4;`
  // `Decimal.rounding = Decimal.ROUND_HALF_UP;`
  rounding: 4,
  // 0 to 8
  // The modulo mode used when calculating the modulus: a mod n.
  // The quotient (q = a / n) is calculated according to the corresponding rounding mode.
  // The remainder (r) is calculated as: r = a - n * q.
  //
  // UP         0 The remainder is positive if the dividend is negative, else is negative.
  // DOWN       1 The remainder has the same sign as the dividend (JavaScript %).
  // FLOOR      3 The remainder has the same sign as the divisor (Python %).
  // HALF_EVEN  6 The IEEE 754 remainder function.
  // EUCLID     9 Euclidian division. q = sign(n) * floor(a / abs(n)). Always positive.
  //
  // Truncated division (1), floored division (3), the IEEE 754 remainder (6), and Euclidian
  // division (9) are commonly used for the modulus operation. The other rounding modes can also
  // be used, but they may not give useful results.
  modulo: 1,
  // 0 to 9
  // The exponent value at and beneath which `toString` returns exponential notation.
  // JavaScript numbers: -7
  toExpNeg: -7,
  // 0 to -EXP_LIMIT
  // The exponent value at and above which `toString` returns exponential notation.
  // JavaScript numbers: 21
  toExpPos: 21,
  // 0 to EXP_LIMIT
  // The minimum exponent value, beneath which underflow to zero occurs.
  // JavaScript numbers: -324  (5e-324)
  minE: -EXP_LIMIT,
  // -1 to -EXP_LIMIT
  // The maximum exponent value, above which overflow to Infinity occurs.
  // JavaScript numbers: 308  (1.7976931348623157e+308)
  maxE: EXP_LIMIT,
  // 1 to EXP_LIMIT
  // Whether to use cryptographically-secure random number generation, if available.
  crypto: false
  // true/false
};
var inexact;
var quadrant;
var external = true;
var decimalError = "[DecimalError] ";
var invalidArgument = decimalError + "Invalid argument: ";
var precisionLimitExceeded = decimalError + "Precision limit exceeded";
var cryptoUnavailable = decimalError + "crypto unavailable";
var tag = "[object Decimal]";
var mathfloor = Math.floor;
var mathpow = Math.pow;
var isBinary = /^0b([01]+(\.[01]*)?|\.[01]+)(p[+-]?\d+)?$/i;
var isHex = /^0x([0-9a-f]+(\.[0-9a-f]*)?|\.[0-9a-f]+)(p[+-]?\d+)?$/i;
var isOctal = /^0o([0-7]+(\.[0-7]*)?|\.[0-7]+)(p[+-]?\d+)?$/i;
var isDecimal = /^(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?$/i;
var BASE = 1e7;
var LOG_BASE = 7;
var MAX_SAFE_INTEGER = 9007199254740991;
var LN10_PRECISION = LN10.length - 1;
var PI_PRECISION = PI.length - 1;
var P = { toStringTag: tag };
P.absoluteValue = P.abs = function() {
  var x2 = new this.constructor(this);
  if (x2.s < 0) x2.s = 1;
  return finalise(x2);
};
P.ceil = function() {
  return finalise(new this.constructor(this), this.e + 1, 2);
};
P.clampedTo = P.clamp = function(min2, max2) {
  var k, x2 = this, Ctor = x2.constructor;
  min2 = new Ctor(min2);
  max2 = new Ctor(max2);
  if (!min2.s || !max2.s) return new Ctor(NaN);
  if (min2.gt(max2)) throw Error(invalidArgument + max2);
  k = x2.cmp(min2);
  return k < 0 ? min2 : x2.cmp(max2) > 0 ? max2 : new Ctor(x2);
};
P.comparedTo = P.cmp = function(y) {
  var i2, j, xdL, ydL, x2 = this, xd = x2.d, yd = (y = new x2.constructor(y)).d, xs = x2.s, ys = y.s;
  if (!xd || !yd) {
    return !xs || !ys ? NaN : xs !== ys ? xs : xd === yd ? 0 : !xd ^ xs < 0 ? 1 : -1;
  }
  if (!xd[0] || !yd[0]) return xd[0] ? xs : yd[0] ? -ys : 0;
  if (xs !== ys) return xs;
  if (x2.e !== y.e) return x2.e > y.e ^ xs < 0 ? 1 : -1;
  xdL = xd.length;
  ydL = yd.length;
  for (i2 = 0, j = xdL < ydL ? xdL : ydL; i2 < j; ++i2) {
    if (xd[i2] !== yd[i2]) return xd[i2] > yd[i2] ^ xs < 0 ? 1 : -1;
  }
  return xdL === ydL ? 0 : xdL > ydL ^ xs < 0 ? 1 : -1;
};
P.cosine = P.cos = function() {
  var pr, rm, x2 = this, Ctor = x2.constructor;
  if (!x2.d) return new Ctor(NaN);
  if (!x2.d[0]) return new Ctor(1);
  pr = Ctor.precision;
  rm = Ctor.rounding;
  Ctor.precision = pr + Math.max(x2.e, x2.sd()) + LOG_BASE;
  Ctor.rounding = 1;
  x2 = cosine(Ctor, toLessThanHalfPi(Ctor, x2));
  Ctor.precision = pr;
  Ctor.rounding = rm;
  return finalise(quadrant == 2 || quadrant == 3 ? x2.neg() : x2, pr, rm, true);
};
P.cubeRoot = P.cbrt = function() {
  var e, m, n, r, rep, s, sd, t, t3, t3plusx, x2 = this, Ctor = x2.constructor;
  if (!x2.isFinite() || x2.isZero()) return new Ctor(x2);
  external = false;
  s = x2.s * mathpow(x2.s * x2, 1 / 3);
  if (!s || Math.abs(s) == 1 / 0) {
    n = digitsToString(x2.d);
    e = x2.e;
    if (s = (e - n.length + 1) % 3) n += s == 1 || s == -2 ? "0" : "00";
    s = mathpow(n, 1 / 3);
    e = mathfloor((e + 1) / 3) - (e % 3 == (e < 0 ? -1 : 2));
    if (s == 1 / 0) {
      n = "5e" + e;
    } else {
      n = s.toExponential();
      n = n.slice(0, n.indexOf("e") + 1) + e;
    }
    r = new Ctor(n);
    r.s = x2.s;
  } else {
    r = new Ctor(s.toString());
  }
  sd = (e = Ctor.precision) + 3;
  for (; ; ) {
    t = r;
    t3 = t.times(t).times(t);
    t3plusx = t3.plus(x2);
    r = divide(t3plusx.plus(x2).times(t), t3plusx.plus(t3), sd + 2, 1);
    if (digitsToString(t.d).slice(0, sd) === (n = digitsToString(r.d)).slice(0, sd)) {
      n = n.slice(sd - 3, sd + 1);
      if (n == "9999" || !rep && n == "4999") {
        if (!rep) {
          finalise(t, e + 1, 0);
          if (t.times(t).times(t).eq(x2)) {
            r = t;
            break;
          }
        }
        sd += 4;
        rep = 1;
      } else {
        if (!+n || !+n.slice(1) && n.charAt(0) == "5") {
          finalise(r, e + 1, 1);
          m = !r.times(r).times(r).eq(x2);
        }
        break;
      }
    }
  }
  external = true;
  return finalise(r, e, Ctor.rounding, m);
};
P.decimalPlaces = P.dp = function() {
  var w, d = this.d, n = NaN;
  if (d) {
    w = d.length - 1;
    n = (w - mathfloor(this.e / LOG_BASE)) * LOG_BASE;
    w = d[w];
    if (w) for (; w % 10 == 0; w /= 10) n--;
    if (n < 0) n = 0;
  }
  return n;
};
P.dividedBy = P.div = function(y) {
  return divide(this, new this.constructor(y));
};
P.dividedToIntegerBy = P.divToInt = function(y) {
  var x2 = this, Ctor = x2.constructor;
  return finalise(divide(x2, new Ctor(y), 0, 1, 1), Ctor.precision, Ctor.rounding);
};
P.equals = P.eq = function(y) {
  return this.cmp(y) === 0;
};
P.floor = function() {
  return finalise(new this.constructor(this), this.e + 1, 3);
};
P.greaterThan = P.gt = function(y) {
  return this.cmp(y) > 0;
};
P.greaterThanOrEqualTo = P.gte = function(y) {
  var k = this.cmp(y);
  return k == 1 || k === 0;
};
P.hyperbolicCosine = P.cosh = function() {
  var k, n, pr, rm, len, x2 = this, Ctor = x2.constructor, one = new Ctor(1);
  if (!x2.isFinite()) return new Ctor(x2.s ? 1 / 0 : NaN);
  if (x2.isZero()) return one;
  pr = Ctor.precision;
  rm = Ctor.rounding;
  Ctor.precision = pr + Math.max(x2.e, x2.sd()) + 4;
  Ctor.rounding = 1;
  len = x2.d.length;
  if (len < 32) {
    k = Math.ceil(len / 3);
    n = (1 / tinyPow(4, k)).toString();
  } else {
    k = 16;
    n = "2.3283064365386962890625e-10";
  }
  x2 = taylorSeries(Ctor, 1, x2.times(n), new Ctor(1), true);
  var cosh2_x, i2 = k, d8 = new Ctor(8);
  for (; i2--; ) {
    cosh2_x = x2.times(x2);
    x2 = one.minus(cosh2_x.times(d8.minus(cosh2_x.times(d8))));
  }
  return finalise(x2, Ctor.precision = pr, Ctor.rounding = rm, true);
};
P.hyperbolicSine = P.sinh = function() {
  var k, pr, rm, len, x2 = this, Ctor = x2.constructor;
  if (!x2.isFinite() || x2.isZero()) return new Ctor(x2);
  pr = Ctor.precision;
  rm = Ctor.rounding;
  Ctor.precision = pr + Math.max(x2.e, x2.sd()) + 4;
  Ctor.rounding = 1;
  len = x2.d.length;
  if (len < 3) {
    x2 = taylorSeries(Ctor, 2, x2, x2, true);
  } else {
    k = 1.4 * Math.sqrt(len);
    k = k > 16 ? 16 : k | 0;
    x2 = x2.times(1 / tinyPow(5, k));
    x2 = taylorSeries(Ctor, 2, x2, x2, true);
    var sinh2_x, d5 = new Ctor(5), d16 = new Ctor(16), d20 = new Ctor(20);
    for (; k--; ) {
      sinh2_x = x2.times(x2);
      x2 = x2.times(d5.plus(sinh2_x.times(d16.times(sinh2_x).plus(d20))));
    }
  }
  Ctor.precision = pr;
  Ctor.rounding = rm;
  return finalise(x2, pr, rm, true);
};
P.hyperbolicTangent = P.tanh = function() {
  var pr, rm, x2 = this, Ctor = x2.constructor;
  if (!x2.isFinite()) return new Ctor(x2.s);
  if (x2.isZero()) return new Ctor(x2);
  pr = Ctor.precision;
  rm = Ctor.rounding;
  Ctor.precision = pr + 7;
  Ctor.rounding = 1;
  return divide(x2.sinh(), x2.cosh(), Ctor.precision = pr, Ctor.rounding = rm);
};
P.inverseCosine = P.acos = function() {
  var x2 = this, Ctor = x2.constructor, k = x2.abs().cmp(1), pr = Ctor.precision, rm = Ctor.rounding;
  if (k !== -1) {
    return k === 0 ? x2.isNeg() ? getPi(Ctor, pr, rm) : new Ctor(0) : new Ctor(NaN);
  }
  if (x2.isZero()) return getPi(Ctor, pr + 4, rm).times(0.5);
  Ctor.precision = pr + 6;
  Ctor.rounding = 1;
  x2 = new Ctor(1).minus(x2).div(x2.plus(1)).sqrt().atan();
  Ctor.precision = pr;
  Ctor.rounding = rm;
  return x2.times(2);
};
P.inverseHyperbolicCosine = P.acosh = function() {
  var pr, rm, x2 = this, Ctor = x2.constructor;
  if (x2.lte(1)) return new Ctor(x2.eq(1) ? 0 : NaN);
  if (!x2.isFinite()) return new Ctor(x2);
  pr = Ctor.precision;
  rm = Ctor.rounding;
  Ctor.precision = pr + Math.max(Math.abs(x2.e), x2.sd()) + 4;
  Ctor.rounding = 1;
  external = false;
  x2 = x2.times(x2).minus(1).sqrt().plus(x2);
  external = true;
  Ctor.precision = pr;
  Ctor.rounding = rm;
  return x2.ln();
};
P.inverseHyperbolicSine = P.asinh = function() {
  var pr, rm, x2 = this, Ctor = x2.constructor;
  if (!x2.isFinite() || x2.isZero()) return new Ctor(x2);
  pr = Ctor.precision;
  rm = Ctor.rounding;
  Ctor.precision = pr + 2 * Math.max(Math.abs(x2.e), x2.sd()) + 6;
  Ctor.rounding = 1;
  external = false;
  x2 = x2.times(x2).plus(1).sqrt().plus(x2);
  external = true;
  Ctor.precision = pr;
  Ctor.rounding = rm;
  return x2.ln();
};
P.inverseHyperbolicTangent = P.atanh = function() {
  var pr, rm, wpr, xsd, x2 = this, Ctor = x2.constructor;
  if (!x2.isFinite()) return new Ctor(NaN);
  if (x2.e >= 0) return new Ctor(x2.abs().eq(1) ? x2.s / 0 : x2.isZero() ? x2 : NaN);
  pr = Ctor.precision;
  rm = Ctor.rounding;
  xsd = x2.sd();
  if (Math.max(xsd, pr) < 2 * -x2.e - 1) return finalise(new Ctor(x2), pr, rm, true);
  Ctor.precision = wpr = xsd - x2.e;
  x2 = divide(x2.plus(1), new Ctor(1).minus(x2), wpr + pr, 1);
  Ctor.precision = pr + 4;
  Ctor.rounding = 1;
  x2 = x2.ln();
  Ctor.precision = pr;
  Ctor.rounding = rm;
  return x2.times(0.5);
};
P.inverseSine = P.asin = function() {
  var halfPi, k, pr, rm, x2 = this, Ctor = x2.constructor;
  if (x2.isZero()) return new Ctor(x2);
  k = x2.abs().cmp(1);
  pr = Ctor.precision;
  rm = Ctor.rounding;
  if (k !== -1) {
    if (k === 0) {
      halfPi = getPi(Ctor, pr + 4, rm).times(0.5);
      halfPi.s = x2.s;
      return halfPi;
    }
    return new Ctor(NaN);
  }
  Ctor.precision = pr + 6;
  Ctor.rounding = 1;
  x2 = x2.div(new Ctor(1).minus(x2.times(x2)).sqrt().plus(1)).atan();
  Ctor.precision = pr;
  Ctor.rounding = rm;
  return x2.times(2);
};
P.inverseTangent = P.atan = function() {
  var i2, j, k, n, px, t, r, wpr, x2, x3 = this, Ctor = x3.constructor, pr = Ctor.precision, rm = Ctor.rounding;
  if (!x3.isFinite()) {
    if (!x3.s) return new Ctor(NaN);
    if (pr + 4 <= PI_PRECISION) {
      r = getPi(Ctor, pr + 4, rm).times(0.5);
      r.s = x3.s;
      return r;
    }
  } else if (x3.isZero()) {
    return new Ctor(x3);
  } else if (x3.abs().eq(1) && pr + 4 <= PI_PRECISION) {
    r = getPi(Ctor, pr + 4, rm).times(0.25);
    r.s = x3.s;
    return r;
  }
  Ctor.precision = wpr = pr + 10;
  Ctor.rounding = 1;
  k = Math.min(28, wpr / LOG_BASE + 2 | 0);
  for (i2 = k; i2; --i2) x3 = x3.div(x3.times(x3).plus(1).sqrt().plus(1));
  external = false;
  j = Math.ceil(wpr / LOG_BASE);
  n = 1;
  x2 = x3.times(x3);
  r = new Ctor(x3);
  px = x3;
  for (; i2 !== -1; ) {
    px = px.times(x2);
    t = r.minus(px.div(n += 2));
    px = px.times(x2);
    r = t.plus(px.div(n += 2));
    if (r.d[j] !== void 0) for (i2 = j; r.d[i2] === t.d[i2] && i2--; ) ;
  }
  if (k) r = r.times(2 << k - 1);
  external = true;
  return finalise(r, Ctor.precision = pr, Ctor.rounding = rm, true);
};
P.isFinite = function() {
  return !!this.d;
};
P.isInteger = P.isInt = function() {
  return !!this.d && mathfloor(this.e / LOG_BASE) > this.d.length - 2;
};
P.isNaN = function() {
  return !this.s;
};
P.isNegative = P.isNeg = function() {
  return this.s < 0;
};
P.isPositive = P.isPos = function() {
  return this.s > 0;
};
P.isZero = function() {
  return !!this.d && this.d[0] === 0;
};
P.lessThan = P.lt = function(y) {
  return this.cmp(y) < 0;
};
P.lessThanOrEqualTo = P.lte = function(y) {
  return this.cmp(y) < 1;
};
P.logarithm = P.log = function(base2) {
  var isBase10, d, denominator, k, inf, num, sd, r, arg = this, Ctor = arg.constructor, pr = Ctor.precision, rm = Ctor.rounding, guard = 5;
  if (base2 == null) {
    base2 = new Ctor(10);
    isBase10 = true;
  } else {
    base2 = new Ctor(base2);
    d = base2.d;
    if (base2.s < 0 || !d || !d[0] || base2.eq(1)) return new Ctor(NaN);
    isBase10 = base2.eq(10);
  }
  d = arg.d;
  if (arg.s < 0 || !d || !d[0] || arg.eq(1)) {
    return new Ctor(d && !d[0] ? -1 / 0 : arg.s != 1 ? NaN : d ? 0 : 1 / 0);
  }
  if (isBase10) {
    if (d.length > 1) {
      inf = true;
    } else {
      for (k = d[0]; k % 10 === 0; ) k /= 10;
      inf = k !== 1;
    }
  }
  external = false;
  sd = pr + guard;
  num = naturalLogarithm(arg, sd);
  denominator = isBase10 ? getLn10(Ctor, sd + 10) : naturalLogarithm(base2, sd);
  r = divide(num, denominator, sd, 1);
  if (checkRoundingDigits(r.d, k = pr, rm)) {
    do {
      sd += 10;
      num = naturalLogarithm(arg, sd);
      denominator = isBase10 ? getLn10(Ctor, sd + 10) : naturalLogarithm(base2, sd);
      r = divide(num, denominator, sd, 1);
      if (!inf) {
        if (+digitsToString(r.d).slice(k + 1, k + 15) + 1 == 1e14) {
          r = finalise(r, pr + 1, 0);
        }
        break;
      }
    } while (checkRoundingDigits(r.d, k += 10, rm));
  }
  external = true;
  return finalise(r, pr, rm);
};
P.minus = P.sub = function(y) {
  var d, e, i2, j, k, len, pr, rm, xd, xe, xLTy, yd, x2 = this, Ctor = x2.constructor;
  y = new Ctor(y);
  if (!x2.d || !y.d) {
    if (!x2.s || !y.s) y = new Ctor(NaN);
    else if (x2.d) y.s = -y.s;
    else y = new Ctor(y.d || x2.s !== y.s ? x2 : NaN);
    return y;
  }
  if (x2.s != y.s) {
    y.s = -y.s;
    return x2.plus(y);
  }
  xd = x2.d;
  yd = y.d;
  pr = Ctor.precision;
  rm = Ctor.rounding;
  if (!xd[0] || !yd[0]) {
    if (yd[0]) y.s = -y.s;
    else if (xd[0]) y = new Ctor(x2);
    else return new Ctor(rm === 3 ? -0 : 0);
    return external ? finalise(y, pr, rm) : y;
  }
  e = mathfloor(y.e / LOG_BASE);
  xe = mathfloor(x2.e / LOG_BASE);
  xd = xd.slice();
  k = xe - e;
  if (k) {
    xLTy = k < 0;
    if (xLTy) {
      d = xd;
      k = -k;
      len = yd.length;
    } else {
      d = yd;
      e = xe;
      len = xd.length;
    }
    i2 = Math.max(Math.ceil(pr / LOG_BASE), len) + 2;
    if (k > i2) {
      k = i2;
      d.length = 1;
    }
    d.reverse();
    for (i2 = k; i2--; ) d.push(0);
    d.reverse();
  } else {
    i2 = xd.length;
    len = yd.length;
    xLTy = i2 < len;
    if (xLTy) len = i2;
    for (i2 = 0; i2 < len; i2++) {
      if (xd[i2] != yd[i2]) {
        xLTy = xd[i2] < yd[i2];
        break;
      }
    }
    k = 0;
  }
  if (xLTy) {
    d = xd;
    xd = yd;
    yd = d;
    y.s = -y.s;
  }
  len = xd.length;
  for (i2 = yd.length - len; i2 > 0; --i2) xd[len++] = 0;
  for (i2 = yd.length; i2 > k; ) {
    if (xd[--i2] < yd[i2]) {
      for (j = i2; j && xd[--j] === 0; ) xd[j] = BASE - 1;
      --xd[j];
      xd[i2] += BASE;
    }
    xd[i2] -= yd[i2];
  }
  for (; xd[--len] === 0; ) xd.pop();
  for (; xd[0] === 0; xd.shift()) --e;
  if (!xd[0]) return new Ctor(rm === 3 ? -0 : 0);
  y.d = xd;
  y.e = getBase10Exponent(xd, e);
  return external ? finalise(y, pr, rm) : y;
};
P.modulo = P.mod = function(y) {
  var q, x2 = this, Ctor = x2.constructor;
  y = new Ctor(y);
  if (!x2.d || !y.s || y.d && !y.d[0]) return new Ctor(NaN);
  if (!y.d || x2.d && !x2.d[0]) {
    return finalise(new Ctor(x2), Ctor.precision, Ctor.rounding);
  }
  external = false;
  if (Ctor.modulo == 9) {
    q = divide(x2, y.abs(), 0, 3, 1);
    q.s *= y.s;
  } else {
    q = divide(x2, y, 0, Ctor.modulo, 1);
  }
  q = q.times(y);
  external = true;
  return x2.minus(q);
};
P.naturalExponential = P.exp = function() {
  return naturalExponential(this);
};
P.naturalLogarithm = P.ln = function() {
  return naturalLogarithm(this);
};
P.negated = P.neg = function() {
  var x2 = new this.constructor(this);
  x2.s = -x2.s;
  return finalise(x2);
};
P.plus = P.add = function(y) {
  var carry, d, e, i2, k, len, pr, rm, xd, yd, x2 = this, Ctor = x2.constructor;
  y = new Ctor(y);
  if (!x2.d || !y.d) {
    if (!x2.s || !y.s) y = new Ctor(NaN);
    else if (!x2.d) y = new Ctor(y.d || x2.s === y.s ? x2 : NaN);
    return y;
  }
  if (x2.s != y.s) {
    y.s = -y.s;
    return x2.minus(y);
  }
  xd = x2.d;
  yd = y.d;
  pr = Ctor.precision;
  rm = Ctor.rounding;
  if (!xd[0] || !yd[0]) {
    if (!yd[0]) y = new Ctor(x2);
    return external ? finalise(y, pr, rm) : y;
  }
  k = mathfloor(x2.e / LOG_BASE);
  e = mathfloor(y.e / LOG_BASE);
  xd = xd.slice();
  i2 = k - e;
  if (i2) {
    if (i2 < 0) {
      d = xd;
      i2 = -i2;
      len = yd.length;
    } else {
      d = yd;
      e = k;
      len = xd.length;
    }
    k = Math.ceil(pr / LOG_BASE);
    len = k > len ? k + 1 : len + 1;
    if (i2 > len) {
      i2 = len;
      d.length = 1;
    }
    d.reverse();
    for (; i2--; ) d.push(0);
    d.reverse();
  }
  len = xd.length;
  i2 = yd.length;
  if (len - i2 < 0) {
    i2 = len;
    d = yd;
    yd = xd;
    xd = d;
  }
  for (carry = 0; i2; ) {
    carry = (xd[--i2] = xd[i2] + yd[i2] + carry) / BASE | 0;
    xd[i2] %= BASE;
  }
  if (carry) {
    xd.unshift(carry);
    ++e;
  }
  for (len = xd.length; xd[--len] == 0; ) xd.pop();
  y.d = xd;
  y.e = getBase10Exponent(xd, e);
  return external ? finalise(y, pr, rm) : y;
};
P.precision = P.sd = function(z2) {
  var k, x2 = this;
  if (z2 !== void 0 && z2 !== !!z2 && z2 !== 1 && z2 !== 0) throw Error(invalidArgument + z2);
  if (x2.d) {
    k = getPrecision(x2.d);
    if (z2 && x2.e + 1 > k) k = x2.e + 1;
  } else {
    k = NaN;
  }
  return k;
};
P.round = function() {
  var x2 = this, Ctor = x2.constructor;
  return finalise(new Ctor(x2), x2.e + 1, Ctor.rounding);
};
P.sine = P.sin = function() {
  var pr, rm, x2 = this, Ctor = x2.constructor;
  if (!x2.isFinite()) return new Ctor(NaN);
  if (x2.isZero()) return new Ctor(x2);
  pr = Ctor.precision;
  rm = Ctor.rounding;
  Ctor.precision = pr + Math.max(x2.e, x2.sd()) + LOG_BASE;
  Ctor.rounding = 1;
  x2 = sine(Ctor, toLessThanHalfPi(Ctor, x2));
  Ctor.precision = pr;
  Ctor.rounding = rm;
  return finalise(quadrant > 2 ? x2.neg() : x2, pr, rm, true);
};
P.squareRoot = P.sqrt = function() {
  var m, n, sd, r, rep, t, x2 = this, d = x2.d, e = x2.e, s = x2.s, Ctor = x2.constructor;
  if (s !== 1 || !d || !d[0]) {
    return new Ctor(!s || s < 0 && (!d || d[0]) ? NaN : d ? x2 : 1 / 0);
  }
  external = false;
  s = Math.sqrt(+x2);
  if (s == 0 || s == 1 / 0) {
    n = digitsToString(d);
    if ((n.length + e) % 2 == 0) n += "0";
    s = Math.sqrt(n);
    e = mathfloor((e + 1) / 2) - (e < 0 || e % 2);
    if (s == 1 / 0) {
      n = "5e" + e;
    } else {
      n = s.toExponential();
      n = n.slice(0, n.indexOf("e") + 1) + e;
    }
    r = new Ctor(n);
  } else {
    r = new Ctor(s.toString());
  }
  sd = (e = Ctor.precision) + 3;
  for (; ; ) {
    t = r;
    r = t.plus(divide(x2, t, sd + 2, 1)).times(0.5);
    if (digitsToString(t.d).slice(0, sd) === (n = digitsToString(r.d)).slice(0, sd)) {
      n = n.slice(sd - 3, sd + 1);
      if (n == "9999" || !rep && n == "4999") {
        if (!rep) {
          finalise(t, e + 1, 0);
          if (t.times(t).eq(x2)) {
            r = t;
            break;
          }
        }
        sd += 4;
        rep = 1;
      } else {
        if (!+n || !+n.slice(1) && n.charAt(0) == "5") {
          finalise(r, e + 1, 1);
          m = !r.times(r).eq(x2);
        }
        break;
      }
    }
  }
  external = true;
  return finalise(r, e, Ctor.rounding, m);
};
P.tangent = P.tan = function() {
  var pr, rm, x2 = this, Ctor = x2.constructor;
  if (!x2.isFinite()) return new Ctor(NaN);
  if (x2.isZero()) return new Ctor(x2);
  pr = Ctor.precision;
  rm = Ctor.rounding;
  Ctor.precision = pr + 10;
  Ctor.rounding = 1;
  x2 = x2.sin();
  x2.s = 1;
  x2 = divide(x2, new Ctor(1).minus(x2.times(x2)).sqrt(), pr + 10, 0);
  Ctor.precision = pr;
  Ctor.rounding = rm;
  return finalise(quadrant == 2 || quadrant == 4 ? x2.neg() : x2, pr, rm, true);
};
P.times = P.mul = function(y) {
  var carry, e, i2, k, r, rL, t, xdL, ydL, x2 = this, Ctor = x2.constructor, xd = x2.d, yd = (y = new Ctor(y)).d;
  y.s *= x2.s;
  if (!xd || !xd[0] || !yd || !yd[0]) {
    return new Ctor(!y.s || xd && !xd[0] && !yd || yd && !yd[0] && !xd ? NaN : !xd || !yd ? y.s / 0 : y.s * 0);
  }
  e = mathfloor(x2.e / LOG_BASE) + mathfloor(y.e / LOG_BASE);
  xdL = xd.length;
  ydL = yd.length;
  if (xdL < ydL) {
    r = xd;
    xd = yd;
    yd = r;
    rL = xdL;
    xdL = ydL;
    ydL = rL;
  }
  r = [];
  rL = xdL + ydL;
  for (i2 = rL; i2--; ) r.push(0);
  for (i2 = ydL; --i2 >= 0; ) {
    carry = 0;
    for (k = xdL + i2; k > i2; ) {
      t = r[k] + yd[i2] * xd[k - i2 - 1] + carry;
      r[k--] = t % BASE | 0;
      carry = t / BASE | 0;
    }
    r[k] = (r[k] + carry) % BASE | 0;
  }
  for (; !r[--rL]; ) r.pop();
  if (carry) ++e;
  else r.shift();
  y.d = r;
  y.e = getBase10Exponent(r, e);
  return external ? finalise(y, Ctor.precision, Ctor.rounding) : y;
};
P.toBinary = function(sd, rm) {
  return toStringBinary(this, 2, sd, rm);
};
P.toDecimalPlaces = P.toDP = function(dp, rm) {
  var x2 = this, Ctor = x2.constructor;
  x2 = new Ctor(x2);
  if (dp === void 0) return x2;
  checkInt32(dp, 0, MAX_DIGITS);
  if (rm === void 0) rm = Ctor.rounding;
  else checkInt32(rm, 0, 8);
  return finalise(x2, dp + x2.e + 1, rm);
};
P.toExponential = function(dp, rm) {
  var str, x2 = this, Ctor = x2.constructor;
  if (dp === void 0) {
    str = finiteToString(x2, true);
  } else {
    checkInt32(dp, 0, MAX_DIGITS);
    if (rm === void 0) rm = Ctor.rounding;
    else checkInt32(rm, 0, 8);
    x2 = finalise(new Ctor(x2), dp + 1, rm);
    str = finiteToString(x2, true, dp + 1);
  }
  return x2.isNeg() && !x2.isZero() ? "-" + str : str;
};
P.toFixed = function(dp, rm) {
  var str, y, x2 = this, Ctor = x2.constructor;
  if (dp === void 0) {
    str = finiteToString(x2);
  } else {
    checkInt32(dp, 0, MAX_DIGITS);
    if (rm === void 0) rm = Ctor.rounding;
    else checkInt32(rm, 0, 8);
    y = finalise(new Ctor(x2), dp + x2.e + 1, rm);
    str = finiteToString(y, false, dp + y.e + 1);
  }
  return x2.isNeg() && !x2.isZero() ? "-" + str : str;
};
P.toFraction = function(maxD) {
  var d, d0, d1, d2, e, k, n, n0, n1, pr, q, r, x2 = this, xd = x2.d, Ctor = x2.constructor;
  if (!xd) return new Ctor(x2);
  n1 = d0 = new Ctor(1);
  d1 = n0 = new Ctor(0);
  d = new Ctor(d1);
  e = d.e = getPrecision(xd) - x2.e - 1;
  k = e % LOG_BASE;
  d.d[0] = mathpow(10, k < 0 ? LOG_BASE + k : k);
  if (maxD == null) {
    maxD = e > 0 ? d : n1;
  } else {
    n = new Ctor(maxD);
    if (!n.isInt() || n.lt(n1)) throw Error(invalidArgument + n);
    maxD = n.gt(d) ? e > 0 ? d : n1 : n;
  }
  external = false;
  n = new Ctor(digitsToString(xd));
  pr = Ctor.precision;
  Ctor.precision = e = xd.length * LOG_BASE * 2;
  for (; ; ) {
    q = divide(n, d, 0, 1, 1);
    d2 = d0.plus(q.times(d1));
    if (d2.cmp(maxD) == 1) break;
    d0 = d1;
    d1 = d2;
    d2 = n1;
    n1 = n0.plus(q.times(d2));
    n0 = d2;
    d2 = d;
    d = n.minus(q.times(d2));
    n = d2;
  }
  d2 = divide(maxD.minus(d0), d1, 0, 1, 1);
  n0 = n0.plus(d2.times(n1));
  d0 = d0.plus(d2.times(d1));
  n0.s = n1.s = x2.s;
  r = divide(n1, d1, e, 1).minus(x2).abs().cmp(divide(n0, d0, e, 1).minus(x2).abs()) < 1 ? [n1, d1] : [n0, d0];
  Ctor.precision = pr;
  external = true;
  return r;
};
P.toHexadecimal = P.toHex = function(sd, rm) {
  return toStringBinary(this, 16, sd, rm);
};
P.toNearest = function(y, rm) {
  var x2 = this, Ctor = x2.constructor;
  x2 = new Ctor(x2);
  if (y == null) {
    if (!x2.d) return x2;
    y = new Ctor(1);
    rm = Ctor.rounding;
  } else {
    y = new Ctor(y);
    if (rm === void 0) {
      rm = Ctor.rounding;
    } else {
      checkInt32(rm, 0, 8);
    }
    if (!x2.d) return y.s ? x2 : y;
    if (!y.d) {
      if (y.s) y.s = x2.s;
      return y;
    }
  }
  if (y.d[0]) {
    external = false;
    x2 = divide(x2, y, 0, rm, 1).times(y);
    external = true;
    finalise(x2);
  } else {
    y.s = x2.s;
    x2 = y;
  }
  return x2;
};
P.toNumber = function() {
  return +this;
};
P.toOctal = function(sd, rm) {
  return toStringBinary(this, 8, sd, rm);
};
P.toPower = P.pow = function(y) {
  var e, k, pr, r, rm, s, x2 = this, Ctor = x2.constructor, yn = +(y = new Ctor(y));
  if (!x2.d || !y.d || !x2.d[0] || !y.d[0]) return new Ctor(mathpow(+x2, yn));
  x2 = new Ctor(x2);
  if (x2.eq(1)) return x2;
  pr = Ctor.precision;
  rm = Ctor.rounding;
  if (y.eq(1)) return finalise(x2, pr, rm);
  e = mathfloor(y.e / LOG_BASE);
  if (e >= y.d.length - 1 && (k = yn < 0 ? -yn : yn) <= MAX_SAFE_INTEGER) {
    r = intPow(Ctor, x2, k, pr);
    return y.s < 0 ? new Ctor(1).div(r) : finalise(r, pr, rm);
  }
  s = x2.s;
  if (s < 0) {
    if (e < y.d.length - 1) return new Ctor(NaN);
    if ((y.d[e] & 1) == 0) s = 1;
    if (x2.e == 0 && x2.d[0] == 1 && x2.d.length == 1) {
      x2.s = s;
      return x2;
    }
  }
  k = mathpow(+x2, yn);
  e = k == 0 || !isFinite(k) ? mathfloor(yn * (Math.log("0." + digitsToString(x2.d)) / Math.LN10 + x2.e + 1)) : new Ctor(k + "").e;
  if (e > Ctor.maxE + 1 || e < Ctor.minE - 1) return new Ctor(e > 0 ? s / 0 : 0);
  external = false;
  Ctor.rounding = x2.s = 1;
  k = Math.min(12, (e + "").length);
  r = naturalExponential(y.times(naturalLogarithm(x2, pr + k)), pr);
  if (r.d) {
    r = finalise(r, pr + 5, 1);
    if (checkRoundingDigits(r.d, pr, rm)) {
      e = pr + 10;
      r = finalise(naturalExponential(y.times(naturalLogarithm(x2, e + k)), e), e + 5, 1);
      if (+digitsToString(r.d).slice(pr + 1, pr + 15) + 1 == 1e14) {
        r = finalise(r, pr + 1, 0);
      }
    }
  }
  r.s = s;
  external = true;
  Ctor.rounding = rm;
  return finalise(r, pr, rm);
};
P.toPrecision = function(sd, rm) {
  var str, x2 = this, Ctor = x2.constructor;
  if (sd === void 0) {
    str = finiteToString(x2, x2.e <= Ctor.toExpNeg || x2.e >= Ctor.toExpPos);
  } else {
    checkInt32(sd, 1, MAX_DIGITS);
    if (rm === void 0) rm = Ctor.rounding;
    else checkInt32(rm, 0, 8);
    x2 = finalise(new Ctor(x2), sd, rm);
    str = finiteToString(x2, sd <= x2.e || x2.e <= Ctor.toExpNeg, sd);
  }
  return x2.isNeg() && !x2.isZero() ? "-" + str : str;
};
P.toSignificantDigits = P.toSD = function(sd, rm) {
  var x2 = this, Ctor = x2.constructor;
  if (sd === void 0) {
    sd = Ctor.precision;
    rm = Ctor.rounding;
  } else {
    checkInt32(sd, 1, MAX_DIGITS);
    if (rm === void 0) rm = Ctor.rounding;
    else checkInt32(rm, 0, 8);
  }
  return finalise(new Ctor(x2), sd, rm);
};
P.toString = function() {
  var x2 = this, Ctor = x2.constructor, str = finiteToString(x2, x2.e <= Ctor.toExpNeg || x2.e >= Ctor.toExpPos);
  return x2.isNeg() && !x2.isZero() ? "-" + str : str;
};
P.truncated = P.trunc = function() {
  return finalise(new this.constructor(this), this.e + 1, 1);
};
P.valueOf = P.toJSON = function() {
  var x2 = this, Ctor = x2.constructor, str = finiteToString(x2, x2.e <= Ctor.toExpNeg || x2.e >= Ctor.toExpPos);
  return x2.isNeg() ? "-" + str : str;
};
function digitsToString(d) {
  var i2, k, ws, indexOfLastWord = d.length - 1, str = "", w = d[0];
  if (indexOfLastWord > 0) {
    str += w;
    for (i2 = 1; i2 < indexOfLastWord; i2++) {
      ws = d[i2] + "";
      k = LOG_BASE - ws.length;
      if (k) str += getZeroString(k);
      str += ws;
    }
    w = d[i2];
    ws = w + "";
    k = LOG_BASE - ws.length;
    if (k) str += getZeroString(k);
  } else if (w === 0) {
    return "0";
  }
  for (; w % 10 === 0; ) w /= 10;
  return str + w;
}
function checkInt32(i2, min2, max2) {
  if (i2 !== ~~i2 || i2 < min2 || i2 > max2) {
    throw Error(invalidArgument + i2);
  }
}
function checkRoundingDigits(d, i2, rm, repeating) {
  var di, k, r, rd;
  for (k = d[0]; k >= 10; k /= 10) --i2;
  if (--i2 < 0) {
    i2 += LOG_BASE;
    di = 0;
  } else {
    di = Math.ceil((i2 + 1) / LOG_BASE);
    i2 %= LOG_BASE;
  }
  k = mathpow(10, LOG_BASE - i2);
  rd = d[di] % k | 0;
  if (repeating == null) {
    if (i2 < 3) {
      if (i2 == 0) rd = rd / 100 | 0;
      else if (i2 == 1) rd = rd / 10 | 0;
      r = rm < 4 && rd == 99999 || rm > 3 && rd == 49999 || rd == 5e4 || rd == 0;
    } else {
      r = (rm < 4 && rd + 1 == k || rm > 3 && rd + 1 == k / 2) && (d[di + 1] / k / 100 | 0) == mathpow(10, i2 - 2) - 1 || (rd == k / 2 || rd == 0) && (d[di + 1] / k / 100 | 0) == 0;
    }
  } else {
    if (i2 < 4) {
      if (i2 == 0) rd = rd / 1e3 | 0;
      else if (i2 == 1) rd = rd / 100 | 0;
      else if (i2 == 2) rd = rd / 10 | 0;
      r = (repeating || rm < 4) && rd == 9999 || !repeating && rm > 3 && rd == 4999;
    } else {
      r = ((repeating || rm < 4) && rd + 1 == k || !repeating && rm > 3 && rd + 1 == k / 2) && (d[di + 1] / k / 1e3 | 0) == mathpow(10, i2 - 3) - 1;
    }
  }
  return r;
}
function convertBase(str, baseIn, baseOut) {
  var j, arr = [0], arrL, i2 = 0, strL = str.length;
  for (; i2 < strL; ) {
    for (arrL = arr.length; arrL--; ) arr[arrL] *= baseIn;
    arr[0] += NUMERALS.indexOf(str.charAt(i2++));
    for (j = 0; j < arr.length; j++) {
      if (arr[j] > baseOut - 1) {
        if (arr[j + 1] === void 0) arr[j + 1] = 0;
        arr[j + 1] += arr[j] / baseOut | 0;
        arr[j] %= baseOut;
      }
    }
  }
  return arr.reverse();
}
function cosine(Ctor, x2) {
  var k, len, y;
  if (x2.isZero()) return x2;
  len = x2.d.length;
  if (len < 32) {
    k = Math.ceil(len / 3);
    y = (1 / tinyPow(4, k)).toString();
  } else {
    k = 16;
    y = "2.3283064365386962890625e-10";
  }
  Ctor.precision += k;
  x2 = taylorSeries(Ctor, 1, x2.times(y), new Ctor(1));
  for (var i2 = k; i2--; ) {
    var cos2x = x2.times(x2);
    x2 = cos2x.times(cos2x).minus(cos2x).times(8).plus(1);
  }
  Ctor.precision -= k;
  return x2;
}
var divide = /* @__PURE__ */ (function() {
  function multiplyInteger(x2, k, base2) {
    var temp, carry = 0, i2 = x2.length;
    for (x2 = x2.slice(); i2--; ) {
      temp = x2[i2] * k + carry;
      x2[i2] = temp % base2 | 0;
      carry = temp / base2 | 0;
    }
    if (carry) x2.unshift(carry);
    return x2;
  }
  function compare(a, b, aL, bL) {
    var i2, r;
    if (aL != bL) {
      r = aL > bL ? 1 : -1;
    } else {
      for (i2 = r = 0; i2 < aL; i2++) {
        if (a[i2] != b[i2]) {
          r = a[i2] > b[i2] ? 1 : -1;
          break;
        }
      }
    }
    return r;
  }
  function subtract(a, b, aL, base2) {
    var i2 = 0;
    for (; aL--; ) {
      a[aL] -= i2;
      i2 = a[aL] < b[aL] ? 1 : 0;
      a[aL] = i2 * base2 + a[aL] - b[aL];
    }
    for (; !a[0] && a.length > 1; ) a.shift();
  }
  return function(x2, y, pr, rm, dp, base2) {
    var cmp, e, i2, k, logBase, more, prod, prodL, q, qd, rem, remL, rem0, sd, t, xi, xL, yd0, yL, yz, Ctor = x2.constructor, sign2 = x2.s == y.s ? 1 : -1, xd = x2.d, yd = y.d;
    if (!xd || !xd[0] || !yd || !yd[0]) {
      return new Ctor(
        // Return NaN if either NaN, or both Infinity or 0.
        !x2.s || !y.s || (xd ? yd && xd[0] == yd[0] : !yd) ? NaN : (
          // Return ±0 if x is 0 or y is ±Infinity, or return ±Infinity as y is 0.
          xd && xd[0] == 0 || !yd ? sign2 * 0 : sign2 / 0
        )
      );
    }
    if (base2) {
      logBase = 1;
      e = x2.e - y.e;
    } else {
      base2 = BASE;
      logBase = LOG_BASE;
      e = mathfloor(x2.e / logBase) - mathfloor(y.e / logBase);
    }
    yL = yd.length;
    xL = xd.length;
    q = new Ctor(sign2);
    qd = q.d = [];
    for (i2 = 0; yd[i2] == (xd[i2] || 0); i2++) ;
    if (yd[i2] > (xd[i2] || 0)) e--;
    if (pr == null) {
      sd = pr = Ctor.precision;
      rm = Ctor.rounding;
    } else if (dp) {
      sd = pr + (x2.e - y.e) + 1;
    } else {
      sd = pr;
    }
    if (sd < 0) {
      qd.push(1);
      more = true;
    } else {
      sd = sd / logBase + 2 | 0;
      i2 = 0;
      if (yL == 1) {
        k = 0;
        yd = yd[0];
        sd++;
        for (; (i2 < xL || k) && sd--; i2++) {
          t = k * base2 + (xd[i2] || 0);
          qd[i2] = t / yd | 0;
          k = t % yd | 0;
        }
        more = k || i2 < xL;
      } else {
        k = base2 / (yd[0] + 1) | 0;
        if (k > 1) {
          yd = multiplyInteger(yd, k, base2);
          xd = multiplyInteger(xd, k, base2);
          yL = yd.length;
          xL = xd.length;
        }
        xi = yL;
        rem = xd.slice(0, yL);
        remL = rem.length;
        for (; remL < yL; ) rem[remL++] = 0;
        yz = yd.slice();
        yz.unshift(0);
        yd0 = yd[0];
        if (yd[1] >= base2 / 2) ++yd0;
        do {
          k = 0;
          cmp = compare(yd, rem, yL, remL);
          if (cmp < 0) {
            rem0 = rem[0];
            if (yL != remL) rem0 = rem0 * base2 + (rem[1] || 0);
            k = rem0 / yd0 | 0;
            if (k > 1) {
              if (k >= base2) k = base2 - 1;
              prod = multiplyInteger(yd, k, base2);
              prodL = prod.length;
              remL = rem.length;
              cmp = compare(prod, rem, prodL, remL);
              if (cmp == 1) {
                k--;
                subtract(prod, yL < prodL ? yz : yd, prodL, base2);
              }
            } else {
              if (k == 0) cmp = k = 1;
              prod = yd.slice();
            }
            prodL = prod.length;
            if (prodL < remL) prod.unshift(0);
            subtract(rem, prod, remL, base2);
            if (cmp == -1) {
              remL = rem.length;
              cmp = compare(yd, rem, yL, remL);
              if (cmp < 1) {
                k++;
                subtract(rem, yL < remL ? yz : yd, remL, base2);
              }
            }
            remL = rem.length;
          } else if (cmp === 0) {
            k++;
            rem = [0];
          }
          qd[i2++] = k;
          if (cmp && rem[0]) {
            rem[remL++] = xd[xi] || 0;
          } else {
            rem = [xd[xi]];
            remL = 1;
          }
        } while ((xi++ < xL || rem[0] !== void 0) && sd--);
        more = rem[0] !== void 0;
      }
      if (!qd[0]) qd.shift();
    }
    if (logBase == 1) {
      q.e = e;
      inexact = more;
    } else {
      for (i2 = 1, k = qd[0]; k >= 10; k /= 10) i2++;
      q.e = i2 + e * logBase - 1;
      finalise(q, dp ? pr + q.e + 1 : pr, rm, more);
    }
    return q;
  };
})();
function finalise(x2, sd, rm, isTruncated) {
  var digits, i2, j, k, rd, roundUp, w, xd, xdi, Ctor = x2.constructor;
  out: if (sd != null) {
    xd = x2.d;
    if (!xd) return x2;
    for (digits = 1, k = xd[0]; k >= 10; k /= 10) digits++;
    i2 = sd - digits;
    if (i2 < 0) {
      i2 += LOG_BASE;
      j = sd;
      w = xd[xdi = 0];
      rd = w / mathpow(10, digits - j - 1) % 10 | 0;
    } else {
      xdi = Math.ceil((i2 + 1) / LOG_BASE);
      k = xd.length;
      if (xdi >= k) {
        if (isTruncated) {
          for (; k++ <= xdi; ) xd.push(0);
          w = rd = 0;
          digits = 1;
          i2 %= LOG_BASE;
          j = i2 - LOG_BASE + 1;
        } else {
          break out;
        }
      } else {
        w = k = xd[xdi];
        for (digits = 1; k >= 10; k /= 10) digits++;
        i2 %= LOG_BASE;
        j = i2 - LOG_BASE + digits;
        rd = j < 0 ? 0 : w / mathpow(10, digits - j - 1) % 10 | 0;
      }
    }
    isTruncated = isTruncated || sd < 0 || xd[xdi + 1] !== void 0 || (j < 0 ? w : w % mathpow(10, digits - j - 1));
    roundUp = rm < 4 ? (rd || isTruncated) && (rm == 0 || rm == (x2.s < 0 ? 3 : 2)) : rd > 5 || rd == 5 && (rm == 4 || isTruncated || rm == 6 && // Check whether the digit to the left of the rounding digit is odd.
    (i2 > 0 ? j > 0 ? w / mathpow(10, digits - j) : 0 : xd[xdi - 1]) % 10 & 1 || rm == (x2.s < 0 ? 8 : 7));
    if (sd < 1 || !xd[0]) {
      xd.length = 0;
      if (roundUp) {
        sd -= x2.e + 1;
        xd[0] = mathpow(10, (LOG_BASE - sd % LOG_BASE) % LOG_BASE);
        x2.e = -sd || 0;
      } else {
        xd[0] = x2.e = 0;
      }
      return x2;
    }
    if (i2 == 0) {
      xd.length = xdi;
      k = 1;
      xdi--;
    } else {
      xd.length = xdi + 1;
      k = mathpow(10, LOG_BASE - i2);
      xd[xdi] = j > 0 ? (w / mathpow(10, digits - j) % mathpow(10, j) | 0) * k : 0;
    }
    if (roundUp) {
      for (; ; ) {
        if (xdi == 0) {
          for (i2 = 1, j = xd[0]; j >= 10; j /= 10) i2++;
          j = xd[0] += k;
          for (k = 1; j >= 10; j /= 10) k++;
          if (i2 != k) {
            x2.e++;
            if (xd[0] == BASE) xd[0] = 1;
          }
          break;
        } else {
          xd[xdi] += k;
          if (xd[xdi] != BASE) break;
          xd[xdi--] = 0;
          k = 1;
        }
      }
    }
    for (i2 = xd.length; xd[--i2] === 0; ) xd.pop();
  }
  if (external) {
    if (x2.e > Ctor.maxE) {
      x2.d = null;
      x2.e = NaN;
    } else if (x2.e < Ctor.minE) {
      x2.e = 0;
      x2.d = [0];
    }
  }
  return x2;
}
function finiteToString(x2, isExp, sd) {
  if (!x2.isFinite()) return nonFiniteToString(x2);
  var k, e = x2.e, str = digitsToString(x2.d), len = str.length;
  if (isExp) {
    if (sd && (k = sd - len) > 0) {
      str = str.charAt(0) + "." + str.slice(1) + getZeroString(k);
    } else if (len > 1) {
      str = str.charAt(0) + "." + str.slice(1);
    }
    str = str + (x2.e < 0 ? "e" : "e+") + x2.e;
  } else if (e < 0) {
    str = "0." + getZeroString(-e - 1) + str;
    if (sd && (k = sd - len) > 0) str += getZeroString(k);
  } else if (e >= len) {
    str += getZeroString(e + 1 - len);
    if (sd && (k = sd - e - 1) > 0) str = str + "." + getZeroString(k);
  } else {
    if ((k = e + 1) < len) str = str.slice(0, k) + "." + str.slice(k);
    if (sd && (k = sd - len) > 0) {
      if (e + 1 === len) str += ".";
      str += getZeroString(k);
    }
  }
  return str;
}
function getBase10Exponent(digits, e) {
  var w = digits[0];
  for (e *= LOG_BASE; w >= 10; w /= 10) e++;
  return e;
}
function getLn10(Ctor, sd, pr) {
  if (sd > LN10_PRECISION) {
    external = true;
    if (pr) Ctor.precision = pr;
    throw Error(precisionLimitExceeded);
  }
  return finalise(new Ctor(LN10), sd, 1, true);
}
function getPi(Ctor, sd, rm) {
  if (sd > PI_PRECISION) throw Error(precisionLimitExceeded);
  return finalise(new Ctor(PI), sd, rm, true);
}
function getPrecision(digits) {
  var w = digits.length - 1, len = w * LOG_BASE + 1;
  w = digits[w];
  if (w) {
    for (; w % 10 == 0; w /= 10) len--;
    for (w = digits[0]; w >= 10; w /= 10) len++;
  }
  return len;
}
function getZeroString(k) {
  var zs = "";
  for (; k--; ) zs += "0";
  return zs;
}
function intPow(Ctor, x2, n, pr) {
  var isTruncated, r = new Ctor(1), k = Math.ceil(pr / LOG_BASE + 4);
  external = false;
  for (; ; ) {
    if (n % 2) {
      r = r.times(x2);
      if (truncate(r.d, k)) isTruncated = true;
    }
    n = mathfloor(n / 2);
    if (n === 0) {
      n = r.d.length - 1;
      if (isTruncated && r.d[n] === 0) ++r.d[n];
      break;
    }
    x2 = x2.times(x2);
    truncate(x2.d, k);
  }
  external = true;
  return r;
}
function isOdd(n) {
  return n.d[n.d.length - 1] & 1;
}
function maxOrMin(Ctor, args, n) {
  var k, y, x2 = new Ctor(args[0]), i2 = 0;
  for (; ++i2 < args.length; ) {
    y = new Ctor(args[i2]);
    if (!y.s) {
      x2 = y;
      break;
    }
    k = x2.cmp(y);
    if (k === n || k === 0 && x2.s === n) {
      x2 = y;
    }
  }
  return x2;
}
function naturalExponential(x2, sd) {
  var denominator, guard, j, pow2, sum2, t, wpr, rep = 0, i2 = 0, k = 0, Ctor = x2.constructor, rm = Ctor.rounding, pr = Ctor.precision;
  if (!x2.d || !x2.d[0] || x2.e > 17) {
    return new Ctor(x2.d ? !x2.d[0] ? 1 : x2.s < 0 ? 0 : 1 / 0 : x2.s ? x2.s < 0 ? 0 : x2 : 0 / 0);
  }
  if (sd == null) {
    external = false;
    wpr = pr;
  } else {
    wpr = sd;
  }
  t = new Ctor(0.03125);
  while (x2.e > -2) {
    x2 = x2.times(t);
    k += 5;
  }
  guard = Math.log(mathpow(2, k)) / Math.LN10 * 2 + 5 | 0;
  wpr += guard;
  denominator = pow2 = sum2 = new Ctor(1);
  Ctor.precision = wpr;
  for (; ; ) {
    pow2 = finalise(pow2.times(x2), wpr, 1);
    denominator = denominator.times(++i2);
    t = sum2.plus(divide(pow2, denominator, wpr, 1));
    if (digitsToString(t.d).slice(0, wpr) === digitsToString(sum2.d).slice(0, wpr)) {
      j = k;
      while (j--) sum2 = finalise(sum2.times(sum2), wpr, 1);
      if (sd == null) {
        if (rep < 3 && checkRoundingDigits(sum2.d, wpr - guard, rm, rep)) {
          Ctor.precision = wpr += 10;
          denominator = pow2 = t = new Ctor(1);
          i2 = 0;
          rep++;
        } else {
          return finalise(sum2, Ctor.precision = pr, rm, external = true);
        }
      } else {
        Ctor.precision = pr;
        return sum2;
      }
    }
    sum2 = t;
  }
}
function naturalLogarithm(y, sd) {
  var c, c0, denominator, e, numerator, rep, sum2, t, wpr, x1, x2, n = 1, guard = 10, x3 = y, xd = x3.d, Ctor = x3.constructor, rm = Ctor.rounding, pr = Ctor.precision;
  if (x3.s < 0 || !xd || !xd[0] || !x3.e && xd[0] == 1 && xd.length == 1) {
    return new Ctor(xd && !xd[0] ? -1 / 0 : x3.s != 1 ? NaN : xd ? 0 : x3);
  }
  if (sd == null) {
    external = false;
    wpr = pr;
  } else {
    wpr = sd;
  }
  Ctor.precision = wpr += guard;
  c = digitsToString(xd);
  c0 = c.charAt(0);
  if (Math.abs(e = x3.e) < 15e14) {
    while (c0 < 7 && c0 != 1 || c0 == 1 && c.charAt(1) > 3) {
      x3 = x3.times(y);
      c = digitsToString(x3.d);
      c0 = c.charAt(0);
      n++;
    }
    e = x3.e;
    if (c0 > 1) {
      x3 = new Ctor("0." + c);
      e++;
    } else {
      x3 = new Ctor(c0 + "." + c.slice(1));
    }
  } else {
    t = getLn10(Ctor, wpr + 2, pr).times(e + "");
    x3 = naturalLogarithm(new Ctor(c0 + "." + c.slice(1)), wpr - guard).plus(t);
    Ctor.precision = pr;
    return sd == null ? finalise(x3, pr, rm, external = true) : x3;
  }
  x1 = x3;
  sum2 = numerator = x3 = divide(x3.minus(1), x3.plus(1), wpr, 1);
  x2 = finalise(x3.times(x3), wpr, 1);
  denominator = 3;
  for (; ; ) {
    numerator = finalise(numerator.times(x2), wpr, 1);
    t = sum2.plus(divide(numerator, new Ctor(denominator), wpr, 1));
    if (digitsToString(t.d).slice(0, wpr) === digitsToString(sum2.d).slice(0, wpr)) {
      sum2 = sum2.times(2);
      if (e !== 0) sum2 = sum2.plus(getLn10(Ctor, wpr + 2, pr).times(e + ""));
      sum2 = divide(sum2, new Ctor(n), wpr, 1);
      if (sd == null) {
        if (checkRoundingDigits(sum2.d, wpr - guard, rm, rep)) {
          Ctor.precision = wpr += guard;
          t = numerator = x3 = divide(x1.minus(1), x1.plus(1), wpr, 1);
          x2 = finalise(x3.times(x3), wpr, 1);
          denominator = rep = 1;
        } else {
          return finalise(sum2, Ctor.precision = pr, rm, external = true);
        }
      } else {
        Ctor.precision = pr;
        return sum2;
      }
    }
    sum2 = t;
    denominator += 2;
  }
}
function nonFiniteToString(x2) {
  return String(x2.s * x2.s / 0);
}
function parseDecimal(x2, str) {
  var e, i2, len;
  if ((e = str.indexOf(".")) > -1) str = str.replace(".", "");
  if ((i2 = str.search(/e/i)) > 0) {
    if (e < 0) e = i2;
    e += +str.slice(i2 + 1);
    str = str.substring(0, i2);
  } else if (e < 0) {
    e = str.length;
  }
  for (i2 = 0; str.charCodeAt(i2) === 48; i2++) ;
  for (len = str.length; str.charCodeAt(len - 1) === 48; --len) ;
  str = str.slice(i2, len);
  if (str) {
    len -= i2;
    x2.e = e = e - i2 - 1;
    x2.d = [];
    i2 = (e + 1) % LOG_BASE;
    if (e < 0) i2 += LOG_BASE;
    if (i2 < len) {
      if (i2) x2.d.push(+str.slice(0, i2));
      for (len -= LOG_BASE; i2 < len; ) x2.d.push(+str.slice(i2, i2 += LOG_BASE));
      str = str.slice(i2);
      i2 = LOG_BASE - str.length;
    } else {
      i2 -= len;
    }
    for (; i2--; ) str += "0";
    x2.d.push(+str);
    if (external) {
      if (x2.e > x2.constructor.maxE) {
        x2.d = null;
        x2.e = NaN;
      } else if (x2.e < x2.constructor.minE) {
        x2.e = 0;
        x2.d = [0];
      }
    }
  } else {
    x2.e = 0;
    x2.d = [0];
  }
  return x2;
}
function parseOther(x2, str) {
  var base2, Ctor, divisor, i2, isFloat, len, p, xd, xe;
  if (str.indexOf("_") > -1) {
    str = str.replace(/(\d)_(?=\d)/g, "$1");
    if (isDecimal.test(str)) return parseDecimal(x2, str);
  } else if (str === "Infinity" || str === "NaN") {
    if (!+str) x2.s = NaN;
    x2.e = NaN;
    x2.d = null;
    return x2;
  }
  if (isHex.test(str)) {
    base2 = 16;
    str = str.toLowerCase();
  } else if (isBinary.test(str)) {
    base2 = 2;
  } else if (isOctal.test(str)) {
    base2 = 8;
  } else {
    throw Error(invalidArgument + str);
  }
  i2 = str.search(/p/i);
  if (i2 > 0) {
    p = +str.slice(i2 + 1);
    str = str.substring(2, i2);
  } else {
    str = str.slice(2);
  }
  i2 = str.indexOf(".");
  isFloat = i2 >= 0;
  Ctor = x2.constructor;
  if (isFloat) {
    str = str.replace(".", "");
    len = str.length;
    i2 = len - i2;
    divisor = intPow(Ctor, new Ctor(base2), i2, i2 * 2);
  }
  xd = convertBase(str, base2, BASE);
  xe = xd.length - 1;
  for (i2 = xe; xd[i2] === 0; --i2) xd.pop();
  if (i2 < 0) return new Ctor(x2.s * 0);
  x2.e = getBase10Exponent(xd, xe);
  x2.d = xd;
  external = false;
  if (isFloat) x2 = divide(x2, divisor, len * 4);
  if (p) x2 = x2.times(Math.abs(p) < 54 ? mathpow(2, p) : Decimal.pow(2, p));
  external = true;
  return x2;
}
function sine(Ctor, x2) {
  var k, len = x2.d.length;
  if (len < 3) {
    return x2.isZero() ? x2 : taylorSeries(Ctor, 2, x2, x2);
  }
  k = 1.4 * Math.sqrt(len);
  k = k > 16 ? 16 : k | 0;
  x2 = x2.times(1 / tinyPow(5, k));
  x2 = taylorSeries(Ctor, 2, x2, x2);
  var sin2_x, d5 = new Ctor(5), d16 = new Ctor(16), d20 = new Ctor(20);
  for (; k--; ) {
    sin2_x = x2.times(x2);
    x2 = x2.times(d5.plus(sin2_x.times(d16.times(sin2_x).minus(d20))));
  }
  return x2;
}
function taylorSeries(Ctor, n, x2, y, isHyperbolic) {
  var j, t, u, x22, i2 = 1, pr = Ctor.precision, k = Math.ceil(pr / LOG_BASE);
  external = false;
  x22 = x2.times(x2);
  u = new Ctor(y);
  for (; ; ) {
    t = divide(u.times(x22), new Ctor(n++ * n++), pr, 1);
    u = isHyperbolic ? y.plus(t) : y.minus(t);
    y = divide(t.times(x22), new Ctor(n++ * n++), pr, 1);
    t = u.plus(y);
    if (t.d[k] !== void 0) {
      for (j = k; t.d[j] === u.d[j] && j--; ) ;
      if (j == -1) break;
    }
    j = u;
    u = y;
    y = t;
    t = j;
    i2++;
  }
  external = true;
  t.d.length = k + 1;
  return t;
}
function tinyPow(b, e) {
  var n = b;
  while (--e) n *= b;
  return n;
}
function toLessThanHalfPi(Ctor, x2) {
  var t, isNeg = x2.s < 0, pi = getPi(Ctor, Ctor.precision, 1), halfPi = pi.times(0.5);
  x2 = x2.abs();
  if (x2.lte(halfPi)) {
    quadrant = isNeg ? 4 : 1;
    return x2;
  }
  t = x2.divToInt(pi);
  if (t.isZero()) {
    quadrant = isNeg ? 3 : 2;
  } else {
    x2 = x2.minus(t.times(pi));
    if (x2.lte(halfPi)) {
      quadrant = isOdd(t) ? isNeg ? 2 : 3 : isNeg ? 4 : 1;
      return x2;
    }
    quadrant = isOdd(t) ? isNeg ? 1 : 4 : isNeg ? 3 : 2;
  }
  return x2.minus(pi).abs();
}
function toStringBinary(x2, baseOut, sd, rm) {
  var base2, e, i2, k, len, roundUp, str, xd, y, Ctor = x2.constructor, isExp = sd !== void 0;
  if (isExp) {
    checkInt32(sd, 1, MAX_DIGITS);
    if (rm === void 0) rm = Ctor.rounding;
    else checkInt32(rm, 0, 8);
  } else {
    sd = Ctor.precision;
    rm = Ctor.rounding;
  }
  if (!x2.isFinite()) {
    str = nonFiniteToString(x2);
  } else {
    str = finiteToString(x2);
    i2 = str.indexOf(".");
    if (isExp) {
      base2 = 2;
      if (baseOut == 16) {
        sd = sd * 4 - 3;
      } else if (baseOut == 8) {
        sd = sd * 3 - 2;
      }
    } else {
      base2 = baseOut;
    }
    if (i2 >= 0) {
      str = str.replace(".", "");
      y = new Ctor(1);
      y.e = str.length - i2;
      y.d = convertBase(finiteToString(y), 10, base2);
      y.e = y.d.length;
    }
    xd = convertBase(str, 10, base2);
    e = len = xd.length;
    for (; xd[--len] == 0; ) xd.pop();
    if (!xd[0]) {
      str = isExp ? "0p+0" : "0";
    } else {
      if (i2 < 0) {
        e--;
      } else {
        x2 = new Ctor(x2);
        x2.d = xd;
        x2.e = e;
        x2 = divide(x2, y, sd, rm, 0, base2);
        xd = x2.d;
        e = x2.e;
        roundUp = inexact;
      }
      i2 = xd[sd];
      k = base2 / 2;
      roundUp = roundUp || xd[sd + 1] !== void 0;
      roundUp = rm < 4 ? (i2 !== void 0 || roundUp) && (rm === 0 || rm === (x2.s < 0 ? 3 : 2)) : i2 > k || i2 === k && (rm === 4 || roundUp || rm === 6 && xd[sd - 1] & 1 || rm === (x2.s < 0 ? 8 : 7));
      xd.length = sd;
      if (roundUp) {
        for (; ++xd[--sd] > base2 - 1; ) {
          xd[sd] = 0;
          if (!sd) {
            ++e;
            xd.unshift(1);
          }
        }
      }
      for (len = xd.length; !xd[len - 1]; --len) ;
      for (i2 = 0, str = ""; i2 < len; i2++) str += NUMERALS.charAt(xd[i2]);
      if (isExp) {
        if (len > 1) {
          if (baseOut == 16 || baseOut == 8) {
            i2 = baseOut == 16 ? 4 : 3;
            for (--len; len % i2; len++) str += "0";
            xd = convertBase(str, base2, baseOut);
            for (len = xd.length; !xd[len - 1]; --len) ;
            for (i2 = 1, str = "1."; i2 < len; i2++) str += NUMERALS.charAt(xd[i2]);
          } else {
            str = str.charAt(0) + "." + str.slice(1);
          }
        }
        str = str + (e < 0 ? "p" : "p+") + e;
      } else if (e < 0) {
        for (; ++e; ) str = "0" + str;
        str = "0." + str;
      } else {
        if (++e > len) for (e -= len; e--; ) str += "0";
        else if (e < len) str = str.slice(0, e) + "." + str.slice(e);
      }
    }
    str = (baseOut == 16 ? "0x" : baseOut == 2 ? "0b" : baseOut == 8 ? "0o" : "") + str;
  }
  return x2.s < 0 ? "-" + str : str;
}
function truncate(arr, len) {
  if (arr.length > len) {
    arr.length = len;
    return true;
  }
}
function abs(x2) {
  return new this(x2).abs();
}
function acos(x2) {
  return new this(x2).acos();
}
function acosh(x2) {
  return new this(x2).acosh();
}
function add(x2, y) {
  return new this(x2).plus(y);
}
function asin(x2) {
  return new this(x2).asin();
}
function asinh(x2) {
  return new this(x2).asinh();
}
function atan(x2) {
  return new this(x2).atan();
}
function atanh(x2) {
  return new this(x2).atanh();
}
function atan2(y, x2) {
  y = new this(y);
  x2 = new this(x2);
  var r, pr = this.precision, rm = this.rounding, wpr = pr + 4;
  if (!y.s || !x2.s) {
    r = new this(NaN);
  } else if (!y.d && !x2.d) {
    r = getPi(this, wpr, 1).times(x2.s > 0 ? 0.25 : 0.75);
    r.s = y.s;
  } else if (!x2.d || y.isZero()) {
    r = x2.s < 0 ? getPi(this, pr, rm) : new this(0);
    r.s = y.s;
  } else if (!y.d || x2.isZero()) {
    r = getPi(this, wpr, 1).times(0.5);
    r.s = y.s;
  } else if (x2.s < 0) {
    this.precision = wpr;
    this.rounding = 1;
    r = this.atan(divide(y, x2, wpr, 1));
    x2 = getPi(this, wpr, 1);
    this.precision = pr;
    this.rounding = rm;
    r = y.s < 0 ? r.minus(x2) : r.plus(x2);
  } else {
    r = this.atan(divide(y, x2, wpr, 1));
  }
  return r;
}
function cbrt(x2) {
  return new this(x2).cbrt();
}
function ceil(x2) {
  return finalise(x2 = new this(x2), x2.e + 1, 2);
}
function clamp(x2, min2, max2) {
  return new this(x2).clamp(min2, max2);
}
function config(obj) {
  if (!obj || typeof obj !== "object") throw Error(decimalError + "Object expected");
  var i2, p, v, useDefaults = obj.defaults === true, ps = [
    "precision",
    1,
    MAX_DIGITS,
    "rounding",
    0,
    8,
    "toExpNeg",
    -EXP_LIMIT,
    0,
    "toExpPos",
    0,
    EXP_LIMIT,
    "maxE",
    0,
    EXP_LIMIT,
    "minE",
    -EXP_LIMIT,
    0,
    "modulo",
    0,
    9
  ];
  for (i2 = 0; i2 < ps.length; i2 += 3) {
    if (p = ps[i2], useDefaults) this[p] = DEFAULTS[p];
    if ((v = obj[p]) !== void 0) {
      if (mathfloor(v) === v && v >= ps[i2 + 1] && v <= ps[i2 + 2]) this[p] = v;
      else throw Error(invalidArgument + p + ": " + v);
    }
  }
  if (p = "crypto", useDefaults) this[p] = DEFAULTS[p];
  if ((v = obj[p]) !== void 0) {
    if (v === true || v === false || v === 0 || v === 1) {
      if (v) {
        if (typeof crypto != "undefined" && crypto && (crypto.getRandomValues || crypto.randomBytes)) {
          this[p] = true;
        } else {
          throw Error(cryptoUnavailable);
        }
      } else {
        this[p] = false;
      }
    } else {
      throw Error(invalidArgument + p + ": " + v);
    }
  }
  return this;
}
function cos(x2) {
  return new this(x2).cos();
}
function cosh(x2) {
  return new this(x2).cosh();
}
function clone(obj) {
  var i2, p, ps;
  function Decimal2(v) {
    var e, i3, t, x2 = this;
    if (!(x2 instanceof Decimal2)) return new Decimal2(v);
    x2.constructor = Decimal2;
    if (isDecimalInstance(v)) {
      x2.s = v.s;
      if (external) {
        if (!v.d || v.e > Decimal2.maxE) {
          x2.e = NaN;
          x2.d = null;
        } else if (v.e < Decimal2.minE) {
          x2.e = 0;
          x2.d = [0];
        } else {
          x2.e = v.e;
          x2.d = v.d.slice();
        }
      } else {
        x2.e = v.e;
        x2.d = v.d ? v.d.slice() : v.d;
      }
      return;
    }
    t = typeof v;
    if (t === "number") {
      if (v === 0) {
        x2.s = 1 / v < 0 ? -1 : 1;
        x2.e = 0;
        x2.d = [0];
        return;
      }
      if (v < 0) {
        v = -v;
        x2.s = -1;
      } else {
        x2.s = 1;
      }
      if (v === ~~v && v < 1e7) {
        for (e = 0, i3 = v; i3 >= 10; i3 /= 10) e++;
        if (external) {
          if (e > Decimal2.maxE) {
            x2.e = NaN;
            x2.d = null;
          } else if (e < Decimal2.minE) {
            x2.e = 0;
            x2.d = [0];
          } else {
            x2.e = e;
            x2.d = [v];
          }
        } else {
          x2.e = e;
          x2.d = [v];
        }
        return;
      }
      if (v * 0 !== 0) {
        if (!v) x2.s = NaN;
        x2.e = NaN;
        x2.d = null;
        return;
      }
      return parseDecimal(x2, v.toString());
    }
    if (t === "string") {
      if ((i3 = v.charCodeAt(0)) === 45) {
        v = v.slice(1);
        x2.s = -1;
      } else {
        if (i3 === 43) v = v.slice(1);
        x2.s = 1;
      }
      return isDecimal.test(v) ? parseDecimal(x2, v) : parseOther(x2, v);
    }
    if (t === "bigint") {
      if (v < 0) {
        v = -v;
        x2.s = -1;
      } else {
        x2.s = 1;
      }
      return parseDecimal(x2, v.toString());
    }
    throw Error(invalidArgument + v);
  }
  Decimal2.prototype = P;
  Decimal2.ROUND_UP = 0;
  Decimal2.ROUND_DOWN = 1;
  Decimal2.ROUND_CEIL = 2;
  Decimal2.ROUND_FLOOR = 3;
  Decimal2.ROUND_HALF_UP = 4;
  Decimal2.ROUND_HALF_DOWN = 5;
  Decimal2.ROUND_HALF_EVEN = 6;
  Decimal2.ROUND_HALF_CEIL = 7;
  Decimal2.ROUND_HALF_FLOOR = 8;
  Decimal2.EUCLID = 9;
  Decimal2.config = Decimal2.set = config;
  Decimal2.clone = clone;
  Decimal2.isDecimal = isDecimalInstance;
  Decimal2.abs = abs;
  Decimal2.acos = acos;
  Decimal2.acosh = acosh;
  Decimal2.add = add;
  Decimal2.asin = asin;
  Decimal2.asinh = asinh;
  Decimal2.atan = atan;
  Decimal2.atanh = atanh;
  Decimal2.atan2 = atan2;
  Decimal2.cbrt = cbrt;
  Decimal2.ceil = ceil;
  Decimal2.clamp = clamp;
  Decimal2.cos = cos;
  Decimal2.cosh = cosh;
  Decimal2.div = div;
  Decimal2.exp = exp;
  Decimal2.floor = floor;
  Decimal2.hypot = hypot;
  Decimal2.ln = ln;
  Decimal2.log = log;
  Decimal2.log10 = log10;
  Decimal2.log2 = log2;
  Decimal2.max = max;
  Decimal2.min = min;
  Decimal2.mod = mod;
  Decimal2.mul = mul;
  Decimal2.pow = pow;
  Decimal2.random = random;
  Decimal2.round = round;
  Decimal2.sign = sign;
  Decimal2.sin = sin;
  Decimal2.sinh = sinh;
  Decimal2.sqrt = sqrt;
  Decimal2.sub = sub;
  Decimal2.sum = sum;
  Decimal2.tan = tan;
  Decimal2.tanh = tanh;
  Decimal2.trunc = trunc;
  if (obj === void 0) obj = {};
  if (obj) {
    if (obj.defaults !== true) {
      ps = ["precision", "rounding", "toExpNeg", "toExpPos", "maxE", "minE", "modulo", "crypto"];
      for (i2 = 0; i2 < ps.length; ) if (!obj.hasOwnProperty(p = ps[i2++])) obj[p] = this[p];
    }
  }
  Decimal2.config(obj);
  return Decimal2;
}
function div(x2, y) {
  return new this(x2).div(y);
}
function exp(x2) {
  return new this(x2).exp();
}
function floor(x2) {
  return finalise(x2 = new this(x2), x2.e + 1, 3);
}
function hypot() {
  var i2, n, t = new this(0);
  external = false;
  for (i2 = 0; i2 < arguments.length; ) {
    n = new this(arguments[i2++]);
    if (!n.d) {
      if (n.s) {
        external = true;
        return new this(1 / 0);
      }
      t = n;
    } else if (t.d) {
      t = t.plus(n.times(n));
    }
  }
  external = true;
  return t.sqrt();
}
function isDecimalInstance(obj) {
  return obj instanceof Decimal || obj && obj.toStringTag === tag || false;
}
function ln(x2) {
  return new this(x2).ln();
}
function log(x2, y) {
  return new this(x2).log(y);
}
function log2(x2) {
  return new this(x2).log(2);
}
function log10(x2) {
  return new this(x2).log(10);
}
function max() {
  return maxOrMin(this, arguments, -1);
}
function min() {
  return maxOrMin(this, arguments, 1);
}
function mod(x2, y) {
  return new this(x2).mod(y);
}
function mul(x2, y) {
  return new this(x2).mul(y);
}
function pow(x2, y) {
  return new this(x2).pow(y);
}
function random(sd) {
  var d, e, k, n, i2 = 0, r = new this(1), rd = [];
  if (sd === void 0) sd = this.precision;
  else checkInt32(sd, 1, MAX_DIGITS);
  k = Math.ceil(sd / LOG_BASE);
  if (!this.crypto) {
    for (; i2 < k; ) rd[i2++] = Math.random() * 1e7 | 0;
  } else if (crypto.getRandomValues) {
    d = crypto.getRandomValues(new Uint32Array(k));
    for (; i2 < k; ) {
      n = d[i2];
      if (n >= 429e7) {
        d[i2] = crypto.getRandomValues(new Uint32Array(1))[0];
      } else {
        rd[i2++] = n % 1e7;
      }
    }
  } else if (crypto.randomBytes) {
    d = crypto.randomBytes(k *= 4);
    for (; i2 < k; ) {
      n = d[i2] + (d[i2 + 1] << 8) + (d[i2 + 2] << 16) + ((d[i2 + 3] & 127) << 24);
      if (n >= 214e7) {
        crypto.randomBytes(4).copy(d, i2);
      } else {
        rd.push(n % 1e7);
        i2 += 4;
      }
    }
    i2 = k / 4;
  } else {
    throw Error(cryptoUnavailable);
  }
  k = rd[--i2];
  sd %= LOG_BASE;
  if (k && sd) {
    n = mathpow(10, LOG_BASE - sd);
    rd[i2] = (k / n | 0) * n;
  }
  for (; rd[i2] === 0; i2--) rd.pop();
  if (i2 < 0) {
    e = 0;
    rd = [0];
  } else {
    e = -1;
    for (; rd[0] === 0; e -= LOG_BASE) rd.shift();
    for (k = 1, n = rd[0]; n >= 10; n /= 10) k++;
    if (k < LOG_BASE) e -= LOG_BASE - k;
  }
  r.e = e;
  r.d = rd;
  return r;
}
function round(x2) {
  return finalise(x2 = new this(x2), x2.e + 1, this.rounding);
}
function sign(x2) {
  x2 = new this(x2);
  return x2.d ? x2.d[0] ? x2.s : 0 * x2.s : x2.s || NaN;
}
function sin(x2) {
  return new this(x2).sin();
}
function sinh(x2) {
  return new this(x2).sinh();
}
function sqrt(x2) {
  return new this(x2).sqrt();
}
function sub(x2, y) {
  return new this(x2).sub(y);
}
function sum() {
  var i2 = 0, args = arguments, x2 = new this(args[i2]);
  external = false;
  for (; x2.s && ++i2 < args.length; ) x2 = x2.plus(args[i2]);
  external = true;
  return finalise(x2, this.precision, this.rounding);
}
function tan(x2) {
  return new this(x2).tan();
}
function tanh(x2) {
  return new this(x2).tanh();
}
function trunc(x2) {
  return finalise(x2 = new this(x2), x2.e + 1, 1);
}
P[/* @__PURE__ */ Symbol.for("nodejs.util.inspect.custom")] = P.toString;
P[Symbol.toStringTag] = "Decimal";
var Decimal = P.constructor = clone(DEFAULTS);
LN10 = new Decimal(LN10);
PI = new Decimal(PI);
var decimal_default = Decimal;

// src/core/fields/dec.ts
var DecField = class {
  name = "decimal(50)";
  eps = 1e-45;
  zero;
  one;
  /** pi, to fifty digits */
  pi;
  precision;
  constructor(precision = 50) {
    this.precision = precision;
    decimal_default.set({ precision, rounding: decimal_default.ROUND_HALF_EVEN });
    this.zero = new decimal_default(0);
    this.one = new decimal_default(1);
    this.pi = new decimal_default(
      "3.14159265358979323846264338327950288419716939937510582097494459231"
    );
  }
  add(a, b) {
    return a.plus(b);
  }
  sub(a, b) {
    return a.minus(b);
  }
  mul(a, b) {
    return a.times(b);
  }
  div(a, b) {
    return a.div(b);
  }
  neg(a) {
    return a.negated();
  }
  inv(a) {
    return a.isZero() ? new decimal_default(Infinity) : new decimal_default(1).div(a);
  }
  fromRational(n, d) {
    return new decimal_default(n).div(d);
  }
  isZero(a) {
    return a.isZero();
  }
  eq(a, b) {
    return a.eq(b);
  }
  cmp(a, b) {
    return a.comparedTo(b);
  }
  abs(a) {
    return a.abs();
  }
  sqrt(a) {
    return a.sqrt();
  }
  exp(a) {
    return a.exp();
  }
  log(a) {
    return a.ln();
  }
  sin(a) {
    return a.sin();
  }
  cos(a) {
    return a.cos();
  }
  tanh(a) {
    return a.tanh();
  }
  toNumber(a) {
    return a.toNumber();
  }
  random(rng) {
    return new decimal_default(rng() * 2 - 1);
  }
  normal(rng) {
    const u = Math.max(rng(), 1e-12);
    const v = rng();
    return new decimal_default(Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v));
  }
};

// src/core/verdict/numeric.ts
var NUMERIC_TRIALS = 8;
function checkNumeric(step, ctx, defs, opts, card) {
  const dimVars = collectDimVars(ctx, step, defs);
  const settings = sizeSettings(dimVars, countsWithSize(ctx, stepNodes(step), defs));
  const sizes = [];
  const assumptions = collectAssumptions(ctx, step);
  let f64Max = 0;
  let decMax = 0;
  const dec = new DecField(50);
  const domainResult = (message2) => {
    const text = `this step was not defined at a sampled point (${message2}), for instance the log or the square root of a negative number; declaring the symbols it depends on positive may be what it needs`;
    return {
      id: step.id,
      row: step.row,
      span: step.span,
      text: step.text,
      lhsSpan: step.lhs?.span,
      rhsSpan: step.rhs?.span,
      relation: step.relation,
      verdict: "inconclusive",
      mode: "numeric",
      card: { ...card, sizes, assumptions },
      message: text,
      reason: text,
      annotation: step.annotation
    };
  };
  const unevaluable = (message2) => ({
    id: step.id,
    row: step.row,
    span: step.span,
    text: step.text,
    relation: step.relation,
    verdict: "unchecked",
    card: { ...card, sizes, assumptions },
    message: message2,
    reason: message2,
    annotation: step.annotation
  });
  const shapeResult = (message2) => ({
    id: step.id,
    row: step.row,
    span: step.span,
    text: step.text,
    lhsSpan: step.lhs?.span,
    rhsSpan: step.rhs?.span,
    relation: step.relation,
    verdict: "shape",
    card: { ...card, sizes, assumptions },
    message: message2,
    reason: message2,
    annotation: step.annotation
  });
  for (const setting of settings) {
    sizes.push(Object.fromEntries(setting));
    for (let trial = 0; trial < NUMERIC_TRIALS; trial++) {
      const rng = rngFor(opts.seed, step.id, settingKey(setting), trial, "f64");
      const run = numericDelta(ctx, defs, step, setting, rng, trial, new F64Field());
      if (run === null) {
        return unevaluable("SAMOSA could not evaluate this step over the reals");
      }
      if (run === "domain") {
        return domainResult("a sampled instance was outside the domain");
      }
      if (run.unreadable) return unevaluable(run.unreadable);
      if (run.shapeMessage) {
        return shapeResult(run.shapeMessage);
      }
      f64Max = Math.max(f64Max, run.delta);
      if (run.delta > 1e-6) {
        let confirmed = false;
        for (let k = 0; k < NUMERIC_TRIALS && !confirmed; k++) {
          const rng2 = rngFor(opts.seed, step.id, settingKey(setting), k, "dec", 1);
          const run2 = numericDelta(ctx, defs, step, setting, rng2, k, dec);
          if (run2 === null) continue;
          if (run2 === "domain") {
            return domainResult("a 50 digit instance was outside the domain");
          }
          if (run2.delta > 1e-20) confirmed = true;
        }
        const message2 = confirmed ? "the two sides differ" : "the two sides differ, but not enough to call it wrong";
        return {
          id: step.id,
          row: step.row,
          span: step.span,
          text: step.text,
          lhsSpan: step.lhs?.span,
          rhsSpan: step.rhs?.span,
          relation: step.relation,
          verdict: confirmed ? "wrong" : "inconclusive",
          mode: "numeric",
          card: { ...card, sizes, maxDelta: Math.max(f64Max, decMax), assumptions },
          message: message2,
          reason: message2,
          annotation: step.annotation
        };
      }
    }
  }
  for (const setting of settings) {
    for (let trial = 0; trial < NUMERIC_TRIALS; trial++) {
      const rng = rngFor(opts.seed, step.id, settingKey(setting), trial, "dec");
      const run = numericDelta(ctx, defs, step, setting, rng, trial, dec);
      if (run === null) {
        return unevaluable("SAMOSA could not evaluate this step at 50 digits");
      }
      if (run === "domain") {
        return domainResult("a 50 digit instance was outside the domain");
      }
      if (run.unreadable) return unevaluable(run.unreadable);
      if (run.shapeMessage) {
        return shapeResult(run.shapeMessage);
      }
      decMax = Math.max(decMax, run.delta);
    }
  }
  if (decMax < 1e-35) {
    return {
      id: step.id,
      row: step.row,
      span: step.span,
      text: step.text,
      lhsSpan: step.lhs?.span,
      rhsSpan: step.rhs?.span,
      relation: step.relation,
      verdict: "ok",
      mode: "numeric",
      card: {
        ...card,
        trialsPerSize: NUMERIC_TRIALS,
        sizes,
        maxDelta: decMax,
        assumptions: [
          ...assumptions,
          `numeric: ${NUMERIC_TRIALS} instances at each of ${sizes.length} sizes, max relative difference ${decMax === 0 ? "0" : decMax.toExponential(1)}, no probability bound`
        ]
      },
      message: "the two sides agree to 50 digits",
      annotation: step.annotation
    };
  }
  const message = "the two sides agree, but not to 50 digits";
  return {
    id: step.id,
    row: step.row,
    span: step.span,
    text: step.text,
    lhsSpan: step.lhs?.span,
    rhsSpan: step.rhs?.span,
    relation: step.relation,
    verdict: "inconclusive",
    mode: "numeric",
    card: { ...card, sizes, maxDelta: decMax, assumptions },
    message,
    reason: message,
    annotation: step.annotation
  };
}
function numericDelta(ctx, defs, step, setting, rng, trial, field) {
  const sampler = new Sampler(field, rng);
  const env = makeEnv(field, rng);
  env.defs = defs;
  env.sizes = new Map(setting);
  const free = freeVariables(step);
  const sampled = sampleFor(ctx, step, defs, setting, sampler, free, trial);
  if (sampled === "unknown") return null;
  bindSample(env, sampled);
  const sides = evaluateSides(field, step.lhs, step.rhs, env, sampler);
  if (sides.kind === "unknown") {
    if (sides.shape) return { delta: Number.NaN, shapeMessage: sides.message };
    if (!sides.domain && /not read/.test(sides.message)) return { delta: Number.NaN, unreadable: sides.message };
    return "domain";
  }
  if (sides.kind === "equal") return { delta: 0 };
  let delta = relativeDelta(field, sides.lhs, sides.rhs);
  if (delta > 1e-40) {
    const scale = Math.max(...[step.lhs, step.rhs].map((node) => roundingScale(field, node, env)));
    const plain = Math.max(largest(field, sides.lhs), largest(field, sides.rhs));
    if (scale > plain) delta = Number.isFinite(delta) ? delta * plain / scale : delta;
  }
  return Number.isFinite(delta) ? { delta } : "domain";
}
function largest(field, val) {
  const entries = val.k === "s" ? [val.v] : val.m.d;
  return entries.reduce((acc, x2) => Math.max(acc, Math.abs(field.toNumber(x2))), 0);
}
function roundingScale(field, node, env) {
  try {
    const own = largest(field, evalNode(field, node, env));
    if (node.k !== "op" && node.k !== "call") return own;
    const [a = 0, b = 0] = node.args.map((arg) => roundingScale(field, arg, env));
    const size = (i2) => largest(field, evalNode(field, node.args[i2], env));
    const kind = node.k === "op" ? node.op : node.fn;
    switch (kind) {
      case "add":
      case "sub":
        return Math.max(own, a, b);
      case "neg":
      case "T":
      case "tr":
        return Math.max(own, a);
      case "mul":
      case "dot":
      case "inner":
        return Math.max(own, a * b);
      case "div":
        return Math.max(own, a / size(1) * Math.max(1, b / size(1)));
      case "sin":
      case "cos":
      case "tan":
        return Math.max(own, a);
      case "log":
      case "ln":
        return Math.max(own, a / size(0));
      case "exp":
        return own * Math.max(1, a);
      default:
        return own;
    }
  } catch {
    return 0;
  }
}
function relativeDelta(field, a, b) {
  const flat = (v) => v.k === "s" ? [field.toNumber(v.v)] : v.m.d.map((x2) => field.toNumber(x2));
  const fa = flat(a);
  const fb = flat(b);
  if (fa.length !== fb.length) return Number.POSITIVE_INFINITY;
  let diff = 0;
  let scale = 0;
  for (let i2 = 0; i2 < fa.length; i2++) {
    diff = Math.max(diff, Math.abs(fa[i2] - fb[i2]));
    scale = Math.max(scale, Math.abs(fa[i2]), Math.abs(fb[i2]));
  }
  if (scale === 0) return diff === 0 ? 0 : Number.POSITIVE_INFINITY;
  return diff / scale;
}

// src/core/verdict/montecarlo.ts
var SAMPLES_PER_EXPECTATION = 2e4;
var SIGMA_LEVEL = 6;
var MAX_VARIATE_DIM = 4;
function collectExpectations(node, out = []) {
  if (node.k === "expect") {
    out.push(node);
    return out;
  }
  if ("args" in node && Array.isArray(node.args)) {
    for (const arg of node.args) collectExpectations(arg, out);
  }
  if (node.k === "bigop") {
    collectExpectations(node.body, out);
    if (node.lo) collectExpectations(node.lo, out);
    if (node.hi) collectExpectations(node.hi, out);
  }
  if (node.k === "deriv") {
    collectExpectations(node.f, out);
    for (const wrt of node.wrt) collectExpectations(wrt, out);
  }
  if (node.k === "block") for (const row of node.rows) for (const cell of row) collectExpectations(cell, out);
  return out;
}
function normalColumn(field, rng, dim) {
  const d = new Array(dim).fill(field.zero);
  for (let i2 = 0; i2 < dim; i2++) d[i2] = field.normal(rng);
  return { r: dim, c: 1, d };
}
function accumulate(field, m, sums, squares, count) {
  for (let i2 = 0; i2 < m.d.length; i2++) {
    const acc = sums.get(i2);
    const sq = squares.get(i2);
    const n = count.get(i2) ?? 0;
    sums.set(i2, (acc ?? field.zero).add(m.d[i2]));
    squares.set(i2, (sq ?? field.zero).add(m.d[i2].mul(m.d[i2])));
    count.set(i2, n + 1);
  }
}
function estimateExpectation(field, node, ctx, defs, values, quad, rng) {
  const body = node.args[0];
  if (!body) return null;
  const rvSet = /* @__PURE__ */ new Set();
  collectSymbols(body, rvSet);
  const rvNames = [...rvSet].filter((name) => ctx.symbols.get(name)?.ty.t === "rv");
  if (!rvNames.length) return null;
  for (const name of rvNames) {
    const info = ctx.symbols.get(name);
    if (info.ty.t !== "rv") return null;
    if (info.ty.dist.kind !== "normal") return null;
  }
  for (const rv of rvNames) {
    const entry = quad.get(rv);
    if (!entry) return null;
    if (entry.dim > MAX_VARIATE_DIM) return null;
  }
  const rows = 0;
  void rows;
  const sums = /* @__PURE__ */ new Map();
  const squares = /* @__PURE__ */ new Map();
  const count = /* @__PURE__ */ new Map();
  let shape = null;
  let scalar2 = false;
  for (let trial = 0; trial < SAMPLES_PER_EXPECTATION; trial++) {
    const env = makeEnv(field, rng);
    env.defs = defs;
    const envValues = new Map(values);
    for (const rv of rvNames) {
      const entry = quad.get(rv);
      const z2 = normalColumn(field, rng, Math.max(1, entry.dim));
      const mean = entry.mean;
      if (!isMatrixMean(mean)) {
        envValues.set(rv, { k: "m", m: { r: 1, c: 1, d: [mean.v] } });
        continue;
      }
      const x2 = matMul(field, entry.root, z2);
      envValues.set(rv, { k: "m", m: matAdd(field, mean.m, x2) });
    }
    env.values = envValues;
    let value;
    try {
      value = evalNode(field, body, env);
    } catch {
      return null;
    }
    if (value.k === "s") {
      scalar2 = true;
      accumulate(field, { r: 1, c: 1, d: [value.v] }, sums, squares, count);
      shape = { r: 1, c: 1 };
      continue;
    }
    accumulate(field, value.m, sums, squares, count);
    shape = { r: value.m.r, c: value.m.c };
  }
  if (!shape) return null;
  const n = SAMPLES_PER_EXPECTATION;
  const meanD = new Array(sums.size).fill(field.zero);
  const varD = new Array(sums.size).fill(field.zero);
  for (const [i2, sum2] of sums) {
    meanD[i2] = sum2.div(n);
    varD[i2] = decimal_default.max(
      field.zero,
      squares.get(i2).div(n).sub(meanD[i2].mul(meanD[i2])).mul(n / (n - 1))
    );
  }
  const meanVal = shape.r === 1 && shape.c === 1 && scalar2 ? { k: "s", v: meanD[0] } : { k: "m", m: { r: shape.r, c: shape.c, d: meanD } };
  const stderrVal = shape.r === 1 && shape.c === 1 && scalar2 ? { k: "s", v: varD[0].div(n).sqrt() } : { k: "m", m: { r: shape.r, c: shape.c, d: varD.map((v) => v.div(n).sqrt()) } };
  return { mean: meanVal, stderr: stderrVal };
}
function isMatrixMean(mean) {
  return mean.k === "m";
}
function substituteExpectations(node, table) {
  const slots = [];
  const walk2 = (n) => {
    const found = table.get(n);
    if (found) {
      const symbol = `@mc${slots.length}`;
      slots.push({ node: n, symbol });
      return { k: "sym", name: symbol, display: symbol, span: n.span };
    }
    if ("args" in n && Array.isArray(n.args)) {
      return { ...n, args: n.args.map(walk2) };
    }
    if (n.k === "bigop") {
      return { ...n, lo: n.lo ? walk2(n.lo) : null, hi: n.hi ? walk2(n.hi) : null, body: walk2(n.body) };
    }
    if (n.k === "deriv") {
      return { ...n, f: walk2(n.f), wrt: n.wrt.map(walk2) };
    }
    if (n.k === "block") {
      return { ...n, rows: n.rows.map((row) => row.map(walk2)) };
    }
    if (n.k === "expect") {
      return { ...n, args: n.args.map(walk2) };
    }
    return n;
  };
  return { node: walk2(node), slots };
}
function hasNonPolynomialExpectation(step, ctx, defs) {
  if (step.lhs) inferType(ctx, step.lhs);
  if (step.rhs) inferType(ctx, step.rhs);
  for (const def of defs.values()) inferType(ctx, def);
  for (const node of [step.lhs, step.rhs]) {
    if (!node) continue;
    for (const expectNode2 of collectExpectations(node)) {
      const body = expectNode2.args[0];
      const set = /* @__PURE__ */ new Set();
      collectSymbols(body, set);
      for (const name of set) {
        if (ctx.symbols.get(name)?.ty.t !== "rv") continue;
        if (degreeInVar(body, name) > 7) return true;
      }
    }
  }
  return false;
}
function checkMonteCarlo(step, ctx, defs, opts, card) {
  const baseCard = {
    ...card,
    sizes: [],
    assumptions: [
      "a Monte Carlo estimate of the expectation, seeded; it can refute and it can fail to refute; it never certifies",
      ...card.assumptions
    ]
  };
  const failure = (message2, verdict = "unchecked") => ({
    id: step.id,
    row: step.row,
    span: step.span,
    text: step.text,
    lhsSpan: step.lhs?.span,
    rhsSpan: step.rhs?.span,
    relation: step.relation,
    verdict,
    card: baseCard,
    message: message2,
    reason: message2,
    annotation: step.annotation
  });
  const lhs = step.lhs;
  const rhs = step.rhs;
  if (!lhs || !rhs) return failure("a row needs both sides");
  const expectNodes = [...collectExpectations(lhs), ...collectExpectations(rhs)];
  if (expectNodes.length === 0) return failure("this mode is for rows whose expectation is not a polynomial");
  const dimVars = collectDimVarsFor(ctx, lhs, rhs, defs);
  const settings = sizeSettings(dimVars).slice(0, 2);
  const field = new DecField(50);
  const sizes = [];
  let refutations = 0;
  let estimateCount = 0;
  let worstExcess = 0;
  for (const setting of settings) {
    sizes.push(Object.fromEntries(setting));
    const rng = rngFor(opts.seed, step.id, settingKey(setting), "mc");
    const sampler = new Sampler(field, rng);
    const env = makeEnv(field, rngFor(opts.seed, step.id, settingKey(setting), "env"));
    env.defs = defs;
    env.sizes = new Map(setting);
    const sampled = sampleFor(ctx, step, defs, setting, sampler, freeVariables(step), 0);
    if (sampled === "unknown") return failure("SAMOSA could not sample an instance for the Monte Carlo check");
    bindSample(env, sampled);
    const estimates = /* @__PURE__ */ new Map();
    for (const node of expectNodes) {
      const estimate = estimateExpectation(
        field,
        node,
        ctx,
        defs,
        env.values,
        sampled.quad,
        rngFor(opts.seed, step.id, settingKey(setting), "samples")
      );
      if (!estimate) return failure("SAMOSA cannot estimate this expectation: the variable is not a Gaussian, or the body could not be averaged");
      estimates.set(node, estimate);
    }
    estimateCount += estimates.size;
    const lhsWalk = substituteExpectations(lhs, estimates);
    const rhsWalk = substituteExpectations(rhs, estimates);
    const envEst = makeEnv(field, rngFor(opts.seed, step.id, settingKey(setting), "est"));
    envEst.defs = env.defs;
    envEst.sizes = new Map(setting);
    envEst.values = new Map(env.values);
    for (const [walk2, estimates_] of [
      [lhsWalk, estimates],
      [rhsWalk, estimates]
    ]) {
      for (const slot of walk2.slots) {
        const estimate = estimates_.get(slot.node);
        if (estimate) envEst.values.set(slot.symbol, estimate.mean);
      }
    }
    const l = evalNode(field, lhsWalk.node, envEst);
    const r = evalNode(field, rhsWalk.node, envEst);
    let maxExcess = 0;
    const entries = matrixEntries(field, l, r);
    if (entries === null) return failure("the two sides have incomparable shapes", "shape");
    for (const [i2, diff] of entries.entries()) {
      let variance = new decimal_default(0);
      for (const estimate of estimates.values()) {
        variance = variance.add(stderrSquaredAt(estimate, i2, field));
      }
      const stderr = variance.sqrt();
      if (stderr.eq(0)) continue;
      const excess = diff.abs().div(stderr).toNumber();
      if (excess > maxExcess) maxExcess = excess;
    }
    if (maxExcess > SIGMA_LEVEL) {
      refutations += 1;
      worstExcess = Math.max(worstExcess, maxExcess);
    } else {
      worstExcess = Math.max(worstExcess, maxExcess);
    }
  }
  if (refutations > 0) {
    return failure(
      `the Monte Carlo estimate of the expectation differs from the claim by more than ${SIGMA_LEVEL} standard errors (${estimateCount * SAMPLES_PER_EXPECTATION} seeded samples)`,
      "wrong"
    );
  }
  const message = `within ${SIGMA_LEVEL} standard errors of the claim (${estimateCount * SAMPLES_PER_EXPECTATION} seeded Monte Carlo samples); never certified`;
  return {
    id: step.id,
    row: step.row,
    span: step.span,
    text: step.text,
    lhsSpan: step.lhs?.span,
    rhsSpan: step.rhs?.span,
    relation: step.relation,
    verdict: "inconclusive",
    mode: "numeric",
    card: { ...baseCard, sizes },
    message,
    reason: message,
    annotation: step.annotation
  };
}
function matrixEntries(field, l, r) {
  const asMat = (v) => {
    if (v.k === "s") return { r: 1, c: 1, d: [v.v] };
    return v.m;
  };
  const a = asMat(l);
  const b = asMat(r);
  if (!a || !b) return null;
  if (a.r !== b.r || a.c !== b.c) return null;
  const out = new Array(a.d.length).fill(field.zero);
  for (let i2 = 0; i2 < a.d.length; i2++) out[i2] = a.d[i2].sub(b.d[i2]);
  return out;
}
function stderrSquaredAt(estimate, entry, field) {
  const s = estimate.stderr;
  if (s.k === "s") return s.v.mul(s.v);
  const d = s.m.d;
  if (entry >= d.length) return field.zero;
  return d[entry].mul(d[entry]);
}

// src/core/verdict/implication.ts
function unifyShapes(ctx, a, b, span) {
  unifyDim(ctx, a.r, b.r, "in this equality", span);
  unifyDim(ctx, a.c, b.c, "in this equality", span);
}
function checkImplication(step, ctx, defs, opts, card) {
  const premise = step.premise;
  const conclusion = step.conclusion;
  if (premise?.lhs) inferType(ctx, premise.lhs);
  if (premise?.rhs) inferType(ctx, premise.rhs);
  if (conclusion?.lhs) inferType(ctx, conclusion.lhs);
  if (conclusion?.rhs) inferType(ctx, conclusion.rhs);
  for (const def of defs.values()) inferType(ctx, def);
  if (premise?.lhs && premise?.rhs) {
    const a = inferType(ctx, premise.lhs);
    const b = inferType(ctx, premise.rhs);
    if (a.t === "mat" && b.t === "mat") unifyShapes(ctx, a, b, premise.lhs.span);
  }
  if (conclusion?.lhs && conclusion?.rhs) {
    const a = inferType(ctx, conclusion.lhs);
    const b = inferType(ctx, conclusion.rhs);
    if (a.t === "mat" && b.t === "mat") unifyShapes(ctx, a, b, conclusion.lhs.span);
  }
  if (!premise || !conclusion || !conclusion.lhs || !conclusion.rhs) {
    const message = "this implication has no conclusion to check";
    return {
      id: step.id,
      row: step.row,
      span: step.span,
      relation: step.relation,
      verdict: "unchecked",
      card,
      message,
      reason: message,
      annotation: step.annotation
    };
  }
  const conclusionLhs = conclusion.lhs;
  const pivot = conclusionLhs && conclusionLhs.k === "sym" ? conclusionLhs.name : void 0;
  if (!pivot) {
    const message = "the conclusion of this implication is not a single variable";
    return {
      id: step.id,
      row: step.row,
      span: step.span,
      relation: step.relation,
      verdict: "unchecked",
      card,
      message,
      reason: message,
      annotation: step.annotation
    };
  }
  const dimVars = collectDimVars(ctx, step, defs);
  const settings = sizeSettings(dimVars);
  const primes = [P1, P2];
  const sizes = [];
  const assumptions = collectAssumptions(ctx, step);
  const ran = [];
  for (const setting of settings) {
    sizes.push(Object.fromEntries(setting));
    const tally = { setting, p1: 0, p2: 0, pivotSize: 0 };
    ran.push(tally);
    for (let trial = 0; trial < opts.trials; trial++) {
      for (const p of primes) {
        const rng = rngFor(opts.seed, step.id, settingKey(setting), trial, p);
        const outcome = runImplicationTrial(step, ctx, defs, setting, p, rng);
        if (outcome.kind === "ok") {
          if (p === P1) tally.p1++;
          else tally.p2++;
          tally.pivotSize = Math.max(tally.pivotSize, outcome.pivotSize);
          continue;
        }
        if (outcome.kind === "unknown") {
          if (outcome.domain) {
            continue;
          }
          if (outcome.newton || outcome.message === "could not evaluate the premise") {
            const newton = newtonImplication(
              step,
              ctx,
              defs,
              opts,
              card,
              setting,
              assumptions,
              sizes
            );
            if (newton) return newton;
          }
          return {
            id: step.id,
            row: step.row,
            span: step.span,
            text: step.text,
            lhsSpan: step.lhs?.span,
            rhsSpan: step.rhs?.span,
            relation: step.relation,
            verdict: outcome.shape ? "shape" : "unchecked",
            card: { ...card, sizes, primes, assumptions },
            message: outcome.message,
            reason: outcome.message,
            annotation: step.annotation
          };
        }
        return {
          id: step.id,
          row: step.row,
          span: step.span,
          lhsSpan: conclusion.lhs.span,
          rhsSpan: conclusion.rhs.span,
          relation: step.relation,
          verdict: "wrong",
          mode: "exact",
          card: { ...card, sizes, primes, assumptions },
          message: outcome.message,
          reason: outcome.message,
          counterexample: outcome.counterexample,
          annotation: step.annotation
        };
      }
    }
  }
  let worstDegree = 0;
  let worstBound = 0;
  let anyRan = false;
  for (const { setting, p1, p2, pivotSize } of ran) {
    if (p1 + p2 === 0) continue;
    anyRan = true;
    const errorsAt = ctx.errors.length;
    const total = (d2) => d2.n + d2.d;
    const pl = degreeOf(ctx, premise.lhs, setting, defs);
    const pr = premise.rhs ? degreeOf(ctx, premise.rhs, setting, defs) : { n: 0, d: 0 };
    const rr = degreeOf(ctx, conclusion.rhs, setting, defs);
    ctx.errors.length = errorsAt;
    const premiseDegree = Math.max(pl.n + pr.d, pr.n + pl.d, 1);
    const solved = Math.max(1, pivotSize) * premiseDegree;
    const d = solved * (1 + total(rr)) + 2 * premiseDegree;
    worstDegree = Math.max(worstDegree, d);
    worstBound = Math.max(worstBound, Math.pow(d / P1, p1) * Math.pow(d / P2, p2));
  }
  const symbols = /* @__PURE__ */ new Set();
  collectSymbols(premise.lhs, symbols);
  collectSymbols(conclusion.rhs, symbols);
  if (!anyRan || !(worstBound < 1)) {
    const message = anyRan ? "the implication held on every instance, but too few to bound the chance of a wrong step" : "every size was outside the domain of the premise, so nothing was checked";
    return {
      id: step.id,
      row: step.row,
      span: step.span,
      relation: step.relation,
      verdict: anyRan ? "inconclusive" : "unchecked",
      card: { ...card, sizes, primes, assumptions },
      message,
      reason: message,
      annotation: step.annotation
    };
  }
  return {
    id: step.id,
    row: step.row,
    span: step.span,
    lhsSpan: conclusion.lhs.span,
    rhsSpan: conclusion.rhs.span,
    relation: step.relation,
    verdict: "ok",
    mode: "exact",
    card: {
      ...card,
      sizes,
      primes,
      degree: symbols.size > 0 ? worstDegree : 0,
      bound: worstBound,
      assumptions
    },
    message: "the implication holds at every size tested",
    annotation: step.annotation
  };
}
function runImplicationTrial(step, ctx, defs, setting, p, rng) {
  const premise = step.premise;
  const conclusion = step.conclusion;
  const field = new GFpField(p);
  const sampler = new Sampler(field, rng);
  const env = makeEnv(field, rng);
  env.defs = defs;
  env.sizes = new Map(setting);
  const sampled = sampleFor(ctx, step, defs, setting, sampler);
  if (sampled === "unknown") return { kind: "unknown", message: "could not sample an instance" };
  bindSample(env, sampled);
  const conclusionLhs = conclusion.lhs;
  const pivot = conclusionLhs && conclusionLhs.k === "sym" ? conclusionLhs.name : void 0;
  if (!pivot) return { kind: "unknown", message: "the conclusion is not about a single variable" };
  const pivotRaw = env.values.get(pivot);
  if (pivotRaw && pivotRaw.k === "s") {
    env.values.set(pivot, { k: "m", m: { r: 1, c: 1, d: [field.mul(pivotRaw.v, field.one)] } });
  }
  const pivotValue = env.values.get(pivot);
  if (!pivotValue || pivotValue.k !== "m") return { kind: "unknown", message: `no value for ${pivot}` };
  const n = pivotValue.m.r;
  const dim = pivotValue.m.c;
  const residual = (x2) => {
    const trialEnv = { ...env, values: new Map(env.values), memo: /* @__PURE__ */ new Map() };
    trialEnv.values.set(pivot, { k: "m", m: x2 });
    try {
      if (premise.lhs?.k === "deriv") {
        const grad = gradientAt(field, premise.lhs, trialEnv, pivot, x2, n);
        if (!grad) return null;
        const rhs = premise.rhs ? evalNode(field, premise.rhs, trialEnv) : scalar(field.zero);
        const rhsScalar = asScalar(field, rhs);
        if (rhsScalar === null) return null;
        return {
          r: grad.r,
          c: grad.c,
          d: grad.d.map((x3) => field.sub(x3, rhsScalar))
        };
      }
      const l = evalResidual(field, premise, trialEnv);
      if (!l) return null;
      return l;
    } catch {
      return null;
    }
  };
  const dir = sampler.sampleGeneral(n, dim);
  const second = secondDirectional(field, residual, pivotValue.m, dir);
  if (second === null) return { kind: "unknown", message: "could not evaluate the premise" };
  if (!second.d.every((x2) => field.isZero(x2))) {
    return {
      kind: "unknown",
      message: "the premise is not affine in the variable",
      newton: true
    };
  }
  const r0 = residual(pivotValue.m);
  if (!r0) return { kind: "unknown", message: "could not evaluate the premise" };
  const rows = r0.r;
  const cols = r0.c;
  const jac = { r: rows, c: n, d: new Array(rows * n).fill(field.zero) };
  for (let j = 0; j < n; j++) {
    const e = { r: n, c: dim, d: new Array(n * dim).fill(field.zero) };
    e.d[j * dim + (dim - 1)] = field.one;
    const rj = residual(addMat(field, pivotValue.m, e));
    if (!rj) return { kind: "unknown", message: "could not evaluate the premise" };
    for (let i2 = 0; i2 < rows; i2++) jac.d[i2 * n + j] = field.sub(rj.d[i2 * cols], r0.d[i2 * cols]);
  }
  let stepVec;
  try {
    const inv = matInv(field, jac);
    stepVec = matMul(field, inv, r0);
  } catch {
    return { kind: "unknown", message: "the premise could not be solved for that variable" };
  }
  const solved = subMat(field, pivotValue.m, stepVec);
  const solvedEnv = { ...env, values: new Map(env.values), memo: /* @__PURE__ */ new Map() };
  solvedEnv.values.set(pivot, { k: "m", m: solved });
  let cl;
  let cr;
  try {
    cl = evalNode(field, conclusion.lhs, solvedEnv);
    cr = evalNode(field, conclusion.rhs, solvedEnv);
  } catch {
    return { kind: "unknown", message: "could not evaluate the conclusion" };
  }
  if (valuesEqual(field, cl, cr)) return { kind: "ok", pivotSize: n };
  const realMatrix = (v) => v.k === "m" && !(v.m.r === 1 && v.m.c === 1);
  const zeroScalar = (v) => v.k === "s" && field.eq(v.v, field.zero);
  if (realMatrix(cl) && cr.k === "s" && zeroScalar(cr) && cl.k === "m") {
    cr = { k: "m", m: zeros(cl.m.r, cl.m.c, field.zero) };
  }
  if (cl.k === "s" && realMatrix(cr) && zeroScalar(cl) && cr.k === "m") {
    cl = { k: "m", m: zeros(cr.m.r, cr.m.c, field.zero) };
  }
  if (valuesEqual(field, cl, cr)) return { kind: "ok", pivotSize: n };
  if (realMatrix(cl) && cr.k === "s" || cl.k === "s" && realMatrix(cr)) {
    return {
      kind: "unknown",
      message: cl.k === "m" ? "a matrix on the left, a scalar on the right" : "a scalar on the left, a matrix on the right"
    };
  }
  return {
    kind: "wrong",
    message: "the implication does not follow",
    counterexample: buildCounterexample(ctx, step, setting, sampled.values, cl, cr, field)
  };
}
function gradientAt(field, deriv, env, pivotName, baseValue, n) {
  const fnNode = deriv.f;
  if (fnNode.k !== "sym") return null;
  const def = env.defs.get(fnNode.name);
  if (!def) return null;
  const g = { r: n, c: 1, d: new Array(n).fill(field.zero) };
  for (let i2 = 0; i2 < n; i2++) {
    const e = { r: n, c: 1, d: new Array(n).fill(field.zero) };
    e.d[i2] = field.one;
    const tangent = directionalDerivative(field, def, env, pivotName, { k: "m", m: baseValue }, { k: "m", m: e });
    const value = asScalar(field, tangent);
    if (value === null) return null;
    g.d[i2] = value;
  }
  return g;
}
function evalResidual(field, premise, env) {
  const l = evalNode(field, premise.lhs, env);
  const r = premise.rhs ? evalNode(field, premise.rhs, env) : scalar(field.zero);
  if (l.k === "m" && r.k === "m") return matSub(field, l.m, r.m);
  if (l.k === "s" && r.k === "s") return { r: 1, c: 1, d: [field.sub(l.v, r.v)] };
  return null;
}
function addMat(field, a, b) {
  const d = new Array(a.r * a.c);
  for (let i2 = 0; i2 < d.length; i2++) d[i2] = field.add(a.d[i2], b.d[i2]);
  return { r: a.r, c: a.c, d };
}
function subMat(field, a, b) {
  const d = new Array(a.r * a.c);
  for (let i2 = 0; i2 < d.length; i2++) d[i2] = field.sub(a.d[i2], b.d[i2]);
  return { r: a.r, c: a.c, d };
}
function secondDirectional(field, residual, x2, dir) {
  const plus = residual(addMat(field, x2, dir));
  const minus = residual(subMat(field, x2, dir));
  const centre = residual(x2);
  if (!plus || !minus || !centre) return null;
  const d = new Array(plus.d.length);
  const two = field.fromRational(2, 1);
  for (let i2 = 0; i2 < d.length; i2++) {
    d[i2] = field.sub(field.add(plus.d[i2], minus.d[i2]), field.mul(two, centre.d[i2]));
  }
  return { r: plus.r, c: plus.c, d };
}
function newtonImplication(step, ctx, defs, opts, card, setting, assumptions, sizes) {
  const field = new DecField(50);
  const rng = rngFor(opts.seed, step.id, settingKey(setting), "newton");
  const sampler = new Sampler(field, rng);
  const env = makeEnv(field, rngFor(opts.seed, step.id, settingKey(setting), "env"));
  env.defs = defs;
  env.sizes = new Map(setting);
  const sampled = sampleFor(ctx, step, defs, setting, sampler);
  if (sampled === "unknown") return null;
  bindSample(env, sampled);
  const conclusion = step.conclusion;
  const pivot = conclusion.lhs && conclusion.lhs.k === "sym" ? conclusion.lhs.name : void 0;
  if (!pivot) return null;
  const pivotRaw = env.values.get(pivot);
  if (pivotRaw && pivotRaw.k === "s") {
    env.values.set(pivot, { k: "m", m: { r: 1, c: 1, d: [field.mul(pivotRaw.v, field.one)] } });
  }
  const pivotValue = env.values.get(pivot);
  if (!pivotValue || pivotValue.k !== "m") return null;
  const { r: n, c: dim } = pivotValue.m;
  const total = n * dim;
  if (total > 36) return null;
  const residual = (x3) => {
    const trialEnv = { ...env, values: new Map(env.values), memo: /* @__PURE__ */ new Map() };
    trialEnv.values.set(pivot, { k: "m", m: x3 });
    try {
      const deriv = premiseDeriv(step);
      if (deriv?.k === "deriv" && dim === 1) {
        const grad = gradientAt(
          field,
          deriv,
          trialEnv,
          pivot,
          x3,
          n
        );
        if (!grad) return null;
        const rhs = step.premise.rhs ? evalNode(field, step.premise.rhs, trialEnv) : { k: "s", v: field.zero };
        const rhsScalar = asScalar(field, rhs);
        if (rhsScalar === null) return null;
        return {
          r: grad.r,
          c: grad.c,
          d: grad.d.map((y) => field.sub(y, rhsScalar))
        };
      }
      return evalResidual(field, step.premise, trialEnv);
    } catch {
      return null;
    }
  };
  const premiseDeriv = (s) => s.premise?.lhs?.k === "deriv" ? s.premise.lhs : void 0;
  let x2 = pivotValue.m;
  for (let iteration = 0; iteration < 60; iteration++) {
    const f = residual(x2);
    if (!f) return null;
    const fsize = f.d.length;
    const fx = Math.max(...f.d.map((y) => Math.abs(y.toNumber())));
    if (fx < 1e-36) break;
    const jac = { r: fsize, c: total, d: new Array(fsize * total).fill(field.zero) };
    for (let j = 0; j < total; j++) {
      const e = { r: n, c: dim, d: new Array(total).fill(field.zero) };
      e.d[j] = field.one;
      const rj = residual(addMat(field, x2, e));
      if (!rj) return null;
      for (let i2 = 0; i2 < fsize; i2++) jac.d[i2 * total + j] = rj.d[i2].sub(f.d[i2]);
    }
    if (jac.r !== jac.c) return null;
    let stepFlat;
    try {
      const inv = matInv(field, jac);
      stepFlat = matMul(field, inv, { r: fsize, c: 1, d: f.d });
    } catch {
      return null;
    }
    const stepMatrix = { r: n, c: dim, d: stepFlat.d };
    x2 = subMat(field, x2, stepMatrix);
    const stepNorm = Math.max(...stepFlat.d.map((v) => Math.abs(v.toNumber())));
    if (stepNorm < 1e-30) {
      const fCheck = residual(x2);
      if (fCheck && Math.max(...fCheck.d.map((y) => Math.abs(y.toNumber()))) < 1e-20) break;
    }
  }
  const solvedEnv = { ...env, values: new Map(env.values), memo: /* @__PURE__ */ new Map() };
  solvedEnv.values.set(pivot, { k: "m", m: x2 });
  let cl, cr;
  try {
    cl = evalNode(field, conclusion.lhs, solvedEnv);
    cr = evalNode(field, conclusion.rhs, solvedEnv);
  } catch {
    return null;
  }
  const realMatrix = (v) => v.k === "m" && !(v.m.r === 1 && v.m.c === 1);
  const zeroScalar = (v) => v.k === "s" && v.v.eq(field.zero);
  if (realMatrix(cl) && cr.k === "s" && zeroScalar(cr) && cl.k === "m") {
    cr = { k: "m", m: zeros(cl.m.r, cl.m.c, field.zero) };
  }
  if (cl.k === "s" && realMatrix(cr) && zeroScalar(cl) && cr.k === "m") {
    cl = { k: "m", m: zeros(cr.m.r, cr.m.c, field.zero) };
  }
  if (realMatrix(cl) && cr.k === "s" || cl.k === "s" && realMatrix(cr)) {
    return null;
  }
  const entries = matrixEntries(field, cl, cr);
  if (entries === null) return null;
  const maxDiff = entries.reduce((acc, v) => v.abs().gt(acc) ? v.abs() : acc, new decimal_default(0));
  const newtonCard = {
    ...card,
    sizes,
    assumptions: [
      "the premise is not affine; the conclusion was checked at the Newton root of the premise, not everywhere",
      ...assumptions
    ]
  };
  const common = {
    id: step.id,
    row: step.row,
    span: step.span,
    text: step.text,
    lhsSpan: conclusion.lhs?.span,
    rhsSpan: conclusion.rhs?.span,
    relation: step.relation,
    annotation: step.annotation
  };
  if (maxDiff.gt(new decimal_default("1e-20"))) {
    return {
      ...common,
      verdict: "wrong",
      mode: "numeric",
      card: newtonCard,
      message: "the implication does not follow at the root of the premise",
      reason: "the implication does not follow at the root of the premise",
      counterexample: buildCounterexample(ctx, step, setting, sampled.values, cl, cr, field)
    };
  }
  return {
    ...common,
    verdict: "inconclusive",
    mode: "numeric",
    card: newtonCard,
    message: "the implication holds at the root found by Newton; SAMOSA does not certify it",
    reason: "the implication holds at the root found by Newton; SAMOSA does not certify it"
  };
}

// src/core/numpy.ts
function rationalize(x2) {
  if (!Number.isFinite(x2)) return null;
  const sign2 = x2 < 0 ? -1 : 1;
  const abs2 = Math.abs(x2);
  let h1 = 1, h2 = 0, k1 = 0, k2 = 1;
  let b = abs2;
  const MAX = 1e9;
  for (let i2 = 0; i2 < 40; i2++) {
    const a = Math.floor(b);
    const h = a * h1 + h2, k = a * k1 + k2;
    if (k > MAX) break;
    h2 = h1;
    h1 = h;
    k2 = k1;
    k1 = k;
    if (b === a) break;
    b = 1 / (b - a);
  }
  if (k1 === 0 || Math.abs(h1 / k1 - abs2) > 1e-12) return null;
  return [sign2 * h1, k1];
}
var ACCENTS2 = /* @__PURE__ */ new Set([
  "bar",
  "hat",
  "overline",
  "tilde",
  "widetilde",
  "check",
  "dot",
  "ddot",
  "vec",
  "mathbf",
  "boldsymbol",
  "bm",
  "mathcal",
  "mathrm",
  "mathsf",
  "mathtt"
]);
function sanitizeName(name) {
  const accents = [];
  let rest = name;
  while (rest.startsWith("\\")) {
    const command = rest.slice(1).match(/^[A-Za-z]+/)?.[0] ?? "";
    if (!command || !ACCENTS2.has(command)) break;
    accents.push(command);
    rest = rest.slice(1 + command.length);
  }
  const cut = rest.search(/[_^]/);
  const base2 = (cut < 0 ? rest : rest.slice(0, cut)).replace(/[^A-Za-z0-9]/g, "") || "x";
  const suffix = cut < 0 ? "" : rest.slice(cut);
  return accents.length ? `${base2}_${accents.join("_")}${suffix}` : `${base2}${suffix}`;
}
function numpyNames(symbols) {
  const map = /* @__PURE__ */ new Map();
  const order = [];
  const used = /* @__PURE__ */ new Set();
  for (const symbol of symbols) {
    let name = sanitizeName(symbol);
    let n = 2;
    while (used.has(name)) name = `${sanitizeName(symbol)}_${n++}`;
    used.add(name);
    map.set(symbol, name);
    order.push(symbol);
  }
  return { map, order };
}
function isMatrixType(ctx, node) {
  if (node.k === "sym") {
    const info = ctx.symbols.get(node.name);
    return info?.ty.t === "mat";
  }
  if (node.k === "num") return false;
  if (node.k === "op") {
    switch (node.op) {
      case "add":
      case "sub":
      case "mul":
      case "cross":
      case "T":
      case "inv":
      case "invT":
        return isMatrixType(ctx, node.args[0]);
      default:
        return false;
    }
  }
  if (node.k === "call") {
    if (node.fn === "det" || node.fn === "tr") return false;
    return isMatrixType(ctx, node.args[0]);
  }
  return false;
}
function numpyExpression(node, ctx, names, lang = "numpy") {
  switch (node.k) {
    case "num": {
      const v = node.value;
      if (lang === "julia") return v.d === 1 ? `${v.n}` : `${v.n}//${v.d}`;
      if (lang === "matlab") return v.d === 1 ? `sym(${v.n})` : `sym(${v.n})/sym(${v.d})`;
      if (v.d === 1) return `Fraction(${v.n})`;
      return `Fraction(${v.n}, ${v.d})`;
    }
    case "sym": {
      const name = names.map.get(node.name);
      if (!name) throw new Error(`no snippet for \\${node.name}`);
      return name;
    }
    case "op": {
      const args = node.args.map((a) => numpyExpression(a, ctx, names, lang));
      switch (node.op) {
        case "add":
          return `(${args[0]} + ${args[1]})`;
        case "sub":
          return `(${args[0]} - ${args[1]})`;
        case "neg":
          return `(-${args[0]})`;
        case "mul": {
          if (lang === "numpy") {
            const bothMatrices = node.args.every((a) => isMatrixType(ctx, a));
            return bothMatrices ? `(${args[0]} @ ${args[1]})` : `(${args[0]} * ${args[1]})`;
          }
          return `(${args[0]} * ${args[1]})`;
        }
        case "cross":
          if (lang === "numpy") return `np.cross((${args[0]}).reshape(3), (${args[1]}).reshape(3)).reshape(3, 1)`;
          if (lang === "julia") return `cross(vec(${args[0]}), vec(${args[1]}))`;
          return `cross(${args[0]}, ${args[1]})`;
        case "div":
          return `(${args[0]} / ${args[1]})`;
        case "inv":
          if (lang === "julia") return `inv(${args[0]})`;
          if (lang === "matlab") return `inv(${args[0]})`;
          return `_inv(${args[0]})`;
        case "invT":
          if (lang === "julia") return `inv(${args[0]}).'`;
          if (lang === "matlab") return `inv(${args[0]}).'`;
          return `_inv(${args[0]}).T`;
        case "T":
          if (lang === "julia") return `(${args[0]}).'`;
          if (lang === "matlab") return `(${args[0]}).'`;
          return `(${args[0]}).T`;
        case "pow":
          if (lang === "numpy") return `(${args[0]}) ** ${args[1]}`;
          return `(${args[0]}) ^ ${args[1]}`;
        case "tr":
          if (lang === "julia") return `tr(${args[0]})`;
          if (lang === "matlab") return `trace(${args[0]})`;
          return `_tr(${args[0]})`;
        case "det":
          if (lang === "julia") return `det(${args[0]})`;
          if (lang === "matlab") return `det(${args[0]})`;
          return `_det(${args[0]})`;
        case "frob":
          return `_frob(${args[0]})`;
        case "norm2":
          return `(${args[0]}) * (${args[0]})`;
        case "inner":
          return `_inner(${args[0]}, ${args[1]})`;
        case "diag":
          return `_diag(${args[0]})`;
        case "abs":
          if (lang === "julia") return `abs.(${args[0]})`;
          if (lang === "matlab") return `abs(${args[0]})`;
          return `_abs(${args[0]})`;
        case "sqrtm": {
          if (isMatrixType(ctx, node.args[0])) {
            throw new Error(`no snippet for the matrix square root of \\${node.args[0].k === "sym" ? node.args[0].name : node.op}`);
          }
          if (lang === "julia") return `sqrt(${args[0]})`;
          if (lang === "matlab") return `sqrt(${args[0]})`;
          return `_sqrtm(${args[0]})`;
        }
        default:
          throw new Error(`no snippet for the operator ${node.op}`);
      }
    }
    case "call": {
      const args = node.args.map((a) => numpyExpression(a, ctx, names, lang));
      if (node.fn === "tr") return lang === "julia" ? `tr(${args[0]})` : lang === "matlab" ? `trace(${args[0]})` : `_tr(${args[0]})`;
      if (node.fn === "det") return lang === "julia" ? `det(${args[0]})` : lang === "matlab" ? `det(${args[0]})` : `_det(${args[0]})`;
      if (node.fn === "frob") return `_frob(${args[0]})`;
      if (node.fn === "norm2") return `(${args[0]}) * (${args[0]})`;
      if (node.fn === "sqrtm") {
        if (isMatrixType(ctx, node.args[0])) {
          throw new Error(`no snippet for the matrix square root of \\${node.args[0].k === "sym" ? node.args[0].name : node.fn}`);
        }
        if (lang === "julia") return `sqrt(${args[0]})`;
        if (lang === "matlab") return `sqrt(${args[0]})`;
        return `_sqrtm(${args[0]})`;
      }
      if (node.fn === "exp") {
        if (lang === "julia") return `exp.(${args[0]})`;
        if (lang === "matlab") return `exp(${args[0]})`;
        return `(_exp(${args[0]}))`;
      }
      throw new Error(`no snippet for \\${node.fn}`);
    }
    default:
      throw new Error("no snippet for this kind of expression");
  }
}
function symbolsOf(node, into = /* @__PURE__ */ new Set()) {
  if (!node) return into;
  switch (node.k) {
    case "sym":
      into.add(node.name);
      return into;
    case "op":
    case "call":
      for (const arg of node.args) symbolsOf(arg, into);
      return into;
    case "deriv":
      symbolsOf(node.f, into);
      for (const w of node.wrt) symbolsOf(w, into);
      return into;
    case "expect":
      for (const arg of node.args) symbolsOf(arg, into);
      return into;
    case "bigop":
      symbolsOf(node.body, into);
      return into;
    case "block":
      for (const row of node.rows) for (const cell of row) symbolsOf(cell, into);
      return into;
    default:
      return into;
  }
}
var NUMPY_PRELUDE = `from fractions import Fraction
import math
import numpy as np


def _inv(a):
    n = len(a)
    m = [list(a[i]) + [Fraction(int(i == j)) for j in range(n)] for i in range(n)]
    for c in range(n):
        p = next((r for r in range(c, n) if m[r][c] != 0), None)
        if p is None:
            raise ZeroDivisionError("the matrix is singular")
        m[c], m[p] = m[p], m[c]
        d = m[c][c]
        m[c] = [x / d for x in m[c]]
        for r in range(n):
            if r != c and m[r][c] != 0:
                f = m[r][c]
                m[r] = [x - f * y for x, y in zip(m[r], m[c])]
    return np.array([row[n:] for row in m], dtype=object)


def _tr(a):
    return sum((a[i][i] for i in range(len(a))), Fraction(0))


def _det(a):
    n = len(a)
    if n == 1:
        return a[0][0]
    if n == 2:
        return a[0][0] * a[1][1] - a[0][1] * a[1][0]
    total = Fraction(0)
    for j in range(n):
        minor = np.array([[a[i][k] for k in range(n) if k != j] for i in range(1, n)], dtype=object)
        sign = 1 if j % 2 == 0 else -1
        total += sign * a[0][j] * _det(minor)
    return total


def _frob(a):
    return sum((x * x for row in a for x in row), Fraction(0))


def _inner(a, b):
    return sum((x * y for ra, rb in zip(a, b) for x, y in zip(ra, rb)), Fraction(0))


def _diag(a):
    n = len(a)
    return np.array([[a[i][i] if i == j else Fraction(0) for j in range(n)] for i in range(n)], dtype=object)


def _abs(a):
    return abs(a)


def _sqrtm(a):
    if len(a) == 1:
        return np.array([[math.sqrt(float(a[0][0]))]], dtype=object)
    raise ValueError("the matrix square root of a bigger matrix is not written here")


def _exp(a):
    values = np.atleast_1d(a)
    return np.array([math.exp(float(x)) for x in values], dtype=object)
`;
var JULIA_PRELUDE = `using LinearAlgebra

function _inner(a, b)
    return sum(a .* b)
end

function _frob(a)
    return sum(abs2, a)
end

function _diag(a)
    n = size(a, 1)
    m = fill(zero(a[1, 1]), n, n)
    for i in 1:n
        m[i, i] = a[i, i]
    end
    return m
end

function _abs(a)
    return abs.(a)
end
`;
var MATLAB_PRELUDE = `% exact rational arithmetic: needs the Symbolic Math Toolbox
function r = _inner(a, b)
    r = sum(sum(a .* b));
end

function r = _frob(a)
    r = sum(sum(abs(a) .^ 2));
end

function r = _diag(a)
    n = size(a, 1);
    r = zeros(n, n, 'sym');
    for i = 1:n
        r(i, i) = a(i, i);
    end
end
`;

// src/core/shrink.ts
function shrinkCounterexample(ctx, lhs, rhs, defs, sizes, seed, maxAttempts = 160, spent = { n: 0 }) {
  const names = [...ctx.symbols.keys()].filter((name) => {
    const info = ctx.symbols.get(name);
    return info && !defs.has(name) && (info.ty.t === "mat" || info.ty.t === "scalar");
  });
  const shrinkCtx = {
    ctx,
    lhs,
    rhs,
    defs,
    symbolNames: names,
    derivedNames: [...defs.keys()],
    sizes,
    propOf: (name) => ctx.symbols.get(name)?.props ?? []
  };
  for (const range of [2, 5]) {
    const candidate = searchSmallIntegers(shrinkCtx, range, seed, spent, maxAttempts);
    if (candidate) return candidate;
    if (spent.n >= maxAttempts) break;
  }
  const field = new GFpField(2147483647);
  const sampler = new Sampler(field, rngFor(seed, "shrink"));
  const env = makeEnv(field, rngFor(seed, "shrink"));
  env.defs = defs;
  env.sizes = new Map(sizes);
  const values = /* @__PURE__ */ new Map();
  const scalarRng = rngFor(seed, "scalar");
  for (const name of names) {
    const info = ctx.symbols.get(name);
    if (!info) continue;
    if (info.ty.t === "scalar") {
      const n = Math.floor(scalarRng() * 5) - 2;
      values.set(name, { k: "s", v: field.fromRational(n, 1) });
      continue;
    }
    if (info.ty.t !== "mat") continue;
    const r = dimSizeOf(ctx, info.ty.r, sizes);
    const c = dimSizeOf(ctx, info.ty.c, sizes);
    const val = sampler.sample({ name, r, c, props: info.props, variety: 0 });
    if (val && val.k === "m") values.set(name, val);
  }
  for (const [name, value] of values.entries()) env.values.set(name, value);
  try {
    const l = evalNode(field, lhs, env);
    const r = evalNode(field, rhs, env);
    if (!equal(field, l, r)) {
      return describe(ctx, sizes, values, derivedValues(field, env, defs), (name) => ctx.symbols.get(name)?.props ?? [], lhs, rhs, defs, l, r, field, true);
    }
  } catch {
  }
  return null;
}
function derivedValues(field, env, defs) {
  const out = /* @__PURE__ */ new Map();
  for (const [name, node] of defs) {
    try {
      out.set(name, evalNode(field, node, env));
    } catch {
    }
  }
  return out;
}
function searchSmallIntegers(sh, range, seed, spent, maxAttempts) {
  const field = new DecField(50);
  const rng = rngFor(seed, "small", range);
  const { ctx, sizes } = sh;
  for (let attempt = 0; attempt < 40; attempt++) {
    spent.n++;
    if (spent.n > maxAttempts) return null;
    const values = /* @__PURE__ */ new Map();
    for (const name of sh.symbolNames) {
      const info = ctx.symbols.get(name);
      if (!info) continue;
      if (info.ty.t === "scalar") {
        const n = info.props.includes("pos") ? 1 + Math.floor(rng() * range) : Math.floor(rng() * (2 * range + 1)) - range;
        values.set(name, { k: "s", v: field.fromRational(n, 1) });
        continue;
      }
      if (info.ty.t !== "mat") continue;
      const r = dimSizeOf(ctx, info.ty.r, sizes);
      const c = dimSizeOf(ctx, info.ty.c, sizes);
      const props = sh.propOf(name);
      const m = smallMatrix(field, r, c, props, rng, range);
      if (!m) continue;
      values.set(name, { k: "m", m });
    }
    if (!values.size) continue;
    const env = makeEnv(field, rng);
    env.defs = sh.defs;
    env.sizes = new Map(sh.sizes);
    for (const [name, value] of values.entries()) env.values.set(name, value);
    try {
      const l = evalNode(field, sh.lhs, env);
      const r = evalNode(field, sh.rhs, env);
      if (equal(field, l, r)) continue;
      return describe(ctx, sizes, values, derivedValues(field, env, sh.defs), sh.propOf, sh.lhs, sh.rhs, sh.defs, l, r, field, false);
    } catch {
      continue;
    }
  }
  return null;
}
function smallMatrix(field, r, c, props, rng, range) {
  const has = (p) => props.some((x2) => x2 === p);
  const entry = () => Math.floor(rng() * (2 * range + 1)) - range;
  if ((has("spd") || has("psd")) && r === c) {
    const l = new Array(r * r).fill(0);
    for (let i2 = 0; i2 < r; i2++) {
      for (let j = 0; j <= i2; j++) l[i2 * r + j] = entry();
    }
    const d2 = new Array(r * c).fill(0);
    for (let i2 = 0; i2 < r; i2++) {
      for (let j = 0; j < r; j++) {
        let sum2 = 0;
        for (let k = 0; k < r; k++) sum2 += l[i2 * r + k] * l[j * r + k];
        d2[i2 * c + j] = sum2 + (i2 === j ? 1 : 0);
      }
    }
    return { r, c, d: d2.map((x2) => field.fromRational(x2, 1)) };
  }
  if (has("unit")) {
    const d2 = new Array(r * c).fill(0);
    const den = new Array(r * c).fill(1);
    for (let j = 0; j < c; j++) {
      if (r === 1) {
        d2[j] = 1;
        continue;
      }
      const first = rng() < 0.5;
      const sign2 = rng() < 0.5 ? -1 : 1;
      const p = j % r;
      const q = (j + 1) % r;
      d2[p * c + j] = sign2 * (first ? 3 : 4);
      den[p * c + j] = 5;
      d2[q * c + j] = sign2 * (first ? 4 : 3);
      den[q * c + j] = 5;
    }
    return { r, c, d: d2.map((x2, i2) => field.fromRational(x2, den[i2])) };
  }
  if (has("stoch")) {
    const d2 = new Array(r * c).fill(0);
    for (let i2 = 0; i2 < r; i2++) {
      let sum2 = 0;
      for (let j = 0; j < c - 1; j++) {
        d2[i2 * c + j] = entry();
        sum2 += d2[i2 * c + j];
      }
      d2[i2 * c + c - 1] = 1 - sum2;
    }
    return { r, c, d: d2.map((x2) => field.fromRational(x2, 1)) };
  }
  const d = new Array(r * c).fill(0);
  for (let i2 = 0; i2 < r; i2++) {
    for (let j = 0; j < c; j++) {
      if (has("sym") || has("psd")) {
        d[i2 * c + j] = i2 <= j ? d[j * c + i2] || entry() : d[j * c + i2];
        if (i2 > j) d[i2 * c + j] = d[j * c + i2];
      } else if (has("skew")) {
        d[i2 * c + j] = i2 === j ? 0 : i2 < j ? entry() : -d[j * c + i2];
      } else if (has("diag")) {
        d[i2 * c + j] = i2 === j ? entry() : 0;
      } else if (has("triu")) {
        d[i2 * c + j] = i2 <= j ? entry() : 0;
      } else if (has("tril")) {
        d[i2 * c + j] = i2 >= j ? entry() : 0;
      } else if (has("ident")) {
        d[i2 * c + j] = i2 === j ? 1 : 0;
      } else if (has("zero")) {
        d[i2 * c + j] = 0;
      } else if (has("ones")) {
        d[i2 * c + j] = 1;
      } else {
        d[i2 * c + j] = entry();
      }
    }
  }
  const m = { r, c, d: d.map((x2) => field.fromRational(x2, 1)) };
  if (r === c && (has("orth") || has("idem") || has("proj"))) return null;
  return m;
}
function equal(field, a, b) {
  if (a.k === "s" && b.k === "s") return field.eq(a.v, b.v);
  if (a.k === "m" && b.k === "s" && a.m.r === 1 && a.m.c === 1) return field.eq(a.m.d[0], b.v);
  if (a.k === "s" && b.k === "m" && b.m.r === 1 && b.m.c === 1) return field.eq(a.v, b.m.d[0]);
  if (a.k === "m" && b.k === "m") {
    if (a.m.r !== b.m.r || a.m.c !== b.m.c) return false;
    for (let i2 = 0; i2 < a.m.d.length; i2++) if (!field.eq(a.m.d[i2], b.m.d[i2])) return false;
    return true;
  }
  return false;
}
function describe(ctx, sizes, values, derived, propOf, lhsNode, rhsNode, defs, lhs, rhs, field, residue) {
  const dims = {};
  for (const [root, size] of sizes) {
    const declared = ctx.dimVars.find((d) => ctx.dims.find(d) === root);
    if (declared) dims[declared] = size;
    else if (!root.startsWith("#")) dims[root] = size;
  }
  const signed = (x2) => {
    if (!residue) return x2;
    const p = 2147483647;
    return x2 > p / 2 ? x2 - p : x2;
  };
  const plain = {};
  for (const [name, val] of values) {
    if (propOf(name).includes("ident")) continue;
    plain[name] = val.k === "s" ? signed(field.toNumber(val.v)) : val.m.d.map((x2) => signed(field.toNumber(x2)));
  }
  const derivedPlain = {};
  for (const [name, val] of derived) {
    derivedPlain[name] = val.k === "s" ? signed(field.toNumber(val.v)) : val.m.d.map((x2) => signed(field.toNumber(x2)));
  }
  const lhsPlain = lhs.k === "s" ? signed(field.toNumber(lhs.v)) : lhs.m.d.map((x2) => signed(field.toNumber(x2)));
  const rhsPlain = rhs.k === "s" ? signed(field.toNumber(rhs.v)) : rhs.m.d.map((x2) => signed(field.toNumber(x2)));
  const diffPlain = lhs.k === "s" && rhs.k === "s" ? signed(field.toNumber(lhs.v) - field.toNumber(rhs.v)) : lhs.k === "m" && rhs.k === "m" ? lhs.m.d.map((x2, i2) => signed(field.toNumber(x2) - field.toNumber(rhs.m.d[i2]))) : 0;
  const shapes = {};
  for (const name of Object.keys(plain)) shapes[name] = shapeOf(ctx, name, sizes);
  for (const name of Object.keys(derivedPlain)) shapes[name] = shapeOf(ctx, name, sizes);
  const valueShape = (val) => val.k === "s" ? [1, 1] : [val.m.r, val.m.c];
  return {
    dims,
    values: plain,
    derived: derivedPlain,
    lhs: lhsPlain,
    rhs: rhsPlain,
    diff: diffPlain,
    shapes,
    lhsShape: valueShape(lhs),
    rhsShape: valueShape(rhs),
    diffShape: lhs.k === "m" && rhs.k === "m" ? [lhs.m.r, lhs.m.c] : [1, 1],
    numpy: toSnippet("numpy", ctx, sizes, lhsNode, rhsNode, defs, plain),
    julia: toSnippet("julia", ctx, sizes, lhsNode, rhsNode, defs, plain),
    matlab: toSnippet("matlab", ctx, sizes, lhsNode, rhsNode, defs, plain)
  };
}
function toSnippet(lang, ctx, sizes, lhsNode, rhsNode, defs, values) {
  const symbols = /* @__PURE__ */ new Set();
  for (const name of symbolsOf(lhsNode)) symbols.add(name);
  for (const name of symbolsOf(rhsNode)) symbols.add(name);
  for (const name of defs.keys()) symbols.add(name);
  for (const node of defs.values()) {
    for (const name of symbolsOf(node)) symbols.add(name);
  }
  const names = numpyNames([...symbols]);
  const PRELUDE = { numpy: NUMPY_PRELUDE, julia: JULIA_PRELUDE, matlab: MATLAB_PRELUDE }[lang];
  const lines = [PRELUDE, ""];
  lines.push("# the values that break the step");
  for (const symbol of names.order) {
    if (defs.has(symbol)) continue;
    const value = values[symbol];
    if (value === void 0) {
      const info = ctx.symbols.get(symbol);
      if (info && info.props.includes("ident")) {
        const size = info.ty.t === "mat" ? dimSizeOf(ctx, info.ty.r, sizes) : 1;
        if (lang === "numpy") lines.push(`${names.map.get(symbol)} = np.eye(${size}, dtype=object)`);
        else if (lang === "julia") lines.push(`${names.map.get(symbol)} = Matrix{Rational{BigInt}}(I, ${size}, ${size})`);
        else lines.push(`${names.map.get(symbol)} = eye(${size}, 'sym')`);
      }
      continue;
    }
    const shape = shapeOf(ctx, symbol, sizes);
    lines.push(`${names.map.get(symbol)} = ${literal(lang, value, shape)}`);
  }
  const defined = [...defs.keys()].filter((name) => names.map.has(name));
  if (defined.length) {
    lines.push("");
    lines.push("# the symbols the derivation defines, computed from the values above");
    for (const name of defined) {
      const node = defs.get(name);
      if (!node) continue;
      const defText = expressionSide(lang, node, ctx, names);
      if (defText === null) {
        lines.push("# a definition the printer cannot write in this language");
      } else {
        lines.push(`${names.map.get(name)} = ${defText}`);
      }
    }
  }
  lines.push("");
  lines.push("# the two sides of the step, with these values");
  const lhsText = expressionSide(lang, lhsNode, ctx, names);
  const rhsText = expressionSide(lang, rhsNode, ctx, names);
  if (lhsText === null || rhsText === null) {
    lines.push(`# the expression of this step cannot be written in ${{ numpy: "NumPy", julia: "Julia", matlab: "MATLAB" }[lang]}`);
  } else {
    lines.push(`lhs = ${lhsText}`);
    lines.push(`rhs = ${rhsText}`);
    lines.push(lang === "matlab" ? "disp(lhs - rhs)" : lang === "julia" ? "println(lhs - rhs)" : "print(lhs - rhs)");
  }
  lines.push("");
  lines.push("# the values above are the ones SAMOSA found; the two sides differ with them");
  return lines.join("\n");
}
function expressionSide(lang, node, ctx, names) {
  try {
    return numpyExpression(node, ctx, names, lang);
  } catch {
    return null;
  }
}
function shapeOf(ctx, symbol, sizes) {
  const info = ctx.symbols.get(symbol);
  if (!info || info.ty.t !== "mat") return [1, 1];
  const r = dimSizeOf(ctx, info.ty.r, sizes);
  const c = dimSizeOf(ctx, info.ty.c, sizes);
  return [r, c];
}
function scalarCell(lang, x2) {
  if (lang === "numpy") return `Fraction('${x2}')`;
  const rational = rationalize(x2);
  if (lang === "julia") return rational ? rational[1] === 1 ? `${rational[0]}` : `${rational[0]}//${rational[1]}` : `${x2}`;
  return rational ? rational[1] === 1 ? `sym(${rational[0]})` : `sym(${rational[0]})/sym(${rational[1]})` : `sym(${x2})`;
}
function literal(lang, value, shape) {
  if (typeof value === "number") return scalarCell(lang, value);
  const [rows, cols] = shape;
  const cell = (x2) => scalarCell(lang, x2);
  const rowAt = (i2) => value.slice(i2 * cols, (i2 + 1) * cols).map(cell);
  if (lang === "numpy") {
    const out2 = [];
    for (let i2 = 0; i2 < rows; i2++) out2.push(`[${rowAt(i2).join(", ")}]`);
    return `np.array([${out2.join(", ")}], dtype=object)`;
  }
  if (lang === "julia") {
    const out2 = [];
    for (let i2 = 0; i2 < rows; i2++) out2.push(rowAt(i2).join(" "));
    return `[${out2.join("; ")}]`;
  }
  const out = [];
  for (let i2 = 0; i2 < rows; i2++) out.push(rowAt(i2).join(" "));
  return `[${out.join("; ")}]`;
}

// src/core/verdict/inequality.ts
var TRIALS_PER_SIZE = 6;
var VECTOR_PROBES = 8;
var CMP = {
  le: (cmp) => cmp > 0,
  // lhs ≤ rhs breaks when lhs > rhs
  lt: (cmp) => cmp >= 0,
  // lhs < rhs breaks when lhs ≥ rhs
  ge: (cmp) => cmp < 0,
  // lhs ≥ rhs breaks when lhs < rhs
  gt: (cmp) => cmp <= 0
  // lhs > rhs breaks when lhs ≤ rhs
};
var isScalarZero = (node) => !!node && node.k === "num" && node.value.n === 0 && node.value.d === 1;
var isOneByOne = (ty) => ty.t === "mat" && typeof ty.r === "number" && typeof ty.c === "number" && ty.r === 1 && ty.c === 1;
function comparisonShape(lhsTy, rhsTy, lhs, rhs) {
  const scalarLike = (ty) => ty.t === "scalar" || isOneByOne(ty);
  if (scalarLike(lhsTy) && scalarLike(rhsTy)) return "scalar";
  if (lhsTy.t === "mat" && rhsTy.t === "mat") return "matrix";
  if (lhsTy.t === "mat" && rhsTy.t === "scalar" && isScalarZero(rhs)) return "matrix-broadcast";
  if (rhsTy.t === "mat" && lhsTy.t === "scalar" && isScalarZero(lhs)) return "matrix-broadcast";
  return "invalid-shape";
}
function sampleInstance(ctx, step, defs, setting, sampler, trial) {
  const env = makeEnv(sampler.field, sampler.rng);
  env.defs = defs;
  env.sizes = new Map(setting);
  const sampled = sampleFor(ctx, step, defs, setting, sampler, /* @__PURE__ */ new Set(), trial);
  if (sampled === "unknown") return null;
  bindSample(env, sampled);
  return env;
}
function asScalar2(v) {
  if (v.k === "s") return v.v;
  if (v.k === "m" && v.m.r === 1 && v.m.c === 1) return v.m.d[0];
  return null;
}
function checkInequality(step, ctx, defs, opts, card) {
  const base2 = {
    ...card,
    sizes: [],
    assumptions: []
  };
  const relation = step.relation;
  const relText = step.relation;
  const unsigned = (span) => ({
    id: step.id,
    row: step.row,
    span,
    text: step.text,
    lhsSpan: step.lhs?.span,
    rhsSpan: step.rhs?.span,
    relation: relText,
    verdict: "shape",
    card: { ...base2, assumptions: ["the shapes do not fit"] },
    message: "the two sides of this inequality have incomparable shapes",
    reason: "the two sides of this inequality have incomparable shapes",
    annotation: step.annotation
  });
  if (!step.lhs || !step.rhs) {
    return {
      id: step.id,
      row: step.row,
      span: step.span,
      text: step.text,
      relation: relText,
      verdict: "unchecked",
      card: base2,
      message: "this row has no claim to compare",
      reason: "this row has no claim to compare"
    };
  }
  const lhsTy = inferType(ctx, step.lhs);
  const rhsTy = inferType(ctx, step.rhs);
  const shape = comparisonShape(lhsTy, rhsTy, step.lhs, step.rhs);
  if (shape === "invalid-shape") return unsigned(step.span);
  const dimVars = collectDimVarsFor(ctx, step.lhs, step.rhs, defs);
  const settings = sizeSettings(dimVars).slice(0, 2);
  const field = new DecField(50);
  const spent = { n: 0 };
  let comparisons = 0;
  const tried = [];
  let found = null;
  const compareScalars = (cmp) => CMP[relation](cmp);
  for (const setting of settings) {
    tried.push(Object.fromEntries(setting));
    for (let trial = 0; trial < TRIALS_PER_SIZE; trial++) {
      const rng = rngFor(opts.seed, step.id, settingKey(setting), trial, "ineq");
      const sampler = new Sampler(field, rng);
      const env = sampleInstance(ctx, step, defs, setting, sampler, trial);
      if (!env) continue;
      try {
        const l = evalNode(field, step.lhs, env);
        const r = evalNode(field, step.rhs, env);
        const ls = asScalar2(l);
        const rs = asScalar2(r);
        if (shape === "scalar" || ls !== null && rs !== null) {
          if (ls === null || rs === null) continue;
          comparisons++;
          const d = field.sub(ls, rs);
          if (compareScalars(field.cmp(d, field.zero))) {
            found = { values: env.values, l, r, setting, env };
            break;
          }
          continue;
        }
        const Smat = broadcastDifference(field, l, r);
        if (!Smat) continue;
        for (let probe = 0; probe < VECTOR_PROBES + Smat.r; probe++) {
          spent.n++;
          const v = probe < VECTOR_PROBES ? sampler.sampleGeneral(Smat.r, 1) : identity(Smat.r, field.one, field.zero);
          const col = probe < VECTOR_PROBES ? v : { r: Smat.r, c: 1, d: Array.from({ length: Smat.r }, (_, i2) => i2 === probe - VECTOR_PROBES ? field.one : field.zero) };
          comparisons++;
          const t = inner(field, col, matMul(field, Smat, col));
          if (compareScalars(field.cmp(t, field.zero))) {
            found = { values: env.values, l, r, setting, env };
            break;
          }
        }
        if (found) break;
      } catch {
        continue;
      }
    }
    if (found) break;
  }
  if (found) {
    let counterexample;
    try {
      counterexample = describe(
        ctx,
        found.setting,
        found.values,
        derivedValues(field, found.env, defs),
        (name) => ctx.symbols.get(name)?.props ?? [],
        step.lhs,
        step.rhs,
        defs,
        found.l,
        found.r,
        field,
        false
      );
    } catch {
      counterexample = void 0;
    }
    spent.n += 1;
    return {
      id: step.id,
      row: step.row,
      span: step.span,
      text: step.text,
      lhsSpan: step.lhs?.span,
      rhsSpan: step.rhs?.span,
      relation: relText,
      verdict: "wrong",
      mode: "numeric",
      card: {
        ...base2,
        sizes: tried,
        assumptions: ["inequalities are never certified; a violation was found"],
        maxDelta: 0
      },
      message: "this inequality does not hold",
      reason: "this inequality does not hold",
      counterexample,
      annotation: step.annotation
    };
  }
  const sizes = tried;
  const sizeText = sizes.length === 0 || sizes.every((s) => Object.keys(s).length === 0) ? "scalars" : sizes.map((s) => Object.entries(s).map(([k, v]) => `${k}=${v}`).join(" ")).join("; ");
  const instances = comparisons;
  const message = `no violation found in ${instances} instances at sizes ${sizeText}; inequalities are never certified`;
  return {
    id: step.id,
    row: step.row,
    span: step.span,
    text: step.text,
    lhsSpan: step.lhs?.span,
    rhsSpan: step.rhs?.span,
    relation: relText,
    verdict: "unchecked",
    mode: "numeric",
    card: {
      ...base2,
      sizes,
      assumptions: ["inequalities are never certified"]
    },
    message,
    reason: message,
    annotation: step.annotation
  };
}
function broadcastDifference(field, l, r) {
  if (l.k === "m" && r.k === "m") {
    if (l.m.r !== r.m.r || l.m.c !== r.m.c) return null;
    return matSub(field, l.m, r.m);
  }
  if (l.k === "m" && r.k === "s") {
    return l.m;
  }
  if (r.k === "m" && l.k === "s") {
    return matSub(field, zeros(r.m.r, r.m.c, field.zero), r.m);
  }
  return null;
}

// src/core/verdict/distribution.ts
var NORMAL_DENSITIES = /* @__PURE__ */ new Set(["normalDensity", "normal", "N"]);
function replaceSymbol(node, from, replacement) {
  const map = (n) => {
    if (n.k === "sym") return n.name === from ? replacement : n;
    if ("args" in n && Array.isArray(n.args)) {
      return { ...n, args: n.args.map(map) };
    }
    if (n.k === "bigop") {
      return { ...n, lo: n.lo ? map(n.lo) : null, hi: n.hi ? map(n.hi) : null, body: map(n.body) };
    }
    if (n.k === "deriv") return { ...n, f: map(n.f), wrt: n.wrt.map(map) };
    if (n.k === "block") return { ...n, rows: n.rows.map((row) => row.map(map)) };
    if (n.k === "expect") return { ...n, args: n.args.map(map) };
    return n;
  };
  return map(node);
}
function valuesDiffer(field, a, b) {
  if (a.k !== b.k) return true;
  if (a.k === "s" && b.k === "s") return !field.eq(a.v, b.v);
  if (a.k === "m" && b.k === "m") {
    if (a.m.r !== b.m.r || a.m.c !== b.m.c) return true;
    for (let i2 = 0; i2 < a.m.d.length; i2++) if (!field.eq(a.m.d[i2], b.m.d[i2])) return true;
    return false;
  }
  return true;
}
function timesTwo(node) {
  return {
    k: "op",
    op: "mul",
    args: [{ k: "num", value: { n: 2, d: 1 } }, node],
    span: node.span
  };
}
function isAffineIn(lhs, rv, rvTy, ctx, defs) {
  const rvNode = { k: "sym", name: rv, display: rv };
  const f2x = replaceSymbol(lhs, rv, timesTwo(rvNode));
  const twoLhs = timesTwo(lhs);
  const field = new GFpField(P1);
  const rng = rngFor(20261110, "affine-check");
  for (let probe = 0; probe < 4; probe++) {
    const sampler = new Sampler(field, rngFor(20261110, "affine-check", probe));
    const stepLike = { symbols: /* @__PURE__ */ new Set([...collectSymbolNames(lhs), rv]), lhs, rhs: lhs, span: { from: 0, to: 0 } };
    const dimVars = collectDimVarsFor(ctx, lhs, lhs, defs);
    const setting = sizeSettings(dimVars)[0] ?? /* @__PURE__ */ new Map();
    const sampled = sampleFor(ctx, stepLike, defs, setting, sampler, /* @__PURE__ */ new Set(), probe);
    if (sampled === "unknown") return false;
    const env = makeEnv(field, rng);
    env.defs = defs;
    env.sizes = new Map(setting);
    bindSample(env, sampled);
    const draw = () => {
      if (rvTy.t === "mat") {
        const r = rvTy.r ? dimSizeOf(ctx, rvTy.r, setting) : 1;
        const c = rvTy.c ? dimSizeOf(ctx, rvTy.c, setting) : 1;
        return { k: "m", m: sampler.sampleGeneral(r, c) };
      }
      return { k: "s", v: field.random(rng) };
    };
    const matrixLike = rvTy.t === "mat";
    const w1 = draw();
    const w2 = draw();
    const assign = (value) => matrixLike ? value : { k: "s", v: value.v };
    const evalG = (which) => {
      const values = new Map(sampled.values);
      for (const [name, value] of sampled.values.entries()) values.set(name, value);
      values.set(rv, which === "1" ? assign(w1) : assign(w2));
      env.values = values;
      const a = evalNode(field, f2x, env);
      const b = evalNode(field, twoLhs, env);
      return subtractVal(field, a, b);
    };
    try {
      const g1 = evalG("1");
      const g2 = evalG("2");
      if (valuesDiffer(field, g1, g2)) return false;
    } catch {
      return false;
    }
  }
  return true;
}
function collectSymbolNames(node) {
  const out = /* @__PURE__ */ new Set();
  const walk2 = (n) => {
    if (n.k === "sym") {
      out.add(n.name);
      return;
    }
    if ("args" in n && Array.isArray(n.args)) {
      for (const arg of n.args) walk2(arg);
    }
    if (n.k === "bigop") {
      walk2(n.body);
      if (n.lo) walk2(n.lo);
      if (n.hi) walk2(n.hi);
    }
    if (n.k === "deriv") {
      walk2(n.f);
      for (const w of n.wrt) walk2(w);
    }
    if (n.k === "block") for (const row of n.rows) for (const cell of row) walk2(cell);
    if (n.k === "expect") for (const arg of n.args) walk2(arg);
  };
  walk2(node);
  return out;
}
function subtractVal(field, a, b) {
  if (isMatrixVal(a) && isMatrixVal(b)) {
    if (a.m.r !== b.m.r || a.m.c !== b.m.c) return a;
    const d = a.m.d.map((x2, i2) => field.sub(x2, b.m.d[i2]));
    return { k: "m", m: { r: a.m.r, c: a.m.c, d } };
  }
  if (a.k === "s" && b.k === "s") return { k: "s", v: field.sub(a.v, b.v) };
  return a;
}
function normalRvs(ctx) {
  const out = [];
  for (const [name, info] of ctx.symbols) {
    if (info.ty.t !== "rv") continue;
    const dist = info.ty.dist;
    if (dist.kind !== "normal") continue;
    out.push({ name, mu: dist.mu, sigma: dist.sigma });
  }
  return out;
}
function momentStep(parent, lhs, rhs, id) {
  const symbols = /* @__PURE__ */ new Set();
  const collect = (node) => {
    if (node.k === "sym") {
      symbols.add(node.name);
      return;
    }
    if ("args" in node && Array.isArray(node.args)) {
      for (const arg of node.args) collect(arg);
    }
    if (node.k === "bigop") {
      collect(node.body);
      if (node.lo) collect(node.lo);
      if (node.hi) collect(node.hi);
    }
    if (node.k === "expect") return;
  };
  collect(lhs);
  collect(rhs);
  return {
    id,
    row: parent.row,
    span: parent.span,
    text: parent.text,
    lhs,
    rhs,
    relation: "=",
    isDefinition: false,
    symbols,
    annotation: parent.annotation
  };
}
function expectNode(op, arg) {
  return { k: "expect", op, args: [arg], over: [], span: arg.span };
}
function checkDistributionClaim(step, ctx, defs, opts, card) {
  const { lhs, rhs } = step;
  const span = step.span;
  const baseCard = {
    ...card,
    sizes: [],
    assumptions: [
      "the left side is a Gaussian; for a Gaussian the first two moments determine the law",
      ...card.assumptions
    ]
  };
  const failure = (message, verdict = "unchecked") => ({
    id: step.id,
    row: step.row,
    span,
    text: step.text,
    lhsSpan: step.lhs?.span,
    rhsSpan: step.rhs?.span,
    relation: "sim",
    verdict,
    card: baseCard,
    message,
    reason: message,
    annotation: step.annotation
  });
  if (!lhs || !rhs) return failure("a distribution claim needs both sides");
  inferType(ctx, lhs);
  inferType(ctx, rhs);
  for (const def of defs.values()) inferType(ctx, def);
  if (rhs.k !== "call" || !NORMAL_DENSITIES.has(rhs.fn)) {
    return failure("SAMOSA only checks a claim to normality today");
  }
  if (rhs.args.length !== 2) {
    return failure("the normal density takes a mean and a covariance");
  }
  const [mean, covariance] = rhs.args;
  const rvs = normalRvs(ctx);
  if (rvs.length === 0) {
    return failure(
      "declare the random variable first: % samosa: x ~ \\mathcal{N}(\\mu, \\Sigma)"
    );
  }
  if (rvs.length > 1) {
    return failure("SAMOSA checks one Gaussian variable per claim today");
  }
  const rv = rvs[0].name;
  const tyOf = ctx.symbols.get(rv).ty;
  const inner2 = tyOf.t === "rv" ? tyOf.of : tyOf;
  const rvTy = inner2.t === "mat" ? { t: "mat", r: inner2.r, c: inner2.c } : { t: "scalar" };
  if (!isAffineIn(lhs, rv, rvTy, ctx, defs)) {
    return failure(
      "not an affine function of the random variable; moments do not determine the law"
    );
  }
  const meanStep = checkExact(
    momentStep(step, expectNode("E", lhs), mean, `${step.id}:mean`),
    ctx,
    defs,
    opts,
    card
  );
  const covStep = checkExact(
    momentStep(step, expectNode("Var", lhs), covariance, `${step.id}:covariance`),
    ctx,
    defs,
    opts,
    card
  );
  const pick = (child, which) => {
    if (child.verdict === "ok") return null;
    if (child.verdict === "wrong") {
      return {
        ...child,
        id: step.id,
        relation: "sim",
        message: `the claimed ${which} does not match: ${child.message}`,
        reason: `the claimed ${which} does not match`,
        card: { ...child.card, assumptions: baseCard.assumptions },
        annotation: step.annotation
      };
    }
    return {
      ...child,
      id: step.id,
      relation: "sim",
      message: `SAMOSA could not check the ${which}: ${child.message}`,
      reason: `SAMOSA could not check the ${which}: ${child.message}`,
      annotation: step.annotation
    };
  };
  const meanFailure = pick(meanStep, "mean");
  if (meanFailure) return meanFailure;
  const covFailure = pick(covStep, "covariance");
  if (covFailure) return covFailure;
  const carried = meanStep.card.assumptions.length ? meanStep.card : covStep.card;
  return {
    id: step.id,
    row: step.row,
    span,
    text: step.text,
    lhsSpan: step.lhs?.span,
    rhsSpan: step.rhs?.span,
    relation: "sim",
    verdict: "ok",
    mode: "exact",
    card: {
      ...carried,
      assumptions: baseCard.assumptions
    },
    message: "the first two moments match; for a Gaussian these determine the law",
    annotation: step.annotation
  };
}

// src/core/verdict/proportionality.ts
function checkProportionality(step, ctx, defs, opts, card) {
  const dimVars = collectDimVars(ctx, step, defs);
  const settings = sizeSettings(dimVars);
  const assumptions = collectAssumptions(ctx, step);
  const sizes = [];
  const variable = step.proportionalTo;
  for (const setting of settings) {
    sizes.push(Object.fromEntries(setting));
    const rng = rngFor(opts.seed, step.id, settingKey(setting), "propto");
    const field = new F64Field();
    const sampler = new Sampler(field, rng);
    const env = makeEnv(field, rng);
    env.defs = defs;
    env.sizes = new Map(setting);
    const sampled = sampleFor(ctx, step, defs, setting, sampler);
    if (sampled === "unknown") {
      const message = "could not sample an instance";
      return {
        id: step.id,
        row: step.row,
        span: step.span,
        relation: step.relation,
        verdict: "unchecked",
        card: { ...card, sizes, assumptions },
        message,
        reason: message,
        annotation: step.annotation
      };
    }
    bindSample(env, sampled);
    const name = variable ?? guessProportionalityVariable(step, ctx);
    if (!name) {
      const message = "SAMOSA does not know which variable this proportionality is taken in. Write \\propto_x.";
      return {
        id: step.id,
        row: step.row,
        span: step.span,
        relation: step.relation,
        verdict: "unchecked",
        card: { ...card, sizes, assumptions },
        message,
        reason: message,
        annotation: step.annotation
      };
    }
    const info = ctx.symbols.get(name);
    if (!info) {
      const message = `SAMOSA does not know the shape of ${name}`;
      return {
        id: step.id,
        row: step.row,
        span: step.span,
        relation: step.relation,
        verdict: "unchecked",
        card: { ...card, sizes, assumptions },
        message,
        reason: message,
        annotation: step.annotation
      };
    }
    const differences = [];
    for (let point = 0; point < 3; point++) {
      const trialEnv = { ...env, values: new Map(env.values), memo: /* @__PURE__ */ new Map() };
      if (info.ty.t === "mat") {
        const r = dimSizeOf(ctx, info.ty.r, setting);
        const c = dimSizeOf(ctx, info.ty.c, setting);
        trialEnv.values.set(name, { k: "m", m: sampler.sampleGeneral(r, c) });
      } else {
        trialEnv.values.set(name, scalar(sampler.sampleScalar()));
      }
      let left;
      let right;
      try {
        const l = evalNode(field, step.lhs, trialEnv);
        const r = evalNode(field, step.rhs, trialEnv);
        left = asNumber(l);
        right = asNumber(r);
      } catch {
        const message = "SAMOSA could not evaluate this proportionality over the reals";
        return {
          id: step.id,
          row: step.row,
          span: step.span,
          relation: step.relation,
          verdict: "unchecked",
          card: { ...card, sizes, assumptions },
          message,
          reason: message,
          annotation: step.annotation
        };
      }
      if (!Number.isFinite(left) || !Number.isFinite(right)) {
        const message = "this proportionality was not defined at one of the points";
        return {
          id: step.id,
          row: step.row,
          span: step.span,
          relation: step.relation,
          verdict: "unchecked",
          card: { ...card, sizes, assumptions },
          message,
          reason: message,
          annotation: step.annotation
        };
      }
      differences.push(Math.log(Math.abs(left)) - Math.log(Math.abs(right)));
    }
    const spread = Math.max(...differences) - Math.min(...differences);
    const scale = Math.max(1, ...differences.map((d) => Math.abs(d)));
    if (spread > 1e-8 * scale) {
      return {
        id: step.id,
        row: step.row,
        span: step.span,
        relation: step.relation,
        verdict: "wrong",
        mode: "numeric",
        card: { ...card, sizes, assumptions },
        message: `the ratio of the two sides depends on ${name}, so they are not proportional`,
        reason: `the ratio of the two sides depends on ${name}, so they are not proportional`,
        annotation: step.annotation
      };
    }
  }
  return {
    id: step.id,
    row: step.row,
    span: step.span,
    relation: step.relation,
    verdict: "ok",
    mode: "numeric",
    card: { ...card, sizes, assumptions },
    message: "the ratio of the two sides does not depend on the variable",
    annotation: step.annotation
  };
}
function asNumber(val) {
  if (isScalarVal(val)) return Number(val.v);
  return Number(val.m.d[0]);
}
function guessProportionalityVariable(step, ctx) {
  const names = /* @__PURE__ */ new Set();
  collectSymbols(step.lhs, names);
  for (const name of names) {
    const info = ctx.symbols.get(name);
    if (info && info.ty.t === "mat") return name;
  }
  return void 0;
}

// src/core/verdict/types.ts
var ENGINE_VERSION = true ? "1.3.0" : "0.0.0-dev";
var DEFAULT_SEED = 5910618;
function hasGuarantee(step) {
  if (step.verdict !== "ok") return true;
  const { card } = step;
  if (card.sizes.length === 0 || !(card.trialsPerSize > 0)) return false;
  if (step.mode === "numeric") return true;
  if (step.mode !== "exact" && step.mode !== "quadrature") return false;
  return card.primes !== void 0 && card.degree !== void 0 && card.bound !== void 0 && Number.isFinite(card.bound) && card.bound >= 0 && card.bound < 1;
}
var NO_GUARANTEE = "the two sides agreed, but the engine could not fill the guarantee for this step, so SAMOSA claims nothing here";

// src/core/verdict/index.ts
function analyzeSource(src, opts) {
  const rows = splitRows(src);
  const harvested = harvestDeclsDetailed(src);
  const proseChips = harvested.fromProse.map((h) => ({
    id: "harvested",
    symbol: h.name,
    span: { from: 0, to: 0 },
    message: `${h.decl}, read from line ${h.line}`
  }));
  const declared = parseDeclarations([opts.decls ?? "", ...harvested.decls].filter(Boolean).join("; "));
  const preset = presetDecls(opts.preset);
  const decls = mergeDecls(preset, declared.decls);
  const ctx = createContext(decls, opts.layout ?? "denominator", declared.pinned);
  const defs = /* @__PURE__ */ new Map();
  const definedNames = /* @__PURE__ */ new Set();
  const knownFns = new Set(decls.filter((d) => d.kind === "function").map((d) => d.name));
  const knownValues = new Set(decls.filter((d) => d.kind !== "function").map((d) => d.name));
  const macros = harvestMacros(src);
  const steps = [];
  let previousRhs;
  let rowIndex = 0;
  for (const row of rows) {
    const parsed = parseRow(src, row.text, row.from, rowIndex, knownFns, macros, knownValues);
    rowIndex++;
    if (parsed.error) {
      steps.push({
        id: `s${steps.length}`,
        row: rowIndex,
        span: parsed.error.span,
        text: row.text,
        relation: "other",
        annotation: parsed.annotation,
        isDefinition: false,
        unreadable: parsed.error.message,
        symbols: /* @__PURE__ */ new Set()
      });
      continue;
    }
    if (parsed.prose || !parsed.parts.length) continue;
    for (const part of parsed.parts) {
      if (part.relation === "=>" || part.relation === "<=>") {
        const symbols2 = /* @__PURE__ */ new Set();
        collectSymbols(part.premise?.lhs, symbols2);
        collectSymbols(part.premise?.rhs, symbols2);
        collectSymbols(part.conclusion?.lhs, symbols2);
        collectSymbols(part.conclusion?.rhs, symbols2);
        steps.push({
          id: `s${steps.length}`,
          row: rowIndex,
          span: part.span,
          text: row.text,
          relation: part.relation,
          premise: part.premise,
          conclusion: part.conclusion,
          annotation: parsed.annotation,
          isDefinition: false,
          symbols: symbols2
        });
        previousRhs = part.conclusion?.rhs;
        continue;
      }
      let lhs = part.lhs ?? null ?? void 0;
      const rhs = part.rhs ?? null ?? void 0;
      if (!lhs && previousRhs) lhs = previousRhs;
      const symbols = /* @__PURE__ */ new Set();
      collectSymbols(lhs, symbols);
      collectSymbols(rhs, symbols);
      const bareLhs = defNameOf(lhs, ctx);
      const rightSymbols = /* @__PURE__ */ new Set();
      collectSymbols(rhs, rightSymbols);
      const isDefinition = part.relation === ":=" || bareLhs !== void 0 && !definedNames.has(bareLhs) && !isFunctionName(ctx, bareLhs) && !ctx.decls.has(bareLhs) && !rightSymbols.has(bareLhs);
      steps.push({
        id: `s${steps.length}`,
        row: rowIndex,
        span: part.span,
        text: row.text,
        lhs,
        rhs,
        proportionalTo: part.proportionalTo,
        relation: part.relation === ":=" ? "defined" : part.relation,
        annotation: parsed.annotation,
        isDefinition,
        defName: isDefinition ? bareLhs : void 0,
        symbols
      });
      previousRhs = rhs;
      if (bareLhs && isDefinition) {
        definedNames.add(bareLhs);
        knownValues.add(bareLhs);
        if (lhs?.k === "call") knownFns.add(bareLhs);
      }
      if (isDefinition && bareLhs && rhs) {
        defs.set(bareLhs, rhs);
        ctx.defs.set(bareLhs, rhs);
        if (lhs?.k === "call") {
          const params = lhs.args.filter((a) => a.k === "sym").map((a) => a.name);
          defs.params ??= /* @__PURE__ */ new Map();
          defs.params.set(bareLhs, params);
        }
      }
    }
  }
  return { ctx, defs, steps, declErrors: declared.errors, harvested: proseChips };
}
function check(src, opts = {}) {
  const started = now();
  const seed = opts.seed ?? DEFAULT_SEED;
  const trials = opts.trials ?? 3;
  const source = analyzeSource(src, opts);
  const { ctx, defs, steps } = source;
  const decls = [...ctx.decls.values()];
  const chips = [];
  const diagnostics = [];
  const results = [];
  const used = /* @__PURE__ */ new Set();
  for (const step of steps) {
    for (const name of step.symbols) used.add(name);
    if (step.lhs?.k === "sym") used.add(step.lhs.name);
    if (step.rhs?.k === "sym") used.add(step.rhs.name);
  }
  for (const decl of decls) {
    if (!decl.dist || !used.has(decl.name)) continue;
    for (const param of Object.values(decl.dist)) {
      if (param !== decl.dist.kind) used.add(param);
    }
  }
  for (const decl of decls) {
    if (used.has(decl.name)) continue;
    if (decl.source === "preset") continue;
    chips.push({
      id: "unused-declaration",
      symbol: decl.name,
      message: `${decl.name} is declared but no row uses it, so the declaration does nothing`,
      span: { from: 0, to: 0 }
    });
  }
  for (const step of steps) {
    let result = checkStep(step, ctx, defs, { seed, trials }, diagnostics);
    if (!hasGuarantee(result)) {
      result = { ...result, verdict: "inconclusive", message: NO_GUARANTEE, reason: NO_GUARANTEE };
    }
    result.text ??= step.text;
    results.push(result);
  }
  for (const message of source.declErrors) {
    diagnostics.push({ severity: "warning", message, span: { from: 0, to: 0 } });
  }
  chips.push(...ctx.chips);
  chips.push(...source.harvested);
  return {
    version: ENGINE_VERSION,
    seed,
    steps: results,
    symbols: [...ctx.symbols.values()],
    chips,
    diagnostics,
    ms: Math.round(now() - started)
  };
}
function mergeDecls(preset, declared) {
  const out = [...preset];
  const index = new Map(out.map((d, i2) => [d.name, i2]));
  for (const d of declared) {
    const at = index.get(d.name);
    if (at === void 0) {
      index.set(d.name, out.length);
      out.push(d);
    } else {
      out[at] = d;
    }
  }
  return out;
}
function now() {
  return Date.now();
}
function checkStep(step, ctx, defs, opts, diagnostics) {
  const base2 = {
    trialsPerSize: opts.trials,
    sizes: [],
    assumptions: [],
    seed: opts.seed
  };
  if (step.unreadable) {
    return {
      id: step.id,
      row: step.row,
      span: step.span,
      text: step.text,
      relation: "other",
      verdict: "unchecked",
      card: base2,
      message: step.unreadable,
      reason: step.unreadable,
      annotation: step.annotation
    };
  }
  if (step.isDefinition) {
    return {
      id: step.id,
      row: step.row,
      span: step.span,
      text: step.text,
      lhsSpan: step.lhs?.span,
      rhsSpan: step.rhs?.span,
      relation: "defined",
      verdict: "defined",
      card: base2,
      message: step.defName ? `defined: ${step.defName}` : "defined",
      isDefinition: true,
      annotation: step.annotation
    };
  }
  if (step.relation === "le" || step.relation === "lt" || step.relation === "ge" || step.relation === "gt") {
    return checkInequality(step, ctx, defs, opts, base2);
  }
  if (step.relation === "sim") {
    return checkDistributionClaim(step, ctx, defs, opts, base2);
  }
  if (step.relation === "=" && hasNonPolynomialExpectation(step, ctx, defs)) {
    return checkMonteCarlo(step, ctx, defs, opts, base2);
  }
  if (step.relation === "=>" || step.relation === "<=>") {
    return checkImplication(step, ctx, defs, opts, base2);
  }
  if (step.relation !== "=" && step.relation !== "propto") {
    const message = unsupportedRelation(step.relation);
    return {
      id: step.id,
      row: step.row,
      span: step.span,
      text: step.text,
      relation: step.relation,
      verdict: "unchecked",
      card: base2,
      message,
      reason: message,
      annotation: step.annotation
    };
  }
  if (!step.lhs || !step.rhs) {
    const message = "this row has no relation to check";
    return {
      id: step.id,
      row: step.row,
      span: step.span,
      text: step.text,
      relation: step.relation,
      verdict: "unchecked",
      card: base2,
      message,
      reason: message,
      annotation: step.annotation
    };
  }
  const lhsTy = inferType(ctx, step.lhs);
  const rhsTy = inferType(ctx, step.rhs);
  let transposed = false;
  if (step.lhs?.k === "deriv" && rhsTy.t === "mat" && lhsTy.t === "mat") {
    const key = (d) => typeof d === "number" ? String(d) : ctx.dims.find(d.v);
    transposed = key(rhsTy.r) === key(lhsTy.c) && key(rhsTy.c) === key(lhsTy.r) && key(rhsTy.r) !== key(rhsTy.c);
  }
  if (lhsTy.t === "mat" && rhsTy.t === "mat") {
    unifyShapes2(ctx, lhsTy, rhsTy, step.span);
  }
  const allErrors = ctx.errors.splice(0, ctx.errors.length);
  const shapeConflicts = ctx.shapeConflicts.splice(0, ctx.shapeConflicts.length);
  const shapeErrors = allErrors.filter((e) => e.kind !== "unknown-function");
  const unknownFn = allErrors.find((e) => e.kind === "unknown-function");
  if (shapeErrors.length && transposed) {
    shapeErrors[0].message = "this is the numerator layout: SAMOSA uses the denominator layout, where the gradient has the shape of the variable it is taken with respect to";
  }
  if (shapeErrors.length) {
    for (const error of shapeErrors) {
      diagnostics.push({ severity: "error", message: error.message, span: error.span, stepId: step.id });
    }
    const dimVars = collectDimVars(ctx, step, defs);
    const settings = sizeSettings(dimVars);
    const witness = settings.filter(
      (s) => shapeConflicts.every(({ a, b }) => s.get(a) !== s.get(b))
    );
    const shown = (witness.length ? witness : settings).slice(0, 3);
    const sizes = shown.map((s) => Object.fromEntries(s));
    return {
      id: step.id,
      row: step.row,
      span: step.span,
      lhsSpan: step.lhs.span,
      rhsSpan: step.rhs.span,
      relation: step.relation,
      verdict: "shape",
      card: { ...base2, sizes, assumptions: collectAssumptions(ctx, step) },
      message: shapeErrors[0].message,
      reason: shapeErrors.map((e) => e.message).join("; "),
      annotation: step.annotation
    };
  }
  if (unknownFn) {
    diagnostics.push({ severity: "error", message: unknownFn.message, span: unknownFn.span, stepId: step.id });
    return {
      id: step.id,
      row: step.row,
      span: step.span,
      lhsSpan: step.lhs.span,
      rhsSpan: step.rhs.span,
      relation: step.relation,
      verdict: "unchecked",
      card: base2,
      message: `${unknownFn.message}, so SAMOSA cannot read this step`,
      reason: unknownFn.message,
      annotation: step.annotation
    };
  }
  const unreadable = rawReason(step.lhs) ?? rawReason(step.rhs);
  if (unreadable) {
    return {
      id: step.id,
      row: step.row,
      span: step.span,
      lhsSpan: step.lhs?.span,
      rhsSpan: step.rhs?.span,
      relation: step.relation,
      verdict: "unchecked",
      card: base2,
      message: unreadable,
      reason: unreadable,
      annotation: step.annotation
    };
  }
  if (step.relation === "propto") {
    return checkProportionality(step, ctx, defs, opts, base2);
  }
  const mode = planMode(step, ctx, defs);
  if (mode === "unchecked") {
    const message = "SAMOSA cannot check this step";
    return {
      id: step.id,
      row: step.row,
      span: step.span,
      lhsSpan: step.lhs.span,
      rhsSpan: step.rhs.span,
      relation: step.relation,
      verdict: "unchecked",
      card: base2,
      message,
      reason: message,
      annotation: step.annotation
    };
  }
  if (mode === "exact") return checkExact(step, ctx, defs, opts, base2);
  return checkNumeric(step, ctx, defs, opts, base2);
}
function unifyShapes2(ctx, a, b, span) {
  const r = unifyDim(ctx, a.r, b.r, "in this equality", span);
  const c = unifyDim(ctx, a.c, b.c, "in this equality", span);
  void r;
  void c;
}
function unsupportedRelation(relation) {
  switch (relation) {
    case "le":
    case "ge":
    case "lt":
    case "gt":
      return `inequalities (${relation}) are not checked in v1`;
    case "approx":
      return "approximations are not checked in v1";
    case "propto":
      return "proportionality is checked over the reals only";
    default:
      return "this relation is not checked in v1";
  }
}

// src/core/render.ts
function renderNode(node) {
  switch (node.k) {
    case "num": {
      const v = node.value;
      if (v.d === 1) return String(v.n);
      if (v.d < 0) return `-${-v.n}/${-v.d}`;
      return `\\frac{${v.n}}{${v.d}}`;
    }
    case "sym":
      return renderSymbol(node.name);
    case "op":
      return renderOp(node);
    case "call":
      return renderCall(node.fn, node.args.map(renderNode));
    case "deriv": {
      const wrt = node.wrt.map((w) => `\\partial ${renderNode(w)}`).join(" ");
      return `\\frac{\\partial${node.order === 2 ? "^2" : ""} ${renderNode(node.f)}}{${wrt}}`;
    }
    case "expect": {
      const op = node.op === "E" ? "\\mathbb{E}" : node.op === "Var" ? "\\operatorname{Var}" : "\\operatorname{Cov}";
      return `${op}\\left[${node.args.map(renderNode).join(", ")}\\right]`;
    }
    case "bigop": {
      const op = node.kind === "sum" ? "\\sum" : "\\prod";
      const lo = node.lo ? renderNode(node.lo) : "";
      const hi = node.hi ? renderNode(node.hi) : "";
      return `${op}_{${node.idx}=${lo}}^{${hi}} ${renderNode(node.body)}`;
    }
    case "block": {
      const rows = node.rows.map((row) => row.map(renderNode).join(" & ")).join(" \\\\ ");
      return `\\begin{bmatrix} ${rows} \\end{bmatrix}`;
    }
    case "piecewise": {
      const rows = node.cases.map(
        ({ condition, value }) => condition ? `${renderNode(value)} & ${renderNodeCond(condition)}` : `${renderNode(value)} & otherwise`
      ).join(" \\\\ ");
      return `\\begin{cases} ${rows} \\end{cases}`;
    }
    case "raw":
      return node.text;
    default:
      return "";
  }
}
var COMMANDS = /* @__PURE__ */ new Set(["det", "exp", "log", "ln", "sin", "cos", "tan", "tanh", "sinh", "cosh", "min", "max"]);
function renderCall(fn, args) {
  if (fn === "binom") return `\\binom{${args[0]}}{${args[1]}}`;
  if (fn === "factorial") return `\\left(${args[0]}\\right)!`;
  if (fn === "sqrt") return `\\sqrt{${args[0]}}`;
  if (fn === "norm1") return `\\left\\|${args[0]}\\right\\|_1`;
  if (fn === "normInf") return `\\left\\|${args[0]}\\right\\|_{\\infty}`;
  const name = fn === "sigmoid" ? "\\sigma" : fn === "normalDensity" ? "\\mathcal{N}" : fn === "uniformDensity" ? "\\mathcal{U}" : COMMANDS.has(fn) ? `\\${fn}` : fn.length === 1 || fn.startsWith("\\") ? fn : `\\operatorname{${fn}}`;
  return `${name}\\left(${args.join(", ")}\\right)`;
}
function renderNodeCond(node) {
  if (node.k !== "cond") return renderNode(node);
  const cond = node;
  const REL = {
    le: "\\le",
    ge: "\\ge",
    lt: "<",
    gt: ">",
    "=": "=",
    approx: "\\approx"
  };
  return `${renderNode(cond.lhs)} ${REL[cond.relation] ?? cond.relation} ${renderNode(cond.rhs)}`;
}
function renderSymbol(name) {
  const supIndex = name.indexOf("^");
  const subIndex = name.indexOf("_");
  let base2 = name;
  let sub2 = "";
  let sup = "";
  if (subIndex >= 0 && (supIndex < 0 || subIndex < supIndex)) {
    base2 = name.slice(0, subIndex);
    const rest = name.slice(subIndex + 1);
    if (supIndex > subIndex) {
      sub2 = rest.slice(0, supIndex - subIndex - 1);
      sup = rest.slice(supIndex - subIndex);
    } else {
      sub2 = rest;
    }
  } else if (supIndex >= 0) {
    base2 = name.slice(0, supIndex);
    sup = name.slice(supIndex);
  }
  let out = base2;
  if (sub2) out += sub2.length === 1 ? `_${sub2}` : `_{${sub2}}`;
  if (sup) out += sup.length === 1 ? `^${sup}` : `^{${sup}}`;
  return out;
}
function renderOp(node) {
  const a = node.args.map(renderNode);
  switch (node.op) {
    case "add":
      return `${operand(node.args[0])} + ${operand(node.args[1])}`;
    case "sub":
      return `${operand(node.args[0])} - ${operand(node.args[1])}`;
    case "neg":
      return `-${operand(node.args[0])}`;
    case "mul": {
      const a2 = operand(node.args[0]);
      const b = operand(node.args[1]);
      if (/[0-9]$/.test(a2) && /^[0-9]/.test(b)) return `${a2} \\cdot ${b}`;
      return `${a2} ${b}`;
    }
    case "div":
      return `\\frac{${a[0]}}{${a[1]}}`;
    case "pow":
      return `${base(node.args[0])}^{${a[1]}}`;
    case "inv":
      return `${base(node.args[0])}^{-1}`;
    case "invT":
      return `${base(node.args[0])}^{-\\top}`;
    case "T":
      return `${base(node.args[0])}^\\top`;
    case "dagger":
      return `${base(node.args[0])}^\\dagger`;
    case "conj":
      return `\\overline{${a[0]}}`;
    case "tr":
      return `\\operatorname{tr}\\left(${a[0]}\\right)`;
    case "det":
      return `\\det\\left(${a[0]}\\right)`;
    case "adj":
      return `\\operatorname{adj}\\left(${a[0]}\\right)`;
    case "kron":
      return `${a[0]} \\otimes ${a[1]}`;
    case "cross":
      return `${operand(node.args[0])} \\times ${operand(node.args[1])}`;
    case "dot":
      return `${operand(node.args[0])} \\cdot ${operand(node.args[1])}`;
    case "had":
      return `${a[0]} \\odot ${a[1]}`;
    case "inner":
      return `\\left\\langle ${a[0]}, ${a[1]} \\right\\rangle`;
    case "norm2":
      return `\\left\\|${a[0]}\\right\\|^{2}`;
    case "frob":
      return `\\left\\|${a[0]}\\right\\|_{F}^{2}`;
    case "norm":
      return `\\left\\|${a[0]}\\right\\|`;
    case "normF":
      return `\\left\\|${a[0]}\\right\\|_{F}`;
    case "vec":
      return `\\operatorname{vec}\\left(${a[0]}\\right)`;
    case "diag":
      return `\\operatorname{diag}\\left(${a[0]}\\right)`;
    case "abs":
      return `\\left|${a[0]}\\right|`;
    case "sqrtm":
      return `\\sqrt{${a[0]}}`;
    default:
      return "";
  }
}
function operand(node) {
  if (!node) return "";
  const text = renderNode(node);
  if (node.k === "op" && (node.op === "add" || node.op === "sub" || node.op === "neg")) {
    return `\\left(${text}\\right)`;
  }
  if (node.k === "op" && (node.op === "mul" || node.op === "dot")) return `{${text}}`;
  return text;
}
function base(node) {
  if (!node) return "";
  const text = renderNode(node);
  if (node.k === "op" && ["add", "sub", "neg", "mul", "dot", "cross", "kron", "had"].includes(node.op)) {
    return `\\left(${text}\\right)`;
  }
  return `{${text}}`;
}

// corpus/cookbook/identities.ts
var N = "A, B, C, D: n\xD7n";
var IDENTITIES = [
  // ------------------------------------------------------------- the algebra
  {
    id: "transpose-of-sum",
    name: "the transpose of a sum",
    decls: N,
    source: String.raw`\begin{align*}
(A + B)^\top &= A^\top + B^\top
\end{align*}`
  },
  {
    id: "transpose-of-product",
    name: "the transpose of a product",
    decls: N,
    source: String.raw`\begin{align*}
(A B)^\top &= B^\top A^\top
\end{align*}`
  },
  {
    id: "transpose-of-transpose",
    name: "the transpose of a transpose",
    decls: N,
    source: String.raw`\begin{align*}
(A^\top)^\top &= A
\end{align*}`
  },
  {
    id: "product-of-sums",
    name: "a product of two sums",
    decls: N,
    source: String.raw`\begin{align*}
(A + B)(C + D) &= AC + AD + BC + BD
\end{align*}`
  },
  {
    id: "inverse-of-product",
    name: "the inverse of a product",
    decls: N,
    source: String.raw`\begin{align*}
(A B)^{-1} &= B^{-1} A^{-1}
\end{align*}`
  },
  {
    id: "inverse-of-inverse",
    name: "the inverse of an inverse",
    decls: N,
    source: String.raw`\begin{align*}
(A^{-1})^{-1} &= A
\end{align*}`
  },
  {
    id: "inverse-of-transpose",
    name: "the inverse of a transpose",
    decls: N,
    source: String.raw`\begin{align*}
(A^\top)^{-1} &= (A^{-1})^\top
\end{align*}`
  },
  {
    id: "left-inverse",
    name: "a left inverse is a left inverse",
    decls: N,
    source: String.raw`\begin{align*}
A^{-1} A &= I
\end{align*}`
  },
  {
    id: "right-inverse",
    name: "a right inverse is a right inverse",
    decls: N,
    source: String.raw`\begin{align*}
A A^{-1} &= I
\end{align*}`
  },
  {
    id: "inverse-of-sum",
    name: "the inverse of a sum, in the Woodbury form",
    decls: "A: n\xD7n; U: n\xD7m; C: m\xD7m; V: m\xD7n",
    source: String.raw`\begin{align*}
(A + U C V)^{-1} &= A^{-1} - A^{-1}U\left(C^{-1} + V A^{-1}U\right)^{-1}V A^{-1}
\end{align*}`
  },
  {
    id: "det-of-product",
    name: "the determinant of a product",
    decls: N,
    source: String.raw`\begin{align*}
\det(A B) &= \det(A) \det(B)
\end{align*}`
  },
  {
    id: "det-of-transpose",
    name: "the determinant of a transpose",
    decls: N,
    source: String.raw`\begin{align*}
\det(A^\top) &= \det(A)
\end{align*}`
  },
  {
    id: "det-of-inverse",
    name: "the determinant of an inverse",
    decls: N,
    source: String.raw`\begin{align*}
\det(A^{-1}) &= \frac{1}{\det(A)}
\end{align*}`
  },
  {
    id: "det-lemma",
    name: "the matrix determinant lemma",
    decls: "A: n\xD7n; u: n; v: n; c: pos",
    source: String.raw`\begin{align*}
\det(A + c u v^\top) &= \det(A)\left(1 + c\,v^\top A^{-1}u\right)
\end{align*}`
  },
  {
    id: "sherman-morrison",
    name: "the Sherman-Morrison formula",
    decls: "A: n\xD7n; u: n; v: n; c: pos",
    source: String.raw`\begin{align*}
(A + c u v^\top)^{-1} &= A^{-1} - \frac{c\,A^{-1}u v^\top A^{-1}}{1 + c\,v^\top A^{-1}u}
\end{align*}`
  },
  {
    id: "trace-cyclic",
    name: "the trace of a product is cyclic",
    decls: N,
    source: String.raw`\begin{align*}
\operatorname{tr}(A B C) &= \operatorname{tr}(B C A)
\end{align*}`
  },
  {
    id: "trace-of-sum",
    name: "the trace of a sum",
    decls: N,
    source: String.raw`\begin{align*}
\operatorname{tr}(A + B) &= \operatorname{tr}(A) + \operatorname{tr}(B)
\end{align*}`
  },
  {
    id: "trace-of-transpose",
    name: "the trace of a transpose",
    decls: N,
    source: String.raw`\begin{align*}
\operatorname{tr}(A^\top) &= \operatorname{tr}(A)
\end{align*}`
  },
  {
    id: "trace-of-product-of-transpose",
    name: "the trace of a product with a transpose",
    decls: N,
    source: String.raw`\begin{align*}
\operatorname{tr}(A^\top B) &= \operatorname{tr}(B A^\top)
\end{align*}`
  },
  {
    id: "frob-norm-of-transpose",
    name: "the Frobenius norm of a transpose",
    decls: N,
    source: String.raw`\begin{align*}
\|A^\top\|_F^2 &= \|A\|_F^2
\end{align*}`
  },
  {
    id: "spectral-norm-of-transpose",
    name: "the spectral norm of a transpose",
    decls: N,
    source: String.raw`\begin{align*}
\|A^\top\| &= \|A\|
\end{align*}`
  },
  {
    id: "quadratic-form",
    name: "the transpose of a quadratic form",
    decls: N,
    source: String.raw`\begin{align*}
(A^\top B)^\top &= B^\top A
\end{align*}`
  },
  {
    id: "assoc",
    name: "the product is associative",
    decls: N,
    source: String.raw`\begin{align*}
(A B) C &= A \cdot (B C)
\end{align*}`
  },
  {
    id: "identity-product",
    name: "the identity is the neutral element",
    decls: N,
    source: String.raw`\begin{align*}
I A &= A
\end{align*}`
  },
  {
    id: "transpose-of-scalar-product",
    name: "the transpose of a product of three",
    decls: N,
    source: String.raw`\begin{align*}
(A B C)^\top &= C^\top B^\top A^\top
\end{align*}`
  },
  {
    id: "kron-of-sum",
    name: "the Kronecker product of a sum",
    decls: "A: n\xD7n; B: n\xD7n; C: n\xD7n",
    source: String.raw`\begin{align*}
A \otimes (B + C) &= A \otimes B + A \otimes C
\end{align*}`
  },
  {
    id: "hadamard-of-sum",
    name: "the Hadamard product of a sum",
    decls: N,
    source: String.raw`\begin{align*}
A \odot (B + C) &= A \odot B + A \odot C
\end{align*}`
  },
  // -------------------------------------------------------- the matrix calculus
  {
    id: "gradient-of-quadratic",
    name: "the gradient of a quadratic form",
    decls: "A: sym n\xD7n; b: n; x: n",
    source: String.raw`\begin{align*}
J &:= \frac{1}{2} x^\top A x + b^\top x \\
\frac{\partial J}{\partial x} &= A x + b
\end{align*}`
  },
  {
    id: "gradient-of-quadratic-matrix",
    name: "the gradient of a matrix quadratic form",
    decls: "X: m\xD7n; a: m; b: n",
    source: String.raw`\begin{align*}
J &:= a^\top X b \\
\frac{\partial J}{\partial X} &= a b^\top
\end{align*}`
  },
  {
    id: "hessian-of-quadratic",
    name: "the Hessian of a quadratic form",
    decls: "A: sym n\xD7n; x: n",
    source: String.raw`\begin{align*}
J &:= \frac{1}{2} x^\top A x \\
\frac{\partial^2 J}{\partial x^2} &= A
\end{align*}`
  },
  {
    id: "gradient-of-transpose",
    name: "the gradient of a transpose",
    decls: "X: m\xD7n; a: n; b: m",
    source: String.raw`\begin{align*}
J &:= a^\top X^\top b \\
\frac{\partial J}{\partial X} &= b a^\top
\end{align*}`
  },
  {
    id: "gradient-of-sum",
    name: "the gradient of a sum",
    decls: "A: sym n\xD7n; B: sym n\xD7n; x: n",
    source: String.raw`\begin{align*}
J &:= \frac{1}{2} x^\top A x + \frac{1}{2} x^\top B x \\
\frac{\partial J}{\partial x} &= (A + B) x
\end{align*}`
  },
  {
    id: "stationary-point",
    name: "a stationary point",
    // an unstructured A can be singular, and then the premise has nonzero
    // solutions and the claim is false; the identity is the SPD one
    decls: "A: spd n; x: n",
    source: String.raw`\begin{align*}
J &:= \frac{1}{2} x^\top A x \\
\frac{\partial J}{\partial x} = 0 &\implies x = 0
\end{align*}`
  },
  // ------------------------------------------------------------- the stochastics
  {
    id: "variance-of-sum",
    name: "the variance of a sum",
    // two Gaussians declared apart are independent, which is what the
    // identity needs
    decls: "x ~ N(\\mu, \\Sigma); y ~ N(\\nu, \\Lambda); \\mu, \\nu: n; \\Sigma, \\Lambda: spd n",
    source: String.raw`\begin{align*}
\operatorname{Var}(x + y) &= \operatorname{Var}(x) + \operatorname{Var}(y)
\end{align*}`
  },
  {
    id: "covariance-of-scaled",
    name: "the covariance of a scaled variable",
    decls: "x ~ N(\\mu, \\Sigma); \\mu: n; \\Sigma: spd n; A: m\xD7n",
    source: String.raw`\begin{align*}
\operatorname{Var}(A x) &= A \operatorname{Var}(x) A^\top
\end{align*}`
  },
  {
    id: "gaussian-moment",
    name: "the second moment of a Gaussian",
    decls: "x ~ N(0, \\Sigma); \\Sigma: spd n",
    source: String.raw`\begin{align*}
\mathbb{E}[x x^\top] &= \Sigma
\end{align*}`
  },
  {
    id: "gaussian-mean",
    name: "the mean of a Gaussian",
    decls: "x ~ N(\\mu, \\Sigma); \\mu: n; \\Sigma: spd n",
    source: String.raw`\begin{align*}
\mathbb{E}[x] &= \mu
\end{align*}`
  },
  {
    id: "gaussian-trace",
    name: "the trace of a Gaussian covariance",
    decls: "x ~ N(0, \\Sigma); \\Sigma: spd n",
    source: String.raw`\begin{align*}
\mathbb{E}[x^\top x] &= \operatorname{tr}(\Sigma)
\end{align*}`
  },
  {
    id: "kalman-covariance",
    name: "the covariance of the Kalman update",
    decls: "C: m\xD7n; Q: spd m; R: spd n",
    source: String.raw`\begin{align*}
\Sigma &:= \left(C^\top Q^{-1} C + R^{-1}\right)^{-1} \\
\Sigma^{-1} &= C^\top Q^{-1} C + R^{-1}
\end{align*}`
  },
  {
    id: "kalman-gain",
    name: "the Kalman gain",
    decls: "C: m\xD7n; Q: spd m; \\bar\\Sigma: spd n",
    source: String.raw`\begin{align*}
\Sigma &:= \left(C^\top Q^{-1} C + \bar\Sigma^{-1}\right)^{-1} \\
K &:= \Sigma C^\top Q^{-1} \\
K &= \bar\Sigma C^\top \left(C \bar\Sigma C^\top + Q\right)^{-1}
\end{align*}`
  },
  {
    id: "joseph-form",
    name: "the Joseph form",
    decls: "C_t: m\xD7n; Q_t: spd m; \\bar\\Sigma_t: spd n; \\Sigma_t: spd n; K_t: n\xD7m",
    source: String.raw`\begin{align*}
\Sigma_t &:= \left(C_t^\top Q_t^{-1} C_t + \bar\Sigma_t^{-1}\right)^{-1} \\
K_t &:= \Sigma_t C_t^\top Q_t^{-1} \\
\Sigma_t &= (I - K_t C_t)\, \bar\Sigma_t (I - K_t C_t)^\top + K_t Q_t K_t^\top
\end{align*}`
  },
  {
    id: "push-through",
    name: "the push-through identity",
    decls: "C: m\xD7n; Q: spd m; \\Sigma: spd n",
    source: String.raw`\begin{align*}
\Sigma - \Sigma C^\top\left(Q + C \Sigma C^\top\right)^{-1} C \Sigma
&= \left(C^\top Q^{-1} C + \Sigma^{-1}\right)^{-1}
\end{align*}`
  },
  {
    id: "woodbury",
    name: "the Woodbury identity",
    decls: "A: n\xD7n; U: n\xD7m; C: m\xD7m; V: m\xD7n",
    source: String.raw`\begin{align*}
(A + U C V)^{-1} &= A^{-1} - A^{-1}U\left(C^{-1} + V A^{-1}U\right)^{-1}V A^{-1}
\end{align*}`
  },
  {
    id: "riccati",
    name: "the Riccati recursion",
    decls: "A: n\xD7n; B: n\xD7m; Q: spd n; R: spd m; \\Sigma: spd n",
    source: String.raw`\begin{align*}
\Sigma &:= A \Sigma A^\top + Q - A \Sigma B \left(R + B^\top \Sigma B\right)^{-1} B^\top \Sigma A^\top
\end{align*}`
  },
  {
    id: "least-squares",
    name: "the normal equations",
    decls: "X: n\xD7p; y: n; \\beta: p",
    source: String.raw`\begin{align*}
J &:= \frac{1}{2}\|y - X\beta\|^2 \\
\frac{\partial J}{\partial \beta} &= X^\top(X\beta - y)
\end{align*}`
  },
  {
    id: "ridge-gradient",
    name: "the gradient of a ridge regression",
    decls: "X: n\xD7p; y: n; \\beta: p; \\Sigma: spd p; \\lambda: pos",
    source: String.raw`\begin{align*}
J &:= \frac{1}{2}\|y - X\beta\|^2 + \frac{\lambda}{2}\beta^\top \Sigma \beta \\
\frac{\partial J}{\partial \beta} &= X^\top(X\beta - y) + \lambda \Sigma \beta
\end{align*}`
  },
  {
    id: "softmax",
    name: "the gradient of the softmax cross entropy",
    decls: "z: n; p: n",
    source: String.raw`\begin{align*}
J &:= -\sum_i p_i \log \frac{e^{z_i}}{\sum_j e^{z_j}} \\
\frac{\partial J}{\partial z} &= \left(\sum_k p_k\right) \frac{e^z}{\sum_j e^{z_j}} - p
\end{align*}`
  },
  // --------------------------------------------------------- the sums
  {
    id: "inner-product-as-sum",
    name: "the inner product as a sum",
    decls: "x: n; y: n",
    source: String.raw`\begin{align*}
\sum_i x_i y_i &= x^\top y
\end{align*}`
  },
  {
    id: "trace-as-sum",
    name: "the trace of a matrix as a sum",
    decls: "A: n\xD7n",
    source: String.raw`\begin{align*}
\operatorname{tr} A &= \sum_i A_{ii}
\end{align*}`
  },
  {
    id: "frobenius-as-double-sum",
    name: "the Frobenius inner product as a double sum",
    decls: "A: m\xD7n; B: m\xD7n",
    source: String.raw`\begin{align*}
\sum_i \sum_j A_{ij} B_{ij} &= \operatorname{tr}(A^\top B)
\end{align*}`
  },
  {
    id: "quadratic-of-ones",
    name: "the sum of every entry as a quadratic form",
    decls: "A: n\xD7n; v: ones n",
    source: String.raw`\begin{align*}
\sum_i \sum_j A_{ij} &= v^\top A v
\end{align*}`
  },
  {
    id: "logsumexp-gradient",
    name: "the gradient of the log of a sum of exponentials",
    decls: "z: n",
    source: String.raw`\begin{align*}
L &:= \log\sum_j e^{z_j} \\
\frac{\partial L}{\partial z} &= \frac{e^z}{\sum_j e^{z_j}}
\end{align*}`
  },
  {
    id: "kl-of-gaussians",
    name: "the KL of two Gaussians",
    decls: "\\mu: n; \\nu: n; \\Sigma: spd n; T: spd n",
    source: String.raw`\begin{align*}
D &:= \frac{1}{2}\left(\operatorname{tr}\left(\Sigma^{-1}\left(T + (\mu - \nu)(\mu - \nu)^\top\right)\right) - \operatorname{tr}(\Sigma^{-1}\Sigma) + \log\frac{\det\Sigma}{\det T}\right) \\
D - \frac{1}{2}(\mu - \nu)^\top \Sigma^{-1}(\mu - \nu) &= \frac{1}{2}\left(\operatorname{tr}(\Sigma^{-1}T) - \operatorname{tr}(\Sigma^{-1}\Sigma) + \log\frac{\det\Sigma}{\det T}\right)
\end{align*}`
  },
  // ---------------------------------------------------------- the Kronecker
  {
    id: "kron-mixed-product",
    name: "the mixed product of Kronecker products",
    decls: "A: m\xD7n; B: p\xD7q; C: n\xD7k; D: q\xD7l",
    source: String.raw`\begin{align*}
(A \otimes B)(C \otimes D) &= (A C) \otimes (B D)
\end{align*}`
  },
  {
    id: "kron-transpose",
    name: "the transpose of a Kronecker product",
    decls: "A: m\xD7n; B: p\xD7q",
    source: String.raw`\begin{align*}
(A \otimes B)^\top &= A^\top \otimes B^\top
\end{align*}`
  },
  {
    id: "kron-trace",
    name: "the trace of a Kronecker product",
    decls: "A: m\xD7m; B: n\xD7n",
    source: String.raw`\begin{align*}
\operatorname{tr}(A \otimes B) &= \operatorname{tr}(A) \operatorname{tr}(B)
\end{align*}`
  },
  {
    id: "kron-inverse",
    name: "the inverse of a Kronecker product",
    decls: "A: m\xD7m; B: n\xD7n",
    source: String.raw`\begin{align*}
(A \otimes B)^{-1} &= A^{-1} \otimes B^{-1}
\end{align*}`
  },
  {
    id: "kron-conjugate-inverse",
    name: "the inverse of a conjugated Kronecker product",
    decls: "A: m\xD7m",
    source: String.raw`\begin{align*}
(I \otimes A)^{-1} &= I \otimes A^{-1}
\end{align*}`
  },
  // -------------------------------------------------------- the determinant
  {
    id: "det-of-product-of-transpose",
    name: "the determinant of a Gram matrix",
    decls: "A: n\xD7n",
    source: String.raw`\begin{align*}
\det(A A^\top) &= \det(A)^2
\end{align*}`
  },
  {
    id: "det-of-householder",
    name: "the determinant of a Householder reflection",
    decls: "v: n",
    source: String.raw`\begin{align*}
P &:= I - 2 \frac{v v^\top}{v^\top v} \\
\det P &= -1
\end{align*}`
  },
  {
    id: "schur-complement-determinant",
    name: "the Schur complement determinant lemma",
    decls: "A: spd n; B: n\xD7m; C: m\xD7n; D: spd m",
    source: String.raw`\begin{align*}
M &:= \begin{bmatrix} A & B \\ C & D \end{bmatrix} \\
\det M &= \det(A) \det(D - C A^{-1} B)
\end{align*}`
  },
  {
    id: "schur-complement-determinant-of-d",
    name: "the Schur complement determinant lemma, the other way round",
    decls: "A: spd n; B: n\xD7m; C: m\xD7n; D: spd m",
    source: String.raw`\begin{align*}
M &:= \begin{bmatrix} A & B \\ C & D \end{bmatrix} \\
\det M &= \det(D) \det(A - B D^{-1} C)
\end{align*}`
  },
  {
    id: "block-triangular-determinant",
    name: "the determinant of a block triangular matrix",
    decls: "A: spd n; B: n\xD7n; D: spd n; Z: zero n",
    source: String.raw`\begin{align*}
M &:= \begin{bmatrix} A & B \\ Z & D \end{bmatrix} \\
\det M &= \det A \det D
\end{align*}`
  },
  {
    id: "logdet-of-inverse",
    name: "the log determinant of an inverse",
    decls: "\\Sigma: spd n",
    source: String.raw`\begin{align*}
\log\det \Sigma^{-1} &= -\log\det \Sigma
\end{align*}`
  },
  {
    id: "logdet-of-product",
    name: "the log determinant of a product",
    decls: "A: spd n; B: spd n",
    source: String.raw`\begin{align*}
\log\det(A B) &= \log\det A + \log\det B
\end{align*}`
  },
  // ------------------------------------------------------------ the calculus
  {
    id: "logdet-gradient",
    name: "the gradient of the log determinant",
    decls: "\\Sigma: spd n",
    source: String.raw`\begin{align*}
L &:= \log\det \Sigma \\
\frac{\partial L}{\partial \Sigma} &= \Sigma^{-1}
\end{align*}`
  },
  {
    id: "det-gradient",
    name: "the gradient of the determinant",
    decls: "\\Sigma: spd n",
    source: String.raw`\begin{align*}
M &:= \det \Sigma \\
\frac{\partial M}{\partial \Sigma} &= M \Sigma^{-1}
\end{align*}`
  },
  {
    id: "frobenius-gradient",
    name: "the gradient of the squared Frobenius norm",
    decls: "A: m\xD7n",
    source: String.raw`\begin{align*}
F &:= \|A\|_F^2 \\
\frac{\partial F}{\partial A} &= 2 A
\end{align*}`
  },
  {
    id: "quadratic-symmetric-gradient",
    name: "the gradient of a quadratic form",
    decls: "A: n\xD7n; x: n",
    source: String.raw`\begin{align*}
Q &:= x^\top A x \\
\frac{\partial Q}{\partial x} &= (A + A^\top) x
\end{align*}`
  },
  {
    id: "quadratic-norm-gradient",
    name: "the gradient of a squared norm",
    decls: "x: n",
    source: String.raw`\begin{align*}
N &:= x^\top x \\
\frac{\partial N}{\partial x} &= 2 x
\end{align*}`
  },
  {
    id: "trace-gradient",
    name: "the gradient of a trace",
    decls: "A: m\xD7n; B: n\xD7m",
    source: String.raw`\begin{align*}
T &:= \operatorname{tr}(A B) \\
\frac{\partial T}{\partial A} &= B^\top
\end{align*}`
  },
  {
    id: "trace-inverse-gradient",
    name: "the gradient of the trace of an inverse",
    decls: "A: spd n; B: spd n",
    source: String.raw`\begin{align*}
L &:= \operatorname{tr}(A^{-1} B) \\
\frac{\partial L}{\partial A} &= -A^{-1} B^\top A^{-1}
\end{align*}`
  },
  {
    id: "inverse-trace-gradient",
    name: "the gradient of the trace of an inverse, the simple one",
    decls: "A: spd n",
    source: String.raw`\begin{align*}
T &:= \operatorname{tr}(A^{-1}) \\
\frac{\partial T}{\partial A} &= -A^{-1} A^{-1}
\end{align*}`
  },
  {
    id: "bilinear-gradient",
    name: "the gradient of a bilinear form",
    decls: "A: m\xD7n; x: n; y: m",
    source: String.raw`\begin{align*}
B &:= x^\top A^\top y \\
\frac{\partial B}{\partial x} &= A^\top y
\end{align*}`
  },
  // ------------------------------------------------------------- the blocks
  {
    id: "block-trace",
    name: "the trace of a block matrix",
    decls: "A: m\xD7m; B: m\xD7n; C: n\xD7m; D: n\xD7n",
    source: String.raw`\begin{align*}
M &:= \begin{bmatrix} A & B \\ C & D \end{bmatrix} \\
\operatorname{tr} M &= \operatorname{tr} A + \operatorname{tr} D
\end{align*}`
  },
  {
    id: "block-transpose",
    name: "the transpose of a block matrix",
    decls: "A: m\xD7m; B: m\xD7n; C: n\xD7m; D: n\xD7n",
    source: String.raw`\begin{align*}
M &:= \begin{bmatrix} A & B \\ C & D \end{bmatrix} \\
M^\top &= \begin{bmatrix} A^\top & C^\top \\ B^\top & D^\top \end{bmatrix}
\end{align*}`
  },
  {
    id: "block-sum",
    name: "a block matrix is the sum of its blocks",
    decls: "A: m\xD7m; B: m\xD7n; C: n\xD7m; D: n\xD7n; U: zero m; V: zero n; X: zero n\xD7m; Y: zero m\xD7n",
    source: String.raw`\begin{align*}
M &:= \begin{bmatrix} A & B \\ C & D \end{bmatrix} \\
M &= \begin{bmatrix} A & Y \\ X & D \end{bmatrix} + \begin{bmatrix} U & B \\ C & V \end{bmatrix}
\end{align*}`
  },
  {
    id: "block-triangular-inverse",
    name: "the inverse of a block triangular matrix",
    decls: "A: spd n; B: n\xD7m; D: spd m; Z: zero m\xD7n",
    source: String.raw`\begin{align*}
M &:= \begin{bmatrix} A & B \\ Z & D \end{bmatrix} \\
M^{-1} &= \begin{bmatrix} A^{-1} & -A^{-1} B D^{-1} \\ Z & D^{-1} \end{bmatrix}
\end{align*}`
  },
  // ------------------------------------------------------------- the geometry
  {
    id: "skew-symmetric",
    name: "a difference with its transpose is skew symmetric",
    decls: "A: n\xD7n",
    source: String.raw`\begin{align*}
S &:= A - A^\top \\
S^\top &= -S
\end{align*}`
  },
  {
    id: "symmetrized-sum",
    name: "a sum with its transpose is symmetric",
    decls: "A: n\xD7n",
    source: String.raw`\begin{align*}
S &:= A + A^\top \\
S^\top &= S
\end{align*}`
  },
  {
    id: "householder-symmetric",
    name: "a Householder matrix is symmetric",
    decls: "v: n",
    source: String.raw`\begin{align*}
P &:= I - 2 \frac{v v^\top}{v^\top v} \\
P^\top &= P
\end{align*}`
  },
  {
    id: "householder-orthogonal",
    name: "a Householder matrix is orthogonal",
    decls: "v: n",
    source: String.raw`\begin{align*}
P &:= I - 2 \frac{v v^\top}{v^\top v} \\
P^\top P &= I
\end{align*}`
  },
  {
    id: "householder-annihilates-vector",
    name: "a Householder matrix flips its own vector",
    decls: "v: n",
    source: String.raw`\begin{align*}
P &:= I - 2 \frac{v v^\top}{v^\top v} \\
P v &= -v
\end{align*}`
  },
  {
    id: "projection-idempotent",
    name: "an orthogonal projection is idempotent",
    decls: "A: n\xD7p",
    source: String.raw`\begin{align*}
P &:= A (A^\top A)^{-1} A^\top \\
P^2 &= P
\end{align*}`
  },
  {
    id: "projection-symmetric",
    name: "an orthogonal projection is symmetric",
    decls: "A: n\xD7p",
    source: String.raw`\begin{align*}
P &:= A (A^\top A)^{-1} A^\top \\
P^\top &= P
\end{align*}`
  },
  {
    id: "projection-annihilates",
    name: "an orthogonal projection leaves its own range alone",
    decls: "A: n\xD7p",
    source: String.raw`\begin{align*}
P &:= A (A^\top A)^{-1} A^\top \\
P A &= A
\end{align*}`
  },
  {
    id: "residual-projection",
    name: "the residual of a projection is zero",
    decls: "A: n\xD7p",
    source: String.raw`\begin{align*}
P &:= A (A^\top A)^{-1} A^\top \\
(I - P) A &= 0
\end{align*}`
  },
  {
    id: "projection-complement",
    name: "the complement of a projection is a projection",
    decls: "A: n\xD7p",
    source: String.raw`\begin{align*}
P &:= A (A^\top A)^{-1} A^\top \\
(I - P)^2 &= I - P
\end{align*}`
  },
  {
    id: "orthogonal-transpose-inverse",
    name: "an orthogonal matrix is its transpose inverse",
    decls: "Q: orth n",
    source: String.raw`\begin{align*}
Q^\top Q &= I
\end{align*}`
  },
  {
    id: "hadamard-transpose",
    name: "the transpose of a Hadamard product",
    decls: N,
    source: String.raw`\begin{align*}
(A \odot B)^\top &= A^\top \odot B^\top
\end{align*}`
  },
  {
    id: "outer-product-square",
    name: "an outer product squared is a multiple of itself",
    decls: "v: n",
    source: String.raw`\begin{align*}
X &:= v v^\top \\
X X &= (v^\top v) X
\end{align*}`
  },
  {
    id: "outer-product-trace",
    name: "the trace of an outer product",
    decls: "v: n",
    source: String.raw`\begin{align*}
X &:= v v^\top \\
\operatorname{tr} X &= v^\top v
\end{align*}`
  },
  // ------------------------------------------------------------ the stochastics
  {
    id: "expectation-quadratic-of-normal",
    name: "the second moment of a normal vector",
    decls: "x ~ N(0, \\Sigma); \\Sigma: spd n",
    source: String.raw`\begin{align*}
\mathbb{E}[x^\top x] &= \operatorname{tr}(\Sigma)
\end{align*}`
  },
  {
    id: "expectation-of-normal-vector",
    name: "the mean of a normal vector",
    decls: "x ~ N(\\mu, \\Sigma); \\mu: n; \\Sigma: spd n",
    source: String.raw`\begin{align*}
\mathbb{E}[x] &= \mu
\end{align*}`
  }
];

// src/core/repair.ts
var CANDIDATE_LIMIT = 300;
var BUDGET_EVALS = 1200;
function repairs(ctx, lhs, rhs, defs, seed, dimVars, kind) {
  const sh = { ctx, lhs, rhs, defs, seed, dimVars, spent: { n: 0 } };
  const out = [];
  const shape = kind === "shape" ? shapeRepairs(sh) : [];
  out.push(...shape);
  if (sh.spent.n > BUDGET_EVALS) return out;
  out.push(...mutationRepairs(sh));
  if (sh.spent.n > BUDGET_EVALS) return out;
  out.push(...assumptionRepairs(sh));
  if (sh.spent.n > BUDGET_EVALS) return out;
  out.push(...residualRepairs(sh));
  const deduped = [];
  const seen = /* @__PURE__ */ new Set();
  for (const fix of out) {
    const key = `${fix.edit?.insert ?? ""}|${fix.addDecl ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(fix);
  }
  deduped.sort(
    (a, b) => priority(a) - priority(b) || // a fix of the right hand side is a fix of the derivation, so it comes
    // before a fix of the left hand side that edits the claim
    compareSide(a.side, b.side) || editSize(a) - editSize(b)
  );
  return deduped.slice(0, 3);
}
function compareSide(a, b) {
  const as = a ?? "rhs";
  const bs = b ?? "rhs";
  if (as === bs) return 0;
  return as === "rhs" ? -1 : 1;
}
function priority(fix) {
  switch (fix.kind) {
    case "mutation":
      return 0;
    case "residual":
      return 1;
    case "shape":
      return 2;
    case "assumption":
      return 3;
    default:
      return 4;
  }
}
function isProduct(node) {
  return node.k === "op" && (node.op === "mul" || node.op === "dot");
}
var MUTATIONS = [
  {
    id: "T1",
    title: "the transpose of a product keeps the order",
    apply: (node) => {
      if (node.k !== "op" || node.op !== "T") return null;
      const arg = node.args[0];
      if (!isProduct(arg)) return null;
      return { ...node, args: [{ ...arg, args: [arg.args[1], arg.args[0]] }] };
    }
  },
  {
    id: "T2",
    title: "the inverse of a product keeps the order",
    apply: (node) => {
      if (node.k !== "op" || node.op !== "inv") return null;
      const arg = node.args[0];
      if (!isProduct(arg)) return null;
      return {
        ...node,
        args: [
          {
            ...arg,
            args: [
              { k: "op", op: "inv", args: [arg.args[1]], span: arg.args[1].span },
              { k: "op", op: "inv", args: [arg.args[0]], span: arg.args[0].span }
            ]
          }
        ]
      };
    }
  },
  {
    id: "T3",
    title: "a transpose is missing",
    apply: (node) => {
      if (node.k !== "sym") return null;
      return { k: "op", op: "T", args: [node], span: node.span };
    }
  },
  {
    id: "T3r",
    title: "a transpose is not needed",
    apply: (node) => {
      if (node.k !== "op" || node.op !== "T") return null;
      return node.args[0];
    }
  },
  {
    id: "A4",
    title: "an inverse where there should be none, or the other way round",
    apply: (node) => {
      if (node.k === "op" && node.op === "inv") return node.args[0];
      if (node.k === "op" && (node.op === "mul" || node.op === "dot" || node.op === "add" || node.op === "sub")) {
        for (const arg of node.args) {
          if (arg.k === "op" && arg.op === "inv" && !isInvertedTwice(arg)) {
            return { ...node, args: node.args.map((a) => a === arg ? a.args[0] : a) };
          }
        }
      }
      return null;
    }
  },
  {
    id: "A1",
    title: "a sign is flipped",
    apply: (node) => {
      if (node.k !== "op" || node.op !== "add") return null;
      const second = node.args[1];
      if (second.k !== "op" || second.op !== "neg") return null;
      return { ...node, op: "sub", args: [node.args[0], second.args[0]] };
    }
  },
  {
    id: "A2",
    title: "a factor of two",
    apply: (node) => {
      if (!isProduct(node)) return null;
      const a = node.args[0];
      const b = node.args[1];
      if (a.k === "num" && a.value.n === 2) return { ...node, args: [a, b] };
      if (b.k === "num" && b.value.n === 2) return { ...node, args: [a, b] };
      if (a.k === "num" && a.value.n === 1) {
        return {
          ...node,
          args: [
            { k: "num", value: { n: 2, d: 1 }, span: a.span },
            b
          ]
        };
      }
      return null;
    }
  },
  {
    id: "C1",
    title: "two factors are swapped",
    apply: (node) => {
      if (!isProduct(node)) return null;
      return { ...node, args: [node.args[1], node.args[0]] };
    }
  },
  {
    id: "S1",
    title: "the inverse of a sum is split",
    apply: (node) => {
      if (node.k !== "op" || node.op !== "inv") return null;
      const arg = node.args[0];
      if (arg.k !== "op" || arg.op !== "add") return null;
      return {
        ...node,
        args: [
          {
            k: "op",
            op: "add",
            args: [
              { k: "op", op: "inv", args: [arg.args[0]], span: arg.args[0].span },
              { k: "op", op: "inv", args: [arg.args[1]], span: arg.args[1].span }
            ],
            span: arg.span
          }
        ]
      };
    }
  },
  {
    id: "N2",
    title: "the Frobenius norm uses the wrong trace",
    apply: (node) => {
      if (node.k !== "op" || node.op !== "frob") return null;
      const arg = node.args[0];
      if (arg.k !== "op" || arg.op !== "T") return null;
      return { ...node, op: "norm2", args: [arg.args[0]] };
    }
  },
  {
    id: "G1",
    title: "the gradient of a quadratic form assumes symmetry",
    apply: (node) => {
      if (!isProduct(node)) return null;
      return null;
    }
  }
];
function pretty(latex) {
  return latex.replace(/[{}]/g, "");
}
function editSize(fix) {
  if (!fix.edit) return 0;
  return fix.edit.insert.length;
}
function isInvertedTwice(node) {
  return node.args[0]?.k === "op" && node.args[0].op === "inv";
}
function walk(node, path = []) {
  const out = [{ node, path }];
  const children = node.k === "op" || node.k === "call" ? node.args : node.k === "deriv" ? [node.f, ...node.wrt] : node.k === "expect" ? node.args : node.k === "bigop" ? [node.body] : node.k === "block" ? node.rows.flat() : [];
  children.forEach((child, i2) => out.push(...walk(child, [...path, i2])));
  return out;
}
function replaceAt(node, path, replacement) {
  if (path.length === 0) return replacement;
  const [head, ...rest] = path;
  if (node.k === "op" || node.k === "call") {
    const args = node.args.slice();
    args[head] = replaceAt(args[head], rest, replacement);
    return { ...node, args };
  }
  if (node.k === "block") {
    const rows = node.rows.map((r) => r.slice());
    const flat = rows.flat();
    flat[head] = replaceAt(flat[head], rest, replacement);
    const out = [];
    let i2 = 0;
    for (const row of rows) {
      out.push(flat.slice(i2, i2 + row.length));
      i2 += row.length;
    }
    return { ...node, rows: out };
  }
  return node;
}
function mutationRepairs(sh) {
  const out = [];
  let count = 0;
  for (const side of ["rhs", "lhs"]) {
    const original = side === "rhs" ? sh.rhs : sh.lhs;
    for (const { node, path } of walk(original)) {
      if (count > CANDIDATE_LIMIT) break;
      for (const mutation of MUTATIONS) {
        if (count > CANDIDATE_LIMIT) break;
        const mutated = mutation.apply(node);
        if (!mutated) continue;
        count++;
        const candidate = replaceAt(original, path, mutated);
        if (renderNode(candidate) === renderNode(original)) continue;
        if (!holdsWith(sh, side, candidate)) continue;
        out.push({
          kind: "mutation",
          // the fix says which side it changes, the derivation comes before
          // the claim in the reading order of a person (review 3.1, item 2.4)
          // the mistake first, then the edit; the new side follows as the
          // detail, so "two factors are swapped, so change the right side
          // to" reads on, into the expression
          title: `${mutation.title}, so change the ${side === "rhs" ? "right" : "left"} side to`,
          edit: { span: original.span, insert: renderNode(candidate) },
          verified: true,
          detail: renderNode(candidate),
          side: side === "rhs" ? "rhs" : "lhs"
        });
      }
    }
  }
  return out;
}
function holdsWith(sh, side, candidate) {
  const settings = sizeSettings(sh.dimVars);
  const field = new GFpField(2147483647);
  for (const setting of settings.slice(0, 2)) {
    const rng = rngFor(sh.seed, "repair", "mutation");
    const sampler = new Sampler(field, rng);
    const env = makeEnv(field, rng);
    env.defs = sh.defs;
    env.sizes = new Map(setting);
    const values = sampleSymbols(sh.ctx, sh, setting, sampler);
    if (!values) return false;
    for (const [name, value] of values.entries()) if (value) env.values.set(name, value);
    try {
      const sides = compareSides(
        field,
        side === "lhs" ? candidate : sh.lhs,
        side === "rhs" ? candidate : sh.rhs,
        env,
        sampler
      );
      sh.spent.n++;
      if (sides.kind !== "equal") return false;
    } catch {
      return false;
    }
  }
  return true;
}
function sampleSymbols(ctx, sh, setting, sampler) {
  const values = /* @__PURE__ */ new Map();
  const names = /* @__PURE__ */ new Set();
  const collect = (node) => {
    if (node.k === "sym") names.add(node.name);
    else if (node.k === "op" || node.k === "call") node.args.forEach(collect);
    else if (node.k === "deriv") {
      collect(node.f);
      node.wrt.forEach(collect);
    } else if (node.k === "expect") node.args.forEach(collect);
    else if (node.k === "bigop") collect(node.body);
    else if (node.k === "block") node.rows.flat().forEach(collect);
  };
  collect(sh.lhs);
  collect(sh.rhs);
  for (const name of [...names]) {
    const def = sh.defs.get(name);
    if (def) collect(def);
  }
  for (const name of names) {
    if (sh.defs.has(name)) continue;
    const info = ctx.symbols.get(name);
    if (!info) continue;
    if (info.ty.t === "scalar") {
      const value = info.props.some((p) => p === "pos") ? sampler.samplePositiveScalar() : sampler.sampleScalar();
      values.set(name, { k: "s", v: value });
      continue;
    }
    if (info.ty.t !== "mat") continue;
    const r = dimSizeOf(ctx, info.ty.r, setting);
    const c = dimSizeOf(ctx, info.ty.c, setting);
    const val = sampler.sample({ name, r, c, props: info.props, variety: 0 });
    if (!val) return null;
    values.set(name, val);
  }
  return values;
}
var ASSUMPTION_TRIES = [
  { props: ["sym"], text: "symmetric" },
  { props: ["orth"], text: "orthogonal" },
  { props: ["diag"], text: "diagonal" },
  { props: ["pos"], text: "positive", scalar: true }
];
function assumptionRepairs(sh) {
  const out = [];
  const candidates = [...sh.ctx.symbols.values()].filter(
    (s) => s.props.length === 0 && s.source !== "preset" && (s.ty.t === "mat" || s.ty.t === "scalar")
  );
  for (const symbol of candidates) {
    for (const attempt of ASSUMPTION_TRIES) {
      if (!canHave(sh.ctx, symbol.name, attempt.props)) continue;
      if (holdsWithProps(sh, symbol.name, attempt.props)) {
        const decl = attempt.scalar ? `${symbol.name}: pos` : `${symbol.name}: ${attempt.props[0]} ${dimText(sh.ctx, symbol.name)}`;
        out.push({
          kind: "assumption",
          title: `holds if ${symbol.name} is ${attempt.text}`,
          addDecl: decl,
          verified: true
        });
        return out;
      }
    }
  }
  return out;
}
function canHave(ctx, name, props) {
  const info = ctx.symbols.get(name);
  if (!info) return false;
  if (props.includes("pos")) return info.ty.t === "scalar";
  if (info.ty.t !== "mat") return false;
  const r = info.ty.r;
  const c = info.ty.c;
  const square = typeof r === "number" && typeof c === "number" ? r === c : typeof r !== "number" && typeof c !== "number" && r.v === c.v;
  if (props.includes("sym") || props.includes("orth") || props.includes("rot") || props.includes("diag")) {
    return square;
  }
  return true;
}
function dimText(ctx, name) {
  const info = ctx.symbols.get(name);
  if (!info || info.ty.t !== "mat") return "";
  const r = info.ty.r;
  const c = info.ty.c;
  if (typeof r === "number") return String(r);
  if (typeof c === "number" || c.v !== r.v) {
    return `${r.v}\xD7${typeof c === "number" ? c : c.v}`;
  }
  return r.v;
}
function holdsWithProps(sh, name, props) {
  const saved = sh.ctx.symbols.get(name);
  if (!saved) return false;
  sh.ctx.symbols.set(name, { ...saved, props });
  const ok = holdsWith(sh, "rhs", sh.rhs);
  sh.ctx.symbols.set(name, saved);
  return ok;
}
function shapeRepairs(sh) {
  const out = [];
  const candidates = walk(sh.rhs);
  for (const { node, path } of candidates.slice(0, 40)) {
    if (node.k === "sym") {
      const flipped = { k: "op", op: "T", args: [node], span: node.span };
      const candidate = replaceAt(sh.rhs, path, flipped);
      if (typeChecks(sh, candidate)) {
        out.push({
          kind: "shape",
          title: `did you mean ${renderNode(flipped)}?`,
          edit: { span: sh.rhs.span, insert: renderNode(candidate) },
          verified: false
        });
        if (out.length >= 3) return out;
      }
    }
  }
  return out;
}
function typeChecks(sh, rhs) {
  const settings = sizeSettings(sh.dimVars);
  const field = new GFpField(2147483647);
  for (const setting of settings.slice(0, 1)) {
    const rng = rngFor(sh.seed, "repair", "shape");
    const sampler = new Sampler(field, rng);
    const env = makeEnv(field, rng);
    env.defs = sh.defs;
    env.sizes = new Map(setting);
    const values = sampleSymbols(sh.ctx, sh, setting, sampler);
    if (!values) continue;
    for (const [n, value] of values.entries()) if (value) env.values.set(n, value);
    try {
      evalNode(field, rhs, env);
      sh.spent.n++;
      return true;
    } catch {
      sh.spent.n++;
      return false;
    }
  }
  return false;
}
function residualRepairs(sh) {
  const out = [];
  const settings = sizeSettings(sh.dimVars);
  const field = new GFpField(2147483647);
  const samples = [];
  for (const setting of settings.slice(0, 2)) {
    const rng = rngFor(sh.seed, "repair", "residual");
    const sampler = new Sampler(field, rng);
    const env = makeEnv(field, rng);
    env.defs = sh.defs;
    env.sizes = new Map(setting);
    const values = sampleSymbols(sh.ctx, sh, setting, sampler);
    if (!values) return out;
    for (const [name, value] of values.entries()) if (value) env.values.set(name, value);
    try {
      const l = evalNode(field, sh.lhs, env);
      const r = evalNode(field, sh.rhs, env);
      sh.spent.n += 2;
      if (l.k !== "m" || r.k !== "m") return out;
      const d = l.m.d.map((x2, i2) => field.sub(x2, r.m.d[i2]));
      samples.push({ env, diff: d });
    } catch {
      return out;
    }
  }
  if (samples.length < 2) return out;
  const terms = candidateTerms(sh);
  const flat = [];
  for (const s of samples) flat.push(...s.diff);
  const usable = [];
  for (const [text, term] of terms) {
    const entries = [];
    let ok = true;
    for (const { env, diff } of samples) {
      try {
        const t = evalNode(field, term, env);
        if (t.k !== "m" || t.m.d.length !== diff.length) {
          ok = false;
          break;
        }
        entries.push(...t.m.d);
      } catch {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    usable.push({ text, node: term, entries });
  }
  for (const { text, node, entries } of usable) {
    sh.spent.n++;
    const scale = matchesScaleValues(field, entries, samples);
    if (scale === null || scale === 0) continue;
    const patched = {
      k: "op",
      op: "add",
      args: [sh.rhs, node],
      span: sh.rhs.span
    };
    if (renderNode(patched) === renderNode(sh.rhs)) continue;
    const verified = holdsWith(sh, "rhs", patched);
    out.push({
      kind: "residual",
      title: `this step is off by exactly ${scaleText(scale)} ${pretty(text)}`,
      edit: { span: sh.rhs.span, insert: `${renderNode(sh.rhs)} ${scaleText(scale)} ${text}` },
      verified,
      detail: text,
      side: "rhs"
    });
    if (out.length >= 3) return out;
  }
  if (usable.length >= 2) {
    for (let i2 = 0; i2 < usable.length && out.length < 3; i2++) {
      for (let j = i2 + 1; j < usable.length && out.length < 3; j++) {
        const coefs = solveSmall(field, usable, [i2, j], flat);
        if (coefs) pushResidualFix(sh, out, [
          { c: coefs[0], text: usable[i2].text, node: usable[i2].node },
          { c: coefs[1], text: usable[j].text, node: usable[j].node }
        ]);
      }
    }
  }
  if (usable.length <= 48) {
    for (let i2 = 0; i2 < usable.length && out.length < 3; i2++) {
      for (let j = i2 + 1; j < usable.length && out.length < 3; j++) {
        for (let k = j + 1; k < usable.length && out.length < 3; k++) {
          const coefs = solveSmall(field, usable, [i2, j, k], flat);
          if (coefs) pushResidualFix(sh, out, [
            { c: coefs[0], text: usable[i2].text, node: usable[i2].node },
            { c: coefs[1], text: usable[j].text, node: usable[j].node },
            { c: coefs[2], text: usable[k].text, node: usable[k].node }
          ]);
        }
      }
    }
  }
  return out;
}
var SMALL_NICE_SCALES = [-2, -1, -0.5, 0.5, 1, 2];
function coefText(c) {
  const mag = Math.abs(c);
  const sign2 = c >= 0 ? "+" : "-";
  const coeff = mag === 1 ? "" : mag === 0.5 ? "\\frac{1}{2}" : `${mag}`;
  return `${sign2}${coeff ? ` ${coeff}` : ""}`;
}
function smallNum(c) {
  if (Math.abs(c) === 0.5) return { k: "num", value: { n: 1, d: 2 }, span: { from: 0, to: 0 } };
  return { k: "num", value: { n: Math.abs(c), d: 1 }, span: { from: 0, to: 0 } };
}
function patchWith(sh, terms) {
  let acc = sh.rhs;
  for (const { c, node } of terms) {
    const mag = Math.abs(c);
    const scaled = mag === 1 ? node : { k: "op", op: "mul", args: [smallNum(c), node], span: node.span };
    acc = {
      k: "op",
      op: c >= 0 ? "add" : "sub",
      args: [acc, scaled],
      span: sh.rhs.span
    };
  }
  return acc;
}
function pushResidualFix(sh, out, terms) {
  const text = terms.map(({ c, text: t }) => `${coefText(c)} ${pretty(t)}`).join(" ");
  const patched = patchWith(sh, terms);
  if (renderNode(patched) === renderNode(sh.rhs)) return;
  const insert = `${renderNode(sh.rhs)} ${text}`;
  const verified = holdsWith(sh, "rhs", patched);
  out.push({
    kind: "residual",
    title: `this step is off by exactly ${text}`,
    edit: { span: sh.rhs.span, insert },
    verified,
    detail: terms.map(({ text: t }) => t).join(" + "),
    side: "rhs"
  });
}
function equationSubsets(n, k) {
  const out = [];
  if (k === 2) {
    for (let i2 = 0; i2 < n; i2++) for (let j = i2 + 1; j < n; j++) out.push([i2, j]);
    return out;
  }
  for (let i2 = 0; i2 < n; i2++)
    for (let j = i2 + 1; j < n; j++)
      for (let k2 = j + 1; k2 < n; k2++) out.push([i2, j, k2]);
  return out;
}
function solveSmall(field, terms, idxs, flat) {
  const k = idxs.length;
  const nEq = Math.min(8, flat.length);
  for (const subset of equationSubsets(nEq, k)) {
    let x2;
    try {
      const A = mat(k, k, (r, c) => terms[idxs[c]].entries[subset[r]]);
      const b = mat(k, 1, (r) => flat[subset[r]]);
      x2 = matSolve(field, A, b);
    } catch {
      continue;
    }
    const accepted = idxs.map(
      (_, c) => SMALL_NICE_SCALES.find((s) => field.fromRational(s * 2, 2) === x2.d[c]) ?? null
    );
    if (accepted.some((c) => c === null)) return null;
    for (let e = 0; e < flat.length; e++) {
      let acc = 0;
      for (let c = 0; c < k; c++) acc = field.add(acc, field.mul(x2.d[c], terms[idxs[c]].entries[e]));
      if (acc !== flat[e]) return null;
    }
    return accepted;
  }
  return null;
}
function candidateTerms(sh) {
  const terms = /* @__PURE__ */ new Map();
  const symbols = [];
  const seen = /* @__PURE__ */ new Set();
  const collect = (node) => {
    if (node.k !== "sym") return;
    if (seen.has(node.name)) return;
    seen.add(node.name);
    symbols.push(node);
  };
  for (const { node } of walk(sh.lhs).concat(walk(sh.rhs))) collect(node);
  for (const name of [...seen]) {
    const def = sh.defs.get(name);
    if (!def) continue;
    for (const { node } of walk(def)) collect(node);
  }
  const add2 = (node) => {
    const text = renderNode(node);
    if (!terms.has(text)) terms.set(text, node);
  };
  for (const x2 of symbols) {
    const xt = { k: "op", op: "T", args: [x2], span: x2.span };
    add2({
      k: "op",
      op: "mul",
      args: [x2, xt],
      span: x2.span
    });
  }
  for (const x2 of symbols) {
    for (const y of symbols) {
      if (x2 === y) continue;
      const xt = { k: "op", op: "T", args: [x2], span: x2.span };
      add2({
        k: "op",
        op: "mul",
        args: [
          { k: "op", op: "mul", args: [x2, y], span: x2.span },
          xt
        ],
        span: x2.span
      });
    }
  }
  return terms;
}
function matchesScaleValues(field, termValues, samples) {
  const termValuesPerSample = [];
  let at = 0;
  for (const { diff } of samples) {
    termValuesPerSample.push(termValues.slice(at, at + diff.length));
    at += diff.length;
  }
  let scale = null;
  for (let s = 0; s < termValuesPerSample.length && scale === null; s++) {
    for (let i2 = 0; i2 < termValuesPerSample[s].length; i2++) {
      if (termValuesPerSample[s][i2] === 0) continue;
      scale = niceScale(field, field.div(samples[s].diff[i2], termValuesPerSample[s][i2]));
      if (scale) break;
    }
  }
  if (scale === null) return null;
  for (let s = 0; s < samples.length; s++) {
    for (let i2 = 0; i2 < samples[s].diff.length; i2++) {
      if (field.mul(field.fromRational(scale.n, scale.d), termValuesPerSample[s][i2]) !== samples[s].diff[i2]) {
        return null;
      }
    }
  }
  return scale.n / scale.d;
}
function niceScale(field, value) {
  for (let a = -12; a <= 12; a++) {
    for (let b = 1; b <= 12; b++) {
      if (field.mul(value, field.fromRational(b, 1)) === field.fromRational(a, 1)) return { n: a, d: b };
    }
  }
  return null;
}
function scaleText(scale) {
  if (scale === 1) return "+";
  if (scale === -1) return "-";
  if (Number.isInteger(scale)) return scale > 0 ? `+ ${scale}` : `- ${-scale}`;
  return scale > 0 ? `+ ${scale}` : `- ${-scale}`;
}

// src/core/name-rule.ts
var PATTERNS = null;
function hasDeriv(node) {
  return walk(node).some(({ node: n }) => n.k === "deriv");
}
function fakeStep(id, lhs, rhs) {
  return {
    id,
    row: 0,
    span: { from: 0, to: 0 },
    text: "",
    relation: "=",
    isDefinition: false,
    lhs,
    rhs,
    symbols: /* @__PURE__ */ new Set()
  };
}
function patterns() {
  if (PATTERNS) return PATTERNS;
  const out = [];
  for (const identity2 of IDENTITIES) {
    let parsed;
    try {
      parsed = analyzeSource(identity2.source, { decls: identity2.decls });
    } catch {
      continue;
    }
    const claims = parsed.steps.filter(
      (s) => s.relation === "=" && s.lhs && s.rhs && s.lhs.k !== "raw" && s.rhs.k !== "raw"
    );
    if (claims.length !== 1) continue;
    const claim = claims[0];
    if (hasDeriv(claim.lhs) || hasDeriv(claim.rhs)) continue;
    if (!isRational(claim.lhs, parsed.ctx, parsed.defs, /* @__PURE__ */ new Set())) continue;
    if (!isRational(claim.rhs, parsed.ctx, parsed.defs, /* @__PURE__ */ new Set())) continue;
    inferType(parsed.ctx, claim.lhs);
    inferType(parsed.ctx, claim.rhs);
    const symbols = sampledNames(fakeStep(identity2.id, claim.lhs, claim.rhs), parsed.defs).filter(
      (name) => parsed.ctx.symbols.has(name)
    );
    if (symbols.length === 0 || symbols.length > 6) continue;
    if ([...parsed.ctx.decls.values()].some((d) => d.kind === "random")) continue;
    const dimVars = collectDimVarsFor(parsed.ctx, claim.lhs, claim.rhs, parsed.defs);
    out.push({
      id: identity2.id,
      name: identity2.name,
      lhs: claim.lhs,
      rhs: claim.rhs,
      symbols,
      decls: [...parsed.ctx.decls.values()],
      defs: parsed.defs,
      ctx: parsed.ctx,
      dimVars,
      span: claim.span
    });
  }
  PATTERNS = out;
  return out;
}
function symbolClass(ty, ctx) {
  if (ty.t !== "mat") return "scalar";
  const r = ty.r;
  const c = ty.c;
  const key = (d) => typeof d === "number" ? `#${d}` : ctx.dims.find(d.v);
  if (key(r) === key(c)) return "square";
  if (typeof c === "number" && c === 1) return "vec";
  if (typeof r === "number" && r === 1) return "row";
  return "mat";
}
function renamings(pattern, stepSymbols, stepCtx) {
  const out = [];
  const idSymbols = pattern.symbols;
  if (idSymbols.length !== stepSymbols.length) return out;
  const idClasses = idSymbols.map((name) => symbolClass(pattern.ctx.symbols.get(name).ty, pattern.ctx));
  const stepClasses = stepSymbols.map((name) => symbolClass(stepCtx.symbols.get(name).ty, stepCtx));
  const buckets = /* @__PURE__ */ new Map();
  for (let i2 = 0; i2 < stepSymbols.length; i2++) {
    const list = buckets.get(stepClasses[i2]) ?? [];
    list.push(stepSymbols[i2]);
    buckets.set(stepClasses[i2], list);
  }
  if (idSymbols.some((_, i2) => !buckets.get(idClasses[i2])?.length)) return out;
  const order = idSymbols.map((_, i2) => i2).sort((a, b) => idClasses[a].localeCompare(idClasses[b]) || a - b);
  const used = /* @__PURE__ */ new Set();
  const assignment = /* @__PURE__ */ new Map();
  const assign = (k) => {
    if (out.length >= 64) return;
    if (k === order.length) {
      out.push(new Map(assignment));
      return;
    }
    const i2 = order[k];
    for (const candidate of buckets.get(idClasses[i2]) ?? []) {
      if (used.has(candidate)) continue;
      used.add(candidate);
      assignment.set(idSymbols[i2], candidate);
      assign(k + 1);
      assignment.delete(idSymbols[i2]);
      used.delete(candidate);
    }
  };
  assign(0);
  return out;
}
function dimSubstitution(pattern, assignment, stepCtx) {
  const sub2 = /* @__PURE__ */ new Map();
  const put = (idDim, stepDim) => {
    const from = typeof idDim === "number" ? `#${idDim}` : idDim.v;
    if (typeof idDim === "number") {
      if (typeof stepDim !== "number") return false;
      return idDim === stepDim;
    }
    const root = typeof stepDim === "number" ? `#${stepDim}` : stepCtx.dims.find(stepDim.v);
    if (sub2.get(from) === void 0) sub2.set(from, root);
    return sub2.get(from) === root;
  };
  for (const [idName, stepName] of assignment) {
    const idInfo = pattern.ctx.symbols.get(idName);
    const stepInfo = stepCtx.symbols.get(stepName);
    if (!idInfo || !stepInfo) return null;
    if (idInfo.ty.t !== stepInfo.ty.t) return null;
    if (idInfo.ty.t === "mat" && stepInfo.ty.t === "mat") {
      if (!put(idInfo.ty.r, stepInfo.ty.r)) return null;
      if (!put(idInfo.ty.c, stepInfo.ty.c)) return null;
    }
  }
  return sub2;
}
function rename(node, names) {
  const map = (n) => {
    if (n.k === "sym") {
      const next = names.get(n.name);
      if (!next) return n;
      return { ...n, name: next, display: next };
    }
    if ("args" in n && Array.isArray(n.args)) {
      return { ...n, args: n.args.map(map) };
    }
    if (n.k === "bigop") return { ...n, lo: n.lo ? map(n.lo) : null, hi: n.hi ? map(n.hi) : null, body: map(n.body) };
    if (n.k === "deriv") return { ...n, f: map(n.f), wrt: n.wrt.map(map) };
    if (n.k === "expect") return { ...n, args: n.args.map(map) };
    if (n.k === "block") return { ...n, rows: n.rows.map((row) => row.map(map)) };
    return n;
  };
  return map(node);
}
function sampledFor(step, defs, ctx) {
  return sampledNames(step, defs).filter((name) => ctx.symbols.has(name));
}
function swapAll(text, assignment) {
  let out = text;
  for (const [id, step] of assignment) out = out.split(id).join(step);
  return out;
}
function renamedDeclarations(pattern, assignment) {
  return pattern.decls.map((decl) => {
    const next = assignment.get(decl.name);
    if (!next) return decl;
    const renamed = { ...decl, name: next, display: next };
    if (renamed.kind === "random" && renamed.dist) {
      if (renamed.dist.kind === "normal") {
        renamed.dist = {
          ...renamed.dist,
          mu: swapAll(renamed.dist.mu, assignment),
          sigma: swapAll(renamed.dist.sigma, assignment)
        };
      }
    }
    return renamed;
  });
}
function renamedDefs(pattern, assignment) {
  const defs = /* @__PURE__ */ new Map();
  for (const [name, body] of pattern.defs) {
    const renamedName = assignment.get(name) ?? name;
    defs.set(renamedName, rename(body, assignment));
  }
  return defs;
}
function identifyRule(parsed, step, spent) {
  if (step.relation !== "=" || !step.lhs || !step.rhs) return null;
  if (hasDeriv(step.lhs) || hasDeriv(step.rhs)) return null;
  inferType(parsed.ctx, step.lhs);
  inferType(parsed.ctx, step.rhs);
  for (const def of parsed.defs.values()) inferType(parsed.ctx, def);
  const names = sampledFor(step, parsed.defs, parsed.ctx);
  if (names.length === 0 || names.length > 6) return null;
  for (const pattern of patterns()) {
    if (pattern.symbols.length !== names.length) continue;
    for (const assignment of renamings(pattern, names, parsed.ctx)) {
      if (dimSubstitution(pattern, assignment, parsed.ctx) === null) continue;
      const renamedDecls = renamedDeclarations(pattern, assignment);
      const ctx2 = createContext(renamedDecls, "denominator", {});
      const lhs = rename(pattern.lhs, assignment);
      const rhs = rename(pattern.rhs, assignment);
      inferType(ctx2, lhs);
      inferType(ctx2, rhs);
      const defs2 = renamedDefs(pattern, assignment);
      const dimVars = collectDimVarsFor(ctx2, lhs, rhs, defs2);
      const settings = sizeSettings(dimVars).slice(0, 2);
      const field = new GFpField(2147483647);
      let matched = true;
      for (const setting of settings) {
        if (!matched) break;
        for (let trial = 0; trial < 4; trial++) {
          spent.n += 8;
          if (spent.n > 900) return null;
          try {
            const rng = rngFor(1, "name-rule", pattern.id, [...setting.entries()].flat().join("."), trial);
            const sampler = new Sampler(field, rng);
            const env = makeEnv(field, rng);
            env.defs = new Map([...parsed.defs, ...defs2]);
            env.sizes = new Map(setting);
            const sample = sampleFor(ctx2, fakeStep(pattern.id, lhs, rhs), defs2, setting, sampler, /* @__PURE__ */ new Set(), trial);
            if (sample === "unknown") {
              matched = false;
              break;
            }
            bindSample(env, sample);
            const s = evaluateSides(field, step.lhs, lhs, env, sampler);
            const t = evaluateSides(field, step.rhs, rhs, env, sampler);
            if (s.kind !== "equal" || t.kind !== "equal") {
              matched = false;
              break;
            }
          } catch {
            matched = false;
            break;
          }
        }
      }
      if (matched) return pattern.name;
    }
  }
  return null;
}

// src/core/index.ts
function checkStep2(lhs, rhs, opts = {}) {
  const src = `${lhs} = ${rhs}`;
  const report = check(src, { ...opts, trials: opts.trials ?? 3 });
  const step = report.steps[0];
  if (!step) {
    return {
      id: "s0",
      row: 1,
      span: { from: 0, to: src.length },
      relation: "=",
      verdict: "unchecked",
      card: { trialsPerSize: 0, sizes: [], assumptions: [], seed: opts.seed ?? 0 },
      message: "SAMOSA could not read that step",
      reason: "SAMOSA could not read that step"
    };
  }
  return step;
}
function explain(src, stepId, opts = {}, report) {
  const parsed = analyzeSource(src, opts);
  const step = parsed.steps.find((s) => s.id === stepId);
  if (!step || !step.lhs || !step.rhs) return { fixes: [] };
  const verdict = report?.steps.find((s) => s.id === stepId)?.verdict;
  if (verdict && verdict !== "wrong" && verdict !== "shape") {
    const ruleName = identifyRule(parsed, step, { n: 0 }) ?? void 0;
    return { fixes: [], ruleName };
  }
  return explainStep(parsed, step, opts);
}
function explainAll(src, opts = {}, limit = 8, report) {
  const out = /* @__PURE__ */ new Map();
  const parsed = analyzeSource(src, opts);
  const spent = { n: 0 };
  let count = 0;
  for (const step of parsed.steps) {
    if (count >= limit) break;
    if (spent.n >= EXPLAIN_ATTEMPTS) break;
    if (!step.lhs || !step.rhs) continue;
    if (step.relation !== "=") continue;
    const verdict = report?.steps.find((s) => s.id === step.id)?.verdict;
    if (verdict && verdict !== "wrong" && verdict !== "shape") continue;
    out.set(step.id, explainStep(parsed, step, opts, spent));
    count++;
  }
  return out;
}
var CEX_ATTEMPTS = 480;
var EXPLAIN_ATTEMPTS = 2e3;
function explainStep(source, step, opts, spent = { n: 0 }) {
  const { ctx, defs } = source;
  if (!step.lhs || !step.rhs) return { fixes: [] };
  inferType(ctx, step.lhs);
  inferType(ctx, step.rhs);
  const dimVars = collectDimVarsFor(ctx, step.lhs, step.rhs, defs);
  const kind = step.relation === "=" ? "wrong" : "shape";
  const fixes = repairs(ctx, step.lhs, step.rhs, defs, opts.seed ?? 5910618, dimVars, kind);
  let counterexample;
  for (const size of [1, 2, 3]) {
    const sizes = /* @__PURE__ */ new Map();
    for (const v of dimVars) sizes.set(ctx.dims.find(v), size);
    try {
      counterexample = shrinkCounterexample(
        ctx,
        step.lhs,
        step.rhs,
        defs,
        sizes,
        opts.seed ?? 5910618,
        Math.max(40, CEX_ATTEMPTS - spent.n),
        spent
      ) ?? void 0;
    } catch {
      counterexample = void 0;
    }
    if (counterexample) break;
    if (spent.n >= CEX_ATTEMPTS) break;
  }
  const ruleName = identifyRule(source, step, spent) ?? void 0;
  return { fixes, counterexample, ruleName };
}

// node_modules/.pnpm/fflate@0.8.3/node_modules/fflate/esm/index.mjs
import { createRequire } from "module";
var require2 = createRequire("/");
var _a;
var Worker;
var isMarkedAsUntransferable;
try {
  _a = require2("worker_threads"), Worker = _a.Worker, isMarkedAsUntransferable = _a.isMarkedAsUntransferable;
} catch (e) {
}
var u8 = Uint8Array;
var u16 = Uint16Array;
var i32 = Int32Array;
var fleb = new u8([
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  2,
  2,
  2,
  2,
  3,
  3,
  3,
  3,
  4,
  4,
  4,
  4,
  5,
  5,
  5,
  5,
  0,
  /* unused */
  0,
  0,
  /* impossible */
  0
]);
var fdeb = new u8([
  0,
  0,
  0,
  0,
  1,
  1,
  2,
  2,
  3,
  3,
  4,
  4,
  5,
  5,
  6,
  6,
  7,
  7,
  8,
  8,
  9,
  9,
  10,
  10,
  11,
  11,
  12,
  12,
  13,
  13,
  /* unused */
  0,
  0
]);
var clim = new u8([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
var freb = function(eb, start) {
  var b = new u16(31);
  for (var i2 = 0; i2 < 31; ++i2) {
    b[i2] = start += 1 << eb[i2 - 1];
  }
  var r = new i32(b[30]);
  for (var i2 = 1; i2 < 30; ++i2) {
    for (var j = b[i2]; j < b[i2 + 1]; ++j) {
      r[j] = j - b[i2] << 5 | i2;
    }
  }
  return { b, r };
};
var _a = freb(fleb, 2);
var fl = _a.b;
var revfl = _a.r;
fl[28] = 258, revfl[258] = 28;
var _b = freb(fdeb, 0);
var fd = _b.b;
var revfd = _b.r;
var rev = new u16(32768);
for (i = 0; i < 32768; ++i) {
  x = (i & 43690) >> 1 | (i & 21845) << 1;
  x = (x & 52428) >> 2 | (x & 13107) << 2;
  x = (x & 61680) >> 4 | (x & 3855) << 4;
  rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
}
var x;
var i;
var hMap = (function(cd, mb, r) {
  var s = cd.length;
  var i2 = 0;
  var l = new u16(mb);
  for (; i2 < s; ++i2) {
    if (cd[i2])
      ++l[cd[i2] - 1];
  }
  var le = new u16(mb);
  for (i2 = 1; i2 < mb; ++i2) {
    le[i2] = le[i2 - 1] + l[i2 - 1] << 1;
  }
  var co;
  if (r) {
    co = new u16(1 << mb);
    var rvb = 15 - mb;
    for (i2 = 0; i2 < s; ++i2) {
      if (cd[i2]) {
        var sv = i2 << 4 | cd[i2];
        var r_1 = mb - cd[i2];
        var v = le[cd[i2] - 1]++ << r_1;
        for (var m = v | (1 << r_1) - 1; v <= m; ++v) {
          co[rev[v] >> rvb] = sv;
        }
      }
    }
  } else {
    co = new u16(s);
    for (i2 = 0; i2 < s; ++i2) {
      if (cd[i2]) {
        co[i2] = rev[le[cd[i2] - 1]++] >> 15 - cd[i2];
      }
    }
  }
  return co;
});
var flt = new u8(288);
for (i = 0; i < 144; ++i)
  flt[i] = 8;
var i;
for (i = 144; i < 256; ++i)
  flt[i] = 9;
var i;
for (i = 256; i < 280; ++i)
  flt[i] = 7;
var i;
for (i = 280; i < 288; ++i)
  flt[i] = 8;
var i;
var fdt = new u8(32);
for (i = 0; i < 32; ++i)
  fdt[i] = 5;
var i;
var flm = /* @__PURE__ */ hMap(flt, 9, 0);
var fdm = /* @__PURE__ */ hMap(fdt, 5, 0);
var shft = function(p) {
  return (p + 7) / 8 | 0;
};
var slc = function(v, s, e) {
  if (s == null || s < 0)
    s = 0;
  if (e == null || e > v.length)
    e = v.length;
  return new u8(v.subarray(s, e));
};
var wbits = function(d, p, v) {
  v <<= p & 7;
  var o = p / 8 | 0;
  d[o] |= v;
  d[o + 1] |= v >> 8;
};
var wbits16 = function(d, p, v) {
  v <<= p & 7;
  var o = p / 8 | 0;
  d[o] |= v;
  d[o + 1] |= v >> 8;
  d[o + 2] |= v >> 16;
};
var hTree = function(d, mb) {
  var t = [];
  for (var i2 = 0; i2 < d.length; ++i2) {
    if (d[i2])
      t.push({ s: i2, f: d[i2] });
  }
  var s = t.length;
  var t2 = t.slice();
  if (!s)
    return { t: et, l: 0 };
  if (s == 1) {
    var v = new u8(t[0].s + 1);
    v[t[0].s] = 1;
    return { t: v, l: 1 };
  }
  t.sort(function(a, b) {
    return a.f - b.f;
  });
  t.push({ s: -1, f: 25001 });
  var l = t[0], r = t[1], i0 = 0, i1 = 1, i22 = 2;
  t[0] = { s: -1, f: l.f + r.f, l, r };
  while (i1 != s - 1) {
    l = t[t[i0].f < t[i22].f ? i0++ : i22++];
    r = t[i0 != i1 && t[i0].f < t[i22].f ? i0++ : i22++];
    t[i1++] = { s: -1, f: l.f + r.f, l, r };
  }
  var maxSym = t2[0].s;
  for (var i2 = 1; i2 < s; ++i2) {
    if (t2[i2].s > maxSym)
      maxSym = t2[i2].s;
  }
  var tr = new u16(maxSym + 1);
  var mbt = ln2(t[i1 - 1], tr, 0);
  if (mbt > mb) {
    var i2 = 0, dt = 0;
    var lft = mbt - mb, cst = 1 << lft;
    t2.sort(function(a, b) {
      return tr[b.s] - tr[a.s] || a.f - b.f;
    });
    for (; i2 < s; ++i2) {
      var i2_1 = t2[i2].s;
      if (tr[i2_1] > mb) {
        dt += cst - (1 << mbt - tr[i2_1]);
        tr[i2_1] = mb;
      } else
        break;
    }
    dt >>= lft;
    while (dt > 0) {
      var i2_2 = t2[i2].s;
      if (tr[i2_2] < mb)
        dt -= 1 << mb - tr[i2_2]++ - 1;
      else
        ++i2;
    }
    for (; i2 >= 0 && dt; --i2) {
      var i2_3 = t2[i2].s;
      if (tr[i2_3] == mb) {
        --tr[i2_3];
        ++dt;
      }
    }
    mbt = mb;
  }
  return { t: new u8(tr), l: mbt };
};
var ln2 = function(n, l, d) {
  return n.s == -1 ? Math.max(ln2(n.l, l, d + 1), ln2(n.r, l, d + 1)) : l[n.s] = d;
};
var lc = function(c) {
  var s = c.length;
  while (s && !c[--s])
    ;
  var cl = new u16(++s);
  var cli = 0, cln = c[0], cls = 1;
  var w = function(v) {
    cl[cli++] = v;
  };
  for (var i2 = 1; i2 <= s; ++i2) {
    if (c[i2] == cln && i2 != s)
      ++cls;
    else {
      if (!cln && cls > 2) {
        for (; cls > 138; cls -= 138)
          w(32754);
        if (cls > 2) {
          w(cls > 10 ? cls - 11 << 5 | 28690 : cls - 3 << 5 | 12305);
          cls = 0;
        }
      } else if (cls > 3) {
        w(cln), --cls;
        for (; cls > 6; cls -= 6)
          w(8304);
        if (cls > 2)
          w(cls - 3 << 5 | 8208), cls = 0;
      }
      while (cls--)
        w(cln);
      cls = 1;
      cln = c[i2];
    }
  }
  return { c: cl.subarray(0, cli), n: s };
};
var clen = function(cf, cl) {
  var l = 0;
  for (var i2 = 0; i2 < cl.length; ++i2)
    l += cf[i2] * cl[i2];
  return l;
};
var wfblk = function(out, pos, dat) {
  var s = dat.length;
  var o = shft(pos + 2);
  out[o] = s & 255;
  out[o + 1] = s >> 8;
  out[o + 2] = out[o] ^ 255;
  out[o + 3] = out[o + 1] ^ 255;
  for (var i2 = 0; i2 < s; ++i2)
    out[o + i2 + 4] = dat[i2];
  return (o + 4 + s) * 8;
};
var wblk = function(dat, out, final, syms, lf, df, eb, li, bs, bl, p) {
  wbits(out, p++, final);
  ++lf[256];
  var _a2 = hTree(lf, 15), dlt = _a2.t, mlb = _a2.l;
  var _b2 = hTree(df, 15), ddt = _b2.t, mdb = _b2.l;
  var _c = lc(dlt), lclt = _c.c, nlc = _c.n;
  var _d = lc(ddt), lcdt = _d.c, ndc = _d.n;
  var lcfreq = new u16(19);
  for (var i2 = 0; i2 < lclt.length; ++i2)
    ++lcfreq[lclt[i2] & 31];
  for (var i2 = 0; i2 < lcdt.length; ++i2)
    ++lcfreq[lcdt[i2] & 31];
  var _e = hTree(lcfreq, 7), lct = _e.t, mlcb = _e.l;
  var nlcc = 19;
  for (; nlcc > 4 && !lct[clim[nlcc - 1]]; --nlcc)
    ;
  var flen = bl + 5 << 3;
  var ftlen = clen(lf, flt) + clen(df, fdt) + eb;
  var dtlen = clen(lf, dlt) + clen(df, ddt) + eb + 14 + 3 * nlcc + clen(lcfreq, lct) + 2 * lcfreq[16] + 3 * lcfreq[17] + 7 * lcfreq[18];
  if (bs >= 0 && flen <= ftlen && flen <= dtlen)
    return wfblk(out, p, dat.subarray(bs, bs + bl));
  var lm, ll, dm, dl;
  wbits(out, p, 1 + (dtlen < ftlen)), p += 2;
  if (dtlen < ftlen) {
    lm = hMap(dlt, mlb, 0), ll = dlt, dm = hMap(ddt, mdb, 0), dl = ddt;
    var llm = hMap(lct, mlcb, 0);
    wbits(out, p, nlc - 257);
    wbits(out, p + 5, ndc - 1);
    wbits(out, p + 10, nlcc - 4);
    p += 14;
    for (var i2 = 0; i2 < nlcc; ++i2)
      wbits(out, p + 3 * i2, lct[clim[i2]]);
    p += 3 * nlcc;
    var lcts = [lclt, lcdt];
    for (var it = 0; it < 2; ++it) {
      var clct = lcts[it];
      for (var i2 = 0; i2 < clct.length; ++i2) {
        var len = clct[i2] & 31;
        wbits(out, p, llm[len]), p += lct[len];
        if (len > 15)
          wbits(out, p, clct[i2] >> 5 & 127), p += clct[i2] >> 12;
      }
    }
  } else {
    lm = flm, ll = flt, dm = fdm, dl = fdt;
  }
  for (var i2 = 0; i2 < li; ++i2) {
    var sym = syms[i2];
    if (sym > 255) {
      var len = sym >> 18 & 31;
      wbits16(out, p, lm[len + 257]), p += ll[len + 257];
      if (len > 7)
        wbits(out, p, sym >> 23 & 31), p += fleb[len];
      var dst = sym & 31;
      wbits16(out, p, dm[dst]), p += dl[dst];
      if (dst > 3)
        wbits16(out, p, sym >> 5 & 8191), p += fdeb[dst];
    } else {
      wbits16(out, p, lm[sym]), p += ll[sym];
    }
  }
  wbits16(out, p, lm[256]);
  return p + ll[256];
};
var deo = /* @__PURE__ */ new i32([65540, 131080, 131088, 131104, 262176, 1048704, 1048832, 2114560, 2117632]);
var et = /* @__PURE__ */ new u8(0);
var dflt = function(dat, lvl, plvl, pre, post, st) {
  var s = st.z || dat.length;
  var o = new u8(pre + s + 5 * (1 + Math.ceil(s / 7e3)) + post);
  var w = o.subarray(pre, o.length - post);
  var lst = st.l;
  var pos = (st.r || 0) & 7;
  if (lvl) {
    if (pos)
      w[0] = st.r >> 3;
    var opt = deo[lvl - 1];
    var n = opt >> 13, c = opt & 8191;
    var msk_1 = (1 << plvl) - 1;
    var prev = st.p || new u16(32768), head = st.h || new u16(msk_1 + 1);
    var bs1_1 = Math.ceil(plvl / 3), bs2_1 = 2 * bs1_1;
    var hsh = function(i3) {
      return (dat[i3] ^ dat[i3 + 1] << bs1_1 ^ dat[i3 + 2] << bs2_1) & msk_1;
    };
    var syms = new i32(25e3);
    var lf = new u16(288), df = new u16(32);
    var lc_1 = 0, eb = 0, i2 = st.i || 0, li = 0, wi = st.w || 0, bs = 0;
    for (; i2 + 2 < s; ++i2) {
      var hv = hsh(i2);
      var imod = i2 & 32767, pimod = head[hv];
      prev[imod] = pimod;
      head[hv] = imod;
      if (wi <= i2) {
        var rem = s - i2;
        if ((lc_1 > 7e3 || li > 24576) && (rem > 423 || !lst)) {
          pos = wblk(dat, w, 0, syms, lf, df, eb, li, bs, i2 - bs, pos);
          li = lc_1 = eb = 0, bs = i2;
          for (var j = 0; j < 286; ++j)
            lf[j] = 0;
          for (var j = 0; j < 30; ++j)
            df[j] = 0;
        }
        var l = 2, d = 0, ch_1 = c, dif = imod - pimod & 32767;
        if (rem > 2 && hv == hsh(i2 - dif)) {
          var maxn = Math.min(n, rem) - 1;
          var maxd = Math.min(32767, i2);
          var ml = Math.min(258, rem);
          while (dif <= maxd && --ch_1 && imod != pimod) {
            if (dat[i2 + l] == dat[i2 + l - dif]) {
              var nl = 0;
              for (; nl < ml && dat[i2 + nl] == dat[i2 + nl - dif]; ++nl)
                ;
              if (nl > l) {
                l = nl, d = dif;
                if (nl > maxn)
                  break;
                var mmd = Math.min(dif, nl - 2);
                var md = 0;
                for (var j = 0; j < mmd; ++j) {
                  var ti = i2 - dif + j & 32767;
                  var pti = prev[ti];
                  var cd = ti - pti & 32767;
                  if (cd > md)
                    md = cd, pimod = ti;
                }
              }
            }
            imod = pimod, pimod = prev[imod];
            dif += imod - pimod & 32767;
          }
        }
        if (d) {
          syms[li++] = 268435456 | revfl[l] << 18 | revfd[d];
          var lin = revfl[l] & 31, din = revfd[d] & 31;
          eb += fleb[lin] + fdeb[din];
          ++lf[257 + lin];
          ++df[din];
          wi = i2 + l;
          ++lc_1;
        } else {
          syms[li++] = dat[i2];
          ++lf[dat[i2]];
        }
      }
    }
    for (i2 = Math.max(i2, wi); i2 < s; ++i2) {
      syms[li++] = dat[i2];
      ++lf[dat[i2]];
    }
    pos = wblk(dat, w, lst, syms, lf, df, eb, li, bs, i2 - bs, pos);
    if (!lst) {
      st.r = pos & 7 | w[pos / 8 | 0] << 3;
      pos -= 7;
      st.h = head, st.p = prev, st.i = i2, st.w = wi;
    }
  } else {
    for (var i2 = st.w || 0; i2 < s + lst; i2 += 65535) {
      var e = i2 + 65535;
      if (e >= s) {
        w[pos / 8 | 0] = lst;
        e = s;
      }
      pos = wfblk(w, pos + 1, dat.subarray(i2, e));
    }
    st.i = s;
  }
  return slc(o, 0, pre + shft(pos) + post);
};
var dopt = function(dat, opt, pre, post, st) {
  if (!st) {
    st = { l: 1 };
    if (opt.dictionary) {
      var dict = opt.dictionary.subarray(-32768);
      var newDat = new u8(dict.length + dat.length);
      newDat.set(dict);
      newDat.set(dat, dict.length);
      dat = newDat;
      st.w = dict.length;
    }
  }
  return dflt(dat, opt.level == null ? 6 : opt.level, opt.mem == null ? st.l ? Math.ceil(Math.max(8, Math.min(13, Math.log(dat.length))) * 1.5) : 20 : 12 + opt.mem, pre, post, st);
};
function deflateSync(data, opts) {
  return dopt(data, opts || {}, 0, 0);
}
var te = typeof TextEncoder != "undefined" && /* @__PURE__ */ new TextEncoder();
var td = typeof TextDecoder != "undefined" && /* @__PURE__ */ new TextDecoder();
var tds = 0;
try {
  td.decode(et, { stream: true });
  tds = 1;
} catch (e) {
}
function strToU8(str, latin1) {
  if (latin1) {
    var ar_1 = new u8(str.length);
    for (var i2 = 0; i2 < str.length; ++i2)
      ar_1[i2] = str.charCodeAt(i2);
    return ar_1;
  }
  if (te)
    return te.encode(str);
  var l = str.length;
  var ar = new u8(str.length + (str.length >> 1));
  var ai = 0;
  var w = function(v) {
    ar[ai++] = v;
  };
  for (var i2 = 0; i2 < l; ++i2) {
    if (ai + 5 > ar.length) {
      var n = new u8(ai + 8 + (l - i2 << 1));
      n.set(ar);
      ar = n;
    }
    var c = str.charCodeAt(i2);
    if (c < 128 || latin1)
      w(c);
    else if (c < 2048)
      w(192 | c >> 6), w(128 | c & 63);
    else if (c > 55295 && c < 57344)
      c = 65536 + (c & 1023 << 10) | str.charCodeAt(++i2) & 1023, w(240 | c >> 18), w(128 | c >> 12 & 63), w(128 | c >> 6 & 63), w(128 | c & 63);
    else
      w(224 | c >> 12), w(128 | c >> 6 & 63), w(128 | c & 63);
  }
  return slc(ar, 0, ai);
}

// src/core/share.ts
var SHARE_VERSION = "v1";
function encodeShare(payload) {
  const json = JSON.stringify(payload);
  const compressed = deflateSync(strToU8(json), { level: 9 });
  return bytesToBase64Url(compressed);
}
var SHARE_MAX_BYTES = 8 * 1024;
function shareLink(base2, payload) {
  const root = base2.replace(/\/+$/, "");
  return `${root}/app/#${SHARE_VERSION}.${encodeShare(payload)}`;
}
var ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function bytesToBase64Url(bytes) {
  let out = "";
  for (let i2 = 0; i2 < bytes.length; i2 += 3) {
    const a = bytes[i2];
    const b = bytes[i2 + 1];
    const c = bytes[i2 + 2];
    out += ALPHABET[a >> 2];
    out += ALPHABET[(a & 3) << 4 | (b === void 0 ? 0 : b >> 4)];
    out += b === void 0 ? "" : ALPHABET[(b & 15) << 2 | (c === void 0 ? 0 : c >> 6)];
    out += c === void 0 ? "" : ALPHABET[c & 63];
  }
  return out.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// mcp/tools.ts
var SHARE_BASE = process.env.SAMOSA_SHARE_BASE ?? "https://samosa-math.vercel.app";
function shareUrl(source, declarations, base2 = SHARE_BASE) {
  return shareLink(base2, { src: source, decls: declarations });
}
function summarise(report) {
  const counts = { ok: 0, wrong: 0, shape: 0, unchecked: 0, defined: 0, inconclusive: 0 };
  for (const step of report.steps) counts[step.verdict] += 1;
  const parts = [];
  if (counts.ok) parts.push(`${counts.ok} hold`);
  if (counts.wrong) parts.push(`${counts.wrong} wrong`);
  if (counts.shape) parts.push(`${counts.shape} shape error`);
  if (counts.inconclusive) parts.push(`${counts.inconclusive} inconclusive`);
  if (counts.unchecked) parts.push(`${counts.unchecked} not checked`);
  if (counts.defined) parts.push(`${counts.defined} defined`);
  return `${report.steps.length} rows: ${parts.join(", ")}`;
}
function stepSpan(step) {
  return { line: step.line ?? null, from: step.span.from, to: step.span.to };
}
function handleCheckDerivation(args) {
  const report = check(args.latex, {
    decls: args.declarations,
    preset: args.preset,
    seed: args.seed
  });
  const explanations = explainAll(
    args.latex,
    { decls: args.declarations, preset: args.preset, seed: args.seed },
    8,
    report
  );
  const structured = {
    summary: summarise(report),
    // the declarations that could not be read, so the agent hears what the
    // user wrote that did nothing (review 5.5)
    warnings: report.diagnostics.filter((d) => d.severity !== "error").map((d) => d.message),
    steps: report.steps.map((step) => {
      const explanation = explanations.get(step.id);
      return {
        row: step.row,
        verdict: step.verdict,
        mode: step.mode ?? null,
        message: step.message,
        relation: step.relation,
        card: step.card,
        span: stepSpan(step),
        lhsSpan: step.lhsSpan ?? null,
        rhsSpan: step.rhsSpan ?? null,
        fixes: explanation?.fixes ?? [],
        counterexample: explanation?.counterexample ?? null
      };
    }),
    shareUrl: shareUrl(args.latex, args.declarations)
  };
  return { structured, text: summarise(report) };
}
function handleCheckStep(args) {
  const step = checkStep2(args.lhs, args.rhs, { decls: args.declarations });
  const source = `${args.lhs} = ${args.rhs}`;
  const explanation = explain(source, "s0", { decls: args.declarations });
  const structured = {
    summary: `${step.verdict}: ${step.message}`,
    steps: [
      {
        row: step.row,
        verdict: step.verdict,
        mode: step.mode ?? null,
        message: step.message,
        relation: step.relation,
        card: step.card,
        span: stepSpan(step),
        lhsSpan: step.lhsSpan ?? null,
        rhsSpan: step.rhsSpan ?? null,
        fixes: explanation.fixes,
        counterexample: explanation.counterexample ?? null
      }
    ],
    shareUrl: shareUrl(source, args.declarations)
  };
  return { structured, text: `${step.verdict}: ${step.message}` };
}
function handleFindCounterexample(args) {
  const source = `${args.lhs} = ${args.rhs}`;
  const explanation = explain(source, "s0", { decls: args.declarations });
  const text = explanation.counterexample ? explanation.counterexample.numpy : "no counterexample was found";
  return {
    structured: {
      summary: text,
      steps: [],
      fixes: explanation.fixes
    },
    text
  };
}
function handleSuggestDeclarations(args) {
  const report = check(args.latex, {});
  const chips = report.chips ?? [];
  const guessed = chips.filter((chip) => chip.id === "shape-guess").map((chip) => chip.symbol);
  const harvested = chips.filter((chip) => chip.id === "harvested").map((chip) => ({
    message: chip.message,
    symbol: chip.symbol
  }));
  const guessDecls = guessed.map((symbol) => `${symbol}: n\xD7n`);
  const harvestDecls = harvested.map(({ message }) => {
    const cut = message.indexOf(",");
    return cut > 0 ? message.slice(0, cut) : message;
  });
  const decls = [...guessDecls, ...harvestDecls].join("; ");
  const samosaComment = decls ? `% samosa: ${decls}` : "";
  const structured = {
    declarations: decls,
    samosaComment,
    guessed,
    harvested: harvested.map(({ message, symbol }) => ({ symbol, origin: message })),
    note: "the guesses are the engine default: every guessed symbol is a square matrix. Declare structure (spd, sym, an n-vector, a distribution) to make the guesses honest.",
    summary: decls ? `${guessDecls.length} guessed, ${harvestDecls.length} harvested` : "nothing to declare; SAMOSA read every symbol from the text or had no need to guess"
  };
  return {
    structured,
    text: structured.summary
  };
}
function handleExplainStep(args) {
  const report = check(args.latex, {
    decls: args.declarations,
    preset: args.preset,
    seed: args.seed
  });
  const step = report.steps.find((s) => s.row === args.row);
  if (!step) {
    const rows = report.steps.map((s) => s.row).join(", ");
    const text = `no row ${args.row}; the rows are ${rows}`;
    return { structured: { summary: text, row: args.row, error: text }, text };
  }
  const explanation = explain(args.latex, step.id, {
    decls: args.declarations,
    preset: args.preset,
    seed: args.seed
  }, report);
  const structured = {
    row: step.row,
    verdict: step.verdict,
    mode: step.mode ?? null,
    message: step.message,
    relation: step.relation,
    card: step.card,
    span: stepSpan(step),
    lhsSpan: step.lhsSpan ?? null,
    rhsSpan: step.rhsSpan ?? null,
    fixes: explanation?.fixes ?? [],
    counterexample: explanation?.counterexample ?? null,
    shareUrl: shareUrl(args.latex, args.declarations)
  };
  return { structured, text: `${step.verdict}: ${step.message}` };
}

// mcp/server.ts
var VERSION = true ? "1.3.0" : "0.0.0-dev";
var server = new McpServer({ name: "samosa", version: VERSION });
var stepSchema = z.object({
  row: z.number(),
  verdict: z.string(),
  mode: z.string().nullable(),
  message: z.string(),
  relation: z.string(),
  card: z.object({
    trialsPerSize: z.number(),
    sizes: z.array(z.record(z.string(), z.number())),
    primes: z.array(z.number()).optional(),
    degree: z.number().optional(),
    bound: z.number().optional(),
    assumptions: z.array(z.string()),
    seed: z.number()
  })
}).passthrough();
var reportSchema = z.object({
  summary: z.string(),
  steps: z.array(stepSchema),
  warnings: z.array(z.string()),
  shareUrl: z.string().optional()
}).passthrough();
server.registerTool(
  "check_derivation",
  {
    title: "Check a derivation step by step",
    description: "Checks every step of a LaTeX derivation (matrix algebra, gradients, Gaussian expectations) by exact finite field or 50 digit evaluation. Returns the verdict of every row, the counterexamples, the fixes and a share link. No AI is involved in the verdict.",
    inputSchema: {
      latex: z.string().describe("the derivation, as a LaTeX align block or as plain rows"),
      declarations: z.string().optional().describe("the declarations, in the compact syntax"),
      preset: z.string().optional().describe("one of the presets"),
      seed: z.number().int().min(0).max(4294967295).optional()
    },
    outputSchema: reportSchema
  },
  async (args) => {
    const { structured, text } = handleCheckDerivation(args);
    return {
      content: [{ type: "text", text }],
      structuredContent: structured
    };
  }
);
server.registerTool(
  "check_step",
  {
    title: "Check one step",
    description: 'Checks a single equation, for instance "A^T A x = A^T b". Returns the verdict, the guarantee and the fixes.',
    inputSchema: {
      lhs: z.string(),
      rhs: z.string(),
      relation: z.string().optional().describe("the relation, = by default"),
      declarations: z.string().optional()
    },
    outputSchema: reportSchema
  },
  async (args) => {
    const { structured, text } = handleCheckStep(args);
    return {
      content: [{ type: "text", text }],
      structuredContent: structured
    };
  }
);
server.registerTool(
  "find_counterexample",
  {
    title: "Find a counterexample",
    description: "Searches for small values that break an equation, and returns them with a NumPy snippet that reproduces them.",
    inputSchema: {
      lhs: z.string(),
      rhs: z.string(),
      declarations: z.string().optional()
    },
    outputSchema: reportSchema
  },
  async (args) => {
    const { structured, text } = handleFindCounterexample(args);
    return {
      content: [{ type: "text", text }],
      structuredContent: structured
    };
  }
);
server.registerTool(
  "suggest_declarations",
  {
    title: "Suggest declarations for an undeclared derivation",
    description: "Reads a derivation nobody declared and returns what SAMOSA guessed and what it read from the text, as a compact declaration string you can pass straight back to check_derivation. Two calls from an undeclared derivation to an all-\u2713 one.",
    inputSchema: {
      latex: z.string().describe("the derivation, as a LaTeX align block")
    },
    outputSchema: z.object({
      declarations: z.string(),
      samosaComment: z.string(),
      guessed: z.array(z.string()),
      harvested: z.array(z.object({ symbol: z.string().optional(), origin: z.string() })),
      note: z.string(),
      summary: z.string()
    })
  },
  async (args) => {
    const { structured, text } = handleSuggestDeclarations(args);
    return {
      content: [{ type: "text", text }],
      structuredContent: structured
    };
  }
);
server.registerTool(
  "explain_step",
  {
    title: "Explain one row of a derivation",
    description: "Checks the whole derivation, then returns the explanation for one row only: the verdict, the guarantee card, the fixes and the counterexample. Cheaper than check_derivation with all explanations when an agent is iterating on one row.",
    inputSchema: {
      latex: z.string().describe("the derivation, as a LaTeX align block"),
      row: z.number().int().min(1).describe("the 1-based row number, as check_derivation reports them"),
      declarations: z.string().optional(),
      preset: z.string().optional(),
      seed: z.number().int().min(0).max(4294967295).optional()
    },
    outputSchema: z.object({
      row: z.number(),
      verdict: z.string(),
      mode: z.string().nullable(),
      message: z.string(),
      relation: z.string(),
      card: z.object({
        trialsPerSize: z.number(),
        sizes: z.array(z.record(z.string(), z.number())),
        primes: z.array(z.number()).optional(),
        degree: z.number().optional(),
        bound: z.number().optional(),
        assumptions: z.array(z.string()),
        seed: z.number()
      })
    }).passthrough()
  },
  async (args) => {
    const { structured, text } = handleExplainStep(args);
    return {
      content: [{ type: "text", text }],
      structuredContent: structured
    };
  }
);
var NOTATION = true ? "# Notation\n\nWhat SAMOSA reads, and how it reads it.\n\n## Rows\n\nSAMOSA looks for the math of a document:\n\n* LaTeX: `align`, `align*`, `aligned`, `gather`, `gather*`, `split`,\n  `equation`, `equation*`, `multline`, `eqnarray`, `displaymath`, `array`.\n* Markdown: `$$ ... $$` blocks.\n* A bare paste: every line is a row.\n\nInside a math environment, `\\\\` starts a new row and `&` is the alignment\nmarker. Both are removed before the row is parsed.\n\n## Symbols\n\nA symbol is a base letter, the accents on it, a subscript, and a label\nsuperscript. So:\n\n| Written | The symbol |\n| --- | --- |\n| `\\hat{x}_{k\\|k-1}` | one symbol, shown as x\u0302_{k\\|k-1} |\n| `\\bar\\Sigma_t` | a different symbol from `\\Sigma_t` |\n| `x` | a vector or a matrix, depending on the declarations |\n| `e` | Euler's number, unless it is subscripted |\n\nA run of letters is a product of single letter symbols: `cuv^\\top` is c\ntimes u times v transpose. The only exceptions are the known functions and\nthe functions you declared.\n\nA symbol you declared as a value is a factor, never a function, so\n`A (B + C)` and `x (y + z)` are products. An undeclared lowercase name before\na parenthesis, `f(x)`, is a call.\n\n`a \\times b` between two column vectors is the cross product, which makes\nboth of them size 3. Anywhere else `\\times` is the ordinary product.\n`a \\cdot b` between two column vectors is their inner product, and the\nordinary product anywhere else.\n\nA function takes the run of factors after it: `\\log x y` is `\\log(x y)`, with\na chip. `a/bc` is `a/(bc)`, with a chip; a number, a slash and a product, as in\n`1/2 x`, is a question, because it is written for both `x/2` and `1/(2x)`.\n\n## Scripts\n\n| Written | Read as |\n| --- | --- |\n| `A^\\top`, `A^T`, `A^{\\mathsf T}` | the transpose |\n| `A^{-1}` | the inverse |\n| `A^{-\\top}`, `A^{-T}` | the inverse transpose |\n| `A^{2}` | the square, or the power, depending on the shape |\n| `A^{1/2}`, `A^{-1/2}` | the principal square root and its inverse, numeric mode only |\n| `x^{1/3}`, `x^{-2/3}`, `x^{\\frac{3}{2}}` | a rational power of a scalar, numeric mode only; an odd root keeps the sign of a negative number, an even root of one is outside the domain |\n| `A^{-2}` | the inverse of the square, and exact |\n| `A^{1/3}` | not read for a matrix: a question, with the reason |\n| `A^\\dagger` | the pseudo inverse, numeric mode only |\n| `x^n`, `a^{k+1}`, `(1+x)^i` | a power, when the base is declared, defined, or written without a script in the same row (then with a chip) |\n| `x^n` with x nowhere else | a name, with a chip |\n| `P^+`, `x^*`, `V^\\pi`, `x^{(i)}` | a label, folded into the name; under a sum over i, `x^{(i)}` is the i-th one |\n| `x_i`, `x_{i+1}`, `A_{ij}` under a sum | a component when x or A is declared, and otherwise a family with a value for every index |\n| `n` in `\\sum_{i=1}^n`, `A: n\xD7n`, `x^n` | a whole number, the size of the instance, wherever it is written |\n| `x_{k\\|k-1}` | part of the name |\n| `\\sqrt[k]{x}` | the k-th root, `x^{1/k}`, for a whole number k |\n| `\\begin{bmatrix} \u2026 \\end{bmatrix}` | a block matrix, the blocks are its rows |\n| `\\|A\\|_F` | the Frobenius norm |\n| `\\|A\\|` | the spectral norm, with a chip |\n| `\\|x\\|_1`, `\\|x\\|_\\infty` | the one norm and the infinity norm of a vector |\n| single bars around a matrix | the determinant, with a chip |\n| `A \\circ B` | the element wise product, with a chip; so is `\\odot`, without one |\n| an empty matrix cell | zero, with a chip |\n| `vmatrix` | the determinant |\n\n## Functions\n\n`\\exp`, `\\log`, `\\ln`, `\\sin`, `\\cos`, `\\tan`, `\\tanh`, `\\sqrt`, `\\det`,\n`\\operatorname{tr}`, `\\sigma` (the sigmoid), `\\operatorname{Var}`,\n`\\operatorname{Cov}`, `\\binom{n}{k}` and `n!` of whole numbers, and the densities `\\mathcal{N}` and `\\mathcal{U}`.\n\n`\\operatorname{Var}(g)` is `E[g g^\\top] - E[g] E[g]^\\top`, so the variance of a\nvector is its covariance matrix, and `g` can be any polynomial of the random\nvariables: `\\operatorname{Var}(A x)` and `\\operatorname{Var}(x + y)` are read\nas written. `\\operatorname{Cov}(g, h)` is `E[g h^\\top] - E[g] E[h]^\\top`. Two\nrandom variables declared apart are independent, and `x \\sim\n\\mathcal{N}(0, \\Sigma)` has mean zero.\n\nA row whose expectation is not a polynomial (say `\\mathbb{E}[\\sin x] = 0`)\ncannot be read by the quadrature. It goes through a seeded Monte Carlo\nestimate instead: the verdict is wrong when the estimate is more than six\nstandard errors from the claim, inconclusive otherwise, and never a\ncheckmark. The estimate can refute and it can fail to refute; it cannot\ncertify.\n\nA row `f ~ \\mathcal{N}(m, S)` with a Gaussian on the right is checked by its\ntwo moments, exactly: `E[f] = m` and `Var(f) = S` are evaluated by the\nrational quadrature, in the primes. The first two moments determine the law\nof a Gaussian, so the moment match is the distribution. The card says\n`the first two moments match` and lists the assumption that the left side is\na Gaussian (an affine function of one is, and SAMOSA checks that); a law\nwhose left side is not affine is not certified. Before declaring the random\nvariable with `x ~ N(mu, Sigma)`, SAMOSA cannot check the row and says so.\n\nEverything else is a symbol, unless you declared it as a function with\n`f: fn n\u21921`.\n\n## Derivatives\n\n| Written | Read as |\n| --- | --- |\n| `\\frac{\\partial f}{\\partial x}` | the gradient or the Jacobian |\n| `\\frac{\\partial^2 f}{\\partial x\\,\\partial x^\\top}` | the Hessian |\n| `\\frac{\\partial f}{\\partial x^2}` | the Hessian, for a vector x |\n| `\\nabla_x f` | the gradient |\n| `\\mathrm{d}f` | the differential |\n\nThe denominator layout is the default: the gradient of a scalar with respect\nto a vector has the shape of that vector. The numerator layout can be\nswitched on, and the two are told apart by their shapes.\n\n## Relations\n\n| Written | Read as |\n| --- | --- |\n| `=` | an identity, checked |\n| `:=`, `\\coloneqq` | a definition |\n| `=>`, `\\implies` | an implication, checked by constraint completion |\n| `\\iff` | both directions |\n| `\\propto` | proportionality, checked over the reals |\n| `\\le`, `\\ge`, `<`, `>` | not checked in v1 |\n| `\\approx` | not checked in v1 |\n\n## Declarations\n\nThe compact syntax, for the editor, the CLI and the MCP server:\n\n```\nnames : type\nnames ~ distribution\nname := latex\ndimvar = number\n```\n\nThe types are:\n\n| Type | Meaning |\n| --- | --- |\n| `n` | a column vector of size n |\n| `n\xD7m` | a matrix |\n| `scalar` | a number |\n| `pos` | a strictly positive number, over the reals |\n| `int` | an integer |\n| `fn n\u21921` | a function |\n| `sym n`, `spd n`, `psd n`, `orth n`, `rot n`, `diag n`, `triu n`, `tril n`, `skew n`, `idem n`, `proj n`, `unit n`, `stoch n`, `unitary n`, `complex n\xD7n`, `hermitian n` | a matrix with that structure |\n| `rank 3 n\xD7n` | a matrix of that rank |\n\n`orth n` is the orthogonal group O(n), the matrices whose transpose is\ntheir inverse; `rot n` is the spelling for the rotations, the orthogonal\nmatrices with determinant one.\n\n`unitary n` is a matrix with `U^\\dagger U = I` (the conjugate transpose\nis what makes it true, and SAMOSA blocks the claim `U^\\top U = I`), and\n`complex` marks a matrix with no other structure, checked in the field of\ncomplex numbers. Both live in GF(p^2), so the complex checks are exact.\n\n`ident n`, `zero n`, `ones n`, `unit n` and `stoch n` are matrices of that\nsize, so `ident n` is the n by n identity, `zero n` the zero matrix, `ones n`\nthe matrix of ones, `unit n` a unit vector and `stoch n` a stochastic matrix.\nA `pos` symbol is a strictly positive number, so over the reals the sampler\ndraws a small positive magnitude; over a finite field no number is positive,\nso there it draws a field element.\n\nThe LaTeX forms are read as well:\n\n```latex\nA, B \\in \\mathbb{R}^{n\\times n}\n\\Sigma \\succ 0\nQ^\\top Q = I\nA = A^\\top\nx \\sim \\mathcal{N}(\\mu, \\Sigma)\nf: \\mathbb{R}^n \\to \\mathbb{R}\n```\n\n## The presets\n\nOne click of a preset fills the declarations. Every preset is editable, and\nediting one does not change the others.\n\n| Preset | The symbols |\n| --- | --- |\n| Kalman (Thrun) | A, B, C, \u03A3\u0304, Q as the measurement noise, R as the process noise |\n| Kalman (H, P, R) | the same, in the other convention |\n| Linear regression | X, y, w and the normal equations |\n| Logistic regression | X, w, b and the sigmoid |\n| MLP backprop | one hidden layer, W1, W2 and the deltas |\n| Attention | Q, K, V and the scaled scores |\n| Gaussian conditioning | the blocks of a joint Gaussian |\n| LQR | the Riccati recursion |\n| PCA | the covariance and its eigen decomposition |\n" : (() => {
  try {
    return readFileSync(resolve(process.cwd(), "docs/NOTATION.md"), "utf8");
  } catch {
    return fallback("notation");
  }
})();
var COOKBOOK = true ? "# The Cookbook\n\n94 identities, measured by the engine, none of them allowed to pass with a wrong checkmark.\n\n- transpose-of-sum: the transpose of a sum\n- transpose-of-product: the transpose of a product\n- transpose-of-transpose: the transpose of a transpose\n- product-of-sums: a product of two sums\n- inverse-of-product: the inverse of a product\n- inverse-of-inverse: the inverse of an inverse\n- inverse-of-transpose: the inverse of a transpose\n- left-inverse: a left inverse is a left inverse\n- right-inverse: a right inverse is a right inverse\n- inverse-of-sum: the inverse of a sum, in the Woodbury form\n- det-of-product: the determinant of a product\n- det-of-transpose: the determinant of a transpose\n- det-of-inverse: the determinant of an inverse\n- det-lemma: the matrix determinant lemma\n- sherman-morrison: the Sherman-Morrison formula\n- trace-cyclic: the trace of a product is cyclic\n- trace-of-sum: the trace of a sum\n- trace-of-transpose: the trace of a transpose\n- trace-of-product-of-transpose: the trace of a product with a transpose\n- frob-norm-of-transpose: the Frobenius norm of a transpose\n- spectral-norm-of-transpose: the spectral norm of a transpose\n- quadratic-form: the transpose of a quadratic form\n- assoc: the product is associative\n- identity-product: the identity is the neutral element\n- transpose-of-scalar-product: the transpose of a product of three\n- kron-of-sum: the Kronecker product of a sum\n- hadamard-of-sum: the Hadamard product of a sum\n- gradient-of-quadratic: the gradient of a quadratic form\n- gradient-of-quadratic-matrix: the gradient of a matrix quadratic form\n- hessian-of-quadratic: the Hessian of a quadratic form\n- gradient-of-transpose: the gradient of a transpose\n- gradient-of-sum: the gradient of a sum\n- stationary-point: a stationary point\n- variance-of-sum: the variance of a sum\n- covariance-of-scaled: the covariance of a scaled variable\n- gaussian-moment: the second moment of a Gaussian\n- gaussian-mean: the mean of a Gaussian\n- gaussian-trace: the trace of a Gaussian covariance\n- kalman-covariance: the covariance of the Kalman update\n- kalman-gain: the Kalman gain\n- joseph-form: the Joseph form\n- push-through: the push-through identity\n- woodbury: the Woodbury identity\n- riccati: the Riccati recursion\n- least-squares: the normal equations\n- ridge-gradient: the gradient of a ridge regression\n- softmax: the gradient of the softmax cross entropy\n- inner-product-as-sum: the inner product as a sum\n- trace-as-sum: the trace of a matrix as a sum\n- frobenius-as-double-sum: the Frobenius inner product as a double sum\n- quadratic-of-ones: the sum of every entry as a quadratic form\n- logsumexp-gradient: the gradient of the log of a sum of exponentials\n- kl-of-gaussians: the KL of two Gaussians\n- kron-mixed-product: the mixed product of Kronecker products\n- kron-transpose: the transpose of a Kronecker product\n- kron-trace: the trace of a Kronecker product\n- kron-inverse: the inverse of a Kronecker product\n- kron-conjugate-inverse: the inverse of a conjugated Kronecker product\n- det-of-product-of-transpose: the determinant of a Gram matrix\n- det-of-householder: the determinant of a Householder reflection\n- schur-complement-determinant: the Schur complement determinant lemma\n- schur-complement-determinant-of-d: the Schur complement determinant lemma, the other way round\n- block-triangular-determinant: the determinant of a block triangular matrix\n- logdet-of-inverse: the log determinant of an inverse\n- logdet-of-product: the log determinant of a product\n- logdet-gradient: the gradient of the log determinant\n- det-gradient: the gradient of the determinant\n- frobenius-gradient: the gradient of the squared Frobenius norm\n- quadratic-symmetric-gradient: the gradient of a quadratic form\n- quadratic-norm-gradient: the gradient of a squared norm\n- trace-gradient: the gradient of a trace\n- trace-inverse-gradient: the gradient of the trace of an inverse\n- inverse-trace-gradient: the gradient of the trace of an inverse, the simple one\n- bilinear-gradient: the gradient of a bilinear form\n- block-trace: the trace of a block matrix\n- block-transpose: the transpose of a block matrix\n- block-sum: a block matrix is the sum of its blocks\n- block-triangular-inverse: the inverse of a block triangular matrix\n- skew-symmetric: a difference with its transpose is skew symmetric\n- symmetrized-sum: a sum with its transpose is symmetric\n- householder-symmetric: a Householder matrix is symmetric\n- householder-orthogonal: a Householder matrix is orthogonal\n- householder-annihilates-vector: a Householder matrix flips its own vector\n- projection-idempotent: an orthogonal projection is idempotent\n- projection-symmetric: an orthogonal projection is symmetric\n- projection-annihilates: an orthogonal projection leaves its own range alone\n- residual-projection: the residual of a projection is zero\n- projection-complement: the complement of a projection is a projection\n- orthogonal-transpose-inverse: an orthogonal matrix is its transpose inverse\n- hadamard-transpose: the transpose of a Hadamard product\n- outer-product-square: an outer product squared is a multiple of itself\n- outer-product-trace: the trace of an outer product\n- expectation-quadratic-of-normal: the second moment of a normal vector\n- expectation-of-normal-vector: the mean of a normal vector" : (() => {
  try {
    const source = readFileSync(resolve(process.cwd(), "corpus/cookbook/identities.ts"), "utf8");
    const pairs = [...source.matchAll(/id: '([^']+)',\s*\n\s*name: '([^']+)',/g)];
    if (!pairs.length) return fallback("cookbook");
    return `# The Cookbook

${pairs.length} identities, measured by the engine, none of them allowed to pass with a wrong checkmark.

` + pairs.map(([, id, name]) => `- \`${id}\`: ${name}`).join("\n");
  } catch {
    return fallback("cookbook");
  }
})();
server.registerResource(
  "notation",
  "samosa://docs/notation",
  {
    description: "SAMOSA notation: every construct and what SAMOSA does with it",
    mimeType: "text/markdown"
  },
  async (uri) => ({
    contents: [{ uri: uri.href, mimeType: "text/markdown", text: NOTATION }]
  })
);
server.registerResource(
  "cookbook",
  "samosa://cookbook",
  {
    description: "the Cookbook: every identity SAMOSA measures itself against, id and name",
    mimeType: "text/markdown"
  },
  async (uri) => ({
    contents: [{ uri: uri.href, mimeType: "text/markdown", text: COOKBOOK }]
  })
);
server.registerPrompt(
  "check-my-derivation",
  {
    title: "Check my derivation",
    description: "The workflow: declare, check, fix, check again, present with the guarantee.",
    argsSchema: {
      latex: z.string().describe("the derivation, as a LaTeX align block, one step per row").optional()
    }
  },
  (args) => ({
    messages: [
      {
        role: "user",
        content: {
          type: "text",
          text: [
            "Check this derivation with SAMOSA, in this order:",
            "1. Call suggest_declarations with the latex, and take the compact declaration string it returns.",
            "2. Call check_derivation with the latex and those declarations.",
            "3. For every row marked wrong or shape, call explain_step for that row, and read the counterexample and the fixes.",
            "4. Fix the rows. Check again. Never present a derivation that still has a wrong or shape row.",
            "5. If a row is unchecked, say so, and say why: inequalities and non-polynomial expectations are not checked.",
            "6. Include the shareUrl from the report so the reader can open every step.",
            "",
            args.latex ? `The derivation:
${args.latex}` : "The derivation is the one in the current file."
          ].join("\n")
        }
      }
    ]
  })
);
var serverTransport = new StdioServerTransport();
await server.connect(serverTransport);
export {
  handleCheckDerivation,
  handleCheckStep,
  handleExplainStep,
  handleFindCounterexample,
  handleSuggestDeclarations,
  summarise
};

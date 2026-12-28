import { useState, useEffect, useCallback } from "react";
import "./Calculator.css";

const KEYS = [
  "⌫", "AC", "%", "÷", "7", "8", "9", "×",
  "4", "5", "6", "-", "1", "2", "3", "+",
  "+/-", "0", ".", "=",
];
const OPS = new Set(["÷", "×", "-", "+"]);
const MAP = { "*": "×", "/": "÷", Enter: "=", Escape: "AC", Backspace: "⌫" };

const fmt = (v) =>
  !v || v === "-" || v === "Error"
    ? v
    : v.replace(/\d+(\.\d+)?/g, (n) => {
        const [i, d] = n.split(".");
        return `${Number(i).toLocaleString("en-US")}${d !== undefined ? `.${d}` : ""}`;
      });

const calc = (expr) => {
  const tokens = expr.replace(/×/g, "*").replace(/÷/g, "/").match(/(\d+\.?\d*|\.\d+|[+\-*/()])/g);
  if (!tokens || tokens.join("") !== expr.replace(/×/g, "*").replace(/÷/g, "/").replace(/\s+/g, "")) return "Error";
  let i = 0;
  const parseExpr = () => {
    let v = parseTerm();
    while (i < tokens.length && (tokens[i] === "+" || tokens[i] === "-")) {
      const op = tokens[i++];
      v = op === "+" ? v + parseTerm() : v - parseTerm();
    }
    return v;
  };
  const parseTerm = () => {
    let v = parseFactor();
    while (i < tokens.length && (tokens[i] === "*" || tokens[i] === "/")) {
      const op = tokens[i++];
      const r = parseFactor();
      if (op === "/" && r === 0) return NaN;
      v = op === "*" ? v * r : v / r;
    }
    return v;
  };
  const parseFactor = () => {
    const t = tokens[i++];
    if (t === "+") return parseFactor();
    if (t === "-") return -parseFactor();
    if (t === "(") { const v = parseExpr(); i++; return v; }
    return Number(t);
  };
  try {
    const r = parseExpr();
    return i === tokens.length && Number.isFinite(r) ? String(Math.round((r + Number.EPSILON) * 1e10) / 1e10) : "Error";
  } catch { return "Error"; }
};

export default function App() {
  const [s, setS] = useState({ expr: "", disp: "0", done: false, op: null });

  const press = useCallback((k) => {
    setS((p) => {
      const reset = { expr: "", disp: "0", done: false, op: null };
      if (k === "AC") return reset;
      if (k === "⌫") {
        if (p.done || p.disp === "Error") return reset;
        const next = p.disp.slice(0, -1);
        return { ...p, op: null, disp: !next || next === "-" ? "0" : next };
      }
      if (p.disp === "Error") return p;
      if (k === "%") return { ...p, disp: String(parseFloat(p.disp) / 100), done: false };
      if (k === "+/-") return p.disp === "0" ? p : { ...p, disp: p.disp.startsWith("-") ? p.disp.slice(1) : `-${p.disp}`, done: false };
      if (k === ".") {
        if (p.done) return { expr: "", disp: "0.", done: false, op: null };
        return p.disp.includes(".") ? p : { ...p, op: null, disp: `${p.disp}.` };
      }
      const val = p.disp.endsWith(".") ? p.disp.slice(0, -1) : p.disp;
      const wrapped = val.startsWith("-") ? `(${val})` : val;
      if (OPS.has(k)) {
        if (p.op && p.expr) return { ...p, expr: `${p.expr.slice(0, -1)}${k}`, op: k };
        return { expr: `${p.done ? val : p.expr + wrapped}${k}`, disp: p.disp, done: false, op: k };
      }
      if (k === "=") {
        const full = p.expr ? (p.op ? p.expr.slice(0, -1) : p.expr + wrapped) : val;
        return { expr: full, disp: calc(full), done: true, op: null };
      }
      return { expr: p.done ? "" : p.expr, disp: p.done || p.disp === "0" ? k : p.disp === "-0" ? `-${k}` : p.disp + k, done: false, op: null };
    });
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      const k = MAP[e.key] || e.key;
      if (!KEYS.includes(k)) return;
      if (["/", "Enter", "="].includes(e.key)) e.preventDefault();
      press(k);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press]);

  return (
    <div className="page">
      <div className="calc">
        <div className="display">
          <div className="expr">{fmt(s.expr)}</div>
          <div className={`res ${s.disp.length > 9 ? "sm" : ""}`}>{fmt(s.disp)}</div>
        </div>
        <div className="pad">
          {KEYS.map((k) => {
            const cls = OPS.has(k) || k === "=" ? "op" : ["⌫", "AC", "%"].includes(k) ? "util" : "num";
            return (
              <button key={k} type="button" className={`btn ${cls} ${s.op === k ? "active" : ""}`} onClick={() => press(k)}>
                {k}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
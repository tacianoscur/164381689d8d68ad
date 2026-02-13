import type { EnterDigitsResponse } from "../types";

/**
 * Handles computational checkpoints: JS-style arithmetic with numbers,
 * +, -, *, /, %, parentheses, and Math.floor. Evaluates with a safe tool
 * and returns the integer result via enter_digits (+ # if "pound key").
 */
export class MathChallengeHandler {
  canHandle(sentence: string): boolean {
    return /Math\.floor/i.test(sentence) && /[\d+\-*\/%()]/.test(sentence);
  }

  buildResponse(sentence: string): EnterDigitsResponse | null {
    const withPound = /pound\s+key/i.test(sentence);
    const expr = this.extractExpression(sentence);
    if (!expr) return null;

    const value = this.safeEval(expr);
    if (value === null) return null;

    const digits = String(Math.floor(Number(value))) + (withPound ? "#" : "");
    return { type: "enter_digits", digits };
  }

  private extractExpression(sentence: string): string | null {
    const allowed = /^[Math\.floor\d\s+\-*\/%()]+$/i;

    const afterColon = sentence.split(":").pop()?.trim() ?? "";
    if (afterColon && allowed.test(afterColon.replace(/\s+/g, " "))) {
      return afterColon.replace(/\s+/g, " ").trim();
    }

    const start = sentence.indexOf("Math.floor");
    if (start === -1) return null;

    const open = sentence.indexOf("(", start);
    if (open === -1) return null;

    let depth = 1;
    let i = open + 1;
    while (i < sentence.length && depth > 0) {
      if (sentence[i] === "(") depth++;
      else if (sentence[i] === ")") depth--;
      i++;
    }
    if (depth !== 0) return null;

    const base = sentence.slice(start, i).trim();
    const tail = sentence.slice(i).trim();
    const exprTail = tail.match(/^[\s%*\/+\-\d()]+/)?.[0]?.trim();
    return exprTail ? `${base} ${exprTail}` : base;
  }

  private safeEval(expr: string): number | null {
    const sanitized = expr.replace(/\s+/g, " ").trim();
    const allowed = /^[Math\.floor\d\s+\-*\/%()]+$/i;
    if (!allowed.test(sanitized)) return null;

    try {
      const fn = new Function("Math", `return (${sanitized})`);
      const result = fn(Math);
      return Number.isFinite(result) ? result : null;
    } catch {
      return null;
    }
  }
}

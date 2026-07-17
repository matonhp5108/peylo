type Tokens = { values: string[]; index: number };

function tokenize(expression: string) {
  return expression
    .replace(/\s+/g, "")
    .match(/\d+(?:\.\d+)?|[()+\-*/^%]/g) ?? [];
}

function peek(tokens: Tokens) {
  return tokens.values[tokens.index];
}

function take(tokens: Tokens) {
  return tokens.values[tokens.index++];
}

function primary(tokens: Tokens): number {
  const token = take(tokens);
  if (token === "(") {
    const value = addition(tokens);
    if (take(tokens) !== ")") throw new Error("Missing closing parenthesis");
    return value;
  }
  if (token === "-") return -primary(tokens);
  const value = Number(token);
  if (!Number.isFinite(value)) throw new Error("Invalid number");
  return value;
}

function power(tokens: Tokens): number {
  let value = primary(tokens);
  while (peek(tokens) === "^" || peek(tokens) === "%") {
    const operator = take(tokens);
    value = operator === "%" ? value / 100 : value ** power(tokens);
  }
  return value;
}

function multiplication(tokens: Tokens): number {
  let value = power(tokens);
  while (peek(tokens) === "*" || peek(tokens) === "/") {
    const operator = take(tokens);
    const right = power(tokens);
    value = operator === "*" ? value * right : value / right;
  }
  return value;
}

function addition(tokens: Tokens): number {
  let value = multiplication(tokens);
  while (peek(tokens) === "+" || peek(tokens) === "-") {
    const operator = take(tokens);
    const right = multiplication(tokens);
    value = operator === "+" ? value + right : value - right;
  }
  return value;
}

export function calculateExpression(expression: string) {
  const tokens: Tokens = { values: tokenize(expression), index: 0 };
  if (!tokens.values.length) return "";
  const value = addition(tokens);
  if (tokens.index !== tokens.values.length || !Number.isFinite(value)) {
    throw new Error("Invalid expression");
  }
  return Number(value.toFixed(8)).toString();
}

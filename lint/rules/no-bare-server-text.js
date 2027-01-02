const SAID = new Set(["error", "message", "text", "where"]);
const SAID_TO_LOG = "log";
const SDK = "/sdk/index.ts";
const SDK_REFUSAL = "refusalOf";
const NONE = 0;
const WORDS = /\p{L}{2,}[^\p{L}]* \p{L}|\p{L}\{\} \p{L}{2,}|\{\} \p{L}{2,}/u;
const WRAPPERS = new Set(["TSAsExpression", "TSSatisfiesExpression", "TSNonNullExpression", "ParenthesizedExpression"]);

function keyOf(property) {
  if (property.type !== "Property") {
    return "";
  }
  return property.key.name ?? property.key.value;
}

const PARTS = {
  BinaryExpression: (node) => [node.left, node.right],
  ConditionalExpression: (node) => [node.consequent, node.alternate],
  LogicalExpression: (node) => [node.left, node.right],
};

function literalsIn(node) {
  if (WRAPPERS.has(node.type)) {
    return literalsIn(node.expression);
  }
  const parts = PARTS[node.type] ?? (() => []);
  return [node, ...parts(node).flatMap((part) => literalsIn(part))];
}

function wordsOf(node) {
  if (node.type === "Literal" && typeof node.value === "string") {
    return node.value;
  }
  if (node.type === "TemplateLiteral") {
    return node.quasis.map((quasi) => quasi.value.cooked).join("{}");
  }
  return "";
}

function hasWords(node) {
  return WORDS.test(wordsOf(node));
}

function isSdkRefusal(specifier) {
  return specifier.imported.name === SDK_REFUSAL && String(specifier.parent.source.value).endsWith(SDK);
}

function isSaid(property) {
  const { parent } = property;
  if (parent.type !== "ObjectExpression" || !SAID.has(keyOf(property))) {
    return false;
  }
  const keys = parent.properties.map((each) => keyOf(each));
  return keys.filter((key) => key === SAID_TO_LOG).length === NONE;
}

const noBareServerText = {
  create(context) {
    return {
      ImportSpecifier(node) {
        if (isSdkRefusal(node)) {
          context.report({ messageId: "english", node });
        }
      },
      Property(node) {
        if (!isSaid(node)) {
          return;
        }
        for (const literal of literalsIn(node.value).filter((each) => hasWords(each))) {
          context.report({ messageId: "bare", node: literal });
        }
      },
    };
  },
  meta: {
    messages: {
      bare: "The web app can't translate English the server sends. Add the string to app/modules/text/lib/english/server-*.ts, and send its key with serverText.",
      english: "The SDK's refusalOf gives the server's English. Use refusalOf from app/modules/text/refusals.ts.",
    },
    schema: [],
    type: "problem",
  },
};

export { noBareServerText };

const THROWN = new Set(["cause", "caught", "error", "reason"]);
const RAW = new Set(["message", "messageText", "toString"]);
const UNWRAPPED = new Set(["ChainExpression", "ParenthesizedExpression", "TSAsExpression", "TSNonNullExpression"]);
const ERROR_CLASS = "CookoutError";
const NONE = 0;

function inner(node) {
  if (UNWRAPPED.has(node.type)) {
    return inner(node.expression);
  }
  return node;
}

function isThrown(node) {
  const named = inner(node);
  return named.type === "Identifier" && THROWN.has(named.name);
}

function keyOf(property) {
  if (property.type !== "Property") {
    return "";
  }
  return property.key.name ?? property.key.value;
}

function isNamed(node, name) {
  return node.type === "Identifier" && node.name === name;
}

function rawIn(pattern) {
  if (pattern.type !== "ObjectPattern") {
    return [];
  }
  return pattern.properties.filter((property) => RAW.has(keyOf(property)));
}

function readsRaw(node) {
  return node.init !== null && isThrown(node.init) && rawIn(node.id).length > NONE;
}

const noBareErrorText = {
  create(context) {
    function report(node) {
      context.report({ messageId: "raw", node });
    }
    return {
      CallExpression(node) {
        if (!isNamed(node.callee, "String")) {
          return;
        }
        for (const given of node.arguments.filter((each) => isThrown(each))) {
          report(given);
        }
      },
      MemberExpression(node) {
        if (isThrown(node.object) && RAW.has(node.property.name)) {
          report(node);
        }
      },
      NewExpression(node) {
        if (isNamed(node.callee, ERROR_CLASS)) {
          context.report({ messageId: "made", node });
        }
      },
      TemplateLiteral(node) {
        for (const expression of node.expressions.filter((each) => isThrown(each))) {
          report(expression);
        }
      },
      VariableDeclarator(node) {
        if (readsRaw(node)) {
          report(node.id);
        }
      },
    };
  },
  meta: {
    messages: {
      made: "An error the web app makes has only English. Say why with textOf from app/modules/text/index.ts.",
      raw: "What the browser or the SDK threw is in English. Use refusalOf from app/modules/text/refusals.ts.",
    },
    schema: [],
    type: "problem",
  },
};

export { noBareErrorText };

const PRINTERS = new Set(["printJsonLine", "printPrettyJson", "printStderrJsonLine"]);
const GLOBAL_OBJECTS = new Set(["global", "globalThis"]);

function propertyOf(node) {
  if (node.computed === true) {
    return node.property.value;
  }
  return node.property.name;
}

function isJson(node) {
  if (node.type === "Identifier") {
    return node.name === "JSON";
  }
  return (
    node.type === "MemberExpression" &&
    propertyOf(node) === "JSON" &&
    node.object.type === "Identifier" &&
    GLOBAL_OBJECTS.has(node.object.name)
  );
}

function isDestructuredStringify(node) {
  return (
    node.id.type === "ObjectPattern" &&
    node.init !== null &&
    isJson(node.init) &&
    node.id.properties.some((property) => property.type === "Property" && property.key.name === "stringify")
  );
}

const cliJsonOwner = {
  create(context) {
    function report(node) {
      context.report({ messageId: "json", node });
    }
    return {
      ImportSpecifier(node) {
        if (PRINTERS.has(node.imported.name)) {
          report(node);
        }
      },
      MemberExpression(node) {
        const name = propertyOf(node);
        if (PRINTERS.has(name) || (name === "stringify" && isJson(node.object))) {
          report(node);
        }
      },
      VariableDeclarator(node) {
        if (isDestructuredStringify(node) === true) {
          report(node);
        }
      },
    };
  },
  meta: {
    messages: {
      json: "Only app/modules/cli/lib/server/output.ts and output-lines.ts print JSON, so a person at a terminal never gets it. Print a result with answer, answered, printAnswer, printLine or printLines and its text form, and a stderr line with printNote or printErrorLine.",
    },
    schema: [],
    type: "problem",
  },
};

export { cliJsonOwner };

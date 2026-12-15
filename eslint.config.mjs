import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

/**
 * Custom ESLint rule preventing Client Components ("use client") and
 * browser-only hooks from importing server-only code inside `src/server`.
 */
const noServerImportInClient = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow importing modules from src/server inside Client Components.",
    },
    schema: [],
  },
  create(context) {
    let isClientFile = false;

    function isServerImportPath(sourceValue) {
      if (typeof sourceValue !== "string") return false;
      return (
        sourceValue === "@/server" ||
        sourceValue.startsWith("@/server/") ||
        /(^|[\\/])server([\\/]|$)/.test(sourceValue)
      );
    }

    function reportIfRestricted(node, sourceValue) {
      if (isClientFile && isServerImportPath(sourceValue)) {
        context.report({
          node,
          message:
            "Server-only modules in src/server/ cannot be imported into Client Components.",
        });
      }
    }

    return {
      Program(node) {
        const filename = context.filename || "";
        const normalizedPath = filename.replaceAll("\\", "/");
        if (normalizedPath.includes("/src/hooks/")) {
          isClientFile = true;
          return;
        }
        for (const stmt of node.body) {
          if (
            stmt.type === "ExpressionStatement" &&
            stmt.expression?.type === "Literal" &&
            stmt.expression.value === "use client"
          ) {
            isClientFile = true;
            break;
          }
          if (stmt.type !== "ExpressionStatement") {
            break;
          }
        }
      },
      ImportDeclaration(node) {
        reportIfRestricted(node, node.source?.value);
      },
      ImportExpression(node) {
        if (node.source?.type === "Literal") {
          reportIfRestricted(node, node.source.value);
        }
      },
      CallExpression(node) {
        if (
          node.callee?.type === "Identifier" &&
          node.callee.name === "require" &&
          node.arguments?.[0]?.type === "Literal"
        ) {
          reportIfRestricted(node, node.arguments[0].value);
        }
      },
    };
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  {
    plugins: {
      eduspark: {
        rules: {
          "no-server-in-client": noServerImportInClient,
        },
      },
    },
    rules: {
      "eduspark/no-server-in-client": "error",
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;

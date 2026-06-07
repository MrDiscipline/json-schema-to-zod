#!/usr/bin/env node
import { jsonSchemaToZod } from "./jsonSchemaToZod.js";
import { writeFileSync, mkdirSync, existsSync, readFileSync, realpathSync } from "fs";
import { dirname, join } from "path";
import { parseArgs, parseOrReadJSON, readPipe } from "./utils/cliTools.js";
import { JsonSchema, ZodVersion } from "./Types.js";

const params = {
  input: {
    shorthand: "i",
    value: "string",
    required:
      process.stdin.isTTY &&
      "input is required when no JSON or file path is piped",
    description: "JSON or a source file path. Required if no data is piped.",
  },
  output: {
    shorthand: "o",
    value: "string",
    description:
      "A file path to write to. If not supplied stdout will be used.",
  },
  name: {
    shorthand: "n",
    value: "string",
    description: "The name of the schema in the output.",
  },
  depth: {
    shorthand: "d",
    value: "number",
    description:
      "Maximum depth of recursion before falling back to z.any(). Defaults to 0.",
  },
  module: {
    shorthand: "m",
    value: ["esm", "cjs", "none"],
    description: "Module syntax; 'esm', 'cjs' or 'none'. Defaults to 'esm'.",
  },
  type: {
    shorthand: "t",
    value: "string",
    description: "The name of the (optional) inferred type export."
  },
  noImport: {
    shorthand: "ni",
    description: "Removes the `import { z } from 'zod';` or equivalent from the output."
  },
  withJsdocs: {
    shorthand: "wj",
    description: "Generate jsdocs off of the description property.",
  },
  zodVersion: {
    shorthand: "zv",
    value: "number",
    description: "Target Zod version: 3 or 4. Defaults to 4.",
  },
} as const;

function readPackageVersion(): string {
  let directory = dirname(realpathSync(process.argv[1] || __filename));

  for (let i = 0; i < 5; i++) {
    const packagePath = join(directory, "package.json");

    if (existsSync(packagePath)) {
      const version = JSON.parse(readFileSync(packagePath, "utf8")).version;

      if (version) {
        return version;
      }
    }

    directory = dirname(directory);
  }

  return "";
}

async function main() {
  const args = parseArgs(params, process.argv, true, readPackageVersion());
  const input = args.input || (await readPipe());
  const jsonSchema = parseOrReadJSON(input);
  const zodVersion = (args.zodVersion === 3 ? 3 : 4) as ZodVersion;
  const zodSchema = jsonSchemaToZod(jsonSchema as JsonSchema, {
    name: args.name,
    depth: args.depth,
    module: args.module || "esm",
    noImport: args.noImport,
    type: args.type,
    withJsdocs: args.withJsdocs,
    zodVersion,
  });

  if (args.output) {
    mkdirSync(dirname(args.output), { recursive: true });
    writeFileSync(args.output, zodSchema);
  } else {
    console.log(zodSchema);
  }
}

void main();

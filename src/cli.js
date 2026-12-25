#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { z } from "zod";
import { tools, run } from "./tools.js";
const [name, param] = process.argv.slice(2);
try {
  if (!name || name === "help")
    console.log(
      JSON.stringify(
        Object.fromEntries(
          Object.entries(tools).map(([key, t]) => [
            key,
            {
              description: t.description,
              schema: z.toJSONSchema(z.strictObject(t.input)),
            },
          ]),
        ),
        null,
        2,
      ),
    );
  else
    console.log(
      JSON.stringify(
        await run(
          name,
          JSON.parse(param === "-" ? readFileSync(0, "utf8") : param || "{}"),
        ),
        null,
        2,
      ),
    );
} catch (e) {
  console.error(JSON.stringify({ error: e.message }));
  process.exitCode = 1;
}

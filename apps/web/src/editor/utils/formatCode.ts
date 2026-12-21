import * as prettier from "prettier/standalone";
import htmlPlugin from "prettier/plugins/html";
import postcssPlugin from "prettier/plugins/postcss";

export async function formatCode(code: string, language: "html" | "css" | "json") {
  const source = code || "";

  if (language === "json") {
    return JSON.stringify(JSON.parse(source), null, 2);
  }

  if (language === "html") {
    return prettier.format(source, {
      parser: "html",
      plugins: [htmlPlugin, postcssPlugin],
      printWidth: 100,
    });
  }

  if (language === "css") {
    return prettier.format(source, {
      parser: "css",
      plugins: [postcssPlugin],
    });
  }

  return source;
}

// A build step for lit-html. It turns template strings into elements by
// assigning innerHTML, which Mozilla's linter reports in both store packages.
// The strings are the templates written in src/, never page data; this parses
// the same strings with DOMParser instead, in an inert document.
//
// Both edits must apply exactly once, so a lit-html release they no longer fit
// fails the build here. THIRD-PARTY.md records that the package is changed.

const EDITS = [
  // The wrapper is added before the Trusted Types policy, so what is parsed is
  // still a value that policy made.
  [
    /return void 0!==(\w+)\?\1\.createHTML\((\w+)\):\2\}/g,
    'const w="<template>"+$2+"</template>";return void 0!==$1?$1.createHTML(w):w}',
  ],
  [
    /static createElement\((\w+),(\w+)\)\{const (\w+)=\w+\.createElement\("template"\);return \3\.innerHTML=\1,\3\}/g,
    'static createElement($1,$2){return(new DOMParser).parseFromString($1,"text/html").querySelector("template")}',
  ],
];

/** lit-html's built file with both edits applied. */
export function patchLitHtml(code) {
  return EDITS.reduce((out, [pattern, replacement]) => {
    const found = out.match(pattern)?.length ?? 0;
    if (found !== 1) {
      throw new Error(
        `lit-html: expected one match for ${pattern}, found ${found}. Update scripts/lit-template-parser.mjs.`,
      );
    }
    return out.replace(pattern, replacement);
  }, code);
}

/** The same, as a Vite plugin. */
export function litTemplateParser() {
  return {
    name: "lit-template-parser",
    enforce: "pre",
    transform(code, id) {
      if (!/[\\/]node_modules[\\/]lit-html[\\/]lit-html\.js$/.test(id)) {
        return null;
      }
      return { code: patchLitHtml(code), map: null };
    },
  };
}

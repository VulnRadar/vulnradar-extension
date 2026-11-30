import type { Plugin } from "vite";

export function patchLitHtml(code: string): string;
export function litTemplateParser(): Plugin;

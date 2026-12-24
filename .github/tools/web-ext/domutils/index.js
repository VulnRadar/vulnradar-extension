// domutils 3 has advisories with no fixed 3.x, and domutils 4 dropped isTag.
// shortcut: remove this folder once web-ext pulls a cheerio on domutils 4.
export * from "domutils-patched";
export { isTag } from "domhandler";

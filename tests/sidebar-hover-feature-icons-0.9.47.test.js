import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
test("desktop sidebar collapses when idle and expands on hover/focus", () => {
  assert.match(css, /#sidebar\.sidebar \{[\s\S]*?flex: 0 0 78px !important/);
  assert.match(css, /#sidebar\.sidebar:hover,[\s\S]*?flex: 0 0 292px !important/);
  assert.match(css, /transition: width \.24s/);
});
test("feature navigation retains icon badges and labels when expanded", () => {
  assert.match(css, /#sidebar \.nav-group \.nav-icon \{[\s\S]*?width:31px/);
  assert.match(css, /nth-child\(6n\+6\)/);
  assert.match(html, /data-view="contacts"/);
  assert.match(html, /data-view="pipeline"/);
  assert.match(html, /data-view="academy"/);
});
test("mobile sidebar remains full width", () => {
  assert.match(css, /@media\(max-width:760px\)\{#sidebar\.sidebar\{width:275px!important/);
});

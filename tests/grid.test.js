import assert from "node:assert/strict";
import { test } from "node:test";
import { duplicateBlock, insertBlock, moveBlock, removeBlock, resizeBlock } from "../client/src/admin/editor/grid.ts";

const block = (id, span = 12) => ({ id, type: "divider", span, data: {} });
const rows = () => [
  { id: "r1", blocks: [block("a")] },
  { id: "r2", blocks: [block("b", 8), block("c", 4)] },
  { id: "r3", blocks: [block("d", 3), block("e", 3), block("f", 3), block("g", 3)] },
];
// "a12 | b8 c4" is easier to read than nested objects.
const show = (list) => list.map((r) => r.blocks.map((b) => b.id + b.span).join(" ")).join(" | ");

test("a new block becomes a row, or shares one equally", () => {
  assert.equal(show(insertBlock(rows(), block("x"), { kind: "row", index: 1 })), "a12 | x12 | b8 c4 | d3 e3 f3 g3");
  assert.equal(show(insertBlock(rows(), block("x"), { kind: "beside", rowId: "r1", index: 0 })), "x6 a6 | b8 c4 | d3 e3 f3 g3");
  assert.equal(show(insertBlock(rows(), block("x"), { kind: "beside", rowId: "r3", index: 0 })), show(rows()), "a full row stays as it is");
});

test("removing a block gives its space to the others, and empty rows disappear", () => {
  assert.equal(show(removeBlock(rows(), "c")), "a12 | b12 | d3 e3 f3 g3");
  assert.equal(show(removeBlock(rows(), "a")), "b8 c4 | d3 e3 f3 g3");
});

test("moving works in every direction", () => {
  const move = (id, target) => show(moveBlock(rows(), id, target));
  assert.equal(move("a", { kind: "row", index: 3 }), "b8 c4 | d3 e3 f3 g3 | a12");
  assert.equal(move("g", { kind: "row", index: 0 }), "g12 | a12 | b8 c4 | d4 e4 f4");
  assert.equal(move("a", { kind: "beside", rowId: "r2", index: 1 }), "b4 a4 c4 | d3 e3 f3 g3");
  assert.equal(move("b", { kind: "beside", rowId: "r2", index: 2 }), "a12 | c4 b8 | d3 e3 f3 g3", "keeps widths");
  assert.equal(move("d", { kind: "beside", rowId: "r3", index: 4 }), "a12 | b8 c4 | e3 f3 g3 d3");
  assert.equal(move("a", { kind: "beside", rowId: "r3", index: 0 }), show(rows()), "no room");
  assert.equal(move("a", { kind: "row", index: 0 }), show(rows()), "dropped where it was");
});

test("resizing moves columns between neighbours and respects the minimum", () => {
  assert.equal(show(resizeBlock(rows(), "r2", 0, 5)), "a12 | b5 c7 | d3 e3 f3 g3");
  assert.equal(show(resizeBlock(rows(), "r2", 0, 99)), "a12 | b9 c3 | d3 e3 f3 g3");
  assert.equal(show(resizeBlock(rows(), "r2", 1, 5)), show(rows()), "nothing to the right");
});

test("a copy lands right below the original", () => {
  assert.equal(show(duplicateBlock(rows(), "b", "copy")), "a12 | b8 c4 | copy12 | d3 e3 f3 g3");
});

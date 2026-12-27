// 이어 읽기(실제 Europe PMC 호출)와 합치기. 실행: node test-paging-merge.mjs
import assert from "node:assert/strict";
import { epmcSearch } from "./lib/sources.js"; import { mergeRecords } from "./lib/util.js";
const R = (o) => ({ 출처: ["pubmed"], ...o });
assert.equal(mergeRecords([[R({ 제목: "Reply", DOI: "10.1/a" }), R({ 제목: "Reply", DOI: "10.1/b" })]]).length, 2);
assert.equal(mergeRecords([[R({ 제목: "Reply", DOI: "10.1/a", PMID: "1" })], [R({ 제목: "Reply", PMID: "1" })], [R({ 제목: "Reply" })]]).length, 1);
assert.equal(mergeRecords([[R({ 제목: "X", PMID: "1" }), R({ 제목: "X", PMID: "2" })]]).length, 2);
const all = (await epmcSearch({ query: "semaglutide", max: 15 })).records.map((r) => r.제목);
const got = []; for (const o of [0, 5, 10]) got.push(...(await epmcSearch({ query: "semaglutide", max: 5, offset: o })).records.map((r) => r.제목));
assert.deepEqual(got, all); assert.equal(new Set(got).size > 12, true);
const end = await epmcSearch({ query: '"GV1001" AND "hTERT peptide"', max: 10, offset: 900 }); assert.equal(end.records.length, 0); assert.ok(end.total < 900);
console.log("ALL PASS");

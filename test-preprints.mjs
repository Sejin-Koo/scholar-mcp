// scholar_preprints_recent — 원 API 무응답이면 Europe PMC로 대신 찾는지(네트워크 없이 fetch 흉내). 실행: node test-preprints.mjs
process.env.SCHOLAR_HEDGE_MS = "50";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
const J = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { "content-type": "application/json" } });
let mode = "down", epmc = [], epmcOk = true;
const hang = (o) => new Promise((_, rej) => o.signal?.addEventListener("abort", () => rej(Object.assign(new Error("aborted"), { name: "AbortError" }))));
globalThis.fetch = async (url, o = {}) => {
  const u = new URL(url);
  if (u.hostname === "api.biorxiv.org") { if (mode === "down") throw new Error("connect ETIMEDOUT"); if (mode === "slow") await new Promise((r) => setTimeout(r, 200)); return J({ messages: [{ status: "ok", total: "1" }], collection: [{ doi: "10.1101/x", title: "Original", version: "1", server: "medrxiv", date: "2026-12-18", abstract: "a" }] }); }
  if (u.hostname === "www.ebi.ac.uk") { epmc.push(u.searchParams.get("query")); return epmcOk ? J({ hitCount: 322, resultList: { result: [{ source: "PPR", id: "PPR1", title: "Vaccine study", abstractText: "vaccine", doi: "10.64898/a", firstPublicationDate: "2026-12-18", pubYear: "2026", bookOrReportDetails: { publisher: "medRxiv" } }] } }) : J({}, 500); }
  return hang(o);
};
const { buildServer } = await import("./lib/server.js");
const server = buildServer(), client = new Client({ name: "t", version: "0" });
const [ct, st] = InMemoryTransport.createLinkedPair(); await server.connect(st); await client.connect(ct);
let fails = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++; };
const call = (a) => client.callTool({ name: "scholar_preprints_recent", arguments: a });
let r = await call({}), b = JSON.parse(r.content[0].text);
ok(!r.isError && b.요약.자료원 === "Europe PMC(대체)" && b.요약.전체건수 === 322 && b.논문.length === 1 && /응답하지 않아/.test(b.요약.대체안내) && b.요약.잘림 === true, "무응답 → 대체 결과와 안내");
ok(/^FIRST_PDATE:\[\d{4}-\d\d-\d\d TO \d{4}-\d\d-\d\d\] AND SRC:PPR AND PUBLISHER:"medRxiv"$/.test(epmc[0]), "검색식 " + epmc[0]);
r = await call({ keyword: "vaccine", server: "biorxiv" }); b = JSON.parse(r.content[0].text);
ok(!r.isError && /bioRxiv" AND \(TITLE:"vaccine" OR ABSTRACT:"vaccine"\)$/.test(epmc.at(-1)) && b.논문.length === 1, "키워드·서버 반영");
const n = epmc.length; r = await call({ category: "oncology" });
ok(r.isError && /category 없이/.test(r.content[0].text) && epmc.length === n, "분야 조건은 대체하지 않고 안내");
epmcOk = false; r = await call({}); ok(r.isError && /대체 경로\(Europe PMC\)도 실패/.test(r.content[0].text), "둘 다 실패면 오류"); epmcOk = true;
mode = "slow"; r = await call({}); b = JSON.parse(r.content[0].text); ok(!r.isError && !b.요약.자료원 && b.요약.API전체건수 === 1 && b.논문[0].제목 === "Original", "원 API가 늦게라도 오면 원 API 결과");
mode = "ok"; const k = epmc.length; r = await call({}); ok(!r.isError && epmc.length === k, "원 API가 바로 답하면 대체를 부르지 않음");
console.log(fails ? "FAILED " + fails : "ALL PASS"); process.exit(fails ? 1 : 0);

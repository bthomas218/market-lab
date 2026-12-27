import assert from "node:assert/strict";

const origin = new URL(process.argv[2]).origin;
const get = (path, options) => fetch(new URL(path, origin), {
  signal: AbortSignal.timeout(10000), redirect: "error", ...options
});
const home = await get("/");
assert.equal(home.status, 200);
const html = await home.text();
for (const ext of ["js", "css"]) {
  const asset = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)]
    .find(([, path]) => path.endsWith("." + ext));
  assert.ok(asset, "Missing " + ext);
  const response = await get(asset[1]);
  assert.equal(response.status, 200);
  assert.ok(response.headers.get("content-type")?.includes(ext === "js" ? "javascript" : "css"));
}
assert.deepEqual(await (await get("/api/health")).json(), {ok:true});
assert.equal((await get("/api/missing")).status, 404);
for (const assistant of ["tutor", "analyst", "economist"]) {
  for (const [source, status] of [[origin, 400], ["https://invalid.example", 403]]) {
    const response = await get("/api/" + assistant, {
      method: "POST", headers: {origin: source, "content-type":"application/json"}, body: "{}"
    });
    assert.equal(response.status, status, assistant + " from " + source);
  }
}
console.log("Smoke checks passed", origin);

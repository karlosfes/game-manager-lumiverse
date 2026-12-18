import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { requestId } from "../host/requestId.js";

test("Spindle supplies the request ID on hosts with frontend UUID support", () => {
    const ctx = {
        host: { capabilities: { "frontend-uuid-v1": 1 } },
        uuid: { v4: () => "from-spindle" }
    };
    assert.equal(requestId(ctx), "from-spindle");
    ctx.uuid.v4 = () => { throw new Error("inactive context"); };
    assert.throws(() => requestId(ctx), /inactive context/);
});

test("legacy hosts can correlate requests over HTTP without a UUID helper", () => {
    const ids = new Set();
    for (const ctx of [{}, {host:{capabilities:{"frontend-uuid-v1":1}}}, {host:{capabilities:{"uuid-v1":1}}}]) {
        for (let i=0; i<8; i++) {
            const id = requestId(ctx);
            assert.match(id, /^[a-f0-9]{32}$/);
            ids.add(id);
        }
    }
    assert.equal(ids.size, 24);
});

test("the shipped frontend, including dependencies, avoids the blocked browser UUID API", () => {
    const bundle = readFileSync(new URL("../../dist/frontend.js", import.meta.url), "utf8");
    assert.doesNotMatch(bundle, /\brandomUUID\b/);
    assert.match(bundle, /\.uuid\.v4\(\)/);
});

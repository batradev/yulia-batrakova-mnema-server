const test = require("node:test");
const assert = require("node:assert/strict");
const { generateCards, generateIllustration } = require("../src/generation");

const input = { native: "English", target: "French", words: ["wolf"] };
test("response matches input and extra fields cannot change deck", async t => {
  t.mock.method(global, "fetch", async (url, options) => {
    assert.ok(url.endsWith("/responses"));
    const body = JSON.parse(options.body);
    assert.equal(body.store, false);
    assert.equal(body.text.format.strict, true);
    const cards = [{ word: "wolf", translation: "loup", mnemonic_desc: "A wolf runs in a loop.", deck_id: 3 }];
    return Response.json({status:"completed",output:[{type:"message",content:[{type:"output_text",text:JSON.stringify({cards})}]}]});
  });
  const [c] = await generateCards(input);
  assert.equal(c.translation, "loup");
  assert.equal(c.deck_id, undefined);
  await assert.rejects(generateCards({...input, words:["dog"]}), /Invalid card/);
});
test("small WebP returned directly without fetching untrusted URLs", async t => {
  t.mock.method(global, "fetch", async (url, options) => {
    assert.ok(url.endsWith("/images/generations"));
    const body = JSON.parse(options.body);
    assert.equal(body.size, "816x816");
    assert.equal(body.quality, "low");
    assert.equal(body.output_format, "webp");
    return Response.json({data:[{b64_json:Buffer.from("RIFF....WEBP" + "a".repeat(40)).toString("base64")}]});
  });
  assert.equal((await generateIllustration({word:"wolf"})).length, 52);
});
test("provider error leaves key and body private", async t => {
  t.mock.method(global,"fetch", async () => Response.json({error:{message:"private",code:"insufficient_quota"}},{status:429}));
  await assert.rejects(generateCards(input), err => err.status===429 && !err.message.includes("private"));
});

const { cardsRequest, imageRequest } = require("./prompts/promptTemplate");

async function request(endpoint, body) {
  const response = await fetch("https://api.openai.com/v1/" + endpoint, {
    method: "POST",
    headers: { Authorization: "Bearer " + process.env.OPENAI_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(body), signal: AbortSignal.timeout(90000),
  });
  if (!response.ok) {
    const reason = (await response.json().catch(() => ({}))).error;
    const error = new Error("Generation request failed");
    error.status = response.status;
    error.code = reason?.code;
    error.param = reason?.param;
    throw error;
  }
  return response.json();
}

async function generateCards(input) {
  const result = await request("responses", cardsRequest(input));
  const text = result.output?.find(item => item.type === "message")?.content?.find(item => item.type === "output_text")?.text;
  if (!text || result.status !== "completed") throw new Error("Incomplete response");
  const { cards } = JSON.parse(text);
  if (!Array.isArray(cards) || cards.length !== input.words.length) throw new Error("Incomplete cards");
  return cards.map(({ word, translation, mnemonic_desc }, i) => {
    if (word !== input.words[i] || typeof translation !== "string" || !translation.trim() ||
        translation.length > 255 || typeof mnemonic_desc !== "string" || !mnemonic_desc.trim()) {
      throw new Error("Invalid card");
    }
    return { word, translation, mnemonic_desc };
  });
}

async function generateIllustration(card) {
  const result = await request("images/generations", imageRequest(card));
  const bytes = Buffer.from(result.data?.[0]?.b64_json || "", "base64");
  if (bytes.toString("ascii", 0, 4) !== "RIFF" || bytes.toString("ascii", 8, 12) !== "WEBP" || bytes.length < 32) {
    throw new Error("Invalid image");
  }
  return bytes;
}
module.exports = { generateCards, generateIllustration };

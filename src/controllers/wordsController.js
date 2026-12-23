const { randomUUID } = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");
const db = require("../db");
const { generateCards, generateIllustration } = require("../generation");

// This demo runs in one process. Don't start a second paid request on a double click.
const busy = new Set();
function withDeck(handler, paid = false) {
  return async (req, res) => {
    const user = req.user;
    const id = Number(req.params.deckId);
    if (String(user.id) !== req.params.userId || !Number.isSafeInteger(id) || id < 1) {
      return res.status(404).json({ error: "Deck not found." });
    }
    if (paid && busy.has(user.id)) return res.status(409).json({ error: "A request is already running. Try again shortly." });
    if (paid) busy.add(user.id);
    try {
      const deck = await db("decks").where({ id, user_id: user.id }).first();
      if (!deck) return res.status(404).json({ error: "Deck not found." });
      return await handler(req, res, deck);
    } catch (err) {
      console.error("Card request failed", err.status, err.code, err.param);
      const limited = err.status === 429;
      res.status(limited ? 429 : 502).json({
        error: limited ? "Demo generation limit reached. Try again later." : "Could not finish your cards. Please try again.",
      });
    } finally {
      if (paid) busy.delete(user.id);
    }
  };
}

const addWords = withDeck(async (req, res, deck) => {
  const { words } = req.body;
  const userId = req.user.id;
  if (!Array.isArray(words) || !words.length || words.length > 15 ||
      words.some(w => typeof w !== "string" || !w.trim() || w.length > 100)) {
    return res.status(400).json({ error: "Enter 1–15 words or short phrases, up to 100 characters each." });
  }
  if (!req.user.is_admin) {
    const { count } = await db("words").join("decks", "decks.id", "words.deck_id")
      .where("decks.user_id", userId).count("words.id as count").first();
    if (Number(count) + words.length > 15) {
      return res.status(403).json({ error: "The demo allows 15 cards. You have " + Math.max(0, 15 - count) + " left." });
    }
  }
  const language = id => db("languages").where({ id }).first("name");
  const [native, target, interests, professions] = await Promise.all([
    language(deck.native_language_id), language(deck.target_language_id),
    db("users_interests").join("interests", "users_interests.interest_id", "interests.id")
      .where("users_interests.user_id", userId).limit(5).pluck("interests.name"),
    db("users_professions").join("professions", "users_professions.profession_id", "professions.id")
      .where("users_professions.user_id", userId).limit(3).pluck("professions.name"),
  ]);
  const cards = await generateCards({
    native: native.name, target: target.name, interests, professions, words: words.map(w => w.trim()),
  });
  await db("words").insert(cards.map(card => ({ ...card, deck_id: deck.id })));
  res.json({ message: "Words processed successfully" });
}, true);

async function illustrate(card) {
  if (card.image_path) return card.image_path;
  const bytes = await generateIllustration(card);
  const name = randomUUID() + ".webp";
  const filename = path.join(__dirname, "../../server_assets", name);
  const url = process.env.BACKEND_URL + "/server_assets/" + name;
  await fs.writeFile(filename, bytes, { flag: "wx" });
  try {
    const updated = await db("words").where({ id: card.id, deck_id: card.deck_id }).update({ image_path: url });
    if (!updated) throw new Error("Card removed");
  } catch (err) {
    await fs.unlink(filename).catch(() => {});
    throw err;
  }
  return url;
}

const generateImages = withDeck(async (req, res, deck) => {
  const { words } = req.body;
  if (!Array.isArray(words) || !words.length || words.length > 5 ||
      words.some(w => !Number.isSafeInteger(w?.id) || w.id < 1)) {
    return res.status(400).json({ error: "Select 1–5 cards." });
  }
  const cards = await db("words").where({ deck_id: deck.id }).whereIn("id", words.map(w => w.id));
  if (cards.length !== words.length) return res.status(400).json({ error: "Choose distinct cards from this deck." });
  const results = await Promise.allSettled(cards.map(illustrate));
  const failed = results.find(r => r.status === "rejected");
  if (failed) throw failed.reason;
  res.json({ data: cards.map((card, i) => ({ word: card.word, imagePath: results[i].value })) });
}, true);

const getWords = withDeck(async (req, res, deck) => {
  if (!["results", "visuals"].includes(req.query.type)) return res.status(400).json({ error: "Invalid card view." });
  res.json(await db("words").where({ deck_id: deck.id }).orderBy("id")
    .select("id", "word", "translation", "mnemonic_desc", "image_path"));
});

module.exports = { addWords, generateImages, getWords };

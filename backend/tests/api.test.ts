import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { resetDb } from "./helpers.js";

const app = createApp();

async function register(username: string) {
  const res = await request(app).post("/api/auth/register").send({ username, email: `${username}@test.dev`, password: "secret123" });
  expect(res.status).toBe(201);
  return res.body.token as string;
}

beforeAll(resetDb);

describe("auth", () => {
  it("registers, rejects duplicates, logs in and reads /me", async () => {
    const token = await register("alice");
    const dup = await request(app).post("/api/auth/register").send({ username: "ALICE", email: "x@test.dev", password: "secret123" });
    expect(dup.status).toBe(409);
    const bad = await request(app).post("/api/auth/login").send({ login: "alice", password: "nope" });
    expect(bad.status).toBe(401);
    const ok = await request(app).post("/api/auth/login").send({ login: "alice@test.dev", password: "secret123" });
    expect(ok.status).toBe(200);
    const me = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
    expect(me.body.user.username).toBe("alice");
  });

  it("validates registration input", async () => {
    const res = await request(app).post("/api/auth/register").send({ username: "a b", email: "nope", password: "1" });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.details)).toEqual(expect.arrayContaining(["username", "email", "password"]));
  });
});

describe("game sessions", () => {
  it("lets a guest play classic and protects the session with its key", async () => {
    const created = await request(app).post("/api/sessions").send({ mode: "classic" });
    expect(created.status).toBe(201);
    const { session, accessKey } = created.body;
    expect(session.currentItem).toBe("Rock");

    const stranger = await request(app).post(`/api/sessions/${session.id}/answers`).send({ text: "paper" });
    expect(stranger.status).toBe(403);

    const win = await request(app).post(`/api/sessions/${session.id}/answers`).set("x-session-key", accessKey).send({ text: "paper" });
    expect(win.body.answer.result).toBe("WIN");
    expect(win.body.session.currentItem).toBe("Paper");

    const repeat = await request(app).post(`/api/sessions/${session.id}/answers`).set("x-session-key", accessKey).send({ text: "Rocks" });
    expect(repeat.body.answer.result).toBe("INVALID");

    const lose = await request(app).post(`/api/sessions/${session.id}/answers`).set("x-session-key", accessKey).send({ text: "ant" });
    expect(lose.body.answer.result).toBe("LOSE");
    expect(lose.body.session.status).toBe("LOST");

    const after = await request(app).post(`/api/sessions/${session.id}/answers`).set("x-session-key", accessKey).send({ text: "fire" });
    expect(after.status).toBe(400);

    // Finished games are publicly viewable.
    const view = await request(app).get(`/api/sessions/${session.id}`);
    expect(view.body.session.answers).toHaveLength(3);
    expect(view.body.session.accessKey).toBeUndefined();
  });

  it("records stats and leaderboard for logged-in players", async () => {
    const token = await register("bob");
    const auth = { Authorization: `Bearer ${token}` };
    const { body } = await request(app).post("/api/sessions").set(auth).send({ mode: "classic" });
    const id = body.session.id;
    for (const text of ["paper", "scissors", "fire"]) {
      const r = await request(app).post(`/api/sessions/${id}/answers`).set(auth).send({ text });
      expect(r.body.answer.result).toBe("WIN");
    }
    await request(app).post(`/api/sessions/${id}/answers`).set(auth).send({ text: "pebble" });

    const lb = await request(app).get("/api/leaderboard?mode=classic");
    expect(lb.body.entries[0]).toMatchObject({ rank: 1, username: "bob", score: 3 });

    const profile = await request(app).get("/api/users/bob");
    expect(profile.body.user.statistics).toMatchObject({ gamesPlayed: 1, bestScore: 3, totalAnswers: 4 });
    const history = await request(app).get("/api/users/bob/history");
    expect(history.body.items[0]).toMatchObject({ score: 3, status: "LOST" });
  });

  it("runs Infinite Craft with inventory checks and manual finish", async () => {
    const { body } = await request(app).post("/api/sessions").send({ mode: "craft" });
    const key = body.accessKey;
    const id = body.session.id;
    const r1 = await request(app).post(`/api/sessions/${id}/answers`).set("x-session-key", key).send({ a: "Water", b: "Fire" });
    expect(r1.body.answer.data).toMatchObject({ result: "Steam", isNew: true });
    const bad = await request(app).post(`/api/sessions/${id}/answers`).set("x-session-key", key).send({ a: "Dragon", b: "Fire" });
    expect(bad.status).toBe(400);
    const end = await request(app).post(`/api/sessions/${id}/end`).set("x-session-key", key);
    expect(end.body.session.status).toBe("FINISHED");
  });

  it("enforces bigger-only rule in Small to Large", async () => {
    const { body } = await request(app).post("/api/sessions").send({ mode: "scale" });
    const key = body.accessKey;
    const id = body.session.id;
    const up = await request(app).post(`/api/sessions/${id}/answers`).set("x-session-key", key).send({ text: "car" });
    expect(up.body.answer.result).toBe("WIN");
    const down = await request(app).post(`/api/sessions/${id}/answers`).set("x-session-key", key).send({ text: "mouse" });
    expect(down.body.answer.result).toBe("LOSE");
  });

  it("character battle costs a life on loss and keeps the opponent", async () => {
    const { body } = await request(app).post("/api/sessions").send({ mode: "battle" });
    const key = body.accessKey;
    const id = body.session.id;
    const lose = await request(app).post(`/api/sessions/${id}/answers`).set("x-session-key", key).send({ text: "Gollum" });
    expect(lose.body.answer.result).toBe("LOSE");
    expect(lose.body.session.state.lives).toBe(2);
    expect(lose.body.session.currentItem).toBe("Pac-Man");
    const invalid = await request(app).post(`/api/sessions/${id}/answers`).set("x-session-key", key).send({ text: "my neighbour" });
    expect(invalid.body.answer.result).toBe("INVALID");
  });

  it("rejects unknown chaos personalities and modes", async () => {
    expect((await request(app).post("/api/sessions").send({ mode: "chaos", options: { personality: "nobody" } })).status).toBe(400);
    expect((await request(app).post("/api/sessions").send({ mode: "nope" })).status).toBe(404);
  });

  it("starts an RPG with an intro turn and applies state changes", async () => {
    const { body } = await request(app).post("/api/sessions").send({ mode: "rpg" });
    expect(body.session.answers[0].turn).toBe(0);
    const r = await request(app).post(`/api/sessions/${body.session.id}/answers`).set("x-session-key", body.accessKey).send({ text: "search the bushes" });
    expect(r.body.answer.result).toBe("STORY");
    expect(r.body.session.state.turn).toBe(1);
    expect(r.body.session.state.inventory.length).toBe(1);
  });
});

describe("community", () => {
  it("creates custom games, toggles likes and plays them", async () => {
    const token = await register("carol");
    const auth = { Authorization: `Bearer ${token}` };
    expect((await request(app).post("/api/custom-games").send({ title: "x" })).status).toBe(401);

    const created = await request(app).post("/api/custom-games").set(auth).send({ title: "Zoo Fight", description: "Animals!", startItem: "Mouse", rule: "Only animals allowed." });
    expect(created.status).toBe(201);
    const id = created.body.game.id;

    const like = await request(app).post(`/api/custom-games/${id}/like`).set(auth);
    expect(like.body).toEqual({ liked: true, likesCount: 1 });
    const likeAgain = await request(app).post(`/api/custom-games/${id}/like`).set(auth);
    expect(likeAgain.body.likesCount).toBe(1);

    const list = await request(app).get("/api/custom-games?sort=popular").set(auth);
    expect(list.body.items[0]).toMatchObject({ id, likedByMe: true, likesCount: 1 });

    const play = await request(app).post("/api/sessions").send({ customGameId: id });
    expect(play.body.session.currentItem).toBe("Mouse");
    const ruleBreak = await request(app).post(`/api/sessions/${play.body.session.id}/answers`).set("x-session-key", play.body.accessKey).send({ text: "nuke" });
    expect(ruleBreak.body.answer.result).toBe("INVALID");
    const ok = await request(app).post(`/api/sessions/${play.body.session.id}/answers`).set("x-session-key", play.body.accessKey).send({ text: "cat" });
    expect(ok.body.answer.result).toBe("WIN");

    const unlike = await request(app).delete(`/api/custom-games/${id}/like`).set(auth);
    expect(unlike.body).toEqual({ liked: false, likesCount: 0 });

    const other = await register("dave");
    expect((await request(app).delete(`/api/custom-games/${id}`).set({ Authorization: `Bearer ${other}` })).status).toBe(403);
    expect((await request(app).delete(`/api/custom-games/${id}`).set(auth)).status).toBe(204);
  });
});

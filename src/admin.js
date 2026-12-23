// The owner's overview: who has an account and how far each person has got.
// Only counts, dates and test scores are read. Essays, notes and answers are never sent.

// The owner is whoever holds the username in the ADMIN_USERNAME setting. Nobody is, until it is set.
export const isAdmin = (env, u) => !!env.ADMIN_USERNAME && u.username === env.ADMIN_USERNAME.trim().toLowerCase();

export async function overview(db, env, now = Date.now()) {
  const [users, counts, tests, asked] = await db.batch([
    db.prepare('SELECT id, username, display_name, created_at FROM users ORDER BY created_at'),
    db.prepare(`SELECT user_id,
        SUM(key >= 'task:' AND key < 'task;' AND value IS NOT NULL) AS tasks,
        SUM(key >= 'ahead:' AND key < 'ahead;' AND EXISTS (SELECT 1 FROM items t WHERE t.user_id = items.user_id AND t.key = 'task:' || substr(items.key, 7) AND t.value = items.value)) AS ahead,
        MAX(updated_at) AS saved
      FROM items GROUP BY user_id`),
    db.prepare(`SELECT user_id, json_extract(value, '$.title') AS title, json_extract(value, '$.score') AS score, json_extract(value, '$.ts') AS ts
      FROM items WHERE key >= 'attempt:' AND key < 'attempt;' AND value IS NOT NULL AND json_valid(value)`),
    db.prepare("SELECT count FROM throttle WHERE key = 'ask:all' AND reset_at >= ?").bind(now),
  ]);
  const byUser = new Map(counts.results.map((r) => [r.user_id, r])), taken = new Map();
  for (const t of tests.results) taken.set(t.user_id, [...(taken.get(t.user_id) || []), { title: String(t.title || 'Test'), score: Number(t.score) || 0, ts: Number(t.ts) || 0 }]);
  return {
    users: users.results.map((u) => {
      const c = byUser.get(u.id), mine = (taken.get(u.id) || []).sort((a, b) => b.ts - a.ts);
      return { id: u.id, owner: isAdmin(env, u), username: u.username, name: u.display_name, joined: u.created_at, saved: c?.saved ?? null, tasks: c?.tasks ?? 0, ahead: c?.ahead ?? 0, tests: mine.length, recent: mine.slice(0, 5) };
    }),
    signupOpen: !!env.SIGNUP_CODE,
    ask: !!env.ANTHROPIC_API_KEY,
    asked: asked.results[0]?.count ?? 0,
  };
}

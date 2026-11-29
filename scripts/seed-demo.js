// 시연용 예시 데이터를 계정 하나에 넣는다 (내용은 scripts/demo-data.js)
//   넣기:   node scripts/seed-demo.js <이메일> [--monday=YYYY-MM-DD]
//   지우기: node scripts/seed-demo.js <이메일> --remove
// - 그 계정에 원래 있던 데이터는 건드리지 않는다. 같은 이름의 과목이 이미 있으면 그 과목을 그대로 쓴다
// - 넣은 행의 ID를 .seed-demo.json에 적어 두고, 지울 때는 그 ID만 지운다 (다시 넣으면 전에 넣은 것을 먼저 지운다)
// - --monday를 안 주면 오늘과 가장 가까운 월요일 기준으로 날짜를 맞춘다
require("dotenv").config({ quiet: true });
const fs = require("fs");
const path = require("path");
const pool = require("../db");
const demo = require("./demo-data");

const MANIFEST = path.join(__dirname, "..", ".seed-demo.json");
const readManifest = () =>
  fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, "utf8")) : {};
const writeManifest = (m) => fs.writeFileSync(MANIFEST, JSON.stringify(m, null, 2) + "\n");

// 지우는 순서: 다른 표를 가리키는 쪽부터 (메일 후보 → 할 일 → 메모 → 일정 → 과목. 시간표는 과목과 함께 지워진다)
const TABLES = [
  ["inbox_items", "item_id"],
  ["tasks", "task_id"],
  ["voice_memos", "memo_id"],
  ["events", "event_id"],
  ["subjects", "subject_id"],
];

async function removeSeed(conn, userId, ids = {}) {
  let n = 0;
  for (const [table, pk] of TABLES) {
    const list = (ids[table] || []).map(Number).filter(Number.isInteger);
    if (!list.length) continue;
    const [r] = await conn.query(`DELETE FROM ${table} WHERE user_id = ? AND ${pk} IN (?)`, [
      userId,
      list,
    ]);
    n += r.affectedRows;
  }
  // 기록 파일이 없어져도 다시 넣을 수 있게, 표시가 남는 행은 표시로도 지운다
  const [e] = await conn.query(
    "DELETE FROM events WHERE user_id = ? AND provider = 'google' AND external_id LIKE ?",
    [userId, "demo\\_gcal\\_%"],
  );
  const [i] = await conn.query("DELETE FROM inbox_items WHERE user_id = ? AND external_id LIKE ?", [
    userId,
    "demo\\_gmail\\_%",
  ]);
  return n + e.affectedRows + i.affectedRows;
}

async function insertSeed(conn, userId, monday) {
  const data = demo.build(monday);
  const ids = Object.fromEntries(TABLES.map(([t]) => [t, []]));

  // 과목 + 시간표 (같은 이름 과목이 있으면 그대로 쓰고 시간표도 손대지 않는다)
  const [have] = await conn.query("SELECT subject_id, name FROM subjects WHERE user_id = ?", [
    userId,
  ]);
  const subjectId = {};
  for (const s of data.subjects) {
    const old = have.find((x) => x.name === s.name);
    if (old) {
      subjectId[s.key] = old.subject_id;
      continue;
    }
    const [r] = await conn.query(
      "INSERT INTO subjects (user_id, name, professor, color) VALUES (?, ?, NULL, ?)",
      [userId, s.name, s.color],
    );
    subjectId[s.key] = r.insertId;
    ids.subjects.push(r.insertId);
    for (const [dow, start, end, room] of s.schedules) {
      await conn.query(
        "INSERT INTO schedules (subject_id, day_of_week, start_time, end_time, room) VALUES (?, ?, ?, ?, ?)",
        [r.insertId, dow, start, end, room],
      );
    }
  }

  // 음성 메모
  const memoId = {};
  for (const m of data.memos) {
    const [r] = await conn.query(
      "INSERT INTO voice_memos (user_id, subject_id, memo_type, transcript, summary, duration_sec, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [
        userId,
        m.subject ? subjectId[m.subject] : null,
        m.type,
        m.transcript,
        m.summary,
        m.sec,
        m.at,
      ],
    );
    memoId[m.key] = r.insertId;
    ids.voice_memos.push(r.insertId);
  }

  // 할 일
  const taskId = {};
  for (const t of data.tasks) {
    const [r] = await conn.query(
      "INSERT INTO tasks (user_id, subject_id, memo_id, title, due_at, priority, status, source, external_id, completed_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [
        userId,
        t.subject ? subjectId[t.subject] : null,
        t.memo ? memoId[t.memo] : null,
        t.title,
        t.due,
        t.priority,
        t.status,
        t.source,
        t.ext || null,
        t.done || null,
        t.created,
      ],
    );
    taskId[t.key] = r.insertId;
    ids.tasks.push(r.insertId);
  }

  // 일정 (구글에서 온 것처럼 보이는 일정은 external_id에 demo_gcal_ 표시)
  let g = 0;
  for (const e of data.events) {
    const [r] = await conn.query(
      "INSERT INTO events (user_id, provider, external_id, title, start_at, end_at, location) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [
        userId,
        e.provider,
        e.provider === "google" ? `demo_gcal_${++g}` : null,
        e.title,
        e.start,
        e.end,
        e.location,
      ],
    );
    ids.events.push(r.insertId);
  }

  // 받은 편지함 (메일 후보)
  let n = 0;
  for (const it of data.inbox) {
    const [r] = await conn.query(
      "INSERT INTO inbox_items (user_id, provider, external_id, sender, subject, received_at, subject_id, ai_title, ai_due_at, summary, status, task_id) VALUES (?, 'gmail', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [
        userId,
        `demo_gmail_${++n}`,
        it.sender,
        it.subject,
        it.received,
        it.subjectKey ? subjectId[it.subjectKey] : null,
        it.title,
        it.due,
        it.summary,
        it.status,
        it.task ? taskId[it.task] : null,
      ],
    );
    ids.inbox_items.push(r.insertId);
  }
  return ids;
}

(async () => {
  const args = process.argv.slice(2);
  const email = args.find((a) => !a.startsWith("--"));
  const remove = args.includes("--remove");
  const mondayArg = (args.find((a) => a.startsWith("--monday=")) || "").slice(9);
  if (!email)
    throw new Error("사용법: node scripts/seed-demo.js <이메일> [--monday=YYYY-MM-DD] [--remove]");
  if (
    mondayArg &&
    (!/^\d{4}-\d{2}-\d{2}$/.test(mondayArg) || new Date(mondayArg + "T12:00:00Z").getUTCDay() !== 1)
  )
    throw new Error("--monday에는 월요일 날짜를 YYYY-MM-DD로 적어 주세요");

  const [[user]] = await pool.query("SELECT user_id, user_name FROM users WHERE email = ?", [
    email,
  ]);
  if (!user) throw new Error("그 이메일의 계정이 없어요. 먼저 회원가입을 해 주세요");

  const manifest = readManifest();
  const before = manifest[user.user_id];
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const removed = await removeSeed(conn, user.user_id, before?.ids);
    if (remove) {
      await conn.commit();
      delete manifest[user.user_id];
      writeManifest(manifest);
      console.log(`예시 데이터를 지웠어요: ${user.user_name}님 계정에서 ${removed}행`);
      return;
    }
    const monday = mondayArg || demo.nearestMonday(pool.kst().slice(0, 10));
    const ids = await insertSeed(conn, user.user_id, monday);
    await conn.commit();
    manifest[user.user_id] = { monday, seeded_at: pool.kst(), ids };
    writeManifest(manifest);
    const c = (t) => ids[t].length;
    console.log(`예시 데이터를 넣었어요: ${user.user_name}님 계정 · 기준 월요일 ${monday}`);
    console.log(
      `  과목 ${c("subjects")} · 메모 ${c("voice_memos")} · 할 일 ${c("tasks")} · 일정 ${c("events")} · 메일 후보 ${c("inbox_items")}` +
        (removed ? ` (전에 넣은 ${removed}행은 지웠어요)` : ""),
    );
    console.log(`  지우려면: node scripts/seed-demo.js <이메일> --remove`);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
})()
  .catch((e) => {
    console.error("예시 데이터 작업 실패:", e.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());

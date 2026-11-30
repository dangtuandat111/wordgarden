import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';

const base = process.env.TEST_URL;
const database = new URL(process.env.DATABASE_URL || 'postgresql://invalid');
assert.equal(base, 'http://localhost:3321');
assert.equal(database.hostname, '127.0.0.1'); assert.equal(database.port, '55435'); assert.equal(database.pathname, '/dictionary_test');
const db = new PrismaClient();
const created = new Set();
let foreignUser;
async function request(path, method = 'GET', body, headers = {}) {
  const response = await fetch(`${base}/api/${path}`, { method, headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...headers }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  return { status: response.status, data: await response.json() };
}
const input = (term, sentence = '') => ({ term, definition: '', folderId: null, content: { sentence, notes: 'Keep capture notes.', sourceUrl: 'https://example.test/reading' } });
async function save(plan) {
  const result = await request('entries/batch', 'POST', { entries: plan.items.map(item => item.input) });
  assert.equal(result.status, 201);
  for (const entry of result.data.entries) created.add(entry.id);
  return result.data;
}
try {
  assert.equal((await request('me')).data.localMode, true);
  const local = await db.user.findUniqueOrThrow({ where: { email: 'local@wordgarden.local' } });
  const countBefore = await db.entry.count({ where: { userId: local.id } });
  const split = await request('prepare', 'POST', input('blue car', 'A blue car passed.'));
  assert.equal(split.status, 200);
  assert.deepEqual(split.data.items.map(item => item.input.term), ['blue', 'car']);
  assert.ok(split.data.items.every(item => item.input.definition));
  assert.equal(await db.entry.count({ where: { userId: local.id } }), countBefore, 'Preparation must never save cards');
  assert.equal((await request('entries', 'POST', input('blue car'))).status, 422);
  assert.equal(await db.entry.count({ where: { userId: local.id } }), countBefore);
  const saved = await save(split.data); assert.equal(saved.created, 2);
  assert.ok(saved.entries.every(entry => entry.content.capture.selection === 'blue car' && entry.content.notes === 'Keep capture notes.' && entry.content.sentence === 'A blue car passed.'));
  const duplicate = await save(split.data); assert.equal(duplicate.created, 0); assert.equal(duplicate.skipped, 2);

  const past = await request('prepare', 'POST', input('restocked', 'He restocked the shelves.'));
  assert.equal(past.data.items[0].input.term, 'restock');
  const pastSaved = await save(past.data); assert.equal(pastSaved.created, 1);
  assert.equal(pastSaved.entries[0].content.capture.surface, 'restocked');
  const practice = await request('practice', 'POST', { timezone: 'Asia/Hovd' });
  assert.equal(practice.status, 200);
  const question = await db.practiceQuestion.findFirstOrThrow({ where: { entryId: pastSaved.entries[0].id } });
  assert.equal(question.prompt, 'He _____ the shelves.');
  assert.equal((await request(`practice/${question.id}/answer`, 'POST', { answer: 'restock' })).data.correct, true);

  const phrase = await request('prepare', 'POST', input('took off', 'The plane took off.'));
  assert.equal(phrase.data.items.length, 1); assert.equal(phrase.data.items[0].input.term, 'take off');
  assert.equal(phrase.data.items[0].kind, 'phrase');
  assert.ok(phrase.data.items[0].input.content.dictionary.entries[0].meanings[0].definitions.length > 1);
  assert.equal((await save(phrase.data)).created, 1);
  const noun = await request('prepare', 'POST', input('saw', 'I used a saw.'));
  const verb = await request('prepare', 'POST', input('saw', 'I saw a bird.'));
  assert.equal(noun.data.items[0].input.term, 'saw'); assert.equal(verb.data.items[0].input.term, 'see');
  const manualMode = await request('prepare', 'POST', { ...input('high school'), mode: 'words' });
  assert.deepEqual(manualMode.data.items.map(item => item.input.term), ['high', 'school']);
  const whole = await request('prepare', 'POST', { ...input('blue car'), mode: 'whole' });
  assert.equal(whole.data.items.length, 1);
  assert.equal((await request('prepare', 'POST', input(Array(31).fill('a').join(' ')))).status, 400);
  assert.equal((await request('prepare', 'POST', input('x'.repeat(201)))).status, 400);
  assert.equal((await request('prepare', 'POST', input('blue car'), { Origin: 'https://untrusted.test' })).status, 403);
  const beforeInvalid = await db.entry.count({ where: { userId: local.id } });
  assert.equal((await request('entries/batch', 'POST', { entries: [input('valid'), input('')] })).status, 400);
  assert.equal(await db.entry.count({ where: { userId: local.id } }), beforeInvalid, 'Invalid batches must not partially write');
  foreignUser = await db.user.create({ data: { email: 'capture-foreign@example.test', name: 'Test only' } });
  const foreignFolder = await db.folder.create({ data: { userId: foreignUser.id, name: 'Private fixture' } });
  assert.equal((await request('entries/batch', 'POST', { entries: [{ ...input('valid'), folderId: foreignFolder.id }] })).status, 400);

  const extensionId = 'a'.repeat(32), headers = { 'x-wordgarden-extension': extensionId, Origin: `chrome-extension://${extensionId}` };
  const connection = await request('extension/connect', 'POST', {}, headers);
  const authHeaders = { ...headers, Authorization: `Bearer ${connection.data.token}` };
  const pending = await request('extension/save', 'POST', input('blue car'), authHeaders);
  assert.equal(pending.status, 200); assert.equal(pending.data.requiresReview, true);
  assert.equal(await db.entry.count({ where: { userId: local.id } }), beforeInvalid);
  const captured = await request('extension/save', 'POST', input('𝐌𝐚𝐫𝐤𝐞𝐭'), authHeaders);
  assert.equal(captured.status, 201); created.add(captured.data.id);
  const capture = await db.entry.findUniqueOrThrow({ where: { id: captured.data.id } });
  assert.equal(capture.term, 'market'); assert.equal(capture.content.capture.selection, '𝐌𝐚𝐫𝐤𝐞𝐭');
  const legacy = await db.entry.create({ data: { userId: local.id, term: '𝐓𝐫𝐞𝐞', normalizedTerm: '𝐭𝐫𝐞𝐞', definition: 'Legacy fixture meaning.', content: { notes: 'Retain this legacy card.' } } });
  created.add(legacy.id);
  const legacyPlan = await request('prepare', 'POST', input('tree'));
  const legacyDuplicate = await save(legacyPlan.data);
  assert.equal(legacyDuplicate.created, 0); assert.equal(legacyDuplicate.skipped, 1);
  assert.equal((await request('entries', 'POST', input('tree'))).status, 409);
  assert.equal((await request('extension/save', 'POST', input('tree'), authHeaders)).data.duplicate, true);
  assert.equal((await db.entry.findUniqueOrThrow({ where: { id: legacy.id } })).term, '𝐓𝐫𝐞𝐞');

  const backup = await request('export?format=json');
  const item = backup.data.entries.find(entry => entry.id === saved.entries[0].id);
  await request(`entries/${item.id}`, 'DELETE', {}); created.delete(item.id);
  const restored = await request('import', 'POST', { format: 'wordgarden', version: 1, entries: [item] });
  assert.equal(restored.data.created, 1);
  const roundTrip = await db.entry.findFirstOrThrow({ where: { userId: local.id, term: item.term } });
  created.add(roundTrip.id);
  assert.deepEqual(roundTrip.content.capture, item.content.capture);
  assert.deepEqual(roundTrip.content.dictionary, item.content.dictionary);
  console.log('Capture preparation smoke passed: no-write preview, base forms, context ambiguity, lexical phrases, split/override, atomic batch/duplicates, limits/auth, extension handoff, inflection practice, JSON provenance.');
} finally {
  // This user exists only in the guarded disposable database.
  const local = await db.user.findUnique({ where: { email: 'local@wordgarden.local' } });
  if (local) await db.practiceSession.deleteMany({ where: { userId: local.id } });
  for (const id of created) if (id) await db.entry.deleteMany({ where: { id } });
  if (foreignUser) await db.user.delete({ where: { id: foreignUser.id } });
  await db.$disconnect();
}

/**
 * Science Island – game host + class leaderboard
 * Lives in Extensions → Apps Script of the "Science Island Leaderboard (private)" Google Sheet.
 * Deployed as a Web app (Execute as: Me, Who has access: Anyone).
 *
 * Version 3 (Dec 2026):
 * - Adds private Semester 2 tracking columns (Y to AG): Units 4, 5 and 6.
 *   The Semester 1 columns (O to X) are not changed. getBoard() still never sends tracking to students.
 * - Adds the extra columns to the sheet by itself the first time it runs. No student rows are moved.
 *
 * Version 2 (4 Dec 2026):
 * - Private answer-tracking columns for the teacher only.
 * - Scores never go down: medals, crystals, labs, cards, graphs, level and minutes keep the highest value seen.
 *
 * How to update: open the Sheet → Extensions → Apps Script → replace all of Code.gs with this file → Save →
 * Deploy → Manage deployments → pencil (edit) → Version: New version → Deploy. The web app link stays the same.
 */
const FOLDER_ID = '1Jk-AHPFMeB62aG1g_HoEQeCW1zfLIs5b';
const GAME_FILE = 'science-island-live.html';
const SHEET = 'Scores';
const HEAD = ['Player ID','Name','Class','Level','Rank','Crystals','Medals','Lab reports','Scientist cards','Graphs','Coins','Minutes played','Last played','Hide (type TRUE to remove)',
 'Answers correct','Answers wrong','First-try correct %','Unit 0 %','Unit 1 %','Unit 2 %','Unit 3 %','Weakest unit','Rushed answers %','Average seconds per answer',
 'S2 answers correct','S2 answers wrong','S2 first-try correct %','Unit 4 %','Unit 5 %','Unit 6 %','S2 weakest unit','S2 rushed answers %','S2 average seconds per answer'];
const HIDE_COL = 13;    // 0-based index of the Hide column
const TRACK_FROM = 14;  // 0-based index of the first Semester 1 tracking column (O)
const TRACK2_FROM = 24; // 0-based index of the first Semester 2 tracking column (Y)
const KEEP_MAX = [3, 5, 6, 7, 8, 9, 11]; // level, crystals, medals, labs, cards, graphs, minutes

/** Opens the game, or returns the leaderboard as data for the GitHub website (?api=board). */
function doGet(e) {
  if (e && e.parameter && e.parameter.api === 'board') return json_({ data: getBoard() });
  const files = DriveApp.getFolderById(FOLDER_ID).getFilesByName(GAME_FILE);
  let newest = null;
  while (files.hasNext()) {
    const f = files.next();
    if (!f.isTrashed() && (!newest || f.getLastUpdated() > newest.getLastUpdated())) newest = f;
  }
  if (!newest) return HtmlService.createHtmlOutput('<p>The game file was not found.</p>');
  return HtmlService.createHtmlOutput(newest.getBlob().getDataAsString('UTF-8'))
    .setTitle('Science Island')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover');
}

/** Receives one student's scores from the GitHub website. */
function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    return json_({ data: submitScore(d) });
  } catch (err) {
    return json_({ error: 'bad request' });
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function sheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) { sh = ss.insertSheet(SHEET); sh.appendRow(HEAD); sh.setFrozenRows(1); }
  // Make room for the new columns at the right-hand side, without moving any student data.
  if (sh.getMaxColumns() < HEAD.length) sh.insertColumnsAfter(sh.getMaxColumns(), HEAD.length - sh.getMaxColumns());
  // Add the new column titles once.
  if (sh.getLastColumn() < HEAD.length) sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]);
  return sh;
}

/** Saves one student's latest scores. */
function submitScore(d) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = sheet_();
    const n = sh.getLastRow() - 1;
    const ids = n > 0 ? sh.getRange(2, 1, n, 1).getValues().map(r => String(r[0])) : [];
    const main = [clean_(d.id, 24), clean_(d.name, 16), clean_(d.cls, 8).toUpperCase(), num_(d.level), clean_(d.rank, 12),
      num_(d.crystals), num_(d.medals), num_(d.labs), num_(d.cards), num_(d.graphs), num_(d.coins), num_(d.minutes), new Date()];
    if (!main[0] || !main[1]) return false;
    const track = [num_(d.correct), num_(d.wrong), pct_(d.firstTryPct), pct_(d.u0Pct), pct_(d.u1Pct), pct_(d.u2Pct), pct_(d.u3Pct),
      clean_(d.weakUnit, 8), pct_(d.fastPct), dec_(d.avgSec)];
    const track2 = [num_(d.s2Correct), num_(d.s2Wrong), pct_(d.s2FirstTryPct), pct_(d.u4Pct), pct_(d.u5Pct), pct_(d.u6Pct),
      clean_(d.s2WeakUnit, 8), pct_(d.s2FastPct), dec_(d.s2AvgSec)];
    const i = ids.indexOf(main[0]);
    if (i < 0) { sh.appendRow(main.concat([false], track, track2)); return true; }

    const old = sh.getRange(i + 2, 1, 1, HEAD.length).getValues()[0];
    KEEP_MAX.forEach(k => { main[k] = Math.max(Number(old[k]) || 0, main[k]); });
    if (Number(old[3]) > num_(d.level)) main[4] = String(old[4]); // keep the rank that matches the kept level
    sh.getRange(i + 2, 1, 1, main.length).setValues([main]); // the Hide column is not touched
    // Tracking: only replace it when this device has answered at least as many questions as before.
    const oldCount = (Number(old[TRACK_FROM]) || 0) + (Number(old[TRACK_FROM + 1]) || 0);
    if (track[0] + track[1] >= oldCount) sh.getRange(i + 2, TRACK_FROM + 1, 1, track.length).setValues([track]);
    // Semester 2 tracking works the same way, in its own columns. Older game versions send nothing here, so it is skipped.
    const oldCount2 = (Number(old[TRACK2_FROM]) || 0) + (Number(old[TRACK2_FROM + 1]) || 0);
    if (d.s2Correct != null && track2[0] + track2[1] >= oldCount2) sh.getRange(i + 2, TRACK2_FROM + 1, 1, track2.length).setValues([track2]);
    return true;
  } finally {
    lock.releaseLock();
  }
}

/** Leaderboard rows. Player IDs and answer tracking are never sent to students. */
function getBoard() {
  const sh = sheet_();
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, TRACK_FROM).getValues()
    .filter(r => r[1] && String(r[HIDE_COL]).toUpperCase() !== 'TRUE')
    .map(r => ({ name: String(r[1]), cls: String(r[2]), level: Number(r[3]) || 0, rank: String(r[4]),
      crystals: Number(r[5]) || 0, medals: Number(r[6]) || 0, labs: Number(r[7]) || 0, cards: Number(r[8]) || 0, graphs: Number(r[9]) || 0 }));
}

function clean_(s, n) { return String(s == null ? '' : s).replace(/[<>]/g, '').replace(/^[=+\-@]+/, '').trim().slice(0, n); }
function num_(x) { x = Number(x); return isFinite(x) ? Math.max(0, Math.min(99999, Math.round(x))) : 0; }
function pct_(x) { if (x === '' || x == null) return ''; x = Number(x); return isFinite(x) ? Math.max(0, Math.min(100, Math.round(x))) : ''; }
function dec_(x) { if (x === '' || x == null) return ''; x = Number(x); return isFinite(x) ? Math.max(0, Math.min(999, Math.round(x * 10) / 10)) : ''; }

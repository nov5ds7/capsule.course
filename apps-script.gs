// Google Sheet backend. Sheet > Extensions > Apps Script > paste > Deploy > Web app
// (Execute as: Me, Access: Anyone). Copy the /exec URL into config.js.
// After editing: Deploy > Manage deployments > Edit > New version.
//
// Tab "Responses"   : one row per chapter rating (detailed log).
// Tab "Submissions" : one row per student submission (summary + one column per chapter).

var OPTIONS = ["Weak", "Avg", "Strong", "Confident"];
var PCT = { "Weak": 0.25, "Avg": 0.5, "Strong": 0.75, "Confident": 1 };
var SUBJECTS = ["Physics", "Chemistry", "Mathematics"];
var FIXED = ["Name", "Batch", "Campus", "Roll No.", "Date and time of submission",
             "Average of all the three subjects", "Overall Physics", "Overall Chemistry", "Overall Mathematics"];

function getSheet_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

// Most frequent option; on a tie the lower (more cautious) option wins.
function overall_(values) {
  if (!values.length) return "";
  var best = "", bestN = 0;
  OPTIONS.forEach(function (o) {
    var n = values.filter(function (v) { return v === o; }).length;
    if (n > bestN) { best = o; bestN = n; }
  });
  return best;
}

function doPost(e) {
  var d = JSON.parse(e.postData.contents);
  var now = new Date();
  var entries = d.entries || [];

  // ---- Tab 1: Responses (one row per chapter) ----
  var log = getSheet_("Responses");
  if (log.getLastRow() === 0) log.appendRow(["Timestamp", "Name", "Batch", "Campus", "College ID", "Subject", "Chapter", "Strength"]);
  var rows = entries.map(function (x) { return [now, d.name, d.batch, d.campus, d.rollNo, x.subject, x.chapter, x.strength]; });
  if (rows.length) log.getRange(log.getLastRow() + 1, 1, rows.length, 8).setValues(rows);

  // ---- Tab 2: Submissions (one row per student) ----
  var sh = getSheet_("Submissions");
  if (sh.getLastRow() === 0) sh.appendRow(FIXED);

  // Chapter columns, in the order sent by the page: "Subject: Chapter"
  var order = d.chapterOrder && d.chapterOrder.length ? d.chapterOrder : entries;
  var header = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), FIXED.length)).getValues()[0];
  order.forEach(function (c) {
    var name = c.subject + ": " + c.chapter;
    if (header.indexOf(name) === -1) {
      sh.getRange(1, header.length + 1).setValue(name);
      header.push(name);
    }
  });
  sh.getRange(1, 1, 1, header.length).setFontWeight("bold");

  var bySubject = { Physics: [], Chemistry: [], Mathematics: [] };
  var row = new Array(header.length).fill("");
  entries.forEach(function (x) {
    if (bySubject[x.subject]) bySubject[x.subject].push(x.strength);
    var i = header.indexOf(x.subject + ": " + x.chapter);
    if (i !== -1) row[i] = x.strength;
  });
  var ov = SUBJECTS.map(function (s) { return overall_(bySubject[s]); });
  var pcts = ov.filter(function (o) { return o; }).map(function (o) { return PCT[o]; });
  var avg = pcts.length ? pcts.reduce(function (a, b) { return a + b; }, 0) / pcts.length : "";

  row[0] = d.name; row[1] = d.batch; row[2] = d.campus; row[3] = d.rollNo; row[4] = now;
  row[5] = avg; row[6] = ov[0]; row[7] = ov[1]; row[8] = ov[2];

  var r = sh.getLastRow() + 1;
  sh.getRange(r, 1, 1, row.length).setValues([row]);
  sh.getRange(r, 5).setNumberFormat("dd-mmm-yyyy hh:mm");
  sh.getRange(r, 6).setNumberFormat("0.0%");
  format_(sh, header);
  formatLog_(log);
  return ContentService.createTextOutput("ok");
}

// ---------- Colours ----------
var SUBJ_COLOR = { Physics: "#1a73e8", Chemistry: "#188038", Mathematics: "#e37400" };
var STRENGTH_BG = { "Weak": "#f4c7c3", "Avg": "#fce8b2", "Strong": "#b7e1cd", "Confident": "#57bb8a" };

function subjectOf_(h) {
  if (h === "Overall Physics" || h.indexOf("Physics:") === 0) return "Physics";
  if (h === "Overall Chemistry" || h.indexOf("Chemistry:") === 0) return "Chemistry";
  if (h === "Overall Mathematics" || h.indexOf("Mathematics:") === 0) return "Mathematics";
  return "";
}

function strengthRules_(range) {
  return OPTIONS.map(function (o) {
    return SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo(o).setBackground(STRENGTH_BG[o]).setRanges([range]).build();
  });
}

function format_(sh, header) {
  var lastCol = header.length, maxRows = Math.max(sh.getMaxRows() - 1, 1);
  var hdr = sh.getRange(1, 1, 1, lastCol);
  hdr.setFontColor("#ffffff").setFontWeight("bold").setVerticalAlignment("middle")
     .setHorizontalAlignment("center").setWrap(true).setBackground("#37474f");
  header.forEach(function (h, i) {
    var s = subjectOf_(h);
    if (s) sh.getRange(1, i + 1).setBackground(SUBJ_COLOR[s]);
    if (h === FIXED[5]) sh.getRange(1, i + 1).setBackground("#6a1b9a");
  });
  sh.setRowHeight(1, 60);
  sh.setFrozenRows(1);
  sh.setFrozenColumns(4);
  sh.getRange(2, 5, maxRows, 1).setHorizontalAlignment("center");
  sh.getRange(2, 6, maxRows, lastCol - 5).setHorizontalAlignment("center");
  sh.setColumnWidth(1, 160);
  sh.setColumnWidths(2, 3, 90);
  sh.setColumnWidth(5, 150);
  sh.setColumnWidths(6, 4, 110);
  if (lastCol > 9) sh.setColumnWidths(10, lastCol - 9, 120);

  var rules = strengthRules_(sh.getRange(2, 7, maxRows, lastCol - 6));
  rules.push(SpreadsheetApp.newConditionalFormatRule()
    .setGradientMinpointWithValue("#f4c7c3", SpreadsheetApp.InterpolationType.NUMBER, "0.25")
    .setGradientMidpointWithValue("#fce8b2", SpreadsheetApp.InterpolationType.NUMBER, "0.625")
    .setGradientMaxpointWithValue("#57bb8a", SpreadsheetApp.InterpolationType.NUMBER, "1")
    .setRanges([sh.getRange(2, 6, maxRows, 1)]).build());
  sh.setConditionalFormatRules(rules);
}

function formatLog_(log) {
  var maxRows = Math.max(log.getMaxRows() - 1, 1);
  log.getRange(1, 1, 1, 8).setBackground("#37474f").setFontColor("#ffffff").setFontWeight("bold");
  log.setFrozenRows(1);
  log.setConditionalFormatRules(strengthRules_(log.getRange(2, 8, maxRows, 1)));
}

// Optional: run once from the editor to colour the existing sheets without a new submission.
function formatNow() {
  var sh = getSheet_("Submissions");
  if (sh.getLastRow() > 0) format_(sh, sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]);
  var log = getSheet_("Responses");
  if (log.getLastRow() > 0) formatLog_(log);
}

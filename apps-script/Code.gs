/**
 * Sổ lưu bút – Google Apps Script backend
 *
 * Cách cài đặt:
 *  1. Tạo 1 Google Sheet mới → Extensions (Tiện ích mở rộng) → Apps Script.
 *  2. Dán toàn bộ file này vào Code.gs → Save.
 *  3. Chạy hàm `setup` 1 lần (chọn setup → Run) để cấp quyền và tạo sheet "Wishes".
 *  4. Deploy → New deployment → Type: Web app
 *       - Execute as: Me
 *       - Who has access: Anyone
 *     → Copy "Web app URL" (dạng https://script.google.com/macros/s/.../exec)
 *  5. Dán URL đó vào hằng số WISHES_API_URL trong app.js.
 *
 * Mỗi lần sửa code này phải Deploy → Manage deployments → Edit → Version: New version.
 *
 * Ẩn lời chúc spam: ghi "x" vào cột "Ẩn" của dòng đó trong Sheet.
 */

const SHEET_NAME = 'Wishes';
const HEADERS = ['Thời gian', 'Tên', 'Lời chúc', 'Ẩn'];
const MAX_NAME = 80;
const MAX_TEXT = 1000;
const MAX_LIST = 200;

function setup() {
  getSheet_();
}

/** GET → trả về danh sách lời chúc (mới nhất trước) */
function doGet() {
  const sheet = getSheet_();
  const lastRow = sheet.getLastRow();
  let wishes = [];

  if (lastRow > 1) {
    const rows = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
    wishes = rows
      .filter((r) => r[1] && r[2] && !String(r[3]).trim())
      .map((r) => ({
        name: String(r[1]),
        text: String(r[2]),
        time: r[0] instanceof Date ? r[0].toISOString() : String(r[0]),
      }))
      .reverse()
      .slice(0, MAX_LIST);
  }

  return json_({ ok: true, wishes });
}

/** POST (body JSON dạng text/plain) → thêm 1 lời chúc */
function doPost(e) {
  let data;
  try {
    data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return json_({ ok: false, error: 'Dữ liệu không hợp lệ' });
  }

  // Honeypot chống bot: field "website" phải rỗng
  if (data.website) return json_({ ok: true });

  const name = clean_(data.name, MAX_NAME);
  const text = clean_(data.text, MAX_TEXT);
  if (!name || !text) {
    return json_({ ok: false, error: 'Vui lòng nhập tên và lời chúc' });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    getSheet_().appendRow([new Date(), name, text, '']);
  } finally {
    lock.releaseLock();
  }

  return json_({ ok: true, wish: { name, text } });
}

/* ---------------- helpers ---------------- */

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.setColumnWidth(3, 450);
  }
  return sheet;
}

/** Cắt độ dài + chặn công thức (=, +, -, @) bị Sheet hiểu là formula */
function clean_(value, maxLen) {
  let s = String(value == null ? '' : value).trim().slice(0, maxLen);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

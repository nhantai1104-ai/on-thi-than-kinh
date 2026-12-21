// Kiểm tra dữ liệu bài học:  node tools/check.js
// - Các đáp án trong 1 câu phải dài gần bằng nhau (mặc định: dài nhất ≤ 1,2 × ngắn nhất)
// - Mỗi câu có đúng 4 đáp án, chỉ số đáp án đúng hợp lệ
// - Đáp án đúng không được là đáp án dài nhất một cách rõ rệt
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const RATIO = Number(process.env.RATIO || 1.2);
const dir = path.join(__dirname, "..", "data");
const lessons = [];
const ctx = { addLesson: (l) => lessons.push(l), LESSONS: [], window: {} };
vm.createContext(ctx);
for (const f of fs.readdirSync(dir).filter((f) => /^bai-\d+\.js$/.test(f)).sort()) {
  vm.runInContext(fs.readFileSync(path.join(dir, f), "utf8"), ctx, { filename: f });
}

let bad = 0;
for (const l of lessons) {
  (l.tn || []).forEach((q, i) => {
    const len = q.o.map((s) => [...s].length);
    const mx = Math.max(...len), mn = Math.min(...len);
    const errs = [];
    if (q.o.length !== 4) errs.push("không đủ 4 đáp án");
    if (!(q.a >= 0 && q.a < q.o.length)) errs.push("chỉ số đáp án sai");
    if (mx / mn > RATIO) errs.push(`độ dài lệch ${mn}–${mx} ký tự (tỉ lệ ${(mx / mn).toFixed(2)})`);
    if (len[q.a] === mx && mx - [...len].sort((a, b) => b - a)[1] > 6) errs.push("đáp án đúng dài nhất rõ rệt");
    if (errs.length) { bad++; console.log(`${l.id} câu ${i + 1}: ${errs.join("; ")}`); }
  });
  const rk = [0, 0, 0, 0];
  (l.tn || []).forEach((q) => { const len = q.o.map((s) => [...s].length); rk[[...len].sort((a, b) => b - a).indexOf(len[q.a])]++; });
  console.log(`${l.id}: ${l.tn.length} câu trắc nghiệm, ${l.the.length} flashcard, ${l.phan.length} phần · vị trí độ dài đáp án đúng (dài nhất→ngắn nhất): ${rk.join("/")}`);
  if (rk[0] > l.tn.length * 0.45 || rk[3] > l.tn.length * 0.45) console.log(`  ⚠ ${l.id}: đáp án đúng thường dài nhất/ngắn nhất – nên cân lại`);
}
console.log(bad ? `\n${bad} câu cần sửa.` : "\nTất cả đạt.");
process.exit(bad ? 1 : 0);

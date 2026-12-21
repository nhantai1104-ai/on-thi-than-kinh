/* Danh sách bài môn Thần kinh.
   Khi soạn xong 1 bài: tạo data/bai-XX.js rồi thêm file: "bai-XX.js" vào dòng tương ứng.
   Nếu có Test Blue-print, thêm hieu / vd (số câu mức Hiểu / Vận dụng) vào từng dòng và điền window.EXAM. */
window.LESSON_DATA = {};
function addLesson(l) { window.LESSON_DATA[l.id] = l; }

window.EXAM = null; // ví dụ: { tong: 30, hieu: 9, vd: 21, diem: "0,33 điểm/câu" }

window.LESSONS_INDEX = [
  { so: 1, ten: "Khám 12 dây thần kinh sọ", file: "bai-01.js" }
];

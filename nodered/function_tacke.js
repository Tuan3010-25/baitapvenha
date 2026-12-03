// Thuật toán: đọc ?min=, kiểm tra đầu vào, lọc, sắp xếp giảm dần,
// rồi thống kê tổng, trung bình và người có money cao nhất.
const all = [
  {name: "Nghiêm Văn Tuấn", money: 500},
  {name: "Cốp", money: 123},
  {name: "David", money: 456},
  {name: "Linh", money: 789},
  {name: "Minh", money: 320}
];

msg.headers = {"Content-Type": "application/json; charset=utf-8"};

// 1. Đọc tham số min (mặc định 0 = lấy tất cả)
const q = (msg.req && msg.req.query) || {};
const min = (q.min === undefined || q.min === "") ? 0 : Number(q.min);

// 2. Kiểm tra đầu vào
if (isNaN(min)) {
  msg.statusCode = 400;
  msg.payload = {ok: 0, msg: "Tham số min phải là một số"};
  return msg;
}

// 3. Lọc rồi sắp xếp giảm dần theo money
const dssv = all.filter(s => s.money >= min).sort((a, b) => b.money - a.money);

// 4. Thống kê
const tong = dssv.reduce((t, s) => t + s.money, 0);

// 5. Trả kết quả
msg.statusCode = 200;
msg.payload = {
  ok: 1,
  msg: "thành công",
  dssv: dssv,
  tong: tong,
  trungbinh: dssv.length ? Math.round(tong / dssv.length) : 0,
  caonhat: dssv.length ? dssv[0].name : null
};
return msg;

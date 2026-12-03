const $ = id => document.getElementById(id);
const fmt = n => Number(n).toLocaleString("vi-VN") + " đ";

async function loadData() {
  const min = $("min").value || 0;
  $("status").className = "";
  $("status").textContent = "Đang gọi API...";
  try {
    // Đường dẫn tương đối -> cùng origin -> Nginx proxy sang Node-RED (không CORS/Mixed Content)
    const res = await fetch(`/api/tacke?min=${encodeURIComponent(min)}`);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    $("raw").textContent = JSON.stringify(data, null, 2);
    if (data.ok !== 1) throw new Error(data.msg || "API báo lỗi");

    $("status").textContent = "Kết quả: " + data.msg;
    const tb = $("tbl").querySelector("tbody");
    tb.innerHTML = "";
    data.dssv.forEach((sv, i) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td>${i + 1}</td><td></td><td>${fmt(sv.money)}</td>`;
      tr.children[1].textContent = sv.name;
      tb.appendChild(tr);
    });
    $("tbl").hidden = false;
    $("sum").hidden = false;
    $("sum").textContent = `Tổng: ${fmt(data.tong)} · Trung bình: ${fmt(data.trungbinh)} · Cao nhất: ${data.caonhat}`;
  } catch (e) {
    $("status").className = "err";
    $("status").textContent = "Lỗi: " + e.message;
    $("tbl").hidden = true; $("sum").hidden = true;
  }
}
$("btn").addEventListener("click", loadData);
loadData();

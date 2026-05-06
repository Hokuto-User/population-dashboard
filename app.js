// ---- 都道府県マスター（コード → 名前） ----
var PREFECTURES = [
  { code: "01", name: "北海道" }, { code: "02", name: "青森県" },
  { code: "03", name: "岩手県" }, { code: "04", name: "宮城県" },
  { code: "05", name: "秋田県" }, { code: "06", name: "山形県" },
  { code: "07", name: "福島県" }, { code: "08", name: "茨城県" },
  { code: "09", name: "栃木県" }, { code: "10", name: "群馬県" },
  { code: "11", name: "埼玉県" }, { code: "12", name: "千葉県" },
  { code: "13", name: "東京都" }, { code: "14", name: "神奈川県" },
  { code: "15", name: "新潟県" }, { code: "16", name: "富山県" },
  { code: "17", name: "石川県" }, { code: "18", name: "福井県" },
  { code: "19", name: "山梨県" }, { code: "20", name: "長野県" },
  { code: "21", name: "岐阜県" }, { code: "22", name: "静岡県" },
  { code: "23", name: "愛知県" }, { code: "24", name: "三重県" },
  { code: "25", name: "滋賀県" }, { code: "26", name: "京都府" },
  { code: "27", name: "大阪府" }, { code: "28", name: "兵庫県" },
  { code: "29", name: "奈良県" }, { code: "30", name: "和歌山県" },
  { code: "31", name: "鳥取県" }, { code: "32", name: "島根県" },
  { code: "33", name: "岡山県" }, { code: "34", name: "広島県" },
  { code: "35", name: "山口県" }, { code: "36", name: "徳島県" },
  { code: "37", name: "香川県" }, { code: "38", name: "愛媛県" },
  { code: "39", name: "高知県" }, { code: "40", name: "福岡県" },
  { code: "41", name: "佐賀県" }, { code: "42", name: "長崎県" },
  { code: "43", name: "熊本県" }, { code: "44", name: "大分県" },
  { code: "45", name: "宮崎県" }, { code: "46", name: "鹿児島県" },
  { code: "47", name: "沖縄県" }
];

// ---- グローバル変数 ----
var allData = [];
var barChart = null;
var pieChart = null;

// ---- 起動 ----
document.addEventListener("DOMContentLoaded", function() {
  populateDropdown();
  initMap();
  document.getElementById("prefecture-select").addEventListener("change", function() {
    if (this.value) selectPrefecture(this.value);
  });
  document.getElementById("filter-type").addEventListener("change", onFilterChange);
  document.getElementById("sort-order").addEventListener("change", onFilterChange);
});

// ---- ドロップダウンに都道府県を追加 ----
function populateDropdown() {
  var select = document.getElementById("prefecture-select");
  PREFECTURES.forEach(function(p) {
    var opt = document.createElement("option");
    opt.value = p.code;
    opt.textContent = p.name;
    select.appendChild(opt);
  });
}

// ---- 都道府県選択 ----
function selectPrefecture(code) {
  // 地図のハイライト
  d3.selectAll(".pref-path").classed("selected", false);
  d3.selectAll(".pref-path[data-code='" + code + "']").classed("selected", true);

  // ドロップダウン同期
  document.getElementById("prefecture-select").value = code;

  // データ読み込み
  fetch("data/prefectures/" + code + ".json")
    .then(function(r) {
      if (!r.ok) throw new Error("404");
      return r.json();
    })
    .then(function(json) {
      allData = json.municipalities;
      var prefName = json.prefecture;
      showDashboard(prefName);
      // フィルター・ソートをリセットしてから描画
      document.getElementById("filter-type").value = "all";
      document.getElementById("sort-order").value = "desc";
      onFilterChange();
    })
    .catch(function() {
      alert("データが見つかりません: " + code + ".json");
    });
}

// ---- ダッシュボードを表示 ----
function showDashboard(prefName) {
  document.getElementById("placeholder").style.display = "none";
  document.getElementById("dashboard").style.display = "block";
  document.getElementById("dashboard-title").textContent = prefName + " 市区町村別人口";

  // グラフを破棄（都道府県切り替え時に再生成するため）
  if (barChart) { barChart.destroy(); barChart = null; }
  if (pieChart) { pieChart.destroy(); pieChart = null; }
}

// ---- 日本地図初期化（D3 + TopoJSON） ----
function initMap() {
  var svg = d3.select("#map-svg");
  var projection = d3.geoMercator()
    .center([136.5, 37.2])
    .scale(950)
    .translate([250, 210]);
  var geoPath = d3.geoPath().projection(projection);

  d3.json("https://cdn.jsdelivr.net/gh/dataofjapan/land@master/japan.topojson")
    .then(function(topology) {
      document.getElementById("map-loading").style.display = "none";
      document.getElementById("map-hint").style.display = "block";

      var features = topojson.feature(topology, topology.objects.japan).features;

      svg.selectAll("path.pref-path")
        .data(features)
        .join("path")
        .attr("class", "pref-path")
        .attr("d", geoPath)
        .attr("data-code", function(d) {
          // TopoJSON の nam_ja プロパティで都道府県コードを逆引き
          var namJa = d.properties.nam_ja;
          var found = PREFECTURES.find(function(p) { return p.name === namJa; });
          return found ? found.code : "";
        })
        .on("mouseover", function(event, d) {
          if (!d3.select(this).classed("selected")) {
            d3.select(this).classed("hovered", true);
          }
        })
        .on("mouseout", function() {
          d3.select(this).classed("hovered", false);
        })
        .on("click", function(event, d) {
          var namJa = d.properties.nam_ja;
          var found = PREFECTURES.find(function(p) { return p.name === namJa; });
          if (found) selectPrefecture(found.code);
        })
        .append("title")
        .text(function(d) { return d.properties.nam_ja || ""; });
    })
    .catch(function() {
      document.getElementById("map-loading").textContent = "地図の読み込みに失敗しました（ドロップダウンをご利用ください）";
    });
}

// ---- フィルター・ソート変更時 ----
function onFilterChange() {
  if (!allData.length) return;

  var filterType = document.getElementById("filter-type").value;
  var sortOrder  = document.getElementById("sort-order").value;

  var filtered = allData.filter(function(item) {
    return filterType === "all" || item.type === filterType;
  });

  filtered.sort(function(a, b) {
    if (sortOrder === "desc") return b.population - a.population;
    if (sortOrder === "asc")  return a.population - b.population;
    return a.name.localeCompare(b.name, "ja");
  });

  updateSummaryCards(filtered);

  if (!barChart) { renderBarChart(filtered); }
  else           { updateBarChart(filtered); }

  if (!pieChart) { renderPieChart(filtered); }
  else           { updatePieChart(filtered); }

  renderTable(filtered);
}

// ---- サマリーカード ----
function updateSummaryCards(data) {
  if (!data.length) {
    ["total-population","total-municipalities","max-city","min-city"]
      .forEach(function(id) { document.getElementById(id).textContent = "-"; });
    return;
  }
  var total   = data.reduce(function(s, x) { return s + x.population; }, 0);
  var maxItem = data.reduce(function(a, b) { return a.population > b.population ? a : b; });
  var minItem = data.reduce(function(a, b) { return a.population < b.population ? a : b; });
  document.getElementById("total-population").textContent    = total.toLocaleString() + " 人";
  document.getElementById("total-municipalities").textContent = data.length + " 市区町村";
  document.getElementById("max-city").textContent = maxItem.name + "（" + maxItem.population.toLocaleString() + "人）";
  document.getElementById("min-city").textContent = minItem.name + "（" + minItem.population.toLocaleString() + "人）";
}

// ---- 棒グラフ 初期描画 ----
function renderBarChart(data) {
  var ctx = document.getElementById("bar-chart").getContext("2d");
  barChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: data.map(function(x) { return x.name; }),
      datasets: [{
        label: "人口（人）",
        data: data.map(function(x) { return x.population; }),
        backgroundColor: data.map(function(x) { return typeColor(x.type); }),
        borderRadius: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: function(c) { return " " + c.parsed.y.toLocaleString() + " 人"; } } }
      },
      scales: {
        x: { ticks: { font: { size: 10 }, maxRotation: 60 } },
        y: { ticks: { callback: function(v) { return v >= 10000 ? (v/10000)+"万" : v; } } }
      }
    }
  });
}

// ---- 棒グラフ 更新 ----
function updateBarChart(data) {
  barChart.data.labels = data.map(function(x) { return x.name; });
  barChart.data.datasets[0].data = data.map(function(x) { return x.population; });
  barChart.data.datasets[0].backgroundColor = data.map(function(x) { return typeColor(x.type); });
  barChart.update();
}

// ---- 円グラフ 初期描画 ----
function renderPieChart(data) {
  var groups = {};
  data.forEach(function(x) { groups[x.type] = (groups[x.type] || 0) + x.population; });
  var types = Object.keys(groups);
  var ctx = document.getElementById("pie-chart").getContext("2d");
  pieChart = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: types,
      datasets: [{
        data: types.map(function(t) { return groups[t]; }),
        backgroundColor: types.map(function(t) { return typeColor(t); }),
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "right" },
        tooltip: {
          callbacks: {
            label: function(c) {
              var total = c.dataset.data.reduce(function(a,b){return a+b;},0);
              return " " + c.parsed.toLocaleString() + " 人 (" + ((c.parsed/total)*100).toFixed(1) + "%)";
            }
          }
        }
      }
    }
  });
}

// ---- 円グラフ 更新 ----
function updatePieChart(data) {
  var groups = {};
  data.forEach(function(x) { groups[x.type] = (groups[x.type] || 0) + x.population; });
  var types = Object.keys(groups);
  pieChart.data.labels = types;
  pieChart.data.datasets[0].data = types.map(function(t) { return groups[t]; });
  pieChart.data.datasets[0].backgroundColor = types.map(function(t) { return typeColor(t); });
  pieChart.update();
}

// ---- テーブル描画 ----
function renderTable(data) {
  var maxPop = allData.reduce(function(m,x){ return Math.max(m, x.population); }, 0);
  var totalAll = allData.reduce(function(s,x){ return s + x.population; }, 0);
  var tbody = document.getElementById("table-body");
  tbody.innerHTML = "";
  data.forEach(function(item, i) {
    var share = ((item.population / totalAll) * 100).toFixed(2);
    var barW  = Math.round((item.population / maxPop) * 120);
    var tr = document.createElement("tr");
    tr.innerHTML =
      "<td>" + (i + 1) + "</td>" +
      "<td>" + item.name + "</td>" +
      "<td><span class='badge badge-" + item.type + "'>" + item.type + "</span></td>" +
      "<td>" + item.population.toLocaleString() + "</td>" +
      "<td><div class='share-bar'>" +
        "<div class='share-bar-inner' style='width:" + barW + "px'></div>" +
        "<span class='share-text'>" + share + "%</span>" +
      "</div></td>";
    tbody.appendChild(tr);
  });
}

// ---- 種別カラー ----
function typeColor(type) {
  if (type === "市") return "#63b3ed";
  if (type === "区") return "#9f7aea";
  if (type === "町") return "#68d391";
  return "#f6ad55";
}

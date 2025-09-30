let waterLevel = 0; // 水位高度 (px)
let hasWater = false;

let addWaterBtn, addSaltBtn, resetBtn;

let tankX = 100, tankY = 100, tankW = 400, tankH = 200;

let saltParticles = [];
let precipParticles = [];

let totalSalt = 0; // 已加盐总量(g)
let dissolvedSalt = 0; // 已溶解盐量(g)

const solubilityPer100ml = 36; // g / 100ml

// --- 单位映射 ---
const mlPerPx = 1;         // 1 px = 1 ml
const waterIncrementMl = 10; // 每次加水 10 ml
const particlesPerGram = 10; // 每克盐生成10个粒子

function setup() {
  createCanvas(700, 450);

  addWaterBtn = createButton('加水 (10ml)');
  addWaterBtn.position(100, 10);
  styleButton(addWaterBtn);
  addWaterBtn.mousePressed(() => {
    hasWater = true;
    let addPx = waterIncrementMl / mlPerPx;
    waterLevel = min(waterLevel + addPx, tankH);

    // 检查沉淀是否可以溶解
    dissolvePrecip();
  });

  addSaltBtn = createButton('加盐 (1g)');
  addSaltBtn.position(250, 10);
  styleButton(addSaltBtn);
  addSaltBtn.mousePressed(() => {
    if (hasWater && waterLevel > 0) {
      totalSalt += 1;
      let maxDissolve = getMaxDissolve();
      let available = maxDissolve - dissolvedSalt;

      if (available >= 1 - 1e-9) {
        // 1g完全溶解
        dissolvedSalt += 1;
        addSaltParticle(1);
      } else if (available > 1e-9) {
        // 部分溶解
        dissolvedSalt += available;
        addSaltParticle(available);
        addPrecipParticle(1 - available); // 剩余沉淀
      } else {
        // 全部沉淀
        addPrecipParticle(1);
      }

      dissolvedSalt = min(dissolvedSalt, maxDissolve);
    }
  });

  resetBtn = createButton('恢复初始');
  resetBtn.position(400, 10);
  styleButton(resetBtn);
  resetBtn.mousePressed(resetSimulation);
}

function draw() {
  background(220);

  drawGlassTank();

  // 画水
  if (hasWater && waterLevel > 0) {
    fill(150, 200, 255, 100);
    noStroke();
    let yTop = tankY + tankH - waterLevel;
    rect(tankX, yTop, tankW, waterLevel);
  }

  updateSaltParticles();
  updatePrecipParticles();

  // 信息显示
  fill(0);
  textSize(16);
  let waterVolumeMl = Math.round(waterLevel * mlPerPx);
  text("水量: " + waterVolumeMl + " ml", 550, 100);
  text("已加盐总量: " + totalSalt + " g", 550, 130);
  text("已溶解: " + dissolvedSalt.toFixed(1) + " g", 550, 160);
  text("沉淀量: " + (totalSalt - dissolvedSalt).toFixed(1) + " g", 550, 190);
  text("可溶解上限: " + getMaxDissolve().toFixed(1) + " g", 550, 220);
}

function styleButton(btn) {
  btn.style('font-size', '18px');
  btn.style('padding', '8px 16px');
}

function resetSimulation() {
  waterLevel = 0;
  hasWater = false;
  saltParticles = [];
  precipParticles = [];
  totalSalt = 0;
  dissolvedSalt = 0;
}

function drawGlassTank() {
  stroke(0);
  noFill();
  rect(tankX, tankY, tankW, tankH);

  for (let i = 0; i <= 10; i++) {
    let y = map(i, 0, 10, tankY, tankY + tankH);
    line(tankX - 5, y, tankX, y);
    noStroke();
    fill(0);
    textSize(10);
    text((10 - i) * 20 + " ml", tankX - 60, y + 3);
    stroke(0);
  }
}

function getMaxDissolve() {
  let waterVolume = waterLevel * mlPerPx; // ml
  return (waterVolume / 100) * solubilityPer100ml;
}

function addSaltParticle(amount) {
  let yTop = tankY + tankH - waterLevel;
  let totalParticles = particlesPerGram * amount;
  for (let i = 0; i < totalParticles; i++) {
    saltParticles.push({
      x: random(tankX + 50, tankX + tankW - 50),
      y: random(yTop + 20, tankY + tankH - 20),
      vx: random(-0.3, 0.3),
      vy: random(-0.3, 0.3)
    });
  }
}

function addPrecipParticle(amount) {
  let bottomY = tankY + tankH;
  let totalParticles = particlesPerGram * amount;
  for (let i = 0; i < totalParticles; i++) {
    precipParticles.push({
      x: random(tankX + 20, tankX + tankW - 20),
      y: bottomY - 5,
      vy: random(0.2, 0.5)
    });
  }
}

// 自动溶解沉淀
function dissolvePrecip() {
  let maxDissolve = getMaxDissolve();
  let needed = maxDissolve - dissolvedSalt;
  if (needed <= 0 || precipParticles.length === 0) return;

  // 每克盐生成 particlesPerGram 个粒子
  let dissolveParticles = min(needed * particlesPerGram, precipParticles.length);

  for (let i = 0; i < dissolveParticles; i++) {
    let idx = floor(random(precipParticles.length));
    let p = precipParticles.splice(idx, 1)[0]; // 从沉淀中取出
    saltParticles.push(p);
  }

  dissolvedSalt += dissolveParticles / particlesPerGram;
  dissolvedSalt = min(dissolvedSalt, maxDissolve);
}

function updateSaltParticles() {
  for (let p of saltParticles) {
    p.x += p.vx * 0.3;
    p.y += p.vy * 0.3;

    if (p.x < tankX || p.x > tankX + tankW) p.vx *= -1;
    let yTop = tankY + tankH - waterLevel;
    if (p.y < yTop || p.y > tankY + tankH) p.vy *= -1;

    noStroke();
    fill(150, 200, 255, 180); // 溶解粒子淡蓝色
    ellipse(p.x, p.y, 4, 4);
  }
}

function updatePrecipParticles() {
  for (let p of precipParticles) {
    p.y = min(p.y + p.vy, tankY + tankH - 3);
    noStroke();
    fill(255); // 沉淀粒子白色
    ellipse(p.x, p.y, 4, 4);
  }
}

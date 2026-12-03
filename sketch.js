
let ball;
let glass;
let particles;

let anchor;
let dragging = false;
let launched = false;

let gravity;
let flash = 0;
let shake = 0;

const MAX_PULL = 180;
const SPRING_K = 0.035;

// ============================
// SETUP
// ============================

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  resetScene();
}

function resetScene() {
  anchor = createVector(
    width * 0.22,
    height * 0.48
  );

  gravity = createVector(0, 0.055);

  ball = new Ball(anchor.x, anchor.y);

  glass = new Glass(
    width * 0.76,
    height * 0.15,
    height * 0.68
  );

  particles = new ParticleSystem();

  dragging = false;
  launched = false;
  flash = 0;
  shake = 0;
}

// ============================
// DRAW
// ============================

function draw() {
  background(9, 14, 22);

  push();

  // 충돌 시 화면 진동
  translate(
    random(-shake, shake),
    random(-shake, shake)
  );

  shake *= 0.86;

  drawEnvironment();

  if (dragging) {
    updateDragging();
    drawTrajectory();
  }

  drawSlingshot();

  glass.display();

  let previousX = ball.position.x;

  if (launched) {
    ball.applyForce(
      p5.Vector.mult(gravity, ball.mass)
    );

    ball.update();
  }

  // 유리와 공의 충돌 감지
  if (
    launched &&
    !glass.broken &&
    previousX + ball.radius < glass.x &&
    ball.position.x + ball.radius >= glass.x &&
    ball.position.y + ball.radius > glass.y &&
    ball.position.y - ball.radius <
      glass.y + glass.h
  ) {
    glass.shatter(ball);

    // 충돌에 따른 에너지 손실
    ball.velocity.mult(0.55);

    flash = 130;
    shake = 15;
  }

  particles.run();

  ball.display();

  pop();

  // 충돌 순간 섬광
  if (flash > 1) {
    noStroke();
    fill(200, 235, 255, flash);
    rect(0, 0, width, height);
    flash *= 0.75;
  }

  drawInterface();
}

// ============================
// 기본 물리 객체
// ============================

class Body {
  constructor(x, y, mass) {
    this.position = createVector(x, y);
    this.velocity = createVector(0, 0);
    this.acceleration = createVector(0, 0);

    this.mass = mass;
  }

  applyForce(force) {
    let f = p5.Vector.div(force, this.mass);
    this.acceleration.add(f);
  }

  update() {
    this.velocity.add(this.acceleration);
    this.position.add(this.velocity);

    this.acceleration.mult(0);
  }
}

// ============================
// 발사되는 공
// ============================

class Ball extends Body {
  constructor(x, y) {
    super(x, y, 3);

    this.radius = 19;
    this.trail = [];
  }

  update() {
    this.trail.push(this.position.copy());

    if (this.trail.length > 25) {
      this.trail.shift();
    }

    super.update();

    // 바닥과 충돌
    let floor = height * 0.88;

    if (this.position.y + this.radius > floor) {
      this.position.y = floor - this.radius;
      this.velocity.y *= -0.5;
      this.velocity.x *= 0.93;
    }
  }

  display() {
    // 발사 궤적 잔상
    if (launched) {
      noStroke();

      for (let i = 0; i < this.trail.length; i++) {
        let a = map(
          i, 0, this.trail.length, 0, 60
        );

        fill(180, 220, 255, a);

        circle(
          this.trail[i].x,
          this.trail[i].y,
          map(i, 0, this.trail.length, 2, 24)
        );
      }
    }

    push();
    translate(this.position.x, this.position.y);

    noStroke();

    // 은색 구체의 입체적인 명암
    for (let r = this.radius; r > 0; r--) {
      let brightness = map(
        r, 0, this.radius, 255, 65
      );

      fill(
        brightness * 0.85,
        brightness * 0.94,
        brightness
      );

      let offset = map(
        r, 0, this.radius, -5, 0
      );

      circle(offset, offset, r * 2);
    }

    fill(255, 220);
    ellipse(-6, -7, 9, 6);

    pop();
  }
}

// ============================
// 유리
// ============================

class Glass {
  constructor(x, y, h) {
    this.x = x;
    this.y = y;
    this.h = h;

    this.broken = false;
  }

  display() {
    if (this.broken) return;

    push();

    // 투명한 유리 본체
    noStroke();
    fill(110, 200, 235, 30);
    rect(this.x, this.y, 18, this.h);

    // 유리 가장자리
    stroke(160, 225, 255, 190);
    strokeWeight(1.5);

    line(
      this.x, this.y,
      this.x, this.y + this.h
    );

    line(
      this.x + 18, this.y,
      this.x + 18, this.y + this.h
    );

    line(
      this.x, this.y,
      this.x + 18, this.y
    );

    line(
      this.x, this.y + this.h,
      this.x + 18, this.y + this.h
    );

    // 표면의 빛 반사
    stroke(220, 245, 255, 85);

    for (let i = 0; i < 12; i++) {
      let y = this.y + i * this.h / 12;

      line(
        this.x + 2, y + 9,
        this.x + 16, y
      );
    }

    pop();
  }

  shatter(ball) {
    this.broken = true;

    let impact = createVector(
      this.x,
      ball.position.y
    );

    let impactStrength = ball.velocity.mag();

    // 유리 전체에서 삼각형 파편 생성
    for (let i = 0; i < 180; i++) {
      let x = this.x + random(18);
      let y = random(this.y, this.y + this.h);

      let shard = new GlassShard(x, y);

      // 충돌 지점에서 바깥 방향으로 작용하는 힘
      let force = p5.Vector.sub(
        shard.position,
        impact
      );

      force.x += random(-35, 75);

      if (force.mag() < 1) {
        force = p5.Vector.random2D();
      }

      force.normalize();

      force.mult(
        impactStrength * random(0.2, 1.4)
      );

      shard.applyForce(force);

      // 공의 운동 방향 전달
      shard.velocity.add(
        p5.Vector.mult(
          ball.velocity,
          random(0.08, 0.5)
        )
      );

      particles.add(shard);
    }

    // 작은 유리 가루와 빛 입자
    for (let i = 0; i < 260; i++) {
      let dust = new GlassDust(
        impact.x,
        impact.y
      );

      let force = p5.Vector.random2D();

      force.mult(
        random(1, impactStrength * 0.8)
      );

      dust.applyForce(force);

      particles.add(dust);
    }
  }
}

// ============================
// 기본 파티클
// ============================

class Particle extends Body {
  constructor(x, y, mass) {
    super(x, y, mass);

    this.life = 255;
    this.decay = random(0.5, 1.5);
  }

  update() {
    // 중력
    this.applyForce(
      createVector(0, 0.12 * this.mass)
    );

    // 저항력
    let drag = this.velocity.copy();
    drag.mult(-0.008);

    this.applyForce(drag);

    super.update();

    this.life -= this.decay;

    // 바닥에서 튀기는 효과
    let floor = height * 0.88;

    if (this.position.y > floor) {
      this.position.y = floor;
      this.velocity.y *= -0.35;
      this.velocity.x *= 0.85;
    }
  }

  isDead() {
    return this.life <= 0;
  }
}

// ============================
// 유리 파편: 객체 상속
// ============================

class GlassShard extends Particle {
  constructor(x, y) {
    super(x, y, random(0.8, 2));

    this.size = random(4, 17);

    this.angle = random(TWO_PI);
    this.angularVelocity = random(-0.2, 0.2);

    this.shape = [
      createVector(
        random(-1, -0.3),
        random(-1, -0.4)
      ),
      createVector(
        random(0.4, 1.2),
        random(-0.6, 0.3)
      ),
      createVector(
        random(-0.6, 0.5),
        random(0.5, 1.2)
      )
    ];

    this.tint = random(100, 220);
    this.decay = random(0.15, 0.6);
  }

  update() {
    super.update();

    this.angle += this.angularVelocity;
  }

  display() {
    push();

    translate(this.position.x, this.position.y);
    rotate(this.angle);

    fill(
      this.tint * 0.65,
      this.tint * 0.9,
      255,
      this.life * 0.38
    );

    stroke(210, 240, 255, this.life * 0.85);
    strokeWeight(0.7);

    beginShape();

    for (let v of this.shape) {
      vertex(
        v.x * this.size,
        v.y * this.size
      );
    }

    endShape(CLOSE);

    pop();
  }
}

// ============================
// 미세 유리 입자: 객체 상속
// ============================

class GlassDust extends Particle {
  constructor(x, y) {
    super(x, y, random(0.3, 0.8));

    this.size = random(0.8, 3);
    this.decay = random(2, 5);
  }

  display() {
    noStroke();
    fill(190, 230, 255, this.life);

    circle(
      this.position.x,
      this.position.y,
      this.size
    );
  }
}

// ============================
// Particle System
// ============================

class ParticleSystem {
  constructor() {
    this.particles = [];
  }

  add(particle) {
    this.particles.push(particle);
  }

  run() {
    for (
      let i = this.particles.length - 1;
      i >= 0;
      i--
    ) {
      let p = this.particles[i];

      p.update();
      p.display();

      if (p.isDead()) {
        this.particles.splice(i, 1);
      }
    }
  }
}

// ============================
// 드래그와 탄성력
// ============================

function updateDragging() {
  let pull = createVector(
    mouseX - anchor.x,
    mouseY - anchor.y
  );

  pull.limit(MAX_PULL);

  ball.position = p5.Vector.add(
    anchor, pull
  );
}

function getLaunchForce() {
  // F = -kx (훅의 법칙)
  let displacement = p5.Vector.sub(
    ball.position,
    anchor
  );

  return displacement.mult(-SPRING_K);
}

function getLaunchVelocity() {
  // 탄성력에 비례하는 발사 속도
  return getLaunchForce()
    .div(ball.mass)
    .mult(12);
}

function mousePressed() {
  let d = dist(
    mouseX,
    mouseY,
    ball.position.x,
    ball.position.y
  );

  if (!launched && d < ball.radius + 15) {
    dragging = true;
  }
}

function mouseReleased() {
  if (dragging) {
    dragging = false;

    // 탄성력을 짧은 시간 동안 가한 충격량
    let impulse = getLaunchForce().mult(12);

    ball.applyForce(impulse);

    launched = true;
  }
}

// ============================
// 예상 발사 궤적
// ============================

function drawTrajectory() {
  let velocity = getLaunchVelocity();

  let position = ball.position.copy();

  noStroke();

  for (let i = 0; i < 65; i++) {
    velocity.add(gravity);
    position.add(velocity);

    if (i % 4 === 0) {
      fill(
        180, 220, 255,
        map(i, 0, 65, 180, 10)
      );

      circle(position.x, position.y, 3);
    }
  }
}

// ============================
// 슬링샷 시각화
// ============================

function drawSlingshot() {
  if (launched) return;

  strokeWeight(2);
  stroke(180, 145, 95);

  line(
    anchor.x,
    anchor.y - 30,
    ball.position.x,
    ball.position.y
  );

  line(
    anchor.x,
    anchor.y + 30,
    ball.position.x,
    ball.position.y
  );

  noFill();
  stroke(130, 175, 200, 100);

  circle(anchor.x, anchor.y, 8);
}

// ============================
// 배경 디자인
// ============================

function drawEnvironment() {
  strokeWeight(1);

  // 바닥선
  stroke(100, 155, 190, 90);

  line(
    width * 0.04,
    height * 0.88,
    width * 0.96,
    height * 0.88
  );

  // 실험실 분위기의 그리드
  stroke(100, 150, 190, 10);

  for (let x = 0; x < width; x += 45) {
    line(x, 0, x, height);
  }

  for (let y = 0; y < height; y += 45) {
    line(0, y, width, y);
  }
}

// ============================
// 타이포그래피 및 힘 게이지
// ============================

function drawInterface() {
  noStroke();

  textAlign(LEFT, TOP);
  textFont("Arial");

  fill(130, 180, 210);
  textSize(10);
  text("PHYSICS EXPERIMENT / 002", 30, 25);

  fill(235, 245, 255);
  textSize(32);
  text("FRACTURE", 30, 43);

  fill(140, 165, 185);
  textSize(12);
  text("Elastic force meets fragile matter.",
    30, 85);

  // 당긴 거리 기반의 힘 게이지
  let power = 0;

  if (dragging) {
    power = constrain(
      p5.Vector.dist(ball.position, anchor)
      / MAX_PULL,
      0, 1
    );
  }

  fill(40, 55, 70);
  rect(30, height - 65, 160, 4);

  fill(150, 210, 245);
  rect(30, height - 65, 160 * power, 4);

  textSize(10);

  text(
    "ELASTIC FORCE  " + floor(power * 100) + "%",
    30,
    height - 85
  );

  textAlign(CENTER, CENTER);

  fill(150, 175, 195);
  textSize(11);

  let message;

  if (glass.broken) {
    message = "IMPACT COMPLETE  /  PRESS R TO RESET";
  } else if (launched) {
    message = "PRESS R TO RESET";
  } else {
    message = "DRAG THE SPHERE  /  RELEASE TO LAUNCH";
  }

  text(message, width / 2, height - 25);
}

function keyPressed() {
  if (key === "r" || key === "R") {
    resetScene();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  resetScene();
}

if(sessionStorage.getItem("experience") === "true"){
  document.documentElement.classList.add("resume");
}

//basic settings
const WIDTH = 1920;
const HEIGHT = 1080;
const TOTAL = 280;
const GROUP_SIZE = 5;
const GROUPS = 2;
const ACTIVE = GROUP_SIZE * GROUPS;
const CLUMPS = 4;
const CLUMP_SIZE = 12;
const RANGE = 18;
const CLICK = 220;
const FORCE = 0.65;
const SPEED = 1.5;
const BLOCKS = 24;
const MARKS = 110;
const QUOTE_TIME = 100;
const FADE = 1000;
const WAIT = 1000;
const QUIET = 0.7;
const LOUD = 1;
const TOUCH = 0.3;
const MARGIN = 80;
const PADDING = 12;
const BACKGROUND = "#0c0f19";

//data

let particles = [];
let links = [];
let ripples = [];
let blocks = [];
let palette;
let font;
let size;
let colour;
let effect;
let quote;
let quoteGlitch;
let quoteX;
let quoteY;
let experienceStarted = false;
let transitionTimer;
//generative quotes
const quotes = [
  "- --- / .-.. . .- ...- . / -. --- / --- -. . / -... . .... .. -. -..",
  ".-- . / -- ..- ... - / .-. . .- -.-. .... / - .... --- ... . / ..-. ..- .-. - .... . ... - / -... . .... .. -. -.. / ..-. .. .-. ... -",
  "⠞⠕ ⠇⠑⠁⠧⠑ ⠝⠕ ⠕⠝⠑ ⠃⠑⠓⠊⠝⠙",
  " ⠺⠑ ⠍⠥⠎⠞ ⠗⠑⠁⠉⠓ ⠞⠓⠕⠎⠑ ⠋⠥⠗⠞⠓⠑⠎⠞ ⠃⠑⠓⠊⠝",
  "01110100 01101111 00100000 01101100 01100101 01100001 01110110 01100101 00100000 01101110 01101111 00100000 01101111 01101110 01100101 00100000 01100010 01100101 01101000 01101001 01101110 01100100",
  "01110111 01100101 00100000 01101101 01110101 01110011 01110100 00100000 01110010 01100101 01100001 01100011 01101000 00100000 01110100 01101000 01101111 01110011 01100101 00100000 01100110 01110101 01110010 01110100 01101000 01100101 01110011 01110100 00100000 01100010 01100101 01101000 01101001 01101110 01100100 00100000 01100110 01101001 01110010 01110011 01110100"
];
//generative fonts
const fonts = [
  "Arial", "Verdana", "Georgia", "Courier New",
  "Trebuchet MS", "Times New Roman", "Helvetica"
];
//generative colors
const palettes = [
  ["#ff5078", "#ffc846", "#ff78dc"],
  ["#32b4ff", "#64ffc8", "#b4dcff"],
  ["#ff6464", "#64ffb4", "#ffff64"],
  ["#b464ff", "#ff78b4", "#78ffff"]
];
//audios
const touchSound = new Audio("../designed-sounds/particles touch.wav");
touchSound.preload = "auto";
touchSound.volume = TOUCH;
const mouseSound = new Audio("../designed-sounds/mouse.wav");
mouseSound.preload = "auto";
const ambiences = [
  "../designed-sounds/ambience 1.wav",
  "../designed-sounds/ambience 2.wav",
  "../designed-sounds/ambience 3.wav",
  "../designed-sounds/ambience 4.wav",
  "../designed-sounds/ambience 5.wav",
  "../designed-sounds/ambience 6.wav"
];
const ambience = new Audio(chooseAmbience());
ambience.loop = true;
ambience.preload = "auto";
if(ambience.src.includes("ambience%205.wav") || ambience.src.includes("ambience 5.wav")) ambience.volume = 0.4;
else if(ambience.src.includes("ambience%206.wav") || ambience.src.includes("ambience 6.wav")) ambience.volume = 0.2;
else ambience.volume = QUIET;
ambience.load();
let ambienceReady = false;

function chooseAmbience(){
  let last = sessionStorage.getItem("ambience");
  let choices = ambiences.filter(file => file !== last);
  let file = choices[Math.floor(Math.random() * choices.length)];
  sessionStorage.setItem("ambience", file);
  return file;
}
//ui(?)
function init(){
  let landing = document.getElementById("landing");
  let instruction = document.getElementById("instruction");
  let info = document.getElementById("info");
  let panel = document.getElementById("panel");
  landing.style.background = "#0c0f19c7";
  landing.style.position = "fixed";
  landing.style.inset = "0";
  landing.style.width = "100vw";
  landing.style.height = "100vh";
  landing.style.margin = "0";
  landing.style.transition = "none";
  instruction.style.background = "#0c0f19c7";
  instruction.style.position = "fixed";
  instruction.style.inset = "0";
  instruction.style.width = "100vw";
  instruction.style.height = "100vh";
  instruction.style.margin = "0";
  instruction.style.transition = `opacity ${FADE}ms ease, visibility ${FADE}ms ease`;
  ["pointerdown", "touchstart", "keydown", "click"]
    .forEach(event => document.addEventListener(event, resumeAmbience, {once: true}));
  playAmbience();
  document.getElementById("start").onclick = () => {
    playMouseSound();
    sessionStorage.setItem("experience", "true");
    setAmbience(QUIET);
    playAmbience();
    landing.classList.add("hidden");
    instruction.classList.remove("hidden");
    clearTimeout(transitionTimer);
    transitionTimer = setTimeout(() => {
      instruction.classList.add("hidden");
      experienceStarted = true;
      setAmbience(LOUD);
    }, FADE + WAIT);
  };
  info.onclick = () => {
    playMouseSound();
    toggle(panel, info, !panel.classList.contains("open"));
  };
  info.ondblclick = () => toggle(panel, info, false);
  panel.ondblclick = () => toggle(panel, info, false);
  document.getElementById("close").onclick = () => toggle(panel, info, false);
  if(sessionStorage.getItem("experience") === "true"){
    experienceStarted = true;
    landing.classList.add("hidden");
    instruction.classList.add("hidden");
    setAmbience(LOUD);
    playAmbience();
  }else{
    landing.classList.add("ready");
  }
}
//interaction/function for sounds
function toggle(panel, button, open){
  panel.classList.toggle("open", open);
  panel.setAttribute("aria-hidden", !open);
  button.setAttribute("aria-expanded", open);
}

function playTouchSound(){
  if(!experienceStarted) return;
  touchSound.currentTime = 0;
  let playback = touchSound.play();
  if(playback){
    playback.catch(error => console.warn("Unable to play particle connection sound.", error));
  }
}

function playMouseSound(){
  mouseSound.currentTime = 0;
  let playback = mouseSound.play();
  if(playback){
    playback.catch(error => console.warn("Unable to play button sound.", error));
  }
}

function playAmbience(){
  if(ambienceReady && !ambience.paused) return;
  let playback = ambience.play();
  if(playback){
    playback.then(() => {
      ambienceReady = true;
    }).catch(error => {
      ambienceReady = false;
      console.warn("Unable to play selected ambience.", error);
    });
  }
}

function resumeAmbience(){
  if(ambienceReady) return;
  setAmbience(sessionStorage.getItem("experience") === "true" ? LOUD : QUIET);
  playAmbience();
}

function setAmbience(volume){
  if(ambience.src.includes("ambience%205.wav") || ambience.src.includes("ambience 5.wav")) ambience.volume = 0.4;
  else if(ambience.src.includes("ambience%206.wav") || ambience.src.includes("ambience 6.wav")) ambience.volume = 0.2;
  else ambience.volume = volume;
}

init();

// ============================================================
// SETUP
// ============================================================

function setup(){
  createCanvas(deviceWidth(), deviceHeight());
  choose();
  makeParticles();
  makeBlocks();
}

function deviceWidth(){
  return windowWidth <= 1100 ? windowWidth : WIDTH;
}

function deviceHeight(){
  return windowWidth <= 1100 ? windowHeight : HEIGHT;
}

function windowResized(){
  resizeCanvas(deviceWidth(), deviceHeight());
  particles.forEach(particle => particle.bounce());
}

function choose(){
  palette = random(palettes);
  font = random(fonts);
  chooseQuote();
}

function chooseQuote(){
  quote = random(quotes);
  size = random(40, 70);
  colour = paint(20);
  quoteGlitch = paint(20);
  effect = floor(random(4));
  quoteX = random(width * 0.2, width * 0.8);
  quoteY = random(height * 0.2, height * 0.8);
}

function makeParticles(){
  for(let i = 0; i < TOTAL; i++){
    let active = i < ACTIVE;
    particles.push(new Particle(active));
  }
  seedInitialGroups();
  seedLonelyClumps();
  createInitialLinks();
}

function seedInitialGroups(){
  let centers = Array.from({length: GROUPS}, () => randomPoint(150));

  for(let i = 0; i < ACTIVE; i++){
    let group = floor(i / GROUP_SIZE);
    let angle = random(TWO_PI);
    let distance = random(2, RANGE * 0.4);
    let particle = particles[i];
    particle.initialGroup = group;
    particle.pos = p5.Vector.add(
      centers[group],
      createVector(cos(angle), sin(angle)).mult(distance)
    );
    particle.vel = p5.Vector.random2D().mult(random(0.1, 0.25));
  }
}

function seedLonelyClumps(){
  let next = ACTIVE;
  for(let i = 0; i < CLUMPS && next < TOTAL; i++){
    let center = randomFarPoint(100, 180);
    let amount = floor(random(5, CLUMP_SIZE + 1));
    for(let j = 0; j < amount && next < TOTAL; j++){
      let particle = particles[next++];
      let angle = random(TWO_PI);
      let distance = random(8, 55);
      particle.pos = p5.Vector.add(
        center,
        createVector(cos(angle), sin(angle)).mult(distance)
      );
    }
  }
}

function randomFarPoint(padding, distance){
  for(let tries = 0; tries < 40; tries++){
    let point = randomPoint(padding);
    let far = particles
      .slice(0, ACTIVE)
      .every(particle => p5.Vector.dist(point, particle.pos) > distance);
    if(far) return point;
  }
  return randomPoint(padding);
}

function randomPoint(padding){
  let edge = margin();
  let safe = min(padding, min(width, height) * 0.2);
  return createVector(
    random(edge + safe, width - edge - safe),
    random(edge + safe, height - edge - safe)
  );
}

function margin(){
  return min(MARGIN, min(width, height) * 0.12);
}

function createInitialLinks(){
  for(let i = 0; i < ACTIVE; i++){
    for(let j = i + 1; j < ACTIVE; j++){
      if(floor(i / GROUP_SIZE) !== floor(j / GROUP_SIZE)) continue;
      if(dist(particles[i].pos.x, particles[i].pos.y, particles[j].pos.x, particles[j].pos.y) > RANGE) continue;
      particles[i].addLink(particles[j]);
    }
  }
}

function makeBlocks(){
  for(let i = 0; i < BLOCKS; i++){
    let w = random(40, 260);
    let h = random(12, 70);
    blocks.push({
      x: random(width - w),
      y: random(height - h),
      w, h,
      c: paint(random(20, 85)),
      glitch: paint(random(25, 70)),
      gx: random(w - 8),
      gy: random(h - 8),
      gw: random(8, min(40, w)),
      gh: random(2, min(8, h))
    });
  }
}

// ============================================================
// DRAW
// ============================================================

function draw(){
  background(BACKGROUND);
  drawMarks();
  drawBlocks();
  drawQuote();
  particles.forEach(particle => particle.move());
  if(experienceStarted){
    particles.forEach(particle => particle.connect());
  }
  drawLinks();
  particles.forEach(particle => particle.show());
  drawRipples();
}

function drawMarks(){
  noStroke();
  for(let i = 0; i < MARKS; i++){
    let x = random(width);
    let y = random(height);
    let w = random(3, 35);
    let h = random(2, 12);
    x = constrain(x, 0, width - w);
    y = constrain(y, 0, height - h);
    fill(paint(random(8, 30)));
    if(random() < 0.7){
      rect(x, y, w, h);
    }else{
      circle(x, y, random(3, 14));
    }
  }
}

function drawBlocks(){
  noStroke();
  blocks.forEach(block => {
    fill(block.c);
    rect(block.x, block.y, block.w, block.h);
    if(frameCount % 18 < 5){
      fill(block.glitch);
      rect(block.x + block.gx, block.y + block.gy, block.gw, block.gh);
    }
  });
}

function drawLinks(){
  links.forEach(link => {
    link.shift.add(link.velocity);
    link.velocity.mult(0.9);
    link.shift.mult(0.96);
    let aX = constrain(link.a.pos.x, 0, width);
    let aY = constrain(link.a.pos.y, 0, height);
    let bX = constrain(link.b.pos.x, 0, width);
    let bY = constrain(link.b.pos.y, 0, height);
    stroke(link.c);
    strokeWeight(link.w);
    line(
      constrain(aX + link.shift.x, 0, width),
      constrain(aY + link.shift.y, 0, height),
      constrain(bX + link.shift.x, 0, width),
      constrain(bY + link.shift.y, 0, height)
    );
  });
}

function drawRipples(){
  ripples = ripples.filter(ripple => {
    ripple.show();
    ripple.move();
    return ripple.r < max(width, height);
  });
}
//quote animation
function drawQuote(){
  if(frameCount && frameCount % QUOTE_TIME === 0) chooseQuote();
  let textline = quote;
  push();
  textAlign(CENTER, CENTER);
  textFont(font);
  textSize(size);
  quoteX = constrain(quoteX, textWidth(textline) / 2 + MARGIN, width - textWidth(textline) / 2 - MARGIN);
  quoteY = constrain(quoteY, size + MARGIN, height - size - MARGIN);
  quoteStyle(textline, quoteX, quoteY);
  drawQuoteGlitch(textline, quoteX, quoteY);
  pop();
}

function quoteStyle(textline, x, y){
  if(effect === 0) return shadow(textline, x, y);
  if(effect === 1) return offset(textline, x, y);
  if(effect === 2) return wave(textline, x, y);
  fill(colour);
  text(textline, x, y);
}

function shadow(textline, x, y){
  fill(paint(5));
  text(textline, x - 4, y);
  text(textline, x + 4, y);
}

function offset(textline, x, y){
  fill(colour);
  text(textline, x, y);
  fill(paint(5));
  text(textline, x + 10, y + 10);
}

function wave(textline, x, y){
  fill(colour);
  let start = x - textWidth(textline) / 2;
  for(let i = 0; i < textline.length; i++){
    text(textline[i], start + i * 18, y + sin(frameCount * 0.04 + i) * 15);
  }
}

function drawQuoteGlitch(textline, x, y){
  if(frameCount % 18 > 5) return;
  for(let i = 0; i < 3; i++){
    fill(quoteGlitch);
    text(textline, x + random(-12, 12), y + random(-5, 5));
  }
}
//interaction
function mousePressed(){
  resumeAmbience();
  playMouseSound();
  ripples.push(new Ripple(mouseX, mouseY));
  let moved = new Set();
  particles.forEach(particle => pushParticle(particle, moved));
  links.forEach(link => pushLink(link, moved));
}

function pushParticle(particle, moved){
  if(moved.has(particle)) return;
  let distance = dist(mouseX, mouseY, particle.pos.x, particle.pos.y);
  if(distance <= 0 || distance >= CLICK) return;
  let force = p5.Vector.sub(particle.pos, createVector(mouseX, mouseY));
  force.setMag(map(distance, 0, CLICK, FORCE, 0.1));
  particle.vel.add(force);
  moved.add(particle);
}

function pushLink(link, moved){
  pushParticle(link.a, moved);
  pushParticle(link.b, moved);
  let midX = (link.a.pos.x + link.b.pos.x) / 2;
  let midY = (link.a.pos.y + link.b.pos.y) / 2;
  let distance = dist(mouseX, mouseY, midX, midY);
  if(distance <= 0 || distance >= CLICK) return;
  let force = p5.Vector.sub(createVector(midX, midY), createVector(mouseX, mouseY));
  force.setMag(map(distance, 0, CLICK, FORCE * 0.8, 0.1));
  link.velocity.add(force);
}
//connection
function linked(one, two){
  return links.some(link => link.a === one && link.b === two || link.a === two && link.b === one);
}

function paint(alpha = 255){
  let colour = color(random(palette));
  colour.setAlpha(alpha);
  return colour;
}
//particles
class Particle{
  constructor(active){
    let edge = margin();
    this.pos = createVector(random(edge, width - edge), random(edge, height - edge));
    this.vel = p5.Vector.random2D().mult(random(0.1, 0.5));
    this.id = particles.length;
    this.isolated = !active;
    this.connected = false;
    this.initialGroup = active ? floor(this.id / GROUP_SIZE) : -1;
    this.shape = "circle";
    this.size = random(5, 10);
    this.colour = color("#808080");
  }

  activate(){
    this.isolated = false;
    this.connected = true;
    this.shape = random(["circle", "star", "heart"]);
    this.colour = color(random(palette));
  }

  move(){
    this.bounce();
    this.previous = this.pos.copy();
    if(this.vel.mag() < 0.15){
      this.vel.add(p5.Vector.random2D().mult(0.03));
    }
    this.vel.limit(SPEED);
    this.vel.mult(0.995);
    this.pos.add(this.vel);
    this.bounce();
  }

  bounce(){
    let minX = margin() + this.size + PADDING;
    let maxX = width - minX;
    let minY = margin() + this.size + PADDING;
    let maxY = height - minY;

    if(this.pos.x <= minX){
      this.pos.x = minX;
      this.vel.x = max(abs(this.vel.x), SPEED);
    }else if(this.pos.x >= maxX){
      this.pos.x = maxX;
      this.vel.x = -max(abs(this.vel.x), SPEED);
    }
    if(this.pos.y <= minY){
      this.pos.y = minY;
      this.vel.y = max(abs(this.vel.y), SPEED);
    }else if(this.pos.y >= maxY){
      this.pos.y = maxY;
      this.vel.y = -max(abs(this.vel.y), SPEED);
    }

    this.pos.x = constrain(this.pos.x, minX, maxX);
    this.pos.y = constrain(this.pos.y, minY, maxY);
  }

  connect(){
    for(let other of particles){
      if(!this.canLink(other)) continue;
      if(!this.touched(other)) continue;
      this.addLink(other);
    }
  }

  touched(other){
    return min(
      p5.Vector.dist(this.pos, other.pos),
      p5.Vector.dist(this.previous, other.pos),
      p5.Vector.dist(this.pos, other.previous),
      p5.Vector.dist(this.previous, other.previous)
    ) <= RANGE;
  }

  canLink(other){
    return other !== this && (!this.isolated || !other.isolated) &&
      (this.connected || other.connected) &&
      (this.initialGroup < 0 || other.initialGroup < 0 ||
        this.initialGroup === other.initialGroup) &&
      !linked(this, other);
  }

  addLink(other){
    this.activate();
    other.activate();
    links.push({
      a: this,
      b: other,
      c: lerpColor(this.colour, other.colour, 0.5),
      w: 1.5,
      shift: createVector(0, 0),
      velocity: createVector(0, 0)
    });
    playTouchSound();
  }

  show(){
    push();
    translate(this.pos.x, this.pos.y);
    noStroke();
    fill(this.colour);
    if(this.shape === "circle") circle(0, 0, this.size);
    if(this.shape === "star") star(this.size * 0.5, this.size, 5);
    if(this.shape === "heart") heart(this.size);
    pop();
  }
}
//connected particles shape
function star(inner, outer, points){
  beginShape();
  for(let i = 0; i < points * 2; i++){
    let angle = PI * i / points;
    let radius = i % 2 ? inner : outer;
    vertex(cos(angle) * radius, sin(angle) * radius);
  }
  endShape(CLOSE);
}

function heart(size){
  beginShape();
  for(let angle = 0; angle < TWO_PI; angle += 0.1){
    let x = 16 * pow(sin(angle), 3);
    let y = -(13 * cos(angle) - 5 * cos(angle * 2) - 2 * cos(angle * 3) - cos(angle * 4));
    vertex(x * size / 18, y * size / 18);
  }
  endShape(CLOSE);
}
//ripple animation clicking
class Ripple{
  constructor(x, y){
    this.x = x;
    this.y = y;
    this.r = 0;
  }

  move(){
    this.r += 8;
  }

  show(){
    noFill();
    stroke(paint(40));
    circle(this.x, this.y, this.r * 2);
  }
}

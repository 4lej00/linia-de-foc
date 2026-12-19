const canvas = document.getElementById("joc");
const ctx = canvas.getContext("2d");

// Elements de la interfície
const elSalut = document.getElementById("salut");
const elNomArma = document.getElementById("nom-arma");
const elMunicio = document.getElementById("municio");
const elMunicioMax = document.getElementById("municio-max");
const elBaixes = document.getElementById("baixes");
const elRatxa = document.getElementById("ratxa");
const elAvis = document.getElementById("avis-tactic");

const menuInici = document.getElementById("menu-inici");
const menuDerrota = document.getElementById("menu-derrota");
const btnJugar = document.getElementById("btn-jugar");
const btnReiniciar = document.getElementById("btn-reiniciar");
const botonsClasse = document.querySelectorAll(".btn-classe");

// Configuració d'armes
const ARMES = {
  fusil: { nom: "FUSIL D'ASSALT", max: 30, cadencia: 140, dany: 35, velBala: 11, perdigons: 1, dispersio: 0.04, recarrega: 1200 },
  escopeta: { nom: "ESCOPETA TÀCTICA", max: 8, cadencia: 650, dany: 24, velBala: 9.5, perdigons: 6, dispersio: 0.24, recarrega: 1500 },
  subfusil: { nom: "SUBFUSIL RÀPID", max: 40, cadencia: 80, dany: 22, velBala: 10.5, perdigons: 1, dispersio: 0.09, recarrega: 1000 }
};

// Cobertures del mapa
const murs = [
  { x: 180, y: 120, w: 90, h: 40 },
  { x: 570, y: 120, w: 90, h: 40 },
  { x: 180, y: 360, w: 90, h: 40 },
  { x: 570, y: 360, w: 90, h: 40 },
  { x: 390, y: 230, w: 60, h: 60 }
];

let estat = "menu"; // "menu" | "jugant" | "derrota"
let armaActual = "fusil";
let ultimTret = 0;
let disparant = false;
let timerAvis = null;

const jugador = {
  x: 420, y: 260, r: 14, vel: 3.4,
  salut: 100, bales: 30, recarregant: false
};

const ratoli = { x: 420, y: 260 };
const tecles = {};
let bales = [];
let enemics = [];
let explosions = [];
let baixes = 0;
let ratxa = 0;
let millorRatxa = 0;
let rachaLlista = false;
let ultimSpawn = 0;

function mostrarAvis(text, temps = 1800) {
  elAvis.textContent = text;
  clearTimeout(timerAvis);
  if (temps > 0) {
    timerAvis = setTimeout(() => { elAvis.textContent = ""; }, temps);
  }
}

function equiparArma(clau) {
  if (!ARMES[clau]) return;
  armaActual = clau;
  jugador.recarregant = false;
  jugador.bales = ARMES[clau].max;
  actualitzarHUD();
  mostrarAvis("ARMA: " + ARMES[clau].nom, 1100);
}

function actualitzarHUD() {
  elSalut.textContent = Math.max(0, Math.ceil(jugador.salut));
  elNomArma.textContent = ARMES[armaActual].nom;
  elMunicio.textContent = jugador.bales;
  elMunicioMax.textContent = ARMES[armaActual].max;
  elBaixes.textContent = baixes;
  elRatxa.textContent = ratxa;
}

function iniciarPartida() {
  jugador.x = 420;
  jugador.y = 260;
  jugador.salut = 100;
  jugador.recarregant = false;
  bales = [];
  enemics = [];
  explosions = [];
  baixes = 0;
  ratxa = 0;
  millorRatxa = 0;
  rachaLlista = false;
  equiparArma(armaActual);
  menuInici.classList.add("ocult");
  menuDerrota.classList.add("ocult");
  estat = "jugant";
  mostrarAvis("COMBAT INICIAT — DEFENSA LA POSICIÓ!", 2000);
}

// Selecció de classe al menú
botonsClasse.forEach(btn => {
  btn.addEventListener("click", () => {
    botonsClasse.forEach(b => b.classList.remove("actiu"));
    btn.classList.add("actiu");
    armaActual = btn.dataset.arma;
  });
});

btnJugar.addEventListener("click", iniciarPartida);
btnReiniciar.addEventListener("click", iniciarPartida);

// Controls de teclat i ratolí
window.addEventListener("keydown", e => {
  const k = e.key.toLowerCase();
  tecles[k] = true;
  if (estat !== "jugant") return;
  if (k === "r") recarregar();
  if (k === "1") equiparArma("fusil");
  if (k === "2") equiparArma("escopeta");
  if (k === "3") equiparArma("subfusil");
  if (k === "e") activarAtacAeri();
});

window.addEventListener("keyup", e => {
  tecles[e.key.toLowerCase()] = false;
});

canvas.addEventListener("mousemove", e => {
  const rect = canvas.getBoundingClientRect();
  ratoli.x = (e.clientX - rect.left) * (canvas.width / rect.width);
  ratoli.y = (e.clientY - rect.top) * (canvas.height / rect.height);
});

canvas.addEventListener("mousedown", () => { disparant = true; });
window.addEventListener("mouseup", () => { disparant = false; });

function disparar() {
  if (estat !== "jugant" || jugador.recarregant) return;
  const arma = ARMES[armaActual];
  const ara = performance.now();
  if (ara - ultimTret < arma.cadencia) return;

  if (jugador.bales <= 0) {
    recarregar();
    return;
  }

  ultimTret = ara;
  jugador.bales--;
  const angleBase = Math.atan2(ratoli.y - jugador.y, ratoli.x - jugador.x);

  for (let i = 0; i < arma.perdigons; i++) {
    const angle = angleBase + (Math.random() - 0.5) * arma.dispersio;
    bales.push({
      x: jugador.x + Math.cos(angleBase) * 18,
      y: jugador.y + Math.sin(angleBase) * 18,
      vx: Math.cos(angle) * arma.velBala,
      vy: Math.sin(angle) * arma.velBala,
      dany: arma.dany
    });
  }
  actualitzarHUD();
}

function recarregar() {
  const arma = ARMES[armaActual];
  if (jugador.recarregant || jugador.bales === arma.max) return;
  jugador.recarregant = true;
  mostrarAvis("RECARREGANT...", 0);
  setTimeout(() => {
    if (estat !== "jugant") return;
    jugador.bales = arma.max;
    jugador.recarregant = false;
    elAvis.textContent = "";
    actualitzarHUD();
  }, arma.recarrega);
}

function activarAtacAeri() {
  if (!rachaLlista) return;
  rachaLlista = false;
  mostrarAvis("ATAC AERI ALIAT DESPLEGAT!", 2200);
  explosions.push({ x: ratoli.x, y: ratoli.y, r: 10, maxR: 150 });

  for (let i = enemics.length - 1; i >= 0; i--) {
    const d = Math.hypot(enemics[i].x - ratoli.x, enemics[i].y - ratoli.y);
    if (d <= 150) {
      enemics.splice(i, 1);
      baixes++;
    }
  }
  actualitzarHUD();
}

function xocaMur(x, y, r) {
  return murs.some(m =>
    x + r > m.x && x - r < m.x + m.w &&
    y + r > m.y && y - r < m.y + m.h
  );
}

function generarEnemic() {
  const vora = Math.floor(Math.random() * 4);
  let x = 0, y = 0;
  if (vora === 0) { x = Math.random() * canvas.width; y = 10; }
  if (vora === 1) { x = Math.random() * canvas.width; y = canvas.height - 10; }
  if (vora === 2) { x = 10; y = Math.random() * canvas.height; }
  if (vora === 3) { x = canvas.width - 10; y = Math.random() * canvas.height; }

  const dificultat = 1 + baixes * 0.02;
  enemics.push({
    x, y, r: 14,
    vel: Math.min(2.7, 1.25 * dificultat),
    salut: 70
  });
}

function finalitzarPartida() {
  estat = "derrota";
  disparant = false;
  document.getElementById("baixes-finals").textContent = baixes;
  document.getElementById("ratxa-final").textContent = millorRatxa;
  menuDerrota.classList.remove("ocult");
}

function bucle(temps) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Dibuixar graella tàctica del terra
  ctx.strokeStyle = "#232b36";
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
  }

  // Dibuixar cobertures
  ctx.fillStyle = "#334155";
  ctx.strokeStyle = "#64748b";
  murs.forEach(m => {
    ctx.fillRect(m.x, m.y, m.w, m.h);
    ctx.strokeRect(m.x, m.y, m.w, m.h);
  });

  if (estat === "jugant") {
    if (disparant) disparar();

    // Aparició d'enemics progressiva
    const intervalSpawn = Math.max(650, 1750 - baixes * 25);
    if (temps - ultimSpawn > intervalSpawn) {
      generarEnemic();
      ultimSpawn = temps;
    }

    // Moviment jugador amb col·lisió als murs i vores
    let nx = jugador.x;
    let ny = jugador.y;
    if (tecles["w"]) ny -= jugador.vel;
    if (tecles["s"]) ny += jugador.vel;
    if (tecles["a"]) nx -= jugador.vel;
    if (tecles["d"]) nx += jugador.vel;

    nx = Math.max(jugador.r, Math.min(canvas.width - jugador.r, nx));
    ny = Math.max(jugador.r, Math.min(canvas.height - jugador.r, ny));

    if (!xocaMur(nx, jugador.y, jugador.r)) jugador.x = nx;
    if (!xocaMur(jugador.x, ny, jugador.r)) jugador.y = ny;

    // Dibuixar jugador
    const angle = Math.atan2(ratoli.y - jugador.y, ratoli.x - jugador.x);
    ctx.save();
    ctx.translate(jugador.x, jugador.y);
    ctx.rotate(angle);
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath(); ctx.arc(0, 0, jugador.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(8, -3, 16, 6);
    ctx.restore();

    // Bales
    for (let i = bales.length - 1; i >= 0; i--) {
      const b = bales[i];
      b.x += b.vx;
      b.y += b.vy;

      if (b.x < 0 || b.x > canvas.width || b.y < 0 || b.y > canvas.height || xocaMur(b.x, b.y, 2)) {
        bales.splice(i, 1);
        continue;
      }

      ctx.fillStyle = "#facc15";
      ctx.beginPath(); ctx.arc(b.x, b.y, 3, 0, Math.PI * 2); ctx.fill();
    }

    // Enemics
    for (let i = enemics.length - 1; i >= 0;

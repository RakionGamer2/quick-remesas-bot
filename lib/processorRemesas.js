import { createCanvas, loadImage, registerFont } from "canvas";
import path from "path";

const fontPath = path.join(process.cwd(), "fonts", "Roboto-SemiBold.ttf");

try {
  registerFont(fontPath, { family: "Roboto SemiBold" });
} catch (err) {
  console.error("Error al registrar la fuente:", err);
}

const TEMPLATES_BY_DAY = {
  lunes: "remesas-lunes.png",
  martes: "remesas-martes.png",
  miercoles: "remesas-miercoles.png",
  jueves: "remesas-jueves.png",
  viernes: "remesas-viernes.png",
  sabado: "remesas-sabado.png",
  domingo: "remesas-domingo.png",
};

// Coordenadas fijas estándar [X, Y] (Martes a Sábado, lienzo 1080x1080)
const POSITIONS = {
  "Chile":     [620, 234],
  "Peru":      [946, 287],
  "Perú":      [946, 287],
  "Colombia":  [574, 330],
  "Brasil":    [872, 379],
  "Argentina": [632, 416],
  "Panamá":    [945, 480],
  "Panama":    [945, 480],
  "EEUU":      [594, 512],
  "eeuu":      [594, 512],
  "España":    [890, 575],
  "Mexico":    [688, 610],
  "México":    [688, 610],
};

// Coordenadas centradas dentro de cada píldora para Domingo (lienzo 1254x1254)
const POSITIONS_DOMINGO = {
  "Chile":     [716, 276],
  "Peru":      [1100, 333],
  "Perú":      [1100, 333],
  "Colombia":  [635, 385],
  "Brasil":    [990, 442],
  "Argentina": [723, 488],
  "Panamá":    [1086, 560],
  "Panama":    [1086, 560],
  "EEUU":      [659, 596],
  "eeuu":      [659, 596],
  "España":    [1007, 673],
  "Espana":    [1007, 673],
  "Mexico":    [784, 708],
  "México":    [784, 708],
};

// ========================================================
// 🛠️ COORDENADAS HARDCODEADAS SOLO PARA EL EJE X DEL LUNES
// (Modifica directamente los números de esta lista)
// ========================================================
const POSITIONS_X_LUNES = {
  "Chile":     620,
  "Peru":      946,
  "Perú":      946,
  "Colombia":  574,
  "Brasil":    872,
  "Argentina": 632,
  "EEUU":      594,
  "eeuu":      594,
  "España":    890,
  "Panamá":    959,
  "Panama":    959,
  "Mexico":    688,
  "México":    688,
};

/**
 * Genera la hora en formato "HH:MM Am/Pm hora Vzla" según la zona horaria de Venezuela.
 * @param {Date} date
 * @returns {string} Ejemplo: "11:00 Am hora Vzla"
 */
export function getTimeVzla(date = new Date()) {
  const parts = date.toLocaleTimeString("en-US", {
    timeZone: "America/Caracas",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  const [time, period] = parts.split(" ");
  const formattedPeriod = period
    ? period.charAt(0).toUpperCase() + period.slice(1).toLowerCase()
    : "";
  return `${time} ${formattedPeriod} hora Vzla`;
}

export async function createImageWithRatesRemesas(rates, optionalDay = null, customDate = new Date()) {
  const dateObj = customDate instanceof Date ? customDate : new Date();

  // Determinar el día de la semana según horario de Venezuela
  const resolvedDay = (optionalDay || dateObj.toLocaleDateString("es-VE", {
    timeZone: "America/Caracas",
    weekday: "long",
  })).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  const isLunes = resolvedDay === "lunes";
  const isDomingo = resolvedDay === "domingo";
  const templateName = TEMPLATES_BY_DAY[resolvedDay] || "remesas-lunes.png";
  const imagePath = path.join(process.cwd(), "public", "remesas", templateName);
  const image = await loadImage(imagePath);

  const canvas = createCanvas(image.width, image.height);
  const ctx = canvas.getContext("2d");

  ctx.drawImage(image, 0, 0);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#000000";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";

  // Fecha actual en hora de Venezuela (DD/MM/YYYY)
  const now = dateObj.toLocaleDateString("es-VE", {
    timeZone: "America/Caracas",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  // Hora actual en hora de Venezuela (HH:MM Am/Pm hora Vzla)
  const timeText = getTimeVzla(dateObj);

  // 1. Fecha alineada con el banner amarillo de la plantilla
  ctx.font = "43px Roboto SemiBold";
  ctx.lineWidth = 5.5;
  const dateX = isDomingo ? 170 : 142;
  const dateY = isDomingo ? 238 : 209;
  ctx.strokeText(now, dateX, dateY);
  ctx.fillText(now, dateX, dateY);

  // 2. Hora alineada debajo de la fecha
  ctx.font = "32px Roboto SemiBold";
  ctx.lineWidth = 4.5;
  const timeX = isDomingo ? 166 : 177;
  const timeY = isDomingo ? 290 : 258;
  ctx.strokeText(timeText, timeX, timeY);
  ctx.fillText(timeText, timeX, timeY);

  // 3. Pintar tasas en las píldoras con fuente 42px
  ctx.font = "42px Roboto SemiBold";
  ctx.lineWidth = 6;
  const activePositions = isDomingo ? POSITIONS_DOMINGO : POSITIONS;
  for (const [country, value] of Object.entries(rates)) {
    const pos = activePositions[country];
    if (pos) {
      // Si es lunes y el país está en POSITIONS_X_LUNES, toma ese X; de lo contrario usa pos[0]
      const posX = (isLunes && POSITIONS_X_LUNES[country] !== undefined)
        ? POSITIONS_X_LUNES[country]
        : pos[0];

      const posY = pos[1]; // El eje Y permanece intacto

      const text = `${value}`;
      ctx.strokeText(text, posX, posY);
      ctx.fillText(text, posX, posY);
    }
  }

  return canvas.toBuffer("image/png");
}
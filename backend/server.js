// backend/server.js
const express = require("express");
const cors = require("cors");
const { exec } = require("child_process");
const app = express();
const PORT = 3000;
const fs = require("fs");
const path = require("path");

let OUI_MAP = {};
try {
  const ouiPath = path.join(__dirname, "oui.json");
  const data = fs.readFileSync(ouiPath, "utf8");
  OUI_MAP = JSON.parse(data);
  console.log("OUI cargado:", Object.keys(OUI_MAP).length, "fabricantes.");
} catch (e) {
  console.log("No se pudo cargar oui.json. Usando OUI vacío.");
}


app.use(
  cors({
    origin: "http://localhost:5173",
  })
);

app.use(express.json());

/**
 * Ejecuta un comando en la terminal y devuelve stdout en una promesa
 */
function runCommand(cmd) {
  return new Promise((resolve, reject) => {
    exec(cmd, { encoding: "utf8" }, (err, stdout, stderr) => {
      if (err) {
        console.error("Error ejecutando comando:", cmd);
        console.error(stderr);
        return reject(err);
      }
      resolve(stdout);
    });
  });
}

/**
 * Hace ping a una IP (1 solo intento, timeout corto)
 * Devuelve true si responde, false si no.
 */
function pingIp(ip) {
  const isWin = process.platform === "win32";
  const cmd = isWin
    ? `ping -n 1 -w 200 ${ip}`       // Windows
    : `ping -c 1 -W 1 ${ip}`;        // Linux/Mac

  return new Promise((resolve) => {
    exec(cmd, (error, stdout) => {
      if (error) {
        return resolve(false);
      }
      const alive = stdout.toLowerCase().includes("ttl=");
      resolve(alive);
    });
  });
}

/**
 * Intenta resolver el nombre de host para una IP.
 * Usa nslookup (funciona en Windows, Linux, Mac).
 */
function resolveHost(ip) {
  const cmd = `nslookup ${ip}`;

  return new Promise((resolve) => {
    exec(cmd, { encoding: "utf8", timeout: 2000 }, (err, stdout) => {
      if (err || !stdout) {
        return resolve("");
      }

      // Buscamos algo tipo "name = NOMBRE"
      const match = stdout.match(/name\s*=\s*([^\s]+)\.?/i);
      if (match && match[1]) {
        return resolve(match[1]);
      }

      // En algunos Windows la IP y el nombre salen en la misma línea
      const altMatch = stdout.match(/Nombre:\s*([^\r\n]+)/i);
      if (altMatch && altMatch[1]) {
        return resolve(altMatch[1].trim());
      }

      resolve("");
    });
  });
}

/**
 * Escanea un rango de IPs dentro de una red (por ejemplo 192.168.1.1 - 192.168.1.50)
 * y, si responden, intenta averiguar el hostname.
 */
async function scanNetworkIps(base, start = 100, end = 120) {
  const tasks = [];

  for (let i = start; i <= end; i++) {
    const ip = `${base}${i}`;
    tasks.push(
      (async () => {
        const alive = await pingIp(ip);
        if (!alive) return null;

        const host = await resolveHost(ip).catch(() => "");
        return { ip, host, alive };
      })()
    );
  }

  const results = await Promise.all(tasks);
  return results.filter(Boolean); // quitamos los null
}

/**
 * Lee la tabla ARP del sistema y devuelve una lista { ip, mac }
 */
async function readArpTable() {
  const isWin = process.platform === "win32";
  const cmd = isWin ? "arp -a" : "arp -n";

  const output = await runCommand(cmd);

  const lines = output.split(/\r?\n/);
  const entries = [];

  for (const line of lines) {
    // Ejemplo Windows:
    //  192.168.1.1           00-11-22-33-44-55     dinámica
    const match = line.match(
      /(\d+\.\d+\.\d+\.\d+)\s+([0-9a-fA-F:-]{11,17})\s+/
    );
    if (match) {
      const ip = match[1];
      const mac = match[2].replace(/-/g, ":").toUpperCase();
      entries.push({ ip, mac });
    }
  }

  return entries;
}

// --- ENDPOINT REAL: Escaneo de IP ---
app.get("/api/ip-scan", async (req, res) => {
  const base = req.query.base || "192.168.1.";
  const start = parseInt(req.query.start ?? "100", 10);
  const end = parseInt(req.query.end ?? "120", 10);

  try {
    console.log("Iniciando escaneo de IP real...");
    const alive = await scanNetworkIps(base, start, end);

    const devices = alive.map((item) => ({
      ip: item.ip,
      host: item.host || "", // si no se pudo resolver, vacío
      status: "Activo",
    }));

    res.json(devices);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Error realizando escaneo real de IP",
    });
  }
});


// --- ENDPOINT REAL: Escaneo de MAC ---
app.get("/api/mac-scan", async (req, res) => {
  const base = req.query.base || "192.168.1.";
  const start = parseInt(req.query.start ?? "1", 10);
  const end = parseInt(req.query.end ?? "50", 10);

  try {
    console.log("Iniciando escaneo de MAC real...");

    // 1) Ping al rango indicado para poblar ARP
    await scanNetworkIps(base, start, end);

    // 2) Leemos la tabla ARP
    const arpEntries = await readArpTable();

    const devices = arpEntries.map((entry) => {
    const prefix = entry.mac.slice(0, 8); // ej: "74:3A:EF"
    const vendor = OUI_MAP[prefix] || "Desconocido";

    return {
        ip: entry.ip,
        mac: entry.mac,
        vendor,
        type: "Dispositivo",
      };
    });


    res.json(devices);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Error realizando escaneo real de MAC",
    });
  }
});

// Endpoint de prueba
app.get("/", (req, res) => {
  res.send("API de administración de red (Node.js) funcionando ✅");
});

app.listen(PORT, () => {
  console.log(`Servidor Node escuchando en http://localhost:${PORT}`);
});

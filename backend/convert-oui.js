const fs = require("fs");
const path = require("path");

const input = path.join(__dirname, "oui.txt");
const output = path.join(__dirname, "oui.json");

const text = fs.readFileSync(input, "utf8");
const lines = text.split(/\r?\n/);

const OUI_MAP = {};

for (const line of lines) {
  // Formato típico: 
  // 74-3A-EF   (hex)        TP-LINK TECHNOLOGIES CO.,LTD.
  const match = line.match(/^([0-9A-F]{2}-[0-9A-F]{2}-[0-9A-F]{2})\s+\(hex\)\s+(.+)/i);
  if (match) {
    const prefix = match[1].replace(/-/g, ":").toUpperCase(); // "74:3A:EF"
    const vendor = match[2].trim();
    OUI_MAP[prefix] = vendor;
  }
}

fs.writeFileSync(output, JSON.stringify(OUI_MAP, null, 2), "utf8");
console.log("Convertido exitosamente → oui.json");

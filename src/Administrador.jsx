// src/Administrador.jsx
import React, { useState } from "react";
import "./administrador.css";

export default function Administrador() {
    const [speedResult, setSpeedResult] = useState(null);
    const [isTesting, setIsTesting] = useState(false);
    const [error, setError] = useState(null);
    const [macDevices, setMacDevices] = useState([]);
    const [isScanningMac, setIsScanningMac] = useState(false);
    const [ipDevices, setIpDevices] = useState([]);
    const [isScanningIp, setIsScanningIp] = useState(false);


    //-------------------Speed Test----------------------
    async function runSpeedTest() {
    try {
          // limpiar otros resultados
          setIpDevices([]);
          setIsScanningIp(false);
          setMacDevices([]);
          setIsScanningMac(false);
          setError(null);

          setIsTesting(true);
          setSpeedResult(null);

          // 5 MB (aprox) desde Cloudflare
          const testUrl = "https://speed.cloudflare.com/__down?bytes=5000000";

          const start = performance.now();
          await fetch(testUrl, { cache: "no-store" });
          const end = performance.now();

          const seconds = (end - start) / 1000;
          const bytes = 5_000_000;
          const bits = bytes * 8;
          const mbps = bits / seconds / 1_000_000;

          setSpeedResult({
            mbps: mbps.toFixed(2),
            seconds: seconds.toFixed(2),
          });
        } catch (e) {
          setError("No se pudo medir la velocidad. Revisa tu conexión e intenta de nuevo.");
        } finally {
          setIsTesting(false);
    }
  }
  //---------------Escaneo de MACs-------------------------------------------------------
    async function scanMacs() {
    // limpiar otros resultados
    setIpDevices([]);
    setIsScanningIp(false);
    setSpeedResult(null);
    setError(null);

    setIsScanningMac(true);
    setMacDevices([]);

    try {
      const response = await fetch("http://localhost:3000/api/mac-scan");
      if (!response.ok) {
        throw new Error("Respuesta no válida del servidor");
      }

      const data = await response.json();
      setMacDevices(data);
    } catch (e) {
      console.error(e);
      setError(
        "No se pudo obtener el escaneo de MAC desde el servidor. Verifica que Node.js esté corriendo."
      );
    } finally {
      setIsScanningMac(false);
    }
  }
//--------------Escaneo de IPs------------------------------------------------------------------------
  async function scanIps() {
    // limpiar otros resultados ...
    setIsScanningIp(true);
    setIpDevices([]);

    try {
      // aquí puedes ajustar el rango que quieras desde React
      const base = "192.168.1.";
      const start = 100;
      const end = 120;

      const response = await fetch(
        `http://localhost:3000/api/ip-scan?base=${encodeURIComponent(
          base
        )}&start=${start}&end=${end}`
      );

      if (!response.ok) {
        throw new Error("Respuesta no válida del servidor");
      }

      const data = await response.json();
      setIpDevices(data);
    } catch (e) {
      console.error(e);
      setError(
        "No se pudo obtener el escaneo de IP desde el servidor. Verifica que Node.js esté corriendo."
      );
    } finally {
      setIsScanningIp(false);
    }
  }

//-----------------------------------------------------------------------------------------------------
  return (
    <div className="page">
      <header>Gestión Intuitiva</header>

      <main className="wrap">
        <div className="top-actions">
          <button className="btn-rect" aria-label="Reiniciar router (demo)">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M3 12a9 9 0 1 0 3-6.7"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M3 3v6h6"
                stroke="currentColor"
                strokeWidth="2"
              />
            </svg>
            <span>Reiniciar</span>
          </button>
        </div>

        <section className="grid" aria-label="Funciones principales">
          {/* Escaneo de IP */}
          <button className="bubble" aria-describedby="tip-ip" onClick={scanIps}>
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M3 5h18v14H3z"
                stroke="currentColor"
                strokeWidth="2"
              />
              <circle
                cx="8"
                cy="12"
                r="2"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M12 12h7"
                stroke="currentColor"
                strokeWidth="2"
              />
            </svg>
            <div className="label">Escaneo de IP</div>
            <div className="tooltip" id="tip-ip">
              Dirección única de cada dispositivo conectado a tu red.
            </div>
          </button>

          {/* Escaneo de MAC */}
          <button
            className="bubble"
            aria-describedby="tip-mac"
            onClick={scanMacs}
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect
                x="3"
                y="6"
                width="18"
                height="12"
                rx="2"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M7 10h10M7 14h6"
                stroke="currentColor"
                strokeWidth="2"
              />
            </svg>
            <div className="label">Escaneo de MAC</div>
            <div className="tooltip" id="tip-mac">
              Conoce qué modelo o fabricante del equipo está conectado a tu red.
            </div>
          </button>
          

          {/* Ocultar Wi-Fi */}
          <button className="bubble" aria-describedby="tip-hide">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M1.5 12s3.5-7 10.5-7 10.5 7 10.5 7-3.5 7-10.5 7S1.5 12 1.5 12Z"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M14.5 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z"
                stroke="currentColor"
                strokeWidth="2"
              />
            </svg>
            <div className="label">Ocultar Wi-Fi</div>
            <div className="tooltip" id="tip-hide">
              Oculta tu SSID para reducir la visibilidad frente a intrusos.
            </div>
          </button>

          {/* Velocidad de Internet */}
          <button className="bubble" aria-describedby="tip-speed" onClick={runSpeedTest}>
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M4 20a8 8 0 1 1 16 0"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M12 12l5 3"
                stroke="currentColor"
                strokeWidth="2"
              />
            </svg>
            <div className="label">Velocidad de Internet</div>
            <div className="tooltip" id="tip-speed">
              Permite visualizar las velocidades actuales de tu conexión.
            </div>
          </button>
        </section>

        {isTesting && (
          <p className="speed-status">
            Midiendo velocidad de tu conexión...
          </p>
        )}

        {error && <p className="speed-error">{error}</p>}

        {speedResult && !isTesting && (
          <div className="speed-card">
            <h2>Resultado de tu conexión</h2>
            <p className="speed-main">
              <span className="speed-number">{speedResult.mbps}</span> Mbps
            </p>
            <p className="speed-extra">
              Tiempo de prueba: {speedResult.seconds} s
            </p>
          </div>
        )}

        {isScanningMac && (
          <p className="mac-status">
            Escaneando dispositivos conectados a tu red...
          </p>
        )}

        {/* Panel de resultados: Escaneo de IP */}
        {isScanningIp && (
          <p className="ip-status">
            Escaneando direcciones IP en tu red...
          </p>
        )}

        {ipDevices.length > 0 && !isScanningIp && (
          <div className="ip-card">
            <h2>Direcciones IP respondieron en la red</h2>
            <table className="ip-table">
              <thead>
                <tr>
                  <th>IP</th>
                  <th>Host</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {ipDevices.map((dev) => (
                  <tr key={dev.ip}>
                    <td>{dev.ip}</td>
                    <td>{dev.host}</td>
                    <td>{dev.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="ip-note">
                * Datos generados por el backend en Node.js. En producción, esta API
                podría usar ping o herramientas de escaneo de red reales.
            </p>
          </div>
        )}

        {/* Panel de resultados: Escaneo de MAC */}
        {isScanningMac && (
          <p className="mac-status">
            Escaneando dispositivos conectados a tu red...
          </p>
        )}

        {macDevices.length > 0 && !isScanningMac && (
          <div className="mac-card">
            <h2>Dispositivos detectados en la red</h2>
            <table className="mac-table">
              <thead>
                <tr>
                  <th>MAC</th>
                  <th>Fabricante</th>
                  <th>Tipo</th>
                </tr>
              </thead>
              <tbody>
                {macDevices.map((dev) => (
                  <tr key={dev.mac}>
                    <td>{dev.mac}</td>
                    <td>{dev.vendor}</td>
                    <td>{dev.type}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mac-note">
              * Datos generados por el backend en Node.js. En producción, esta API
                podría integrarse con tu router o herramientas de escaneo de red.
            </p>
          </div>
        )}


        <footer>
          Demo visual — los botones muestran descripción al pasar el cursor.
        </footer>
      </main>
    </div>
  );
}

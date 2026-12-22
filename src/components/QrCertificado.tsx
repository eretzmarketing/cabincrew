import QRCode from "qrcode";

/** QR code em SVG (sem script, funciona no servidor, no editor e na impressão). */
export default function QrCertificado({ texto, cor = "#1f2a44" }: { texto: string; cor?: string }) {
  const qr = QRCode.create(texto, { errorCorrectionLevel: "M" });
  const n = qr.modules.size, d = qr.modules.data, m = 2; // margem branca de 2 módulos
  let caminho = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[y * n + x]) caminho += `M${x + m} ${y + m}h1v1h-1z`;
  return (
    <svg viewBox={`0 0 ${n + 2 * m} ${n + 2 * m}`} shapeRendering="crispEdges" className="block h-auto w-full" role="img" aria-label="QR code de verificação do certificado">
      <rect width={n + 2 * m} height={n + 2 * m} fill="#fff" />
      <path d={caminho} fill={cor} />
    </svg>
  );
}

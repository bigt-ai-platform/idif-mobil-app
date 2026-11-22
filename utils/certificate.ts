import type { Certificate } from '@/types/proof';

export function buildCertificateHTML(cert: Certificate): string {
  const date = new Date(cert.timestamp);
  const formatted = date.toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  });
  const time = date.toLocaleTimeString('en-US', {
    hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'UTC',
  }) + ' UTC';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>IDIF Certificate – ${cert.projectTitle}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Helvetica Neue', Arial, sans-serif; background: #16130e; color: #e9e1d8; padding: 40px; }
    .cert { max-width: 680px; margin: 0 auto; border: 1px solid #504534; border-radius: 16px; padding: 48px; }
    .seal { text-align: center; margin-bottom: 32px; }
    .seal-circle { width: 80px; height: 80px; border-radius: 50%; background: #231f1a; border: 2px solid #ffbb39; display: inline-flex; align-items: center; justify-content: center; font-size: 40px; }
    .verified-pill { display: inline-block; background: rgba(97,222,151,0.15); color: #61de97; padding: 4px 16px; border-radius: 999px; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 16px; }
    h1 { font-size: 22px; font-weight: 700; color: #e9e1d8; text-align: center; margin-bottom: 8px; }
    .project-name { background: #231f1a; color: #ffbb39; padding: 6px 20px; border-radius: 999px; font-size: 13px; font-weight: 600; display: inline-block; margin-bottom: 8px; }
    .subtitle { font-size: 11px; color: #9d8f7a; text-align: center; margin-bottom: 32px; }
    .divider { border: none; border-top: 1px solid #38342e; margin: 24px 0; }
    .section-title { font-size: 14px; font-weight: 600; color: #e9e1d8; margin-bottom: 16px; }
    .row { display: flex; justify-content: space-between; align-items: flex-start; padding: 12px 0; border-bottom: 1px solid #231f1a; }
    .row:last-child { border-bottom: none; }
    .row-label { font-size: 13px; color: #9d8f7a; }
    .row-value { font-size: 13px; color: #e9e1d8; font-weight: 600; text-align: right; max-width: 60%; }
    .hash { font-family: monospace; font-size: 11px; color: #feba38; word-break: break-all; }
    .footer { margin-top: 32px; padding: 16px; background: #110e09; border-radius: 8px; font-size: 11px; color: #9d8f7a; text-align: center; line-height: 1.6; }
  </style>
</head>
<body>
  <div class="cert">
    <div class="seal">
      <div class="seal-circle">✓</div>
      <br/>
      <span class="verified-pill">Cryptographically Verified & Immutable</span>
    </div>
    <h1 style="text-align:center">Certificate of Invention &amp; Prior Art Notarization</h1>
    <div style="text-align:center;margin:12px 0">
      <span class="project-name">${cert.projectTitle}</span>
    </div>
    <p class="subtitle">Archival Vault Entry • IDIF Blockchain Protocol</p>
    <hr class="divider"/>
    <div class="section-title">Cryptographic Ledger Proof</div>
    <div class="row"><span class="row-label">Timestamp</span><span class="row-value">${formatted}<br/><span style="font-size:11px;color:#ffbb39;font-family:monospace">${time}</span></span></div>
    <div class="row"><span class="row-label">Inventor</span><span class="row-value">${cert.inventorName}</span></div>
    <div class="row"><span class="row-label">Protection</span><span class="row-value">${cert.protectionType}</span></div>
    <div class="row"><span class="row-label">Blockchain</span><span class="row-value">${cert.network}<br/><span style="font-size:11px;color:#61de97">${cert.blockNumber}</span></span></div>
    <div class="row"><span class="row-label">Merkle Root Hash</span><span class="row-value hash">${cert.fingerprint}</span></div>
    <div class="row"><span class="row-label">Transaction ID</span><span class="row-value hash">${cert.txId}</span></div>
    <div class="footer">
      This record proves your work existed at this date and time. It does not replace legal registration.<br/>
      Verify at: ${cert.verificationUrl}<br/>
      RFC 3161 &amp; ANSI X9.95 Compliant Cryptographic Timestamp
    </div>
  </div>
</body>
</html>`;
}

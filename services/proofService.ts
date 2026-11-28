import { mockDelay } from './mockDelay';
import { mockProjects } from '@/data/projects';
import type { Certificate, VerificationResult } from '@/types/proof';
import { isBackendLive } from './backend/config';
import { getIp, getProject, ipCertificateUrl, listIps } from './backend/api';

// ── mock fixtures (demo mode) ─────────────────────────────────────────────

// Certificates exist for published/protected projects
const certificates: Record<string, Certificate> = {
  proj_001: {
    projectId: 'proj_001',
    projectTitle: 'Project Aether: Autonomous Decentralized Drone Mesh',
    fingerprint: '8f921f0a3c9e782b13904e2197ce1d02c4b78a901e194821a37c4db8e2197a3b',
    txId: '0x4a9b71f92e8317ca61908efc0192842015ac78229034d4b8e2197f021f9b1234',
    network: 'Ethereum Mainnet',
    blockNumber: '#19,842,015',
    protectionType: 'Patent Prior Art (WIPO Rule 34)',
    timestamp: '2024-10-24T14:38:22Z',
    inventorName: 'Aurora Solitude',
    verificationUrl: 'https://verify.idif.app/c/0x4a9b71f92e8317ca',
  },
  proj_002: {
    projectId: 'proj_002',
    projectTitle: 'Helios Sub-Orbital Solar Concentrator',
    fingerprint: '60dd96b2e4a91f33c7e8029b4d712a9fc50182d4739eacbf2390174a83e47d9c',
    txId: '0x7f3c2a1b9e8d5f4c3b2a1908e7d6c5b4a3f2e1d0c9b8a7f6e5d4c3b2a1b9e8d',
    network: 'Ethereum Mainnet',
    blockNumber: '#19,838,721',
    protectionType: 'Trade Secret (Timestamp)',
    timestamp: '2024-10-18T16:00:00Z',
    inventorName: 'Kiran Patel',
    verificationUrl: 'https://verify.idif.app/c/0x7f3c2a1b9e8d5f4c',
  },
};

export const proofService = {
  async getCertificate(projectId: string): Promise<Certificate> {
    if (isBackendLive) {
      let ipId = projectId;
      // Proof screens navigate with a project id (a group id). Resolve the
      // linked IP claim first; fall back to treating the id as an ipId.
      try {
        const detail = await getProject(projectId);
        if (detail.project.ipId) ipId = detail.project.ipId;
      } catch {
        /* not a project id — use it as the ipId */
      }

      const detail = await getIp(ipId);
      const res = await fetch(`${ipCertificateUrl(ipId)}?format=json`);
      if (!res.ok) throw new Error('Confirmed certificate unavailable');
      const certificate = (await res.json()) as {
        txid: string;
        anchorTxid?: string | null;
        anchoredAt: string;
        chainConfirmedAt?: string | null;
      };
      if (certificate.txid !== detail.asset.txid || !Number.isFinite(Date.parse(certificate.anchoredAt))) {
        throw new Error('Certificate does not match the confirmed claim');
      }
      const kind = String(detail.asset.ipKind ?? 'copyright');
      const kindLabel =
        kind === 'patent'
          ? 'Patent Prior Art'
          : kind === 'trademark'
            ? 'Trademark (Timestamp)'
            : kind === 'design'
              ? 'Design (Timestamp)'
              : kind === 'tradesecret'
                ? 'Trade Secret (Timestamp)'
                : 'Copyright (Timestamp)';

      return {
        projectId,
        projectTitle: detail.asset.title,
        fingerprint: detail.asset.docHash ?? detail.asset.txid,
        txId: certificate.anchorTxid ?? certificate.txid,
        network: 'BigTangle L1-SOCIAL',
        blockNumber: '—',
        protectionType: kindLabel,
        timestamp: certificate.chainConfirmedAt ?? certificate.anchoredAt,
        inventorName: detail.asset.owner,
        verificationUrl: ipCertificateUrl(ipId),
      };
    }

    const cert = certificates[projectId] || mockProjects.find(p => p.id === projectId) ? {
      projectId: projectId || 'proj_001',
      projectTitle: mockProjects.find(p => p.id === projectId)?.title || 'Project Aether: Autonomous Decentralized Drone Mesh',
      fingerprint: mockProjects.find(p => p.id === projectId)?.hash || '8f921f0a3c9e782b13904e2197ce1d02c4b78a901e194821a37c4db8e2197a3b',
      txId: mockProjects.find(p => p.id === projectId)?.txId || '0x4a9b71f92e8317ca61908efc0192842015ac78229034d4b8e2197f021f9b1234',
      network: 'Ethereum Mainnet',
      blockNumber: '#19,842,015',
      protectionType: 'Patent Prior Art (WIPO Rule 34)',
      timestamp: mockProjects.find(p => p.id === projectId)?.publishedAt || '2024-10-24T14:38:22Z',
      inventorName: 'Aurora Solitude',
      verificationUrl: 'https://verify.idif.app/c/0x4a9b71f92e8317ca',
    } : certificates['proj_001'];

    return mockDelay({ ...cert });
  },

  async verifyFingerprint(fingerprint: string): Promise<VerificationResult> {
    if (isBackendLive) {
      const ips = await listIps({ limit: 200 });
      const matched = ips.find((asset) => asset.docHash === fingerprint);
      return matched
        ? {
            matched: true,
            fingerprint,
            matchedProjectTitle: matched.title,
            matchedTimestamp: matched.confirmedAt,
          }
        : { matched: false, fingerprint };
    }

    const matched = Object.values(certificates).find(
      (c) => c.fingerprint === fingerprint
    );
    if (matched) {
      return mockDelay({
        matched: true,
        fingerprint,
        matchedProjectTitle: matched.projectTitle,
        matchedTimestamp: matched.timestamp,
      });
    }
    return mockDelay({ matched: false, fingerprint });
  },

  buildVerificationLink(txId: string): string {
    return `https://verify.idif.app/c/${txId.slice(0, 18)}`;
  },
};

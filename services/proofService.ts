import { mockDelay } from './mockDelay';
import { mockProjects } from '@/data/projects';
import type { Certificate, VerificationResult } from '@/types/proof';
import { isBackendLive } from './backend/config';
import { getIp, getProject, ipCertificateUrl, listIps } from './backend/api';
import { PUBLIC_APP_URL } from '@/constants/config';

// ── mock fixtures (demo mode) ─────────────────────────────────────────────

// Certificates exist for published/protected projects
const certificates: Record<string, Certificate> = {
  proj_001: {
    projectId: 'proj_001',
    projectTitle: 'Demo project',
    fingerprint: '8f921f0a3c9e782b13904e2197ce1d02c4b78a901e194821a37c4db8e2197a3b',
    txId: '0x4a9b71f92e8317ca61908efc0192842015ac78229034d4b8e2197f021f9b1234',
    network: 'Bigt-AI L1-SOCIAL',
    blockNumber: '—',
    protectionType: 'Patent Prior Art',
    timestamp: '—',
    inventorName: 'Demo identity',
    verificationUrl: `${PUBLIC_APP_URL}/verify/0x4a9b71f92e8317ca`,
  },
  proj_002: {
    projectId: 'proj_002',
    projectTitle: 'Demo project 2',
    fingerprint: '60dd96b2e4a91f33c7e8029b4d712a9fc50182d4739eacbf2390174a83e47d9c',
    txId: '0x7f3c2a1b9e8d5f4c3b2a1908e7d6c5b4a3f2e1d0c9b8a7f6e5d4c3b2a1b9e8d',
    network: 'Bigt-AI L1-SOCIAL',
    blockNumber: '—',
    protectionType: 'Trade Secret (Timestamp)',
    timestamp: '—',
    inventorName: 'Demo identity',
    verificationUrl: `${PUBLIC_APP_URL}/verify/0x7f3c2a1b9e8d5f4c`,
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
        ownerDid: detail.asset.owner,
        verificationUrl: `${PUBLIC_APP_URL}/verify/${encodeURIComponent(ipId)}`,
      };
    }

    const cert = certificates[projectId];
    if (cert) return mockDelay({ ...cert });

    const project = mockProjects.find(p => p.id === projectId);
    if (!project) {
      throw new Error('Certificate unavailable for this record.');
    }
    if (!project.txId) {
      throw new Error('Certificate has no confirmed transaction.');
    }
    return mockDelay({
      projectId: project.id,
      projectTitle: project.title,
      fingerprint: project.hash,
      txId: project.txId,
      network: 'Bigt-AI L1-SOCIAL',
      blockNumber: '—',
      protectionType: 'Patent Prior Art',
      timestamp: project.publishedAt || '—',
      inventorName: 'Demo identity',
      verificationUrl: `${PUBLIC_APP_URL}/verify/${project.txId.slice(0, 18)}`,
    });
  },

  async verifyFingerprint(fingerprint: string): Promise<VerificationResult> {
    if (isBackendLive) {
      // Ask the server for this exact hash. Downloading a global page and
      // filtering locally silently fails once the index holds more than the
      // page size.
      const matches = await listIps({ docHash: fingerprint, limit: 1 });
      const matched = matches[0];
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
    return `${PUBLIC_APP_URL}/verify/${txId.slice(0, 18)}`;
  },
};

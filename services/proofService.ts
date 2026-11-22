import { mockDelay } from './mockDelay';
import { mockProjects } from '@/data/projects';
import type { Certificate, VerificationResult } from '@/types/proof';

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
  proj_004: {
    projectId: 'proj_004',
    projectTitle: 'Biomorphic Soft-Robotics Actuator',
    fingerprint: 'a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4',
    txId: '0x1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2',
    network: 'Ethereum Mainnet',
    blockNumber: '#19,821,004',
    protectionType: 'Patent Prior Art (WIPO)',
    timestamp: '2024-09-29T15:00:00Z',
    inventorName: 'Marcus Thorne',
    verificationUrl: 'https://verify.idif.app/c/0x1a2b3c4d5e6f7a8b',
  },
  proj_005: {
    projectId: 'proj_005',
    projectTitle: 'ZK-SNARK Identity Verification Framework',
    fingerprint: 'f9e8d7c6b5a4938271605142f3e2d1c0b9a8f7e6d5c4b3a2918071f6e5d4c3b2',
    txId: '0x9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8',
    network: 'Ethereum Mainnet',
    blockNumber: '#19,830,500',
    protectionType: 'Copyright (Timestamp)',
    timestamp: '2024-10-05T11:30:00Z',
    inventorName: 'Aurora Solitude',
    verificationUrl: 'https://verify.idif.app/c/0x9a8b7c6d5e4f3a2b',
  },
  proj_008: {
    projectId: 'proj_008',
    projectTitle: 'BioSensor Neural Interface Chip',
    fingerprint: 'b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2',
    txId: '0x3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4',
    network: 'Ethereum Mainnet',
    blockNumber: '#19,835,112',
    protectionType: 'Patent Prior Art',
    timestamp: '2024-10-16T14:00:00Z',
    inventorName: 'Aurora Solitude',
    verificationUrl: 'https://verify.idif.app/c/0x3c4d5e6f7a8b9c0d',
  },
};

export const proofService = {
  async getCertificate(projectId: string): Promise<Certificate> {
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

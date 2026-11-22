import type { Project, ProjectStatus } from '@/types';
import type { StorageFolder, StoredFile } from '@/types/files';

// ─── Extended mock projects (8 projects across all statuses) ──────────────────

export const mockProjects: Project[] = [
  {
    id: 'proj_001',
    title: 'Project Aether: Autonomous Decentralized Drone Mesh',
    description:
      'Decentralized P2P airspace negotiation protocol utilizing zero-knowledge state proofs. A fully autonomous drone swarm system built on distributed consensus.',
    status: 'published',
    hash: '8f921f0a3c9e782b13904e2197ce1d02c4b78a901e194821a37c4db8e2197a3b',
    txId: '0x4a9b71f92e8317ca61908efc0192842015ac78229034d4b8e2197f021f9b1234',
    folderId: 'folder_001',
    ownerId: 'usr_001',
    collaborators: ['usr_002', 'usr_003', 'usr_004'],
    files: [
      { id: 'file_101', name: 'aether_flight_mesh_v2.bin', type: 'other', sizeBytes: 14_200_000, uploadedAt: '2024-10-24T14:38:00Z' },
      { id: 'file_102', name: 'architecture_schematic_cad.png', type: 'image', sizeBytes: 8_700_000, uploadedAt: '2024-10-24T14:38:10Z' },
      { id: 'file_103', name: 'wipo_prior_art_declaration.pdf', type: 'pdf', sizeBytes: 2_400_000, uploadedAt: '2024-10-22T09:00:00Z' },
    ],
    tags: ['ai', 'robotics', 'drone', 'blockchain', 'zkproof'],
    createdAt: '2024-10-01T09:00:00Z',
    publishedAt: '2024-10-24T14:38:22Z',
    category: 'AI & Robotics',
    isPublic: false,
  },
  {
    id: 'proj_002',
    title: 'Helios Sub-Orbital Solar Concentrator',
    description:
      'High-altitude solar concentrator using adaptive mirror geometry to capture sub-orbital solar radiation for terrestrial power relay systems.',
    status: 'published',
    hash: '60dd96b2e4a91f33c7e8029b4d712a9fc50182d4739eacbf2390174a83e47d9c',
    txId: '0x7f3c2a1b9e8d5f4c3b2a1908e7d6c5b4a3f2e1d0c9b8a7f6e5d4c3b2a1b9e8d',
    folderId: 'folder_002',
    ownerId: 'usr_001',
    collaborators: ['usr_005', 'usr_006'],
    files: [
      { id: 'file_201', name: 'helios_optics_design.dwg', type: 'other', sizeBytes: 18_500_000, uploadedAt: '2024-10-18T10:00:00Z' },
      { id: 'file_202', name: 'thermal_simulation_results.pdf', type: 'pdf', sizeBytes: 3_200_000, uploadedAt: '2024-10-17T15:00:00Z' },
    ],
    tags: ['cleantech', 'solar', 'energy', 'patent'],
    createdAt: '2024-10-10T08:00:00Z',
    publishedAt: '2024-10-18T16:00:00Z',
    category: 'CleanTech',
    isPublic: true,
  },
  {
    id: 'proj_003',
    title: 'NeuralCodec v4 Audio Compression',
    description:
      'Machine-learning audio codec achieving 10:1 lossless compression using neural predictive models trained on high-fidelity studio recordings.',
    status: 'draft',
    hash: '',
    txId: null,
    folderId: 'folder_003',
    ownerId: 'usr_001',
    collaborators: [],
    files: [
      { id: 'file_301', name: 'neuralcodec_whitepaper_v4.pdf', type: 'pdf', sizeBytes: 5_800_000, uploadedAt: '2024-10-11T12:00:00Z' },
    ],
    tags: ['audio', 'ml', 'codec', 'compression'],
    createdAt: '2024-10-11T11:00:00Z',
    publishedAt: null,
    category: 'Software',
    isPublic: false,
  },
  {
    id: 'proj_004',
    title: 'Biomorphic Soft-Robotics Actuator',
    description:
      'Fluid-driven silicone actuator mimicking cephalopod muscular architecture for minimally-invasive surgical robotics.',
    status: 'published',
    hash: 'a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4',
    txId: '0x1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2',
    folderId: 'folder_002',
    ownerId: 'usr_001',
    collaborators: ['usr_002', 'usr_007', 'usr_008'],
    files: [
      { id: 'file_401', name: 'actuator_cad_model.step', type: 'other', sizeBytes: 9_100_000, uploadedAt: '2024-09-29T14:00:00Z' },
      { id: 'file_402', name: 'material_specs.pdf', type: 'pdf', sizeBytes: 1_600_000, uploadedAt: '2024-09-28T11:00:00Z' },
    ],
    tags: ['hardware', 'robotics', 'biomedical', 'patent'],
    createdAt: '2024-09-20T08:00:00Z',
    publishedAt: '2024-09-29T15:00:00Z',
    category: 'Hardware',
    isPublic: true,
  },
  {
    id: 'proj_005',
    title: 'ZK-SNARK Identity Verification Framework',
    description:
      'Privacy-preserving identity protocol using zero-knowledge proofs for on-chain KYC without revealing personal data.',
    status: 'published',
    hash: 'f9e8d7c6b5a4938271605142f3e2d1c0b9a8f7e6d5c4b3a2918071f6e5d4c3b2',
    txId: '0x9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8',
    folderId: 'folder_001',
    ownerId: 'usr_001',
    collaborators: ['usr_003'],
    files: [
      { id: 'file_501', name: 'zk_identity_protocol.pdf', type: 'pdf', sizeBytes: 3_400_000, uploadedAt: '2024-10-05T10:00:00Z' },
      { id: 'file_502', name: 'circuit_implementation.circom', type: 'other', sizeBytes: 720_000, uploadedAt: '2024-10-04T16:00:00Z' },
    ],
    tags: ['privacy', 'zk', 'identity', 'blockchain'],
    createdAt: '2024-09-25T09:00:00Z',
    publishedAt: '2024-10-05T11:30:00Z',
    category: 'Cryptography',
    isPublic: false,
  },
  {
    id: 'proj_006',
    title: 'Adaptive Mesh Networking OS',
    description:
      'Distributed operating system for self-healing mesh networks in low-connectivity environments.',
    status: 'draft',
    hash: '',
    txId: null,
    folderId: null,
    ownerId: 'usr_001',
    collaborators: [],
    files: [],
    tags: ['networking', 'os', 'mesh', 'distributed'],
    createdAt: '2024-10-07T14:00:00Z',
    publishedAt: null,
    category: 'Systems',
    isPublic: false,
  },
  {
    id: 'proj_007',
    title: 'Quantum-Resistant Encryption Scheme',
    description:
      'Post-quantum cryptographic library using lattice-based algorithms for securing communications against quantum attacks.',
    status: 'draft',
    hash: '',
    txId: null,
    folderId: 'folder_003',
    ownerId: 'usr_001',
    collaborators: ['usr_004'],
    files: [
      { id: 'file_701', name: 'lattice_crypto_spec.pdf', type: 'pdf', sizeBytes: 2_900_000, uploadedAt: '2024-10-06T13:00:00Z' },
    ],
    tags: ['quantum', 'encryption', 'cryptography', 'security'],
    createdAt: '2024-10-05T10:00:00Z',
    publishedAt: null,
    category: 'Cryptography',
    isPublic: false,
  },
  {
    id: 'proj_008',
    title: 'BioSensor Neural Interface Chip',
    description:
      'Low-power ASIC for non-invasive neural signal acquisition and real-time processing for brain-computer interfaces.',
    status: 'published',
    hash: 'b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2',
    txId: '0x3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4',
    folderId: 'folder_002',
    ownerId: 'usr_001',
    collaborators: ['usr_005', 'usr_006', 'usr_007'],
    files: [
      { id: 'file_801', name: 'bci_chip_schematics.pdf', type: 'pdf', sizeBytes: 7_300_000, uploadedAt: '2024-10-15T09:00:00Z' },
    ],
    tags: ['hardware', 'neuroscience', 'asic', 'bci'],
    createdAt: '2024-10-08T08:00:00Z',
    publishedAt: '2024-10-16T14:00:00Z',
    category: 'Hardware',
    isPublic: true,
  },
];

// ─── Storage folders ──────────────────────────────────────────────────────────

export const mockFolders: StorageFolder[] = [
  { id: 'folder_001', name: 'AI & Robotics', color: 'amber', iconName: 'Cpu', itemCount: 6, sizeBytes: 1_257_728_000, lastModified: '2024-10-24T14:38:00Z' },
  { id: 'folder_002', name: 'Hardware & HSM', color: 'green', iconName: 'Microchip', itemCount: 4, sizeBytes: 859_832_320, lastModified: '2024-10-18T10:00:00Z' },
  { id: 'folder_003', name: 'Protocols & EVM', color: 'orange', iconName: 'Network', itemCount: 8, sizeBytes: 429_916_160, lastModified: '2024-10-11T12:00:00Z' },
  { id: 'folder_004', name: 'Patents & Deeds', color: 'rose', iconName: 'Award', itemCount: 5, sizeBytes: 387_973_120, lastModified: '2024-10-06T13:00:00Z' },
];

// ─── Stored files ─────────────────────────────────────────────────────────────

export const mockFiles: StoredFile[] = [
  { id: 'file_101', folderId: 'folder_001', name: 'aether_flight_mesh_v2.bin', extension: '.bin', sizeBytes: 14_200_000, uploadedAt: '2024-10-24T14:38:00Z', status: 'encrypted', projectId: 'proj_001' },
  { id: 'file_102', folderId: 'folder_001', name: 'architecture_schematic_cad.png', extension: '.png', sizeBytes: 8_700_000, uploadedAt: '2024-10-24T14:38:10Z', status: 'sealed', projectId: 'proj_001' },
  { id: 'file_103', folderId: 'folder_003', name: 'wipo_prior_art_declaration.pdf', extension: '.pdf', sizeBytes: 2_400_000, uploadedAt: '2024-10-22T09:00:00Z', status: 'signed', projectId: 'proj_001' },
  { id: 'file_104', folderId: 'folder_001', name: 'zk_snark_verification_circuit.circom', extension: '.circom', sizeBytes: 720_000, uploadedAt: '2024-10-20T16:00:00Z', status: 'attested', projectId: 'proj_005' },
  { id: 'file_201', folderId: 'folder_002', name: 'helios_optics_design.dwg', extension: '.dwg', sizeBytes: 18_500_000, uploadedAt: '2024-10-18T10:00:00Z', status: 'sealed', projectId: 'proj_002' },
  { id: 'file_202', folderId: 'folder_002', name: 'thermal_simulation_results.pdf', extension: '.pdf', sizeBytes: 3_200_000, uploadedAt: '2024-10-17T15:00:00Z', status: 'signed', projectId: 'proj_002' },
  { id: 'file_401', folderId: 'folder_002', name: 'actuator_cad_model.step', extension: '.step', sizeBytes: 9_100_000, uploadedAt: '2024-09-29T14:00:00Z', status: 'encrypted', projectId: 'proj_004' },
];

/**
 * components/features/legal/types.ts
 * Shared types for legal components.
 */

export interface LicenseEntry {
  name: string;
  version: string;
  license: string;
  repository?: string;
  licenseText?: string;
}

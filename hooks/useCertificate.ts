import { useState, useCallback } from 'react';
import { Share } from 'react-native';
import { proofService } from '@/services/proofService';
import { buildCertificateHTML } from '@/utils/certificate';
import type { Certificate } from '@/types/proof';

export function useCertificate(projectId: string) {
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);

  const fetch = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const cert = await proofService.getCertificate(projectId);
      setCertificate(cert);
    } catch {
      setError('Certificate not available.');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  const downloadPDF = useCallback(async () => {
    if (!certificate) return;
    try {
      setPdfBusy(true);
      // Dynamically import expo-print and expo-sharing to keep the bundle light
      const { printToFileAsync } = await import('expo-print');
      const { shareAsync } = await import('expo-sharing');
      const html = buildCertificateHTML(certificate);
      const { uri } = await printToFileAsync({ html, base64: false });
      await shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'IDIF Certificate' });
    } catch {
      throw new Error('Could not generate PDF.');
    } finally {
      setPdfBusy(false);
    }
  }, [certificate]);

  const shareLink = useCallback(async () => {
    if (!certificate) return;
    await Share.share({
      title: `IDIF Certificate – ${certificate.projectTitle}`,
      message: `Verified cryptographic proof: ${certificate.verificationUrl}`,
      url: certificate.verificationUrl,
    });
  }, [certificate]);

  return { certificate, loading, error, pdfBusy, fetch, downloadPDF, shareLink };
}

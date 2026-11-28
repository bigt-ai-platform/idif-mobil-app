import {
  createWallet,
  decryptWalletFile,
  encryptWalletFile,
  isPasswordProtectedWallet,
  serializeWalletFile,
} from '@/services/walletFileService';

describe('wallet password encryption', () => {
  it('round-trips a dual-key wallet with the ../wallet-compatible format', async () => {
    const wallet = await createWallet();
    const encrypted = await encryptWalletFile(wallet, 'correct horse battery staple');

    expect(isPasswordProtectedWallet(encrypted)).toBe(true);
    const parsed = JSON.parse(encrypted);
    expect(parsed).toEqual(
      expect.objectContaining({
        salt: expect.any(String),
        iv: expect.any(String),
        data: expect.any(String),
        N: expect.any(Number),
        r: expect.any(Number),
        p: expect.any(Number),
      }),
    );
    expect(encrypted).not.toContain(wallet.wallet.privateKey);

    const decrypted = await decryptWalletFile(encrypted, 'correct horse battery staple');
    expect(decrypted.wallet.address).toBe(wallet.wallet.address);
    expect(decrypted.keys?.map((k) => k.privateKey)).toEqual(
      wallet.keys?.map((k) => k.privateKey),
    );
  });

  it('rejects the wrong password', async () => {
    const wallet = await createWallet();
    const encrypted = await encryptWalletFile(wallet, 'correct horse battery staple');

    await expect(decryptWalletFile(encrypted, 'wrong password')).rejects.toThrow();
  });

  it('keeps plain wallet JSON readable', async () => {
    const wallet = await createWallet();
    const plain = serializeWalletFile(wallet);
    expect(isPasswordProtectedWallet(plain)).toBe(false);
  });
});

/**
 * Payment requests handed to the wallet: the default destination must be the
 * same L1 order-match chain the wallet app uses (`ordermatch`), with the base
 * token id `bc`, never L0 settlement unless explicitly requested.
 */
import {
  buildPaymentRequestJson,
  buildPaymentRequestLink,
  isSettlementChain,
  tokenIdFor,
} from '@/lib/paymentRequest';
import {
  DEFAULT_PAYMENT_CHAIN_ID,
  L1_ORDER_CHAIN_ID,
  L1_ORDER_MAINNET_URL,
  defaultL1OrderUrl,
} from '@/constants/chains';

describe('chains', () => {
  it('pins the wallet L1 order-match chain as the default payment rail', () => {
    expect(L1_ORDER_CHAIN_ID).toBe('ordermatch');
    expect(DEFAULT_PAYMENT_CHAIN_ID).toBe('ordermatch');
    expect(L1_ORDER_MAINNET_URL).toBe('https://92.5.34.128/l1/');
    expect(defaultL1OrderUrl()).toBe('https://92.5.34.128/l1/');
  });
});

describe('paymentRequest', () => {
  it('maps BIG to the base token id and defaults to the L1 order chain', () => {
    expect(tokenIdFor('BIG')).toBe('bc');
    expect(tokenIdFor('usd')).toBe('usd');
    expect(tokenIdFor(undefined)).toBe('bc');
    const json = JSON.parse(
      buildPaymentRequestJson({ address: '1Receiver', amount: 12.5, token: 'BIG', memo: 'Pledge' }),
    );
    expect(json).toEqual({
      address: '1Receiver',
      quantity: '12.5',
      tokenid: 'bc',
      memo: 'Pledge',
      chain: 'ordermatch',
    });
  });

  it('builds a wallet Send-Payment link with the default chain', () => {
    const link = buildPaymentRequestLink({ address: '1Receiver', amount: 5, token: 'BIG' });
    expect(link.startsWith('bigtai:///home/payment?')).toBe(true);
    expect(link).toContain('address=1Receiver');
    expect(link).toContain('amount=5');
    expect(link).toContain('tokenid=bc');
    expect(link).toContain('chain=ordermatch');
    expect(isSettlementChain(undefined)).toBe(false);
  });

  it('honours an explicit L0 settlement request', () => {
    const json = JSON.parse(
      buildPaymentRequestJson({ address: '1Receiver', amount: 1, token: 'BIG', chainId: '0' }),
    );
    expect(json.chain).toBe('0');
    expect(isSettlementChain('0')).toBe(true);
  });
});

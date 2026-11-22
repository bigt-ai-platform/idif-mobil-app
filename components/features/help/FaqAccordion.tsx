import React, { useState } from 'react';
import { View } from 'react-native';
import { FaqItem } from './FaqItem';
import { useT } from '@/hooks/useT';

export function FaqAccordion() {
  const { t } = useT();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs = [
    {
      q: t('help.faq1Q', 'What is an IP Proof Certificate?'),
      a: t('help.faq1A', 'An IP Proof Certificate is a tamper-evident cryptographic attestation anchored on the distributed ledger. It cryptographically proves that you registered the idea/asset at a specific block height and timestamp.'),
    },
    {
      q: t('help.faq2Q', 'How do IP licenses and royalties work?'),
      a: t('help.faq2A', 'You can grant non-exclusive or exclusive licenses to other creators or institutions. Licenses are verified on-chain, and agreed royalties are distributed directly to your wallet.'),
    },
    {
      q: t('help.faq3Q', 'Do subscriptions auto-renew?'),
      a: t('help.faq3A', 'No. IDIF values transparency and user sovereignty. Subscriptions require explicit confirmation before each period, settled directly with token handoffs.'),
    },
    {
      q: t('help.faq4Q', 'How does milestone-based funding work?'),
      a: t('help.faq4A', 'Campaign funds are held in escrow and released progressively as creators submit milestone proof records verified by backers.'),
    },
    {
      q: t('help.faq5Q', 'Where is my private data stored?'),
      a: t('help.faq5A', 'Personal details are never held on-chain. Only cryptographic fingerprints (CIDs and zero-knowledge hashes) are anchored to ensure verifiable privacy.'),
    },
    {
      q: t('billing9.howPaymentsWork', 'How payments work'),
      a: t('billing9.howPaymentsWorkBody', 'Payment requests between users and campaign pledges are peer-to-peer transfers. IDIF never holds your funds and cannot issue refunds. Wallet transactions settle directly on the distributed network.'),
    },
  ];

  return (
    <View className="mb-4">
      {faqs.map((faq, index) => (
        <FaqItem
          key={index}
          question={faq.q}
          answer={faq.a}
          isOpen={openIndex === index}
          onToggle={() => setOpenIndex(openIndex === index ? null : index)}
        />
      ))}
    </View>
  );
}

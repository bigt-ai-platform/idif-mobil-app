/**
 * app/dev/state-gallery.tsx
 * Dev-only State Gallery screen accessible from Developer Section in Settings.
 */

import React from 'react';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/ui/Header';
import { StateGallery } from '@/components/features/dev/StateGallery';

export default function StateGalleryScreen(): React.JSX.Element {
  return (
    <Screen padded={false} header={<Header title="State Gallery" showBack />}>
      <StateGallery />
    </Screen>
  );
}

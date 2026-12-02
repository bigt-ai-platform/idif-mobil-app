import React from 'react';
import { Redirect } from 'expo-router';

/** Public verify landing page without an id: https://idif.app/verify */
export default function VerifyLandingScreen(): React.JSX.Element {
  return <Redirect href={'/(tabs)/projects' as never} />;
}

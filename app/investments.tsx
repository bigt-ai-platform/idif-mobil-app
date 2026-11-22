import React from 'react';
import { Redirect } from 'expo-router';

export default function InvestmentsScreen(): React.JSX.Element {
  return <Redirect href="/(tabs)/funding" />;
}

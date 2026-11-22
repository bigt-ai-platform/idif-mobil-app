import React from 'react';
import { Redirect } from 'expo-router';

export default function CampaignScreen(): React.JSX.Element {
  return <Redirect href="/funding/campaign/campaign-aqualoop" />;
}

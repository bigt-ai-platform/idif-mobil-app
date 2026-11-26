/** Named route constants to avoid magic strings throughout the app */

export const Routes = {
  // Onboarding
  onboarding: '/(onboarding)',
  welcome: '/(onboarding)/welcome',

  // Auth
  signIn: '/(auth)/sign-in',
  register: '/(auth)/register',

  // Tabs
  home: '/(tabs)',
  projects: '/(tabs)/projects',
  publish: '/(tabs)/publish',
  funding: '/(tabs)/funding',
  profile: '/(tabs)/profile',

  // Workspace / proof
  workspace: (projectId: string) => `/workspace/${projectId}`,
  proof: (projectId: string) => `/proof/${projectId}`,
} as const;

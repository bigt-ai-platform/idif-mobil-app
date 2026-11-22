import { Tabs } from "expo-router";
import { TabBar } from "@/components/ui/TabBar";

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false, tabBarHideOnKeyboard: true }}
    >
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="projects" options={{ title: "Projects" }} />
      <Tabs.Screen
        name="publish"
        options={{
          title: "Publish",
          tabBarStyle: { display: "none" },
        }}
      />
      <Tabs.Screen name="funding/index" options={{ title: "Funding" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />

      {/* Routes that live inside the tabs group but must not show in the bar */}
      {/* <Tabs.Screen name="projects/[id]" options={{ href: null }} /> */}
    </Tabs>
  );
}

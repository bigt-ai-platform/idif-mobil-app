import { T } from '@/components/ui/T';
import React, { useState } from 'react';
import { View, Text } from 'react-native';
import {
  Button,
  Input,
  Card,
  Badge,
  Avatar,
  ProgressBar,
  Stepper,
  Tabs,
  Chip,
  Divider,
  EmptyState,
  Skeleton,
  SkeletonCard,
  ConfirmSheet,
  Screen,
  Header,
  Icon,
  ListRow,
} from '@/components/ui';
import { useToast, useConfirm } from '@/hooks';
import { Settings, User, Wallet } from 'lucide-react-native';
import { Colors } from '@/constants/theme';
import { DevOnly } from '@/components/features/dev/DevOnly';

export default function UIKitScreen() {
  return (
    <DevOnly>
      <UIKitGallery />
    </DevOnly>
  );
}

function UIKitGallery() {
  const toast = useToast();
  const { sheetRef, present, dismiss } = useConfirm();
  const [activeTab, setActiveTab] = useState('tab1');
  const [chipSelected, setChipSelected] = useState(false);
  const [stepperIndex, setStepperIndex] = useState(1);

  return (
    <Screen scroll className="gap-y-8 pb-12">
      <Header title="UI Kit" showBack={false} />

      <View className="gap-y-4">
        <Text className="text-heading font-displaySemiBold text-text"><T k="auto.503d46db37">{"Buttons"}</T></Text>
        <Button label="Primary Button" onPress={() => {}} />
        <Button label="Secondary Button" variant="secondary" onPress={() => {}} />
        <Button label="Ghost Button" variant="ghost" onPress={() => {}} />
        <Button label="Danger Button" variant="danger" onPress={() => {}} />
        <Button label="Loading Button" loading onPress={() => {}} />
        <Button label="Disabled Button" disabled onPress={() => {}} />
      </View>

      <Divider />

      <View className="gap-y-4">
        <Text className="text-heading font-displaySemiBold text-text"><T k="auto.bbcf64a3a2">{"Inputs"}</T></Text>
        <Input label="Standard Input" placeholder="Type here..." />
        <Input label="Error Input" placeholder="Type here..." error="This field is required" />
        <Input label="Password Input" placeholder="Password" isPassword />
      </View>

      <Divider />

      <View className="gap-y-4">
        <Text className="text-heading font-displaySemiBold text-text"><T k="auto.adaf8083d9">{"Cards & Rows"}</T></Text>
        <Card className="p-4 gap-y-2">
          <Text className="text-body font-semibold text-text"><T k="auto.92f0907bf1">{"Card Title"}</T></Text>
          <Text className="text-label text-muted"><T k="auto.b3bab95798">{"Card content goes here."}</T></Text>
        </Card>

        <ListRow
          title="Profile Settings"
          subtitle="Update your personal details"
          leftElement={<Icon icon={User} color={Colors.muted} />}
          showChevron
          onPress={() => {}}
        />
        <ListRow
          title="Wallet Balance"
          subtitle="$2,840.50"
          leftElement={<Icon icon={Wallet} color={Colors.primary} />}
          rightElement={<Badge label="Active" variant="success" />}
        />
      </View>

      <Divider />

      <View className="gap-y-4">
        <Text className="text-heading font-displaySemiBold text-text"><T k="auto.e54adbbef2">{"Badges & Chips"}</T></Text>
        <View className="flex-row flex-wrap gap-2">
          <Badge label="Success" variant="success" />
          <Badge label="Pending" variant="pending" />
          <Badge label="Danger" variant="danger" />
          <Badge label="Primary" variant="primary" />
          <Badge label="Default" variant="default" />
        </View>

        <View className="flex-row flex-wrap gap-2 mt-2">
          <Chip label="Filter A" selected={chipSelected} onPress={() => setChipSelected(!chipSelected)} />
          <Chip label="Filter B" onRemove={() => {}} />
        </View>
      </View>

      <Divider />

      <View className="gap-y-4 items-start">
        <Text className="text-heading font-displaySemiBold text-text"><T k="auto.fc022ebccb">{"Avatars"}</T></Text>
        <View className="flex-row items-center gap-x-4">
          <Avatar name="Neelesh Chaudhary" size="sm" />
          <Avatar name="Amara Osei" size="md" />
          <Avatar name="John Doe" size="lg" uri="https://i.pravatar.cc/150?u=johndoe" />
        </View>
      </View>

      <Divider />

      <View className="gap-y-4">
        <Text className="text-heading font-displaySemiBold text-text"><T k="auto.e0511713fa">{"Progress & Stepper"}</T></Text>
        <ProgressBar progress={65} />
        
        <View className="mt-4">
          <Stepper
            steps={['Details', 'Files', 'Confirm']}
            currentStep={stepperIndex}
          />
          <View className="flex-row gap-x-2 mt-4">
            <Button
              label="Next Step"
              size="sm"
              onPress={() => setStepperIndex((s) => (s + 1) % 3)}
            />
          </View>
        </View>
      </View>

      <Divider />

      <View className="gap-y-4">
        <Text className="text-heading font-displaySemiBold text-text"><T k="auto.2a4d562b1d">{"Tabs"}</T></Text>
        <Tabs
          tabs={[
            { key: 'tab1', label: 'Details' },
            { key: 'tab2', label: 'Collaborators' },
            { key: 'tab3', label: 'Settings' },
          ]}
          activeKey={activeTab}
          onSelect={setActiveTab}
        />
      </View>

      <Divider />

      <View className="gap-y-4">
        <Text className="text-heading font-displaySemiBold text-text"><T k="auto.ac787c618a">{"Overlays (Toast & Sheet)"}</T></Text>
        <View className="flex-row gap-x-2">
          <Button
            label="Show Toast"
            size="sm"
            onPress={() => toast.show('Idea protected successfully!', 'success')}
          />
          <Button
            label="Show Sheet"
            size="sm"
            variant="secondary"
            onPress={present}
          />
        </View>
      </View>

      <ConfirmSheet
        ref={sheetRef}
        title="Publish Project"
        description="Are you sure you want to publish this project to the blockchain?"
        summary="A digital fingerprint of your files will be permanently timestamped."
        confirmLabel="Publish"
        onConfirm={() => {
          dismiss();
          setTimeout(() => toast.show('Published successfully', 'success'), 500);
        }}
      />

      <Divider />

      <View className="gap-y-4">
        <Text className="text-heading font-displaySemiBold text-text"><T k="auto.0bed184c65">{"Skeletons"}</T></Text>
        <SkeletonCard />
      </View>

      <Divider />

      <View className="gap-y-4">
        <Text className="text-heading font-displaySemiBold text-text"><T k="auto.0a8009274e">{"Empty State"}</T></Text>
        <View className="h-64 bg-surface rounded-card border border-border">
          <EmptyState
            title="No files yet"
            description="Upload your project files to get started."
            actionLabel="Upload File"
            onAction={() => {}}
          />
        </View>
      </View>
    </Screen>
  );
}

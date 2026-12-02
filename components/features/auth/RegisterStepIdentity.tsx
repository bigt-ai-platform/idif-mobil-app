import { T } from '@/components/ui/T';
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { UseFormReturn, Controller } from 'react-hook-form';
import { Input, Button } from '@/components/ui';
import { ConsentBlock, type ConsentState } from '@/components/features/legal/ConsentBlock';

export interface RegisterProfileData {
  name: string;
  email: string;
  username: string;
}

interface Props {
  form: UseFormReturn<RegisterProfileData>;
  onNext: () => void;
  consent?: ConsentState;
  onConsentChange?: (consent: ConsentState) => void;
}

/**
 * Step 1 of registration: the public profile. No credentials are collected —
 * the wallet key created in step 2 is the account.
 */
export function RegisterStepIdentity({
  form,
  onNext,
  consent: externalConsent,
  onConsentChange,
}: Props): React.JSX.Element {
  const {
    control,
    handleSubmit,
    formState: { errors, isValid },
  } = form;

  const [internalConsent, setInternalConsent] = useState<ConsentState>({
    ageConfirmed: false,
    termsConfirmed: false,
  });

  const consent = externalConsent ?? internalConsent;
  const setConsent = onConsentChange ?? setInternalConsent;

  const canProceed = isValid && consent.ageConfirmed && consent.termsConfirmed;

  return (
    <View className="gap-y-4">
      <Controller
        control={control}
        name="name"
        render={({ field: { value, onChange, onBlur } }) => (
          <Input
            label="Full Name"
            placeholder="Your full name"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.name?.message}
            autoCapitalize="words"
            returnKeyType="next"
          />
        )}
      />

      <Controller
        control={control}
        name="email"
        render={({ field: { value, onChange, onBlur } }) => (
          <Input
            label="Email Address"
            placeholder="you@example.com"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.email?.message}
            autoCapitalize="none"
            keyboardType="email-address"
            returnKeyType="next"
          />
        )}
      />

      <Controller
        control={control}
        name="username"
        render={({ field: { value, onChange, onBlur } }) => (
          <View className="gap-y-1">
            <Input
              label="Username"
              placeholder="your.handle"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.username?.message}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
            />
            <Text className="text-[11px] leading-4 text-muted"><T k="auto.675b70ccb2">{"Public handle shown on your records and shared projects. Your wallet key stays private."}</T></Text>
          </View>
        )}
      />

      <ConsentBlock value={consent} onChange={setConsent} />

      <Button
        label="Next: Wallet key"
        onPress={handleSubmit(onNext)}
        disabled={!canProceed}
        fullWidth
        className="mt-2"
        testID="register-next-btn"
      />
    </View>
  );
}

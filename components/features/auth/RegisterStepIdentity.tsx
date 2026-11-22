import React, { useState } from 'react';
import { View } from 'react-native';
import { UseFormReturn, Controller } from 'react-hook-form';
import { Input, Button } from '@/components/ui';
import { ConsentBlock, type ConsentState } from '@/components/features/legal/ConsentBlock';

export interface RegisterIdentityData {
  name: string;
  email: string;
  pschentrixId: string;
}

interface Props {
  form: UseFormReturn<RegisterIdentityData>;
  onNext: () => void;
  consent?: ConsentState;
  onConsentChange?: (consent: ConsentState) => void;
}

export function RegisterStepIdentity({
  form,
  onNext,
  consent: externalConsent,
  onConsentChange,
}: Props): React.JSX.Element {
  const { control, handleSubmit, formState: { errors, isValid } } = form;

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
            placeholder="e.g. Satoshi Nakamoto"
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
            placeholder="satoshi@example.com"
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
        name="pschentrixId"
        render={({ field: { value, onChange, onBlur } }) => (
          <Input
            label="Pschentrix ID"
            placeholder="e.g. satoshi"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.pschentrixId?.message}
            autoCapitalize="none"
            returnKeyType="done"
            onSubmitEditing={canProceed ? handleSubmit(onNext) : undefined}
          />
        )}
      />

      <ConsentBlock value={consent} onChange={setConsent} />

      <View className="mt-4">
        <Button
          label="Next: Security"
          onPress={handleSubmit(onNext)}
          fullWidth
          disabled={!canProceed}
        />
      </View>
    </View>
  );
}

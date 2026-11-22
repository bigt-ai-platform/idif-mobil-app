import React from 'react';
import { View } from 'react-native';
import { UseFormReturn, Controller } from 'react-hook-form';
import { Input, Button } from '@/components/ui';
import { PasswordStrength } from './PasswordStrength';

export interface RegisterSecurityData {
  password: string;
  confirmPassword: string;
  pin: string;
}

interface Props {
  form: UseFormReturn<RegisterSecurityData>;
  onNext: () => void;
  onBack: () => void;
}

function calculateScore(pass: string): number {
  let score = 0;
  if (!pass) return 0;
  if (pass.length >= 8) score += 1;
  if (pass.length >= 12) score += 1;
  if (/[A-Z]/.test(pass) && /[a-z]/.test(pass)) score += 1;
  if (/[0-9]/.test(pass) && /[^A-Za-z0-9]/.test(pass)) score += 1;
  return score;
}

export function RegisterStepSecurity({ form, onNext, onBack }: Props): React.JSX.Element {
  const { control, handleSubmit, watch, formState: { errors, isValid } } = form;
  
  const password = watch('password');
  const score = calculateScore(password);

  return (
    <View className="gap-y-4">
      <View>
        <Controller
          control={control}
          name="password"
          render={({ field: { value, onChange, onBlur } }) => (
            <Input
              label="Master Password"
              placeholder="••••••••"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.password?.message}
              isPassword
              returnKeyType="next"
            />
          )}
        />
        <PasswordStrength score={score} />
      </View>

      <Controller
        control={control}
        name="confirmPassword"
        render={({ field: { value, onChange, onBlur } }) => (
          <Input
            label="Confirm Password"
            placeholder="••••••••"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.confirmPassword?.message}
            isPassword
            returnKeyType="next"
          />
        )}
      />

      <Controller
        control={control}
        name="pin"
        render={({ field: { value, onChange, onBlur } }) => (
          <Input
            label="Smart ID PIN (6 digits)"
            placeholder="••••••"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.pin?.message}
            isPassword
            keyboardType="number-pad"
            maxLength={6}
            returnKeyType="done"
            onSubmitEditing={handleSubmit(onNext)}
          />
        )}
      />

      <View className="mt-4 gap-y-3">
        <Button
          label="Next: Backup"
          onPress={handleSubmit(onNext)}
          fullWidth
          disabled={!isValid}
        />
        <Button
          label="Back"
          onPress={onBack}
          variant="ghost"
          fullWidth
        />
      </View>
    </View>
  );
}

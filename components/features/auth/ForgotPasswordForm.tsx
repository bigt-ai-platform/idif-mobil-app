import React, { useState, useEffect } from 'react';
import { View, Text } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Input, Button } from '@/components/ui';
import { authService } from '@/services/authService';
import { forgotPasswordSchema, type ForgotPasswordData } from '@/schemas/auth';
import { CheckCircle } from 'lucide-react-native';
import { Colors } from '@/constants/theme';
import { setSimulateFailure } from '@/services/mockDelay';
import { useSettingsStore } from '@/store/settingsStore';

export function ForgotPasswordForm(): React.JSX.Element {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);
  const simulateFailure = useSettingsStore((s) => s.simulateFailure);

  const { control, handleSubmit, formState: { errors } } = useForm<ForgotPasswordData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { identifier: '' },
  });

  useEffect(() => {
    let timer: ReturnType<typeof setInterval>;
    if (countdown > 0) {
      timer = setInterval(() => setCountdown(c => c - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [countdown]);

  async function onSubmit(data: ForgotPasswordData) {
    if (countdown > 0) return;
    setStatus('loading');
    setErrorMsg(null);
    setSimulateFailure(simulateFailure);

    try {
      await authService.requestPasswordReset(data.identifier);
      setStatus('success');
      setCountdown(30);
    } catch (err) {
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong.');
    }
  }

  if (status === 'success') {
    return (
      <View className="items-center justify-center p-6 bg-surface rounded-card gap-y-4 shadow-sm border border-border">
        <View className="w-12 h-12 rounded-full bg-success/20 items-center justify-center mb-2">
          <CheckCircle size={28} color={Colors.success} />
        </View>
        <Text className="text-heading font-semibold text-text text-center">
          Reset Link Sent
        </Text>
        <Text className="text-label text-muted text-center leading-relaxed">
          If an account exists, a password reset link has been dispatched to the secure channel.
        </Text>
        
        <View className="mt-4 w-full">
          <Button
            label={countdown > 0 ? `Resend available in ${countdown}s` : 'Resend Link'}
            onPress={handleSubmit(onSubmit)}
            variant="secondary"
            disabled={countdown > 0}
            fullWidth
          />
        </View>
      </View>
    );
  }

  return (
    <View className="gap-y-4">
      <Controller
        control={control}
        name="identifier"
        render={({ field: { value, onChange, onBlur } }) => (
          <Input
            label="Pschentrix ID or Email"
            placeholder="e.g. satoshi@example.com"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.identifier?.message || errorMsg || undefined}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="done"
            onSubmitEditing={handleSubmit(onSubmit)}
          />
        )}
      />

      <Button
        label="Send Reset Link"
        onPress={handleSubmit(onSubmit)}
        loading={status === 'loading'}
        fullWidth
      />
    </View>
  );
}

import React from 'react';
import { View, Text } from 'react-native';
import { Check } from 'lucide-react-native';
import { Colors } from '@/constants/theme';

export interface StepperProps {
  steps: string[];
  currentStep: number; // 0-indexed
}

export function Stepper({ steps, currentStep }: StepperProps): React.JSX.Element {
  return (
    <View className="flex-row items-center">
      {steps.map((label, i) => {
        const isDone = i < currentStep;
        const isActive = i === currentStep;

        return (
          <React.Fragment key={label}>
            {/* Step circle */}
            <View className="items-center">
              <View
                className={[
                  'w-8 h-8 rounded-badge items-center justify-center',
                  isDone
                    ? 'bg-success'
                    : isActive
                    ? 'bg-primary'
                    : 'bg-border',
                ].join(' ')}
                accessibilityRole="text"
                accessibilityLabel={`Step ${i + 1}: ${label}${isDone ? ', completed' : isActive ? ', current' : ''}`}
              >
                {isDone ? (
                  <Check size={16} color={Colors.background} strokeWidth={2.5} />
                ) : (
                  <Text
                    className={[
                      'text-caption font-semibold',
                      isActive ? 'text-background' : 'text-muted',
                    ].join(' ')}
                  >
                    {i + 1}
                  </Text>
                )}
              </View>
              <Text
                className={[
                  'text-caption mt-1',
                  isActive ? 'text-text font-semibold' : 'text-muted',
                ].join(' ')}
              >
                {label}
              </Text>
            </View>

            {/* Connector line — skip after last */}
            {i < steps.length - 1 && (
              <View
                className={[
                  'flex-1 h-px mx-2',
                  i < currentStep ? 'bg-success' : 'bg-border',
                ].join(' ')}
              />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
}

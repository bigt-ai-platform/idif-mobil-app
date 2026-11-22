import { useMemo } from 'react';
import { useRouter } from 'expo-router';
import { usePublishStore } from '@/store/publishStore';
import { useToast } from '@/hooks';

export function usePublishFlow() {
  const router = useRouter();
  const toast = useToast();
  const draft = usePublishStore((state) => state.draft);

  const stepTitles = useMemo(
    () => ['Upload', 'Details', 'Protection', 'Review'],
    []
  );

  function goNext(currentStep: number) {
    const routeMap = [
      '/(tabs)/publish/details',
      '/(tabs)/publish/protection',
      '/(tabs)/publish/review',
    ] as const;

    if (currentStep < routeMap.length) {
      router.push(routeMap[currentStep]);
    }
  }

  function goBack() {
    router.back();
  }

  function validateStep(currentStep: number): boolean {
    if (currentStep === 0) return draft.files.some((file) => file.status === 'done');
    if (currentStep === 1) {
      return draft.title.trim().length >= 3 && draft.description.trim().length >= 20;
    }
    if (currentStep === 2) return Boolean(draft.protection);
    return draft.agreement;
  }

  function guardStep(route: 'details' | 'protection' | 'review', fallbackMessage: string) {
    if (route === 'details' && !(draft.title.trim().length >= 3 && draft.description.trim().length >= 20)) {
      toast.show(fallbackMessage, 'info');
      router.push('/(tabs)/publish/details');
      return false;
    }
    if (route === 'protection' && !draft.protection) {
      toast.show(fallbackMessage, 'info');
      router.push('/(tabs)/publish/protection');
      return false;
    }
    if (route === 'review' && !draft.agreement) {
      toast.show(fallbackMessage, 'info');
      router.push('/(tabs)/publish/review');
      return false;
    }
    return true;
  }

  return { stepTitles, goNext, goBack, validateStep, guardStep };
}

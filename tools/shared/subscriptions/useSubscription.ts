import { useState, useEffect, useCallback } from 'react';
import { 
  subscriptionService, 
  Subscription,
  SubscriptionPlan,
  SubscriptionStatus,
} from './subscriptionService';

interface SubscriptionState {
  subscription: Subscription | null;
  loading: boolean;
  error: string | null;
}

interface UseSubscriptionReturn extends SubscriptionState {
  checkSubscription: () => Promise<void>;
  changePlan: (newPlan: SubscriptionPlan) => Promise<Subscription>;
  cancelSubscription: (subscriptionId?: string) => Promise<void>;
  hasFeature: (feature: string) => boolean;
  isActive: boolean;
  daysRemaining: number | null;
}

export function useSubscription(): UseSubscriptionReturn {
  const [subscriptionState, setSubscriptionState] = useState<SubscriptionState>({
    subscription: null,
    loading: true,
    error: null,
  });

  const [isActive, setIsActive] = useState(false);
  const [daysRemaining, setDaysRemaining] = useState<number | null>(null);

  // Initialize and listen to subscription changes
  useEffect(() => {
    const unsubscribe = subscriptionService.subscribe((subscription) => {
      setSubscriptionState(prev => ({
        ...prev,
        subscription,
        loading: false,
        error: null,
      }));
      
      setIsActive(subscriptionService.isSubscriptionActive(subscription));
      setDaysRemaining(subscriptionService.getDaysRemaining(subscription));
    });

    // Check initial subscription state
    const checkInitial = async () => {
      const subscription = subscriptionService.getCurrentSubscription();
      setSubscriptionState(prev => ({
        ...prev,
        subscription,
        loading: false,
      }));
      
      setIsActive(subscriptionService.isSubscriptionActive(subscription));
      setDaysRemaining(subscriptionService.getDaysRemaining(subscription));
    };
    checkInitial();

    return () => unsubscribe();
  }, []);

  const checkSubscription = useCallback(async () => {
    setSubscriptionState(prev => ({ ...prev, loading: true, error: null }));
    try {
      const subscription = subscriptionService.getCurrentSubscription();
      setSubscriptionState(prev => ({
        ...prev,
        subscription,
        loading: false,
      }));
      
      setIsActive(subscriptionService.isSubscriptionActive(subscription));
      setDaysRemaining(subscriptionService.getDaysRemaining(subscription));
    } catch (error) {
      setSubscriptionState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Error al verificar suscripción',
        loading: false,
      }));
    }
  }, []);

  const changePlan = useCallback(async (newPlan: SubscriptionPlan) => {
    setSubscriptionState(prev => ({ ...prev, loading: true, error: null }));
    try {
      const subscription = await subscriptionService.changePlan(newPlan);
      setSubscriptionState(prev => ({
        ...prev,
        subscription,
        loading: false,
      }));
      
      setIsActive(true);
      setDaysRemaining(subscriptionService.getDaysRemaining(subscription));
      
      return subscription;
    } catch (error) {
      setSubscriptionState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Error al cambiar de plan',
        loading: false,
      }));
      throw error;
    }
  }, []);

  const cancelSubscription = useCallback(async (subscriptionId?: string) => {
    setSubscriptionState(prev => ({ ...prev, loading: true, error: null }));
    try {
      await subscriptionService.cancelSubscription(subscriptionId);
      // The subscription state will be updated by the listener
    } catch (error) {
      setSubscriptionState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Error al cancelar suscripción',
        loading: false,
      }));
      throw error;
    }
  }, []);

  const hasFeature = useCallback((feature: string) => {
    return subscriptionService.hasFeature(feature as any);
  }, []);

  return {
    ...subscriptionState,
    checkSubscription,
    changePlan,
    cancelSubscription,
    hasFeature,
    isActive,
    daysRemaining,
  };
}

export type { Subscription, SubscriptionPlan, SubscriptionStatus };

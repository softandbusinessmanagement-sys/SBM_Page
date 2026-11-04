import {
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  onSnapshot,
} from 'firebase/firestore';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { initializeApp } from 'firebase/app';
import { firebaseConfig, appConfig, isFirebaseConfigured } from '../config';

const requireFirebaseRuntime = () => {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase no está configurado. Las suscripciones están deshabilitadas en esta build.');
  }

  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app);
  const auth = getAuth(app);
  return { app, db, auth };
};

const firebaseRuntime = isFirebaseConfigured() ? requireFirebaseRuntime() : null;
const db = firebaseRuntime?.db ?? null;
const auth = firebaseRuntime?.auth ?? null;

// Types
export interface Subscription {
  id: string;
  userId: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
  createdAt: Date;
  updatedAt: Date;
  billingCycle: 'monthly' | 'yearly';
  paymentMethodId?: string;
  customerId?: string;
  invoiceId?: string;
  metadata?: Record<string, any>;
}

export type SubscriptionPlan = 'free' | 'basic' | 'premium' | 'professional';
export type SubscriptionStatus = 'active' | 'canceled' | 'past_due' | 'unpaid' | 'trialing';

export interface SubscriptionFeature {
  maxFiles: number | null;
  maxOperations: number | null;
  premiumTools: boolean;
  prioritySupport: boolean;
  apiAccess: boolean;
  teamMembers: number;
  customBranding: boolean;
  analytics: boolean;
}

// Subscription Service
export class SubscriptionService {
  private static instance: SubscriptionService;
  private currentSubscription: Subscription | null = null;
  private listeners: ((subscription: Subscription | null) => void)[] = [];

  private constructor() {
    if (!db || !auth) {
      return;
    }

    // Initialize subscription listener
    this.initializeListener();
  }

  public static getInstance(): SubscriptionService {
    if (!SubscriptionService.instance) {
      SubscriptionService.instance = new SubscriptionService();
    }
    return SubscriptionService.instance;
  }

  private initializeListener() {
    if (!auth || !db) {
      return;
    }

    const user = auth.currentUser;
    if (user) {
      this.setupSubscriptionListener(user.uid);
    }

    auth.onAuthStateChanged((firebaseUser) => {
      if (firebaseUser) {
        this.setupSubscriptionListener(firebaseUser.uid);
      } else {
        this.currentSubscription = null;
        this.notifyListeners();
      }
    });
  }

  private setupSubscriptionListener(userId: string) {
    if (!db) {
      return;
    }

    const q = query(
      collection(db, 'subscriptions'),
      where('userId', '==', userId),
      where('status', 'in', ['active', 'canceled', 'trialing'])
    );

    return onSnapshot(q, (querySnapshot) => {
      if (!querySnapshot.empty) {
        const doc = querySnapshot.docs[0];
        this.currentSubscription = {
          id: doc.id,
          ...doc.data(),
          currentPeriodEnd: doc.data().currentPeriodEnd?.toDate(),
          createdAt: doc.data().createdAt?.toDate(),
          updatedAt: doc.data().updatedAt?.toDate(),
        } as Subscription;
      } else {
        // Check if user has a free subscription or create one
        this.getOrCreateFreeSubscription(userId);
      }
      this.notifyListeners();
    }, (error) => {
      console.error('Error listening to subscriptions:', error);
    });
  }

  private async getOrCreateFreeSubscription(userId: string) {
    if (!db) {
      this.currentSubscription = null;
      return;
    }

    const freeSubs = await this.getSubscriptionsByUser(userId);
    if (freeSubs.length > 0) {
      this.currentSubscription = freeSubs[0];
    } else {
      // Create a free subscription
      this.currentSubscription = await this.createSubscription({
        userId,
        plan: 'free',
        billingCycle: 'monthly',
      });
    }
    this.notifyListeners();
  }

  // Subscribe to subscription changes
  public subscribe(callback: (subscription: Subscription | null) => void): () => void {
    this.listeners.push(callback);
    callback(this.currentSubscription);
    return () => {
      this.listeners = this.listeners.filter(l => l !== callback);
    };
  }

  private notifyListeners() {
    this.listeners.forEach(callback => callback(this.currentSubscription));
  }

  // Get current subscription
  public getCurrentSubscription(): Subscription | null {
    return this.currentSubscription;
  }

  // Check if user has access to a feature
  public hasFeature(feature: keyof SubscriptionFeature, planOverride?: SubscriptionPlan): boolean {
    const plan = planOverride || this.currentSubscription?.plan || 'free';
    const features: Record<SubscriptionPlan, SubscriptionFeature> = {
      free: {
        maxFiles: appConfig.fileLimits.free / (1024 * 1024), // Convert to MB for display
        maxOperations: appConfig.operationLimits.free,
        premiumTools: false,
        prioritySupport: false,
        apiAccess: false,
        teamMembers: 1,
        customBranding: false,
        analytics: false,
      },
      basic: {
        maxFiles: appConfig.fileLimits.basic / (1024 * 1024),
        maxOperations: appConfig.operationLimits.basic,
        premiumTools: false,
        prioritySupport: false,
        apiAccess: false,
        teamMembers: 1,
        customBranding: false,
        analytics: true,
      },
      premium: {
        maxFiles: appConfig.fileLimits.premium / (1024 * 1024),
        maxOperations: null, // Unlimited
        premiumTools: true,
        prioritySupport: true,
        apiAccess: false,
        teamMembers: 3,
        customBranding: false,
        analytics: true,
      },
      professional: {
        maxFiles: appConfig.fileLimits.professional / (1024 * 1024),
        maxOperations: null, // Unlimited
        premiumTools: true,
        prioritySupport: true,
        apiAccess: true,
        teamMembers: 10,
        customBranding: true,
        analytics: true,
      },
    };

    return features[plan][feature] as boolean;
  }

  // Get file size limit in bytes
  public getFileSizeLimit(): number {
    const plan = this.currentSubscription?.plan || 'free';
    return appConfig.fileLimits[plan] || appConfig.fileLimits.free;
  }

  // Get daily operation limit
  public getDailyOperationLimit(): number | null {
    const plan = this.currentSubscription?.plan || 'free';
    return appConfig.operationLimits[plan];
  }

  // Create a new subscription
  public async createSubscription(params: {
    userId: string;
    plan: SubscriptionPlan;
    billingCycle: 'monthly' | 'yearly';
    paymentMethodId?: string;
    customerId?: string;
  }): Promise<Subscription> {
    if (!db) {
      throw new Error('Firebase no está configurado. Las suscripciones están deshabilitadas en esta build.');
    }

    try {
      const now = new Date();
      const endOfPeriod = new Date();
      
      // Set period end based on billing cycle
      if (params.billingCycle === 'monthly') {
        endOfPeriod.setMonth(now.getMonth() + 1);
      } else {
        endOfPeriod.setFullYear(now.getFullYear() + 1);
      }

      const subscription: Omit<Subscription, 'id'> = {
        userId: params.userId,
        plan: params.plan,
        status: 'active',
        currentPeriodEnd: endOfPeriod,
        cancelAtPeriodEnd: false,
        createdAt: now,
        updatedAt: now,
        billingCycle: params.billingCycle,
        paymentMethodId: params.paymentMethodId,
        customerId: params.customerId,
      };

      const docRef = doc(collection(db, 'subscriptions'));
      await setDoc(docRef, subscription);

      const newSubscription: Subscription = {
        id: docRef.id,
        ...subscription,
      };

      this.currentSubscription = newSubscription;
      this.notifyListeners();
      
      return newSubscription;
    } catch (error: any) {
      console.error('Error creating subscription:', error);
      throw new Error(error.message || 'Error al crear la suscripción');
    }
  }

  // Update subscription
  public async updateSubscription(
    subscriptionId: string,
    updates: Partial<Omit<Subscription, 'id' | 'userId'>>
  ): Promise<Subscription> {
    if (!db) {
      throw new Error('Firebase no está configurado. Las suscripciones están deshabilitadas en esta build.');
    }

    try {
      const docRef = doc(db, 'subscriptions', subscriptionId);
      await updateDoc(docRef, {
        ...updates,
        updatedAt: new Date(),
      });

      // Update current subscription
      if (this.currentSubscription?.id === subscriptionId) {
        this.currentSubscription = {
          ...this.currentSubscription,
          ...updates,
          updatedAt: new Date(),
        };
        this.notifyListeners();
      }

      // Fetch updated subscription
      const updatedDoc = await getDoc(docRef);
      if (updatedDoc.exists()) {
        return {
          id: updatedDoc.id,
          ...updatedDoc.data(),
          currentPeriodEnd: updatedDoc.data().currentPeriodEnd?.toDate(),
          createdAt: updatedDoc.data().createdAt?.toDate(),
          updatedAt: updatedDoc.data().updatedAt?.toDate(),
        } as Subscription;
      }
      
      throw new Error('Suscripción no encontrada después de la actualización');
    } catch (error: any) {
      console.error('Error updating subscription:', error);
      throw new Error(error.message || 'Error al actualizar la suscripción');
    }
  }

  // Cancel subscription
  public async cancelSubscription(subscriptionId?: string): Promise<void> {
    if (!db) {
      throw new Error('Firebase no está configurado. Las suscripciones están deshabilitadas en esta build.');
    }

    try {
      const subId = subscriptionId || this.currentSubscription?.id;
      if (!subId) {
        throw new Error('No se encontró una suscripción activa');
      }

      const docRef = doc(db, 'subscriptions', subId);
      await updateDoc(docRef, {
        status: 'canceled',
        cancelAtPeriodEnd: true,
        updatedAt: new Date(),
      });

      if (this.currentSubscription?.id === subId) {
        this.currentSubscription = {
          ...this.currentSubscription,
          status: 'canceled',
          cancelAtPeriodEnd: true,
          updatedAt: new Date(),
        };
        this.notifyListeners();
      }
    } catch (error: any) {
      console.error('Error canceling subscription:', error);
      throw new Error(error.message || 'Error al cancelar la suscripción');
    }
  }

  // Delete subscription (for admin use only)
  public async deleteSubscription(subscriptionId: string): Promise<void> {
    if (!db) {
      throw new Error('Firebase no está configurado. Las suscripciones están deshabilitadas en esta build.');
    }

    try {
      const docRef = doc(db, 'subscriptions', subscriptionId);
      await deleteDoc(docRef);

      if (this.currentSubscription?.id === subscriptionId) {
        this.currentSubscription = null;
        this.notifyListeners();
      }
    } catch (error: any) {
      console.error('Error deleting subscription:', error);
      throw new Error(error.message || 'Error al eliminar la suscripción');
    }
  }

  // Get all subscriptions for a user
  public async getSubscriptionsByUser(userId: string): Promise<Subscription[]> {
    if (!db) {
      return [];
    }

    try {
      const q = query(
        collection(db, 'subscriptions'),
        where('userId', '==', userId)
      );

      const docsSnapshot = await getDocs(q);
      
      return docsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        currentPeriodEnd: doc.data().currentPeriodEnd?.toDate(),
        createdAt: doc.data().createdAt?.toDate(),
        updatedAt: doc.data().updatedAt?.toDate(),
      })) as Subscription[];
    } catch (error: any) {
      console.error('Error getting subscriptions:', error);
      throw new Error(error.message || 'Error al obtener las suscripciones');
    }
  }

  // Get subscription history
  public async getSubscriptionHistory(userId: string): Promise<Subscription[]> {
    if (!db) {
      return [];
    }

    try {
      const q = query(
        collection(db, 'subscriptions'),
        where('userId', '==', userId)
      );

      const docsSnapshot = await getDocs(q);
      
      return docsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        currentPeriodEnd: doc.data().currentPeriodEnd?.toDate(),
        createdAt: doc.data().createdAt?.toDate(),
        updatedAt: doc.data().updatedAt?.toDate(),
      })) as Subscription[];
    } catch (error: any) {
      console.error('Error getting subscription history:', error);
      throw new Error(error.message || 'Error al obtener el historial de suscripciones');
    }
  }

  // Check if subscription is active
  public isSubscriptionActive(subscription?: Subscription): boolean {
    const sub = subscription || this.currentSubscription;
    if (!sub) return false;
    
    if (sub.status !== 'active') return false;
    
    // Check if period has ended
    if (sub.currentPeriodEnd && new Date() > sub.currentPeriodEnd) {
      return false;
    }
    
    return true;
  }

  // Get days remaining in subscription
  public getDaysRemaining(subscription?: Subscription): number | null {
    const sub = subscription || this.currentSubscription;
    if (!sub || !sub.currentPeriodEnd) return null;
    
    const now = new Date();
    const end = new Date(sub.currentPeriodEnd);
    const diff = end.getTime() - now.getTime();
    
    if (diff <= 0) return 0;
    
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }

  // Change plan
  public async changePlan(newPlan: SubscriptionPlan): Promise<Subscription> {
    if (!auth || !db) {
      throw new Error('Firebase no está configurado. Las suscripciones están deshabilitadas en esta build.');
    }

    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error('No hay usuario autenticado');
      }

      const userId = user.uid;
      const oldSubscription = this.currentSubscription;

      // Cancel old subscription if it exists
      if (oldSubscription) {
        await this.cancelSubscription(oldSubscription.id);
      }

      // Create new subscription
      const newSubscription = await this.createSubscription({
        userId,
        plan: newPlan,
        billingCycle: 'monthly',
      });

      return newSubscription;
    } catch (error: any) {
      console.error('Error changing plan:', error);
      throw new Error(error.message || 'Error al cambiar de plan');
    }
  }
}

// Singleton instance
export const subscriptionService = SubscriptionService.getInstance();

// Simplified exports for direct use
export const getCurrentSubscription = () => subscriptionService.getCurrentSubscription();

export const hasFeature = (feature: keyof SubscriptionFeature) => 
  subscriptionService.hasFeature(feature);

export const getFileSizeLimit = () => subscriptionService.getFileSizeLimit();

export const getDailyOperationLimit = () => subscriptionService.getDailyOperationLimit();

export const createSubscription = (params: {
  userId: string;
  plan: SubscriptionPlan;
  billingCycle: 'monthly' | 'yearly';
}) => subscriptionService.createSubscription(params);

export const updateSubscription = (subscriptionId: string, updates: any) =>
  subscriptionService.updateSubscription(subscriptionId, updates);

export const cancelSubscription = (subscriptionId?: string) =>
  subscriptionService.cancelSubscription(subscriptionId);

export const isSubscriptionActive = () => subscriptionService.isSubscriptionActive();

export const getDaysRemaining = () => subscriptionService.getDaysRemaining();

export const changePlan = (newPlan: SubscriptionPlan) =>
  subscriptionService.changePlan(newPlan);

// Re-export types
export type { Subscription, SubscriptionPlan, SubscriptionStatus, SubscriptionFeature };

// Helper function to get Docs (since we need to use getDocs for queries)
async function getDocs(query: any) {
  const { getDocs: firebaseGetDocs } = await import('firebase/firestore');
  return firebaseGetDocs(query);
}

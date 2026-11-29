/**
 * @file api-client.ts
 * @description Typed REST API Client and Offline Mock Normalizer for AtmoShieldAI.
 * Connects frontend views to Google Cloud Run FastAPI endpoints (`/api/v1/telemetry`,
 * `/api/v1/routines`, `/api/v1/iaq`, `/api/v1/impact`, `/health`), handling timeout
 * abort signals, snake_case/camelCase bidirectional serialization, and seamless mock fallbacks.
 *
 * @module services/api-client
 * @version 1.2.0
 */

import {
  DiurnalForecast,
  FamilyProfile,
  FullWorkflowResponse,
  HourlyTelemetry,
  IAQRecommendation,
  RoutineOptimizationPlan,
  VerifiedImpactReceipt,
} from '../types';
import {
  MOCK_DIURNAL_FORECAST,
  MOCK_FAMILY_PROFILE,
  MOCK_IAQ_RECOMMENDATION,
  MOCK_ROUTINE_PLAN,
  MOCK_VERIFIED_RECEIPT,
} from './mock-data';
import {
  normalizeDiurnalForecast,
  normalizeIAQRecommendation,
  normalizeImpactReceipt,
  normalizeRoutinePlan,
} from './api-normalizers';
import {
  serializeActivitiesToBackend,
  serializeFamilyToBackend,
  serializePlanToBackend,
} from './api-serializers';

export {
  normalizeDiurnalForecast,
  normalizeIAQRecommendation,
  normalizeImpactReceipt,
  normalizeRoutinePlan,
} from './api-normalizers';
export {
  serializeActivitiesToBackend,
  serializeFamilyToBackend,
  serializePlanToBackend,
} from './api-serializers';

interface ImportMetaWithEnv {
  env?: {
    VITE_API_BASE_URL?: string;
  };
}

const BASE_URL = ((import.meta as unknown) as ImportMetaWithEnv).env?.VITE_API_BASE_URL || '';

/**
 * Health telemetry contract for the FastAPI ASGI backend service.
 */
export interface BackendHealthStatus {
  /** Connectivity state indicating whether the backend responded with HTTP 200. */
  online: boolean;
  /** Service identifier string reported by the health endpoint. */
  service: string;
  /** ISO 8601 server timestamp. */
  timestamp: string;
  /** Measured round-trip network latency in milliseconds. */
  latencyMs: number;
}

/**
 * Holographic chat response contract returned by the Prana assistant endpoint.
 */
export interface HologramChatResult {
  /** AI model version utilized for inference (e.g. 'gemini-2.5-flash'). */
  model_used: string;
  /** Contextual urban metropolis city name. */
  city: string;
  /** Selected response language code. */
  language: string;
  /** Voice persona utilized for audio synthesis. */
  voice_persona?: string;
  /** Plain text transcript of the spoken advice. */
  spoken_audio_script: string;
  /** Base64-encoded PCM/WAV streaming audio payload. */
  audio_base64?: string;
  /** Audio MIME format (e.g. 'audio/wav;rate=24000'). */
  audio_format?: string;
  /** Visual indicator state driving 3D orb rendering. */
  visual_state: 'safe' | 'warning' | 'hazard';
  /** Hex aura color code for atmospheric ambient glow. */
  aura_color: string;
  /** Summary of the upcoming clean-air thermal window. */
  safe_window: string;
  /** Actionable bulleted health recommendations. */
  suggested_actions: string[];
}

/**
 * AtmoShieldApiClient Class.
 * Encapsulates all network communication between the frontend React application
 * and the Google Cloud Run FastAPI microservice, providing robust error handling,
 * automatic mock fallbacks when offline, and performance telemetry.
 */
export class AtmoShieldApiClient {
  /**
   * Probes backend health endpoint and measures round-trip latency.
   *
   * @returns Promise resolving to BackendHealthStatus telemetry.
   */
  static async checkHealth(): Promise<BackendHealthStatus> {
    const start = performance.now();
    try {
      const response = await fetch(`${BASE_URL}/health`, { signal: AbortSignal.timeout(2500) });
      const latency = Math.round(performance.now() - start);
      if (response.ok) {
        const data = await response.json();
        return {
          online: true,
          service: data.service || 'AtmoShieldAI',
          timestamp: data.timestamp || new Date().toISOString(),
          latencyMs: latency,
        };
      }
    } catch {
      // Backend offline or unreachable
    }
    return {
      online: false,
      service: 'Offline Physical Simulation Engine',
      timestamp: new Date().toISOString(),
      latencyMs: 0,
    };
  }

  static async getDiurnalForecast(city: string = 'New Delhi', date?: string): Promise<DiurnalForecast> {
    try {
      const params = new URLSearchParams({ city });
      if (date) params.append('date', date);
      const res = await fetch(`${BASE_URL}/api/v1/telemetry/forecast?${params.toString()}`, {
        signal: AbortSignal.timeout(3500),
      });
      if (res.ok) {
        return normalizeDiurnalForecast(await res.json(), city);
      }
    } catch {
      // Fallback
    }
    return { ...MOCK_DIURNAL_FORECAST, city };
  }

  static async getCurrentConditions(city: string = 'New Delhi'): Promise<HourlyTelemetry> {
    try {
      const res = await fetch(`${BASE_URL}/api/v1/telemetry/current?city=${encodeURIComponent(city)}`, {
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    return (
      MOCK_DIURNAL_FORECAST.hourly_forecast[new Date().getHours()] ||
      MOCK_DIURNAL_FORECAST.hourly_forecast[14]
    );
  }

  static async getFamilyProfile(familyId: string = 'fam-delhi-001'): Promise<FamilyProfile> {
    try {
      const res = await fetch(`${BASE_URL}/api/v1/family/${encodeURIComponent(familyId)}`, {
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    return MOCK_FAMILY_PROFILE;
  }

  static async saveFamilyProfile(profile: FamilyProfile): Promise<FamilyProfile> {
    try {
      const res = await fetch(`${BASE_URL}/api/v1/family`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(serializeFamilyToBackend(profile)),
        signal: AbortSignal.timeout(3500),
      });
      if (res.ok) return profile;
    } catch {
      // Fallback
    }
    return profile;
  }

  static async optimizeRoutines(
    familyId: string,
    activities: unknown[]
  ): Promise<RoutineOptimizationPlan> {
    try {
      const res = await fetch(`${BASE_URL}/api/v1/routines/optimize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          family_id: familyId,
          activities: serializeActivitiesToBackend(activities),
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) return normalizeRoutinePlan(await res.json());
    } catch {
      // Fallback
    }
    return MOCK_ROUTINE_PLAN;
  }

  static async auditRoomIaq(request: {
    room_name: string;
    area_sqft: number;
    ceiling_height_ft: number;
    draft_risk: string;
    budget_inr: number;
    vulnerability_weight: number;
  }): Promise<IAQRecommendation> {
    try {
      const res = await fetch(`${BASE_URL}/api/v1/iaq/audit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) return normalizeIAQRecommendation(await res.json());
    } catch {
      // Fallback
    }
    return { ...MOCK_IAQ_RECOMMENDATION, room_name: request.room_name };
  }

  static async issueImpactReceipt(
    familyId: string,
    plan: RoutineOptimizationPlan
  ): Promise<VerifiedImpactReceipt> {
    try {
      const res = await fetch(`${BASE_URL}/api/v1/impact/receipt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ family_id: familyId, plan: serializePlanToBackend(plan) }),
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) return normalizeImpactReceipt(await res.json());
    } catch {
      // Fallback
    }
    return MOCK_VERIFIED_RECEIPT;
  }

  static async executeFullWorkflow(
    family: FamilyProfile,
    activities: unknown[],
    roomAudit?: unknown
  ): Promise<FullWorkflowResponse> {
    try {
      const res = await fetch(`${BASE_URL}/api/v1/workflow/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          family: serializeFamilyToBackend(family),
          activities: serializeActivitiesToBackend(activities),
          room_audit: roomAudit,
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const raw = await res.json();
        return {
          forecast: normalizeDiurnalForecast(raw.forecast),
          plan: normalizeRoutinePlan(raw.plan),
          iaq_recommendation: raw.iaq_recommendation
            ? normalizeIAQRecommendation(raw.iaq_recommendation)
            : null,
          receipt: normalizeImpactReceipt(raw.receipt),
        };
      }
    } catch {
      // Fallback
    }
    return {
      forecast: MOCK_DIURNAL_FORECAST,
      plan: MOCK_ROUTINE_PLAN,
      iaq_recommendation: MOCK_IAQ_RECOMMENDATION,
      receipt: MOCK_VERIFIED_RECEIPT,
    };
  }

  static async triageIntent(query: string): Promise<{ query: string; intent: string; detail?: string }> {
    try {
      const res = await fetch(`${BASE_URL}/api/v1/workflow/triage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) return await res.json();
      if (res.status === 400) {
        const err = await res.json().catch(() => ({ detail: 'Security violation blocked' }));
        return { query, intent: 'blocked_injection', detail: err.detail };
      }
    } catch {
      // Fallback
    }
    return { query, intent: 'general_air_quality' };
  }

  static async getDiurnalForecastByGps(latitude: number, longitude: number): Promise<DiurnalForecast> {
    try {
      const res = await fetch(
        `${BASE_URL}/api/v1/telemetry/gps?latitude=${latitude}&longitude=${longitude}`,
        { signal: AbortSignal.timeout(4000) }
      );
      if (res.ok) {
        const raw = await res.json();
        return normalizeDiurnalForecast(raw, raw.city || 'Detected Location');
      }
    } catch {
      // Fallback
    }
    return normalizeDiurnalForecast(null, 'Detected Location');
  }

  static async hologramChat(
    query: string,
    city: string,
    elderMode: boolean = true,
    language: string = 'en',
    voicePersona: string = 'kore'
  ): Promise<HologramChatResult> {
    try {
      const res = await fetch(`${BASE_URL}/api/v1/workflow/hologram/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          city,
          elder_mode: elderMode,
          language,
          voice_persona: voicePersona,
        }),
        signal: AbortSignal.timeout(45000),
      });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    const isWalk = query.toLowerCase().includes('walk') || query.toLowerCase().includes('morning');
    return {
      model_used: 'gemini-2.5-flash-live (Offline Fallback)',
      city,
      language,
      spoken_audio_script: isWalk
        ? `Namaste. For ${city}, please do not take morning walks before 11:30 AM. Stagnant nocturnal smog is trapped near the ground. Your safest walk window is between 1:00 PM and 3:30 PM when solar heat lifts the inversion lid.`
        : `Namaste. In ${city}, the winter air inversion is active today. Please remain indoors in your clean room until noon, keep windows sealed, and run your Corsi-Rosenthal filter.`,
      visual_state: isWalk ? 'safe' : 'warning',
      aura_color: isWalk ? '#10B981' : '#F59E0B',
      safe_window: '12:30 PM - 03:45 PM (Convective Thermal Lift)',
      suggested_actions: [
        'Postpone early morning outdoor walks until after 12:30 PM.',
        'Keep bedroom doors sealed and operate Corsi-Rosenthal DIY filter.',
        'Wear a fitted N95 mask if outdoor transit before noon is unavoidable.',
      ],
    };
  }
}

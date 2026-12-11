import { CrmEventRecord, PatientAuthSession } from '../types/diagnostic';

export async function requestPatientOtp(identifier: string): Promise<{
  challengeId: string;
  maskedIdentifier: string;
  expiresInSeconds: number;
  previewOtp?: string;
  message: string;
}> {
  const res = await fetch('/api/auth/request-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Unable to generate OTP verification code.');
  }
  return data;
}

export async function verifyPatientOtpLogin(params: {
  challengeId: string;
  otpCode: string;
  identifier: string;
  fullName: string;
  locality: string;
}): Promise<PatientAuthSession> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'OTP verification failed.');
  }
  return {
    ...data.patient,
    token: data.token,
  };
}

export async function logoutPatientSession(token: string | null): Promise<void> {
  if (!token) return;
  await fetch('/api/auth/logout', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  }).catch(() => {});
}

export async function trackCrmEvent(params: {
  eventType: CrmEventRecord['eventType'];
  summary: string;
  metadata?: Record<string, unknown>;
  token?: string | null;
}): Promise<CrmEventRecord | null> {
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (params.token) {
      headers.Authorization = `Bearer ${params.token}`;
    }
    const res = await fetch('/api/crm/events', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        eventType: params.eventType,
        summary: params.summary,
        metadata: params.metadata,
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.event || null;
  } catch {
    return null;
  }
}

export async function fetchCrmLedger(token: string): Promise<{
  activeWebhookHost: string | null;
  totalEvents: number;
  events: CrmEventRecord[];
}> {
  const res = await fetch('/api/crm/ledger', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Authentication required to inspect CRM ledger.');
  }
  return data;
}

export async function registerCrmWebhook(
  token: string,
  webhookUrl: string
): Promise<{
  configured: boolean;
  activeWebhookHost: string | null;
  pingEvent?: CrmEventRecord;
}> {
  const res = await fetch('/api/webhooks/crm', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ webhookUrl }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Unable to register CRM webhook.');
  }
  return data;
}

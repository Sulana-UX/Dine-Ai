import { getAuthHeader } from "@/lib/api-client";

export type Role = 'MANAGER' | 'CHEF' | 'WAITER';

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  role: Role;
  phone: string | null;
  profilePic: string | null;
  kitchenSection: string | null;
  isOnline: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: number;
  action: string;
  details: string | null;
  createdAt: string;
}

export interface UpdateProfilePayload {
  name?: string;
  phone?: string;
  profilePic?: string;
}

export interface ChangePasswordPayload {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const BASE = '/api/v1';

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    ...init,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const raw = body?.message;
    const msg = Array.isArray(raw) ? raw[0] : (raw ?? `Request failed (${res.status})`);
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export const profileService = {
  getProfile: () =>
    apiFetch<UserProfile>('/profile'),

  updateProfile: (payload: UpdateProfilePayload) =>
    apiFetch<UserProfile>('/profile', { method: 'PATCH', body: JSON.stringify(payload) }),

  updateProfilePicture: (url: string) =>
    apiFetch<UserProfile>('/profile/picture', { method: 'PATCH', body: JSON.stringify({ url }) }),

  changePassword: (payload: ChangePasswordPayload) =>
    apiFetch<{ success: boolean }>('/profile/password', { method: 'PATCH', body: JSON.stringify(payload) }),

  getActivityLogs: (limit = 20) =>
    apiFetch<ActivityLog[]>(`/profile/activity?limit=${limit}`),
};

// ── Cloudinary direct upload ────────────────────────────────────────────────

export async function uploadToCloudinary(file: File): Promise<string> {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const preset   = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName || !preset) {
    throw new Error('Image upload is not configured. Ask your admin to set NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME and NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET.');
  }

  const fd = new FormData();
  fd.append('file', file);
  fd.append('upload_preset', preset);
  fd.append('folder', 'dineai/profiles');

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    { method: 'POST', body: fd },
  );

  // Parse first: Cloudinary can return HTTP 200 with { error: { message } }
  // for invalid presets or resource limit violations.
  const data = await res.json().catch(() => ({}));

  if (!res.ok || data.error) {
    throw new Error(data.error?.message ?? 'Image upload failed. Please try again.');
  }

  return data.secure_url as string;
}

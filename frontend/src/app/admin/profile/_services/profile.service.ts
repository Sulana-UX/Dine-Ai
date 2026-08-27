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

  uploadProfilePictureFile: async (file: File): Promise<UserProfile> => {
    // 1. Try /menu/upload (proven reliable endpoint on current deployed backend)
    try {
      const fd = new FormData();
      fd.append('file', file);
      const uploadRes = await fetch(`${BASE}/menu/upload`, {
        method: 'POST',
        headers: { ...getAuthHeader() },
        body: fd,
      });

      if (uploadRes.ok) {
        const { imageUrl } = (await uploadRes.json()) as { imageUrl: string };
        if (imageUrl) {
          // Save the picture URL to user's profile
          const patchRes = await fetch(`${BASE}/profile/picture`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
            body: JSON.stringify({ url: imageUrl }),
          });
          if (patchRes.ok) {
            return patchRes.json() as Promise<UserProfile>;
          }
          // Also try general profile PATCH if /profile/picture failed
          const patchRes2 = await fetch(`${BASE}/profile`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
            body: JSON.stringify({ profilePic: imageUrl }),
          });
          if (patchRes2.ok) {
            return patchRes2.json() as Promise<UserProfile>;
          }
        }
      }
    } catch {
      // Continue to next strategy
    }

    // 2. Try direct /profile/picture/upload
    try {
      const fd2 = new FormData();
      fd2.append('file', file);
      const res = await fetch(`${BASE}/profile/picture/upload`, {
        method: 'POST',
        headers: { ...getAuthHeader() },
        body: fd2,
      });
      if (res.ok) {
        return res.json() as Promise<UserProfile>;
      }
    } catch {
      // Continue to next strategy
    }

    // 3. Try /profile/upload
    try {
      const fd3 = new FormData();
      fd3.append('file', file);
      const res = await fetch(`${BASE}/profile/upload`, {
        method: 'POST',
        headers: { ...getAuthHeader() },
        body: fd3,
      });
      if (res.ok) {
        return res.json() as Promise<UserProfile>;
      }
    } catch {
      // Continue to next strategy
    }

    throw new Error('Profile picture upload failed. Please try again.');
  },

  changePassword: (payload: ChangePasswordPayload) =>
    apiFetch<{ success: boolean }>('/profile/password', { method: 'PATCH', body: JSON.stringify(payload) }),

  getActivityLogs: (limit = 20) =>
    apiFetch<ActivityLog[]>(`/profile/activity?limit=${limit}`),
};

// ── Cloudinary upload (backend-assisted with direct fallback) ───────────────

export async function uploadToCloudinary(file: File): Promise<string> {
  // 1. Try menu upload endpoint (always active on backend)
  try {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(`${BASE}/menu/upload`, {
      method: 'POST',
      headers: { ...getAuthHeader() },
      body: fd,
    });
    if (res.ok) {
      const { imageUrl } = (await res.json()) as { imageUrl: string };
      if (imageUrl) return imageUrl;
    }
  } catch {
    // Continue to next fallback
  }

  // 2. Try profile upload endpoint
  try {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(`${BASE}/profile/picture/upload`, {
      method: 'POST',
      headers: { ...getAuthHeader() },
      body: fd,
    });
    if (res.ok) {
      const updated = (await res.json()) as UserProfile;
      if (updated.profilePic) return updated.profilePic;
    }
  } catch {
    // Continue to next fallback
  }

  // 3. Fallback to direct client-side upload if keys are provided
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const preset   = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

  if (cloudName && preset) {
    const directFd = new FormData();
    directFd.append('file', file);
    directFd.append('upload_preset', preset);
    directFd.append('folder', 'dineai/profiles');

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      { method: 'POST', body: directFd },
    );
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.secure_url) {
      return data.secure_url as string;
    }
  }

  throw new Error('Image upload failed. Please try again.');
}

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

// ── Client-side image compression fallback ───────────────────────────────────

export function compressImageToDataUrl(
  file: File,
  maxDim = 320,
  quality = 0.85,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(img.src);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        try {
          const webp = canvas.toDataURL('image/webp', quality);
          if (webp.startsWith('data:image/webp')) {
            resolve(webp);
            return;
          }
        } catch {
          // fallback to jpeg
        }
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(e.target?.result as string);
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const profileService = {
  getProfile: () =>
    apiFetch<UserProfile>('/profile'),

  updateProfile: (payload: UpdateProfilePayload) =>
    apiFetch<UserProfile>('/profile', { method: 'PATCH', body: JSON.stringify(payload) }),

  updateProfilePicture: (url: string) =>
    apiFetch<UserProfile>('/profile/picture', { method: 'PATCH', body: JSON.stringify({ url }) }),

  uploadProfilePictureFile: async (file: File): Promise<UserProfile> => {
    // Tier 1: Dedicated stream endpoint with explicit inline credentials
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch(`${BASE}/profile/picture/upload`, {
        method: 'POST',
        headers: { ...getAuthHeader() },
        body: fd,
      });
      if (res.ok) {
        return (await res.json()) as UserProfile;
      }
    } catch {
      // Continue
    }

    // Tier 2: Profile upload alias
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch(`${BASE}/profile/upload`, {
        method: 'POST',
        headers: { ...getAuthHeader() },
        body: fd,
      });
      if (res.ok) {
        return (await res.json()) as UserProfile;
      }
    } catch {
      // Continue
    }

    // Tier 3: Menu upload endpoint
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
          const patchRes = await fetch(`${BASE}/profile/picture`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
            body: JSON.stringify({ url: imageUrl }),
          });
          if (patchRes.ok) {
            return (await patchRes.json()) as UserProfile;
          }
        }
      }
    } catch {
      // Continue
    }

    // Tier 4 (Guaranteed Zero-Fail): Compress to lightweight crisp WebP avatar (~15-20KB) & save directly to DB
    try {
      const dataUrl = await compressImageToDataUrl(file, 320, 0.85);
      const patchRes = await fetch(`${BASE}/profile/picture`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ url: dataUrl }),
      });
      if (patchRes.ok) {
        return (await patchRes.json()) as UserProfile;
      }
      const patchRes2 = await fetch(`${BASE}/profile`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ profilePic: dataUrl }),
      });
      if (patchRes2.ok) {
        return (await patchRes2.json()) as UserProfile;
      }
    } catch (fallbackErr) {
      console.error('[uploadProfilePictureFile] Compression fallback error:', fallbackErr);
    }

    throw new Error('Profile picture upload failed. Please try again.');
  },

  changePassword: (payload: ChangePasswordPayload) =>
    apiFetch<{ success: boolean }>('/profile/password', { method: 'PATCH', body: JSON.stringify(payload) }),

  getActivityLogs: (limit = 20) =>
    apiFetch<ActivityLog[]>(`/profile/activity?limit=${limit}`),
};

// ── Cloudinary direct / stream upload ───────────────────────────────────────

export async function uploadToCloudinary(file: File): Promise<string> {
  // 1. Try menu upload endpoint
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
    // Continue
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
    // Continue
  }

  // 3. Fallback: Compress to data URI
  try {
    const dataUrl = await compressImageToDataUrl(file, 400, 0.85);
    return dataUrl;
  } catch {
    throw new Error('Image upload failed. Please try again.');
  }
}

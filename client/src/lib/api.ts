import type { User, Delivery, Message } from "./types";

const API_BASE = "/api";

// Helper for API calls
async function fetchAPI(endpoint: string, options?: RequestInit) {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    credentials: "include", // Important for session cookies
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Request failed" }));
    throw new Error(error.error || "Request failed");
  }

  return response.json();
}

// Auth API
export const authAPI = {
  register: (data: { email: string; password: string; fullName: string; role: string; dealershipId?: string }) =>
    fetchAPI("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  login: (email: string, password: string) =>
    fetchAPI("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  logout: () =>
    fetchAPI("/auth/logout", {
      method: "POST",
    }),

  me: (): Promise<User> => fetchAPI("/auth/me"),
};

// Deliveries API
export const deliveriesAPI = {
  list: (): Promise<Delivery[]> => fetchAPI("/deliveries"),

  get: (id: string): Promise<Delivery> => fetchAPI(`/deliveries/${id}`),

  create: (data: {
    pickupAddress: string;
    dropoffAddress: string;
    vehicleInfo: string;
    notes?: string;
  }): Promise<Delivery> =>
    fetchAPI("/deliveries", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  claim: (id: string): Promise<Delivery> =>
    fetchAPI(`/deliveries/${id}/claim`, {
      method: "POST",
    }),

  updateStatus: (id: string, status: string): Promise<Delivery> =>
    fetchAPI(`/deliveries/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
};

// Messages API
export const messagesAPI = {
  list: (deliveryId: string): Promise<Message[]> =>
    fetchAPI(`/deliveries/${deliveryId}/messages`),

  send: (deliveryId: string, content: string): Promise<Message> =>
    fetchAPI(`/deliveries/${deliveryId}/messages`, {
      method: "POST",
      body: JSON.stringify({ content }),
    }),
};

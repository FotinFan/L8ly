import { apiRequest } from "./queryClient";
import type { User, LoginRequest } from "@shared/schema";

export async function login(credentials: LoginRequest): Promise<{ user: User }> {
  const res = await apiRequest("POST", "/api/auth/login", credentials);
  return res.json();
}

export async function register(userData: {
  username: string;
  email: string;
  password: string;
}): Promise<{ user: User }> {
  const res = await apiRequest("POST", "/api/auth/register", userData);
  return res.json();
}

export async function logout(): Promise<void> {
  await apiRequest("POST", "/api/auth/logout");
}

export async function getCurrentUser(): Promise<User> {
  const res = await apiRequest("GET", "/api/auth/me");
  return res.json();
}

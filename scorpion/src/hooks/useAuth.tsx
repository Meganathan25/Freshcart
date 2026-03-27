import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { API_BASE_URL } from "@/lib/api";

type User = {
  id: number;
  email: string;
  role: string; // "customer" | "admin" | "driver"
};

type AuthError = { message: string };

type AuthContextType = {
  user: User | null;
  isAdmin: boolean;
  isDriver: boolean;
  isLoading: boolean;

  // ✅ require email + phone
  signIn: (email: string, phone: string, password: string) => Promise<{ error?: AuthError }>;

  signUp: (
    email: string,
    password: string,
    name: string,
    phone: string,
    gender?: string,
    dateOfBirth?: string
  ) => Promise<{ error?: AuthError }>;

  // ✅ calls backend logout
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

const LS_USER_KEY = "user";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load user from localStorage on first mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(LS_USER_KEY);
      if (stored) setUser(JSON.parse(stored));
    } catch (err) {
      console.error("Failed to parse stored user:", err);
      localStorage.removeItem(LS_USER_KEY);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const signIn = useCallback(
    async (email: string, phone: string, password: string): Promise<{ error?: AuthError }> => {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/login.php`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include", // ✅ important for PHP sessions
          body: JSON.stringify({ email, phone, password }),
        });

        const text = await res.text();
        let data: any;
        try {
          data = text ? JSON.parse(text) : null;
        } catch {
          return {
            error: {
              message: "Server returned invalid response during login. Check PHP errors.",
            },
          };
        }

        if (!res.ok || !data || data.success !== true) {
          return { error: { message: data?.message || "Login failed" } };
        }

        const loggedInUser: User = {
          id: Number(data.user.id),
          email: String(data.user.email || email),
          role: String(data.user.role || "customer"),
        };

        setUser(loggedInUser);
        localStorage.setItem(LS_USER_KEY, JSON.stringify(loggedInUser));
        return {};
      } catch (err) {
        console.error("Login failed:", err);
        return { error: { message: "Network or server error during login" } };
      }
    },
    []
  );

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      name: string,
      phone: string,
      gender?: string,
      dateOfBirth?: string
    ): Promise<{ error?: AuthError }> => {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/register.php`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            email,
            password,
            name,
            phone,
            gender,
            date_of_birth: dateOfBirth,
          }),
        });

        const data = await res.json().catch(() => null);

        if (!res.ok || !data?.success) {
          return { error: { message: data?.message || "Signup failed" } };
        }

        return {};
      } catch (err) {
        console.error("Signup failed:", err);
        return { error: { message: "Network or server error during signup" } };
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    try {
      await fetch(`${API_BASE_URL}/auth/logout.php`, {
        method: "POST",
        credentials: "include",
      });
    } catch (err) {
      // even if network fails, clear local state
      console.warn("Logout request failed:", err);
    } finally {
      setUser(null);
      localStorage.removeItem(LS_USER_KEY);
    }
  }, []);

  const isAdmin = user?.role === "admin";
  const isDriver = user?.role === "driver";

  return (
    <AuthContext.Provider
      value={{ user, isAdmin, isDriver, isLoading, signIn, signUp, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};
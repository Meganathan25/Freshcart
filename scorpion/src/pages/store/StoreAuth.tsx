// src/pages/store/StoreAuth.tsx
import { useState, useEffect, type ChangeEvent, type FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { StoreLayout } from "@/components/store/StoreLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { API_BASE_URL } from "@/lib/api";

// ✅ If true => user must verify Email OTP before signup
const ENFORCE_EMAIL_OTP = false;

// ---------- helpers ----------
function calculateAge(dobString: string): number | null {
  if (!dobString) return null;
  const dob = new Date(dobString);
  if (Number.isNaN(dob.getTime())) return null;

  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
  return age >= 0 ? age : null;
}

function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

function isEmailEligibleForOtp(email: string): boolean {
  const e = email.trim();
  // show OTP only after ending with .com or .in
  return /^[^\s@]+@[^\s@]+\.(com|in)$/i.test(e);
}

// safer fetch that always gives a clear error if JSON is invalid
async function fetchJson(url: string, options: RequestInit) {
  const res = await fetch(url, options);
  const text = await res.text();

  let data: any = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(text || `Server returned invalid JSON (status ${res.status})`);
    }
  }

  if (!res.ok || (data && data.success === false)) {
    const msg = data?.message || text || `Request failed with status ${res.status}`;
    throw new Error(msg);
  }

  return data ?? {};
}

export default function StoreAuth() {
  const [isLoading, setIsLoading] = useState(false);

  // LOGIN state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPhoneDigits, setLoginPhoneDigits] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // SIGNUP state
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupName, setSignupName] = useState("");
  const [signupPhoneDigits, setSignupPhoneDigits] = useState("");

  const [signupGender, setSignupGender] = useState<string>("");
  const [signupDob, setSignupDob] = useState<string>("");
  const [signupAge, setSignupAge] = useState<number | null>(null);

  // ✅ EMAIL OTP state
  const [signupEmailOtp, setSignupEmailOtp] = useState("");
  const [signupEmailOtpVerified, setSignupEmailOtpVerified] = useState(false);
  const [signupEmailOtpSending, setSignupEmailOtpSending] = useState(false);
  const [signupEmailOtpVerifying, setSignupEmailOtpVerifying] = useState(false);
  const [signupEmailOtpTimer, setSignupEmailOtpTimer] = useState(0);

  const { signIn, signUp, user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Redirect whenever user becomes available
  useEffect(() => {
    if (!user) return;

    if (user.role === "admin") navigate("/admin", { replace: true });
    else if (user.role === "driver") navigate("/driver", { replace: true });
    else navigate("/shop", { replace: true });
  }, [user, navigate]);

  // ✅ Signup EMAIL OTP timer
  useEffect(() => {
    if (signupEmailOtpTimer <= 0) return;
    const id = setInterval(
      () => setSignupEmailOtpTimer((sec) => (sec > 0 ? sec - 1 : 0)),
      1000
    );
    return () => clearInterval(id);
  }, [signupEmailOtpTimer]);

  // ---------- LOGIN ----------
  const handleLoginPhoneChange = (e: ChangeEvent<HTMLInputElement>) => {
    const digits = digitsOnly(e.target.value).slice(0, 10);
    setLoginPhoneDigits(digits);
  };

  const fullLoginPhone = loginPhoneDigits.length === 10 ? `+91${loginPhoneDigits}` : "";

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const emailTrimmed = loginEmail.trim();

      if (!emailTrimmed) {
        toast({
          title: "Email required",
          description: "Please enter your email address.",
          variant: "destructive",
        });
        return;
      }

      if (!fullLoginPhone) {
        toast({
          title: "Phone required",
          description: "Please enter your 10-digit mobile number.",
          variant: "destructive",
        });
        return;
      }

      if (!loginPassword) {
        toast({
          title: "Password required",
          description: "Please enter your password.",
          variant: "destructive",
        });
        return;
      }

      const { error } = await signIn(emailTrimmed, fullLoginPhone, loginPassword);

      if (error) {
        toast({
          title: "Login failed",
          description: error.message,
          variant: "destructive",
        });
      } else {
        toast({ title: "Welcome back!" });
      }
    } finally {
      setIsLoading(false);
    }
  };

  // ---------- SIGNUP ----------
  const handleSignupPhoneChange = (e: ChangeEvent<HTMLInputElement>) => {
    const digits = digitsOnly(e.target.value).slice(0, 10);
    setSignupPhoneDigits(digits);
  };

  const fullSignupPhone = signupPhoneDigits.length === 10 ? `+91${signupPhoneDigits}` : "";

  const handleDobChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSignupDob(value);
    setSignupAge(calculateAge(value));
  };

  // ✅ reset EMAIL otp state when email changes
  const handleSignupEmailChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSignupEmail(value);

    setSignupEmailOtp("");
    setSignupEmailOtpVerified(false);
    setSignupEmailOtpTimer(0);
  };

  // ✅ request EMAIL OTP
  const requestSignupEmailOtp = async () => {
    const email = signupEmail.trim();

    if (!isEmailEligibleForOtp(email)) {
      toast({
        title: "Valid email required",
        description: "Enter a valid email ending with .com or .in to request OTP.",
        variant: "destructive",
      });
      return;
    }

    setSignupEmailOtpSending(true);
    setSignupEmailOtpVerified(false);

    try {
      const data = await fetchJson(`${API_BASE_URL}/auth/send_email_otp.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "omit",
        body: JSON.stringify({ email }),
      });

      toast({
        title: "OTP sent",
        description: data?.message || "Check your email for the code.",
      });

      setSignupEmailOtp("");
      setSignupEmailOtpTimer(60);
    } catch (err: any) {
      toast({
        title: "OTP error",
        description: err.message || "Failed to send OTP",
        variant: "destructive",
      });
    } finally {
      setSignupEmailOtpSending(false);
    }
  };

  // ✅ verify EMAIL OTP
  const verifySignupEmailOtp = async () => {
    const email = signupEmail.trim();

    if (!isEmailEligibleForOtp(email)) {
      toast({
        title: "Valid email required",
        description: "Enter a valid email first.",
        variant: "destructive",
      });
      return;
    }

    if (signupEmailOtp.length !== 6) {
      toast({
        title: "OTP required",
        description: "Enter the 6-digit OTP you received in email.",
        variant: "destructive",
      });
      return;
    }

    setSignupEmailOtpVerifying(true);

    try {
      const data = await fetchJson(`${API_BASE_URL}/auth/verify_email_otp.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "omit",
        body: JSON.stringify({ email, otp: signupEmailOtp }),
      });

      // ✅ IMPORTANT: hide/close OTP input after verified
      setSignupEmailOtpVerified(true);
      setSignupEmailOtp("");     // clear OTP input
      setSignupEmailOtpTimer(0); // stop timer

      toast({
        title: "OTP verified",
        description: data?.message || "Email verified successfully.",
      });
    } catch (err: any) {
      setSignupEmailOtpVerified(false);
      toast({
        title: "OTP verification failed",
        description: err.message || "Failed to verify OTP",
        variant: "destructive",
      });
    } finally {
      setSignupEmailOtpVerifying(false);
    }
  };

  const handleSignup = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (!signupName.trim()) {
        toast({
          title: "Missing name",
          description: "Please enter your full name.",
          variant: "destructive",
        });
        return;
      }
      if (!signupGender) {
        toast({
          title: "Missing gender",
          description: "Please select your gender.",
          variant: "destructive",
        });
        return;
      }
      if (!signupDob) {
        toast({
          title: "Missing date of birth",
          description: "Please select your date of birth.",
          variant: "destructive",
        });
        return;
      }
      if (!signupEmail.trim()) {
        toast({
          title: "Missing email",
          description: "Please enter your email.",
          variant: "destructive",
        });
        return;
      }
      if (signupPhoneDigits.length !== 10) {
        toast({
          title: "Missing phone number",
          description: "Please enter your 10-digit mobile number.",
          variant: "destructive",
        });
        return;
      }

      if (ENFORCE_EMAIL_OTP && !signupEmailOtpVerified) {
        toast({
          title: "Email OTP required",
          description: "Please verify the OTP sent to your email.",
          variant: "destructive",
        });
        return;
      }

      const { error } = await signUp(
        signupEmail.trim(),
        signupPassword,
        signupName.trim(),
        fullSignupPhone,
        signupGender,
        signupDob
      );

      if (error) {
        toast({
          title: "Signup failed",
          description: error.message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Account created!",
          description: "You can now sign in with your credentials.",
        });

        setSignupName("");
        setSignupEmail("");
        setSignupPassword("");
        setSignupPhoneDigits("");
        setSignupGender("");
        setSignupDob("");
        setSignupAge(null);

        setSignupEmailOtp("");
        setSignupEmailOtpVerified(false);
        setSignupEmailOtpTimer(0);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // ---------- RENDER ----------
  const showEmailOtpUI = isEmailEligibleForOtp(signupEmail);

  return (
    <StoreLayout>
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-md mx-auto">
          <Card>
            <CardHeader className="text-center">
              <CardTitle>Welcome to QuickCart</CardTitle>
              <CardDescription>Sign in to your account or create a new one</CardDescription>
            </CardHeader>

            <CardContent>
              <Tabs defaultValue="login">
                <TabsList className="grid w-full grid-cols-2 mb-6">
                  <TabsTrigger value="login">Sign In</TabsTrigger>
                  <TabsTrigger value="signup">Create Account</TabsTrigger>
                </TabsList>

                {/* LOGIN */}
                <TabsContent value="login">
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="login-email">Email</Label>
                      <Input
                        id="login-email"
                        type="email"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="you@example.com"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Phone Number</Label>
                      <div className="flex h-10 items-center rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-within:outline-none focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
                        <span className="mr-2 text-muted-foreground">+91</span>
                        <input
                          type="tel"
                          value={loginPhoneDigits}
                          onChange={handleLoginPhoneChange}
                          maxLength={10}
                          className="flex-1 bg-transparent border-0 outline-none placeholder:text-muted-foreground text-sm"
                          placeholder="Enter mobile number"
                          required
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Enter 10-digit mobile number. +91 is fixed in front.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="login-password">Password</Label>
                      <Input
                        id="login-password"
                        type="password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                      />
                    </div>

                    <Button type="submit" className="w-full" disabled={isLoading}>
                      {isLoading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Signing in...
                        </>
                      ) : (
                        "Sign In"
                      )}
                    </Button>
                  </form>
                </TabsContent>

                {/* SIGNUP */}
                <TabsContent value="signup">
                  <form onSubmit={handleSignup} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="signup-name">Full Name</Label>
                      <Input
                        id="signup-name"
                        value={signupName}
                        onChange={(e) => setSignupName(e.target.value)}
                        placeholder="John Doe"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="signup-email">Email</Label>
                      <Input
                        id="signup-email"
                        type="email"
                        value={signupEmail}
                        onChange={handleSignupEmailChange}
                        placeholder="you@example.com"
                        required
                      />
                    </div>

                    {/* ✅ EMAIL OTP UI (HIDES input after verified) */}
                    {showEmailOtpUI && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={requestSignupEmailOtp}
                            disabled={
                              signupEmailOtpVerified ||
                              signupEmailOtpSending ||
                              signupEmailOtpTimer > 0
                            }
                          >
                            {signupEmailOtpVerified
                              ? "Verified"
                              : signupEmailOtpSending
                                ? "Sending..."
                                : signupEmailOtpTimer > 0
                                  ? `Resend OTP in ${signupEmailOtpTimer}s`
                                  : "Request OTP"}
                          </Button>

                          {signupEmailOtpVerified && (
                            <span className="text-xs font-medium text-emerald-600">
                              OTP verified
                            </span>
                          )}
                        </div>

                        {!signupEmailOtpVerified && (
                          <div className="flex gap-2 items-center">
                            <Input
                              type="text"
                              inputMode="numeric"
                              value={signupEmailOtp}
                              onChange={(e) =>
                                setSignupEmailOtp(digitsOnly(e.target.value).slice(0, 6))
                              }
                              placeholder="Enter OTP"
                              className="flex-1"
                              maxLength={6}
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={verifySignupEmailOtp}
                              disabled={signupEmailOtpVerifying || signupEmailOtp.length !== 6}
                            >
                              {signupEmailOtpVerifying ? "Verifying..." : "Verify"}
                            </Button>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label>Phone Number</Label>
                      <div className="flex h-10 items-center rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-within:outline-none focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
                        <span className="mr-2 text-muted-foreground">+91</span>
                        <input
                          type="tel"
                          value={signupPhoneDigits}
                          onChange={handleSignupPhoneChange}
                          maxLength={10}
                          className="flex-1 bg-transparent border-0 outline-none placeholder:text-muted-foreground text-sm"
                          placeholder="Enter mobile number"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="signup-password">Password</Label>
                      <Input
                        id="signup-password"
                        type="password"
                        value={signupPassword}
                        onChange={(e) => setSignupPassword(e.target.value)}
                        placeholder="••••••••"
                        minLength={6}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="signup-gender">Gender</Label>
                      <select
                        id="signup-gender"
                        value={signupGender}
                        onChange={(e) => setSignupGender(e.target.value)}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        required
                      >
                        <option value="">Select gender</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="signup-dob">Date of Birth</Label>
                        <Input
                          id="signup-dob"
                          type="date"
                          value={signupDob}
                          onChange={handleDobChange}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="signup-age">Age</Label>
                        <Input
                          id="signup-age"
                          value={signupAge !== null ? String(signupAge) : ""}
                          readOnly
                          placeholder="Auto"
                        />
                      </div>
                    </div>

                    <Button
                      type="submit"
                      className="w-full"
                      disabled={isLoading || (ENFORCE_EMAIL_OTP && !signupEmailOtpVerified)}
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Creating account...
                        </>
                      ) : (
                        "Create Account"
                      )}
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <p className="text-center text-sm text-muted-foreground mt-6">
            <Link to="/shop" className="hover:text-primary">
              ← Continue shopping
            </Link>
          </p>
        </div>
      </div>
    </StoreLayout>
  );
}
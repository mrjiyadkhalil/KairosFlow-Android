import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as AuthSession from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";
import { useAuth, useSignIn, useSignUp, useSSO } from "@clerk/clerk-expo";
import {
  AlertCircle,
  CheckCircle2,
  LogOut,
  Mail,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react-native";
import { FONTS } from "../theme/typography";
import { useKairos, type SyncUserIdentity } from "../context/KairosContext";

WebBrowser.maybeCompleteAuthSession();

interface AuthModalProps {
  visible: boolean;
  onClose: () => void;
  syncUser: SyncUserIdentity | null;
  syncStatus: string;
  lastSyncedAt: string | null;
  onSyncNow: () => Promise<void>;
}

interface ClerkErrorShape {
  errors?: Array<{ longMessage?: string; message?: string; code?: string }>;
  message?: string;
}

function extractClerkError(err: unknown, fallback: string): string {
  if (err && typeof err === "object") {
    const clerkErr = err as ClerkErrorShape;
    const first = clerkErr.errors?.[0];
    if (first?.longMessage) return first.longMessage;
    if (first?.message) return first.message;
    if (typeof clerkErr.message === "string" && clerkErr.message.trim()) {
      return clerkErr.message;
    }
  }
  return fallback;
}

export function ClerkAuthModal({
  visible,
  onClose,
  syncUser,
  syncStatus,
  lastSyncedAt,
  onSyncNow,
}: AuthModalProps) {
  const { palette } = useKairos();
  const { isLoaded: authLoaded, isSignedIn, signOut } = useAuth();
  const {
    signIn,
    setActive: setSignInActive,
    isLoaded: signInLoaded,
  } = useSignIn();
  const {
    signUp,
    setActive: setSignUpActive,
    isLoaded: signUpLoaded,
  } = useSignUp();
  const { startSSOFlow } = useSSO();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [verificationFlow, setVerificationFlow] = useState<
    null | "signup_email" | "signin_email"
  >(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void WebBrowser.warmUpAsync();
    return () => {
      void WebBrowser.coolDownAsync();
    };
  }, []);

  // Clear transient status when modal opens
  useEffect(() => {
    if (visible) {
      setError(null);
      setStatusMessage(null);
    }
  }, [visible]);

  const clerkReady = authLoaded && signInLoaded && signUpLoaded;

  const resetForm = () => {
    setError(null);
    setPassword("");
    setCode("");
    setVerificationFlow(null);
  };

  const handleGoogleSignIn = async () => {
    if (!clerkReady) {
      setError("Authentication is still initializing. Please wait a moment and try again.");
      return;
    }

    setBusy(true);
    setError(null);
    setStatusMessage("Opening Google Sign-In...");
    try {
      const redirectUrl = AuthSession.makeRedirectUri({
        scheme: "kairosflow",
        path: "oauth-native-callback",
      });

      const {
        createdSessionId,
        setActive,
        signIn: ssoSignIn,
        signUp: ssoSignUp,
        authSessionResult,
      } = await startSSOFlow({
        strategy: "oauth_google",
        redirectUrl,
        authSessionOptions: {
          showInRecents: true,
        },
      });

      if (createdSessionId && setActive) {
        setStatusMessage("Completing sign-in...");
        await setActive({ session: createdSessionId });
        resetForm();
        setStatusMessage("Signed in! Syncing your KairosFlow data...");
        setTimeout(() => {
          setStatusMessage(null);
          onClose();
        }, 900);
        return;
      }

      if (
        authSessionResult?.type === "cancel" ||
        authSessionResult?.type === "dismiss"
      ) {
        setStatusMessage(null);
        setError(
          "Google sign-in was closed before finishing. Try again or sign in with Email below."
        );
        return;
      }

      // Handle Clerk transfer / missing requirements cleanly
      if (ssoSignUp?.status === "missing_requirements") {
        const missing = ssoSignUp.missingFields?.join(", ") || "additional details";
        setStatusMessage(null);
        setError(
          `Your Google account needs ${missing} to finish sign-up. Please complete it with Email below.`
        );
        return;
      }

      if (ssoSignIn?.status === "needs_second_factor") {
        setStatusMessage(null);
        setError(
          "Two-factor verification is required for this account. Please sign in with Email below."
        );
        return;
      }

      setStatusMessage(null);
      setError(
        "Google sign-in did not return an active session. Please try again or use Email sign-in."
      );
    } catch (err: unknown) {
      setStatusMessage(null);
      setError(
        extractClerkError(
          err,
          "Google sign-in failed. Make sure Google OAuth and kairosflow://oauth-native-callback are enabled in Clerk."
        )
      );
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSignIn = async () => {
    if (!signInLoaded || !signIn || !setSignInActive) {
      setError("Authentication is still loading. Please try again in a second.");
      return;
    }
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError("Please enter both email and password.");
      return;
    }
    setBusy(true);
    setError(null);
    setStatusMessage("Signing in...");
    try {
      const result = await signIn.create({
        identifier: cleanEmail,
        password,
      });

      if (result.status === "complete" && result.createdSessionId) {
        setStatusMessage("Activating session...");
        await setSignInActive({ session: result.createdSessionId });
        resetForm();
        setStatusMessage("Signed in! Syncing your KairosFlow data...");
        setTimeout(() => {
          setStatusMessage(null);
          onClose();
        }, 800);
        return;
      }

      // Support Clerk email_code verification if required
      if (result.status === "needs_first_factor") {
        const emailFactor = result.supportedFirstFactors?.find(
          (f) => f.strategy === "email_code"
        );
        if (emailFactor && "emailAddressId" in emailFactor) {
          await signIn.prepareFirstFactor({
            strategy: "email_code",
            emailAddressId: emailFactor.emailAddressId,
          });
          setVerificationFlow("signin_email");
          setStatusMessage(`Verification code sent to ${cleanEmail}.`);
          return;
        }
      }

      setStatusMessage(null);
      setError(
        "Additional verification is required. Try Continue with Google or Email Code."
      );
    } catch (err: unknown) {
      setStatusMessage(null);
      setError(extractClerkError(err, "Invalid email or password."));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailCodeSignIn = async () => {
    if (!signInLoaded || !signIn) {
      setError("Authentication is still loading. Please wait a moment.");
      return;
    }
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError("Enter your email address first to receive a 6-digit login code.");
      return;
    }
    setBusy(true);
    setError(null);
    setStatusMessage("Sending 6-digit sign-in code...");
    try {
      const result = await signIn.create({ identifier: cleanEmail });
      const emailFactor = result.supportedFirstFactors?.find(
        (f) => f.strategy === "email_code"
      );
      if (emailFactor && "emailAddressId" in emailFactor) {
        await signIn.prepareFirstFactor({
          strategy: "email_code",
          emailAddressId: emailFactor.emailAddressId,
        });
        setVerificationFlow("signin_email");
        setStatusMessage(`Sent a 6-digit code to ${cleanEmail}.`);
      } else {
        setStatusMessage(null);
        setError("Email code sign-in is not enabled for this account. Use Google or Password.");
      }
    } catch (err: unknown) {
      setStatusMessage(null);
      setError(extractClerkError(err, "Could not send sign-in code."));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSignUp = async () => {
    if (!signUpLoaded || !signUp) {
      setError("Authentication is still loading. Please try again in a second.");
      return;
    }
    const cleanEmail = email.trim();
    if (!cleanEmail || password.length < 8) {
      setError("Enter a valid email and a password of at least 8 characters.");
      return;
    }
    setBusy(true);
    setError(null);
    setStatusMessage("Creating account...");
    try {
      await signUp.create({
        emailAddress: cleanEmail,
        password,
      });
      await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
      setVerificationFlow("signup_email");
      setStatusMessage(`Sent a 6-digit verification code to ${cleanEmail}.`);
    } catch (err: unknown) {
      setStatusMessage(null);
      setError(extractClerkError(err, "Could not create account."));
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyCode = async () => {
    const trimmedCode = code.trim();
    if (!trimmedCode) {
      setError("Please enter the 6-digit verification code.");
      return;
    }
    setBusy(true);
    setError(null);
    setStatusMessage("Verifying code...");
    try {
      if (verificationFlow === "signin_email") {
        if (!signInLoaded || !signIn || !setSignInActive) return;
        const result = await signIn.attemptFirstFactor({
          strategy: "email_code",
          code: trimmedCode,
        });
        if (result.status === "complete" && result.createdSessionId) {
          await setSignInActive({ session: result.createdSessionId });
          resetForm();
          setStatusMessage("Signed in! Syncing your KairosFlow data...");
          setTimeout(() => {
            setStatusMessage(null);
            onClose();
          }, 800);
          return;
        }
      } else {
        if (!signUpLoaded || !signUp || !setSignUpActive) return;
        const result = await signUp.attemptEmailAddressVerification({
          code: trimmedCode,
        });
        if (result.status === "complete" && result.createdSessionId) {
          await setSignUpActive({ session: result.createdSessionId });
          resetForm();
          setStatusMessage("Account verified! Syncing your KairosFlow data...");
          setTimeout(() => {
            setStatusMessage(null);
            onClose();
          }, 800);
          return;
        }
      }
      setStatusMessage(null);
      setError("Verification incomplete. Please double-check the 6-digit code.");
    } catch (err: unknown) {
      setStatusMessage(null);
      setError(extractClerkError(err, "Invalid verification code."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View
          style={[
            styles.card,
            { backgroundColor: palette.panel, borderColor: palette.border },
          ]}
        >
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Sparkles size={18} color={palette.accent} />
              <Text style={[styles.title, { color: palette.text }]}>
                {syncUser
                  ? "KairosFlow Account"
                  : isSignedIn
                    ? "Signing In..."
                    : "Sign In to KairosFlow"}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: palette.card }]}
              accessibilityLabel="Close sign in dialog"
            >
              <X size={16} color={palette.muted} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={{ gap: 14, paddingBottom: 4 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {syncUser ? (
              <View style={{ gap: 14 }}>
                <View
                  style={[
                    styles.profileBox,
                    {
                      backgroundColor: palette.card,
                      borderColor: palette.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.avatarCircle,
                      {
                        backgroundColor: palette.accentSoft,
                        borderColor: palette.accent,
                      },
                    ]}
                  >
                    <Text style={[styles.avatarText, { color: palette.text }]}>
                      {(syncUser.displayName || "K").slice(0, 1).toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.profileName, { color: palette.text }]}>
                      {syncUser.displayName}
                    </Text>
                    {syncUser.email ? (
                      <Text
                        style={[styles.emailText, { color: palette.muted }]}
                        numberOfLines={1}
                      >
                        {syncUser.email}
                      </Text>
                    ) : null}
                    <View style={styles.connectedRow}>
                      <CheckCircle2 size={13} color="#86efac" />
                      <Text style={styles.connectedText}>
                        Signed in · Cloud Sync {syncStatus.toUpperCase()}
                      </Text>
                    </View>
                    {lastSyncedAt ? (
                      <Text style={[styles.metaText, { color: palette.muted }]}>
                        Last synced{" "}
                        {new Date(lastSyncedAt).toLocaleTimeString([], {
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </Text>
                    ) : null}
                  </View>
                </View>

                <Pressable
                  style={[
                    styles.primaryBtn,
                    { backgroundColor: palette.accent },
                  ]}
                  onPress={() => void onSyncNow()}
                >
                  <RefreshCw size={15} color={palette.accentText} />
                  <Text
                    style={[
                      styles.primaryBtnText,
                      { color: palette.accentText },
                    ]}
                  >
                    Sync Cloud Data Now
                  </Text>
                </Pressable>

                <Pressable
                  style={styles.dangerBtn}
                  onPress={async () => {
                    await signOut();
                    onClose();
                  }}
                >
                  <LogOut size={15} color="#fca5a5" />
                  <Text style={styles.dangerBtnText}>Sign Out</Text>
                </Pressable>
              </View>
            ) : isSignedIn ? (
              <View style={styles.loadingState}>
                <ActivityIndicator size="large" color={palette.accent} />
                <Text style={[styles.loadingTitle, { color: palette.text }]}>
                  Signed in! Loading your account...
                </Text>
                <Text style={[styles.subtitle, { color: palette.muted, textAlign: "center" }]}>
                  Your profile and cloud focus data are being connected.
                </Text>
              </View>
            ) : (
              <View style={{ gap: 14 }}>
                <Text style={[styles.subtitle, { color: palette.muted }]}>
                  Sign in with your mrjiyadkhalil.me account to sync sessions,
                  tasks, and stats across Web, Windows, and Android.
                </Text>

                {!clerkReady ? (
                  <View
                    style={[
                      styles.statusBanner,
                      {
                        backgroundColor: palette.accentSoft,
                        borderColor: palette.border,
                      },
                    ]}
                  >
                    <ActivityIndicator size="small" color={palette.accent} />
                    <Text
                      style={[
                        styles.statusBannerText,
                        { color: palette.text },
                      ]}
                    >
                      Connecting to KairosFlow authentication...
                    </Text>
                  </View>
                ) : null}

                {statusMessage ? (
                  <View
                    style={[
                      styles.statusBanner,
                      {
                        backgroundColor: "rgba(134, 239, 172, 0.12)",
                        borderColor: "rgba(134, 239, 172, 0.35)",
                      },
                    ]}
                  >
                    {busy ? (
                      <ActivityIndicator size="small" color="#86efac" />
                    ) : (
                      <CheckCircle2 size={15} color="#86efac" />
                    )}
                    <Text style={[styles.statusBannerText, { color: "#86efac" }]}>
                      {statusMessage}
                    </Text>
                  </View>
                ) : null}

                {error ? (
                  <View style={styles.errorBanner}>
                    <AlertCircle size={15} color="#fca5a5" />
                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                ) : null}

                <Pressable
                  style={[
                    styles.googleBtn,
                    (!clerkReady || busy) && styles.btnDisabled,
                  ]}
                  onPress={() => void handleGoogleSignIn()}
                  disabled={!clerkReady || busy}
                >
                  {busy ? (
                    <ActivityIndicator color="#121210" />
                  ) : (
                    <Text style={styles.googleBtnText}>
                      G   Continue with Google
                    </Text>
                  )}
                </Pressable>

                <View style={styles.dividerRow}>
                  <View
                    style={[
                      styles.dividerLine,
                      { backgroundColor: palette.border },
                    ]}
                  />
                  <Text style={[styles.dividerText, { color: palette.muted }]}>
                    or with email
                  </Text>
                  <View
                    style={[
                      styles.dividerLine,
                      { backgroundColor: palette.border },
                    ]}
                  />
                </View>

                <View
                  style={[styles.modeRow, { backgroundColor: palette.card }]}
                >
                  <Pressable
                    style={[
                      styles.modeBtn,
                      mode === "signin" && { backgroundColor: palette.accent },
                    ]}
                    onPress={() => {
                      setMode("signin");
                      setVerificationFlow(null);
                      setError(null);
                    }}
                  >
                    <Text
                      style={[
                        styles.modeBtnText,
                        {
                          color:
                            mode === "signin"
                              ? palette.accentText
                              : palette.muted,
                          fontFamily:
                            mode === "signin" ? FONTS.bold : FONTS.semiBold,
                        },
                      ]}
                    >
                      Sign In
                    </Text>
                  </Pressable>
                  <Pressable
                    style={[
                      styles.modeBtn,
                      mode === "signup" && { backgroundColor: palette.accent },
                    ]}
                    onPress={() => {
                      setMode("signup");
                      setVerificationFlow(null);
                      setError(null);
                    }}
                  >
                    <Text
                      style={[
                        styles.modeBtnText,
                        {
                          color:
                            mode === "signup"
                              ? palette.accentText
                              : palette.muted,
                          fontFamily:
                            mode === "signup" ? FONTS.bold : FONTS.semiBold,
                        },
                      ]}
                    >
                      Create Account
                    </Text>
                  </Pressable>
                </View>

                {verificationFlow ? (
                  <View style={{ gap: 10 }}>
                    <Text style={[styles.subtitle, { color: palette.muted }]}>
                      Enter the 6-digit verification code sent to {email}.
                    </Text>
                    <TextInput
                      style={[
                        styles.input,
                        {
                          backgroundColor: palette.inputBg,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      placeholder="6-digit verification code"
                      placeholderTextColor={palette.muted}
                      keyboardType="number-pad"
                      value={code}
                      onChangeText={setCode}
                    />
                    <Pressable
                      style={[
                        styles.primaryBtn,
                        { backgroundColor: palette.accent },
                        busy && styles.btnDisabled,
                      ]}
                      onPress={() => void handleVerifyCode()}
                      disabled={busy}
                    >
                      <Text
                        style={[
                          styles.primaryBtnText,
                          { color: palette.accentText },
                        ]}
                      >
                        {busy ? "Verifying..." : "Verify & Sign In"}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        setVerificationFlow(null);
                        setCode("");
                        setError(null);
                      }}
                      style={styles.linkBtn}
                    >
                      <Text style={[styles.linkBtnText, { color: palette.muted }]}>
                        Back to email &amp; password
                      </Text>
                    </Pressable>
                  </View>
                ) : (
                  <View style={{ gap: 10 }}>
                    <TextInput
                      style={[
                        styles.input,
                        {
                          backgroundColor: palette.inputBg,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      placeholder="Email address"
                      placeholderTextColor={palette.muted}
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="email-address"
                      value={email}
                      onChangeText={setEmail}
                    />
                    <TextInput
                      style={[
                        styles.input,
                        {
                          backgroundColor: palette.inputBg,
                          borderColor: palette.border,
                          color: palette.text,
                        },
                      ]}
                      placeholder="Password"
                      placeholderTextColor={palette.muted}
                      secureTextEntry
                      value={password}
                      onChangeText={setPassword}
                    />
                    <Pressable
                      style={[
                        styles.primaryBtn,
                        { backgroundColor: palette.accent },
                        (!clerkReady || busy) && styles.btnDisabled,
                      ]}
                      onPress={() =>
                        mode === "signin"
                          ? void handleEmailSignIn()
                          : void handleEmailSignUp()
                      }
                      disabled={!clerkReady || busy}
                    >
                      <Text
                        style={[
                          styles.primaryBtnText,
                          { color: palette.accentText },
                        ]}
                      >
                        {busy
                          ? "Please wait..."
                          : mode === "signin"
                            ? "Sign In with Email"
                            : "Create Account"}
                      </Text>
                    </Pressable>

                    {mode === "signin" ? (
                      <Pressable
                        style={[
                          styles.otpBtn,
                          {
                            backgroundColor: palette.card,
                            borderColor: palette.border,
                          },
                          (!clerkReady || busy) && styles.btnDisabled,
                        ]}
                        onPress={() => void handleEmailCodeSignIn()}
                        disabled={!clerkReady || busy}
                      >
                        <Mail size={14} color={palette.accent} />
                        <Text
                          style={[styles.otpBtnText, { color: palette.text }]}
                        >
                          Sign in with 6-digit Email Code
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                )}
              </View>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.74)",
    justifyContent: "center",
    padding: 18,
  },
  card: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 20,
    maxHeight: "90%",
    flexShrink: 1,
  },
  scroll: { flexGrow: 0 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  title: {
    fontSize: 18,
    fontFamily: FONTS.bold,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    fontFamily: FONTS.regular,
  },
  loadingState: {
    alignItems: "center",
    paddingVertical: 26,
    gap: 12,
  },
  loadingTitle: {
    fontSize: 15,
    fontFamily: FONTS.bold,
  },
  statusBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  statusBannerText: {
    fontSize: 12.5,
    fontFamily: FONTS.medium,
    flex: 1,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: "rgba(217, 107, 107, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(217, 107, 107, 0.35)",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorText: {
    color: "#fca5a5",
    fontSize: 12.5,
    lineHeight: 18,
    fontFamily: FONTS.medium,
    flex: 1,
  },
  googleBtn: {
    backgroundColor: "#eae6df",
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: "center",
  },
  googleBtnText: {
    color: "#121210",
    fontSize: 14,
    fontFamily: FONTS.bold,
  },
  btnDisabled: { opacity: 0.6 },
  dividerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { fontSize: 12, fontFamily: FONTS.regular },
  modeRow: {
    flexDirection: "row",
    borderRadius: 12,
    padding: 3,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: "center",
  },
  modeBtnText: { fontSize: 13 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    fontFamily: FONTS.medium,
  },
  primaryBtn: {
    flexDirection: "row",
    gap: 8,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    fontSize: 14,
    fontFamily: FONTS.bold,
  },
  otpBtn: {
    flexDirection: "row",
    gap: 8,
    borderWidth: 1,
    borderRadius: 13,
    paddingVertical: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  otpBtnText: {
    fontSize: 13,
    fontFamily: FONTS.semiBold,
  },
  linkBtn: {
    alignItems: "center",
    paddingVertical: 6,
  },
  linkBtnText: {
    fontSize: 12.5,
    fontFamily: FONTS.medium,
  },
  dangerBtn: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: "rgba(217, 107, 107, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(217, 107, 107, 0.35)",
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  dangerBtnText: { color: "#fca5a5", fontSize: 14, fontFamily: FONTS.bold },
  profileBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 18, fontFamily: FONTS.bold },
  profileName: { fontSize: 15, fontFamily: FONTS.bold },
  emailText: { fontSize: 12, marginTop: 1, fontFamily: FONTS.regular },
  connectedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 4,
  },
  connectedText: { color: "#86efac", fontSize: 12, fontFamily: FONTS.medium },
  metaText: { fontSize: 11, marginTop: 2, fontFamily: FONTS.regular },
});

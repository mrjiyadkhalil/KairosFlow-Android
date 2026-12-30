import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import { useAuth, useSignIn, useSignUp, useSSO } from "@clerk/clerk-expo";
import { COLORS } from "../theme/colors";
import type { SyncUserIdentity } from "../context/KairosContext";

WebBrowser.maybeCompleteAuthSession();

interface AuthModalProps {
  visible: boolean;
  onClose: () => void;
  syncUser: SyncUserIdentity | null;
  syncStatus: string;
  lastSyncedAt: string | null;
  onSyncNow: () => Promise<void>;
}

export function ClerkAuthModal({
  visible,
  onClose,
  syncUser,
  syncStatus,
  lastSyncedAt,
  onSyncNow,
}: AuthModalProps) {
  const { signOut } = useAuth();
  const { signIn, setActive: setSignInActive, isLoaded: signInLoaded } = useSignIn();
  const { signUp, setActive: setSignUpActive, isLoaded: signUpLoaded } = useSignUp();
  const { startSSOFlow } = useSSO();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pendingVerification, setPendingVerification] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void WebBrowser.warmUpAsync();
    return () => {
      void WebBrowser.coolDownAsync();
    };
  }, []);

  const resetForm = () => {
    setError(null);
    setPassword("");
    setCode("");
    setPendingVerification(false);
  };

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setError(null);
    try {
      const redirectUrl = Linking.createURL("/oauth-native-callback");
      const { createdSessionId, setActive } = await startSSOFlow({
        strategy: "oauth_google",
        redirectUrl,
      });

      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
        resetForm();
        onClose();
      } else {
        setError("Google sign-in was cancelled or needs additional verification.");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Google sign-in failed. Make sure Google OAuth is enabled in Clerk.";
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSignIn = async () => {
    if (!signInLoaded || !signIn || !setSignInActive) return;
    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await signIn.create({
        identifier: email.trim(),
        password,
      });
      if (result.status === "complete" && result.createdSessionId) {
        await setSignInActive({ session: result.createdSessionId });
        resetForm();
        onClose();
      } else {
        setError("Additional verification required. Try Continue with Google.");
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Invalid email or password."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSignUp = async () => {
    if (!signUpLoaded || !signUp) return;
    if (!email.trim() || password.length < 8) {
      setError("Enter a valid email and a password of at least 8 characters.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await signUp.create({
        emailAddress: email.trim(),
        password,
      });
      await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
      setPendingVerification(true);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Could not create account."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!signUpLoaded || !signUp || !setSignUpActive) return;
    setBusy(true);
    setError(null);
    try {
      const result = await signUp.attemptEmailAddressVerification({
        code: code.trim(),
      });
      if (result.status === "complete" && result.createdSessionId) {
        await setSignUpActive({ session: result.createdSessionId });
        resetForm();
        onClose();
      } else {
        setError("Verification incomplete. Please check the 6-digit code.");
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Invalid verification code."
      );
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
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.title}>
              {syncUser ? "KairosFlow Account" : "Connect KairosFlow"}
            </Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {syncUser ? (
              <View style={{ gap: 14 }}>
                <View style={styles.profileBox}>
                  <View style={styles.avatarCircle}>
                    <Text style={styles.avatarText}>
                      {(syncUser.displayName || "K").slice(0, 1).toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.profileName}>{syncUser.displayName}</Text>
                    <Text style={styles.connectedText}>
                      ✓ Connected to mrjiyadkhalil.me
                    </Text>
                    <Text style={styles.metaText}>
                      Sync: {syncStatus.toUpperCase()}
                      {lastSyncedAt
                        ? ` · ${new Date(lastSyncedAt).toLocaleTimeString([], {
                            hour: "numeric",
                            minute: "2-digit",
                          })}`
                        : ""}
                    </Text>
                  </View>
                </View>

                <Pressable
                  style={styles.primaryBtn}
                  onPress={() => void onSyncNow()}
                >
                  <Text style={styles.primaryBtnText}>Sync Cloud Data Now</Text>
                </Pressable>

                <Pressable
                  style={styles.dangerBtn}
                  onPress={async () => {
                    await signOut();
                    onClose();
                  }}
                >
                  <Text style={styles.dangerBtnText}>Sign Out</Text>
                </Pressable>
              </View>
            ) : (
              <View style={{ gap: 14 }}>
                <Text style={styles.subtitle}>
                  Sign in with your mrjiyadkhalil.me account to sync sessions,
                  tasks, forest trees, and stats across Web, Windows, and Android.
                </Text>

                {/* Google OAuth Button */}
                <Pressable
                  style={styles.googleBtn}
                  onPress={() => void handleGoogleSignIn()}
                  disabled={busy}
                >
                  {busy ? (
                    <ActivityIndicator color={COLORS.textInvert} />
                  ) : (
                    <Text style={styles.googleBtnText}>
                      G   Continue with Google
                    </Text>
                  )}
                </Pressable>

                <View style={styles.dividerRow}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>or with email</Text>
                  <View style={styles.dividerLine} />
                </View>

                {/* Sign In / Sign Up Tabs */}
                <View style={styles.modeRow}>
                  <Pressable
                    style={[
                      styles.modeBtn,
                      mode === "signin" && styles.modeBtnActive,
                    ]}
                    onPress={() => {
                      setMode("signin");
                      setPendingVerification(false);
                      setError(null);
                    }}
                  >
                    <Text
                      style={[
                        styles.modeBtnText,
                        mode === "signin" && styles.modeBtnTextActive,
                      ]}
                    >
                      Sign In
                    </Text>
                  </Pressable>
                  <Pressable
                    style={[
                      styles.modeBtn,
                      mode === "signup" && styles.modeBtnActive,
                    ]}
                    onPress={() => {
                      setMode("signup");
                      setPendingVerification(false);
                      setError(null);
                    }}
                  >
                    <Text
                      style={[
                        styles.modeBtnText,
                        mode === "signup" && styles.modeBtnTextActive,
                      ]}
                    >
                      Create Account
                    </Text>
                  </Pressable>
                </View>

                {pendingVerification ? (
                  <View style={{ gap: 10 }}>
                    <Text style={styles.subtitle}>
                      We sent a 6-digit verification code to {email}.
                    </Text>
                    <TextInput
                      style={styles.input}
                      placeholder="6-digit verification code"
                      placeholderTextColor={COLORS.textMuted}
                      keyboardType="number-pad"
                      value={code}
                      onChangeText={setCode}
                    />
                    <Pressable
                      style={styles.primaryBtn}
                      onPress={() => void handleVerifyCode()}
                      disabled={busy}
                    >
                      <Text style={styles.primaryBtnText}>
                        {busy ? "Verifying..." : "Verify & Sign In"}
                      </Text>
                    </Pressable>
                  </View>
                ) : (
                  <View style={{ gap: 10 }}>
                    <TextInput
                      style={styles.input}
                      placeholder="Email address"
                      placeholderTextColor={COLORS.textMuted}
                      autoCapitalize="none"
                      keyboardType="email-address"
                      value={email}
                      onChangeText={setEmail}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="Password"
                      placeholderTextColor={COLORS.textMuted}
                      secureTextEntry
                      value={password}
                      onChangeText={setPassword}
                    />
                    <Pressable
                      style={styles.primaryBtn}
                      onPress={() =>
                        mode === "signin"
                          ? void handleEmailSignIn()
                          : void handleEmailSignUp()
                      }
                      disabled={busy}
                    >
                      <Text style={styles.primaryBtnText}>
                        {busy
                          ? "Please wait..."
                          : mode === "signin"
                            ? "Sign In"
                            : "Create Account"}
                      </Text>
                    </Pressable>
                  </View>
                )}

                {error ? <Text style={styles.errorText}>{error}</Text> : null}
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.72)",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    backgroundColor: COLORS.panelBg,
    borderWidth: 1,
    borderColor: COLORS.panelBorder,
    borderRadius: 24,
    padding: 20,
    maxHeight: "88%",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  title: {
    color: COLORS.textMain,
    fontSize: 18,
    fontWeight: "700",
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.cardBg,
    alignItems: "center",
    justifyContent: "center",
  },
  closeText: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: "700",
  },
  subtitle: {
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 19,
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
    fontWeight: "700",
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.panelBorder,
  },
  dividerText: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  modeRow: {
    flexDirection: "row",
    backgroundColor: COLORS.cardBg,
    borderRadius: 12,
    padding: 3,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: "center",
  },
  modeBtnActive: {
    backgroundColor: COLORS.accentWork,
  },
  modeBtnText: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: "600",
  },
  modeBtnTextActive: {
    color: COLORS.textInvert,
    fontWeight: "700",
  },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: COLORS.textMain,
    fontSize: 14,
  },
  primaryBtn: {
    backgroundColor: COLORS.accentWork,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: "center",
  },
  primaryBtnText: {
    color: COLORS.textInvert,
    fontSize: 14,
    fontWeight: "700",
  },
  dangerBtn: {
    backgroundColor: "rgba(217, 107, 107, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(217, 107, 107, 0.35)",
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center",
  },
  dangerBtnText: {
    color: "#fca5a5",
    fontSize: 14,
    fontWeight: "700",
  },
  errorText: {
    color: "#fca5a5",
    fontSize: 12,
    textAlign: "center",
  },
  profileBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: COLORS.cardBg,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(201, 162, 107, 0.2)",
    borderWidth: 1.5,
    borderColor: COLORS.accentWork,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: COLORS.textMain,
    fontSize: 18,
    fontWeight: "700",
  },
  profileName: {
    color: COLORS.textMain,
    fontSize: 15,
    fontWeight: "700",
  },
  connectedText: {
    color: "#86efac",
    fontSize: 12,
    marginTop: 2,
  },
  metaText: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
});

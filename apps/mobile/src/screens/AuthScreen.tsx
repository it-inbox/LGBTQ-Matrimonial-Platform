import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Modal,
  StyleSheet,
} from "react-native";
import { Image } from "expo-image";
import { useAuthStore } from "../stores/auth.store";
import { api } from "../lib/api";
import {
  Heart,
  ArrowRight,
  ChevronDown,
  Search,
  X,
  AlertCircle,
  UserPlus,
} from "lucide-react-native";
import { ALL_COUNTRIES, CountryData, getCountryFlagUrl, phoneNumberSchema } from "@everpride/shared";

const heroCoupleImg = require("../../assets/hero-couple.jpg");

export const AuthScreen: React.FC = () => {
  const { sendOtp, login, register, isLoading } = useAuthStore();

  // Auth / Login Modal State
  const [loginModalVisible, setLoginModalVisible] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState<CountryData>(() => {
    return ALL_COUNTRIES.find((c: CountryData) => c.code === "US") || ALL_COUNTRIES[0];
  });
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [countryModalVisible, setCountryModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showNewAccountPrompt, setShowNewAccountPrompt] = useState(false);
  const [showExistingAccountPrompt, setShowExistingAccountPrompt] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "register">("register");

  // Clear inputs on mount
  useEffect(() => {
    setPhoneNumber("");
    setOtp("");
    setOtpSent(false);
    setIsRegistering(true);
    setShowNewAccountPrompt(false);
    setShowExistingAccountPrompt(false);
    setErrorMsg(null);
    setBusy(false);
  }, []);

  const openAuthModal = (mode: "signin" | "register" = "register") => {
    setAuthMode(mode);
    setIsRegistering(mode === "register");
    setErrorMsg(null);
    setShowNewAccountPrompt(false);
    setShowExistingAccountPrompt(false);
    setLoginModalVisible(true);
  };

  const filteredCountries = searchQuery.trim()
    ? ALL_COUNTRIES.filter(
      (c: CountryData) =>
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.dialCode.includes(searchQuery) ||
        c.code.toLowerCase().includes(searchQuery.toLowerCase())
    )
    : ALL_COUNTRIES;

  const getFullPhoneNumber = () => {
    const raw = phoneNumber.trim().replace(/\s+/g, "").replace(/^0+/, "");
    if (!raw) return "";
    if (raw.startsWith("+")) return raw;
    return `${selectedCountry.dialCode}${raw}`;
  };

  const handleSendOtp = async (overrideMode?: "login" | "register") => {
    if (busy) return;
    const fullPhone = getFullPhoneNumber();
    const parsed = phoneNumberSchema.safeParse(fullPhone);
    if (!phoneNumber.trim() || !parsed.success) {
      setErrorMsg(parsed.error?.issues[0]?.message || "Please enter a valid mobile number.");
      return;
    }
    setErrorMsg(null);
    setBusy(true);
    try {
      if (overrideMode) {
        setIsRegistering(overrideMode === "register");
      } else if (authMode === "register") {
        // Register intent: check if account already exists
        const checkRes = await api.get("/auth/check-phone", {
          params: { phoneNumber: fullPhone },
        });
        if (checkRes.data?.exists) {
          setShowExistingAccountPrompt(true);
          setShowNewAccountPrompt(false);
          setBusy(false);
          return;
        }
        setIsRegistering(true);
      } else {
        // Sign In intent: check if account exists
        const checkRes = await api.get("/auth/check-phone", {
          params: { phoneNumber: fullPhone },
        });
        if (!checkRes.data?.exists) {
          setShowNewAccountPrompt(true);
          setShowExistingAccountPrompt(false);
          setBusy(false);
          return;
        }
        setIsRegistering(false);
      }

      await sendOtp(fullPhone);
      setShowNewAccountPrompt(false);
      setShowExistingAccountPrompt(false);
      setOtpSent(true);
    } catch (err: any) {
      if (!err.response) {
        setErrorMsg("Unable to connect to the server. Please check backend connection.");
      } else {
        setErrorMsg(
          err.response?.data?.message || "Failed to send code. Please try again."
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async () => {
    if (busy) return;
    if (!otp || otp.length < 4) {
      setErrorMsg("Please enter the verification code.");
      return;
    }
    const fullPhone = getFullPhoneNumber();
    setErrorMsg(null);
    setBusy(true);
    try {
      if (isRegistering) {
        await register(fullPhone, otp.trim());
      } else {
        await login(fullPhone, otp.trim());
      }
      setLoginModalVisible(false);
    } catch (err: any) {
      setErrorMsg(
        err.response?.data?.message || "Authentication failed. Please check the code."
      );
      setBusy(false);
    }
  };

  return (
    <View className="flex-1 bg-[#FAF6F2]">
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Bar */}
        <View className="px-5 pt-12 pb-4 flex-row items-center justify-between border-b border-[#E9DFD7]">
          <View className="flex-row items-center gap-2">
            <View className="w-8 h-8 rounded-full bg-[#6B1248] items-center justify-center">
              <Heart size={15} color="#ffffff" fill="#ffffff" />
            </View>
            <Text className="text-xl font-bold text-[#22151C]">Ever Pride</Text>
          </View>

          <View className="flex-row items-center gap-3">
            <TouchableOpacity onPress={() => openAuthModal("signin")}>
              <Text className="text-sm font-semibold text-[#6B1248]">Log in</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => openAuthModal("register")}
              className="px-3.5 py-2 rounded-full bg-[#6B1248] flex-row items-center gap-1"
            >
              <Text className="text-xs font-semibold text-white">Join Ever Pride</Text>
              <ArrowRight size={13} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Hero Content */}
        <View className="px-5 pt-6">
          <View className="self-start px-3.5 py-1.5 rounded-full bg-[#F4E8EE] mb-5">
            <Text className="text-[10px] font-bold tracking-widest uppercase text-[#6B1248]">
              LGBTQ+ CENTERED / ALL ORIENTATIONS WELCOME
            </Text>
          </View>

          <Text className="text-[40px] leading-[44px] font-bold text-[#22151C] tracking-tight">
            Find someone
          </Text>
          <Text className="text-[40px] leading-[46px] font-bold italic text-[#6B1248] tracking-tight mb-4">
            to build a life with.
          </Text>

          <Text className="text-base text-[#5A4952] leading-6 mb-6">
            Ever Pride is a U.S. matchmaking community for LGBTQ+ adults and anyone looking for marriage.
          </Text>

          <View className="gap-3 mb-5">
            <TouchableOpacity
              onPress={() => openAuthModal("register")}
              className="self-start px-6 py-3.5 rounded-full bg-[#6B1248] flex-row items-center gap-2"
            >
              <Text className="text-white font-semibold text-sm">Find my match</Text>
              <ArrowRight size={16} color="#ffffff" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => openAuthModal("signin")}
              className="self-start px-6 py-3 rounded-full border border-[#D8C9D1] bg-white"
            >
              <Text className="text-[#22151C] font-semibold text-sm">See how it works</Text>
            </TouchableOpacity>
          </View>

          <Text className="text-xs text-[#7B6973] mb-6">
            18+ · For marriage-minded adults across the United States
          </Text>

          {/* Arch-top Hero Image */}
          <View className="w-full aspect-[4/3.6] rounded-t-full rounded-b-3xl overflow-hidden border border-[#E6DAD1] bg-[#EFE7DF]">
            <Image
              source={heroCoupleImg}
              style={{ width: "100%", height: "100%" }}
              contentFit="cover"
              transition={300}
            />
          </View>
        </View>
      </ScrollView>

      {/* ─────────────────────────────────────────────────────────────
          AUTH / LOGIN MODAL SHEET
         ───────────────────────────────────────────────────────────── */}
      <Modal
        visible={loginModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setLoginModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          className="flex-1 justify-end bg-black/60"
        >
          <View className="bg-white rounded-t-3xl p-6 border-t border-slate-200/90 shadow-2xl">
            {/* Modal Header */}
            <View className="flex-row items-center justify-between pb-3 border-b border-slate-100">
              <View className="flex-row items-center gap-2">
                <View className="w-8 h-8 rounded-full bg-rose-50 items-center justify-center border border-rose-200">
                  <Heart size={16} color="#e11d48" fill="#e11d48" />
                </View>
                <Text className="text-slate-900 text-lg font-bold">
                  {otpSent
                    ? "Verify Mobile Number"
                    : authMode === "register"
                      ? "Create Your Account"
                      : "Welcome Back"}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setLoginModalVisible(false)}
                className="p-1.5 rounded-full active:bg-slate-100"
              >
                <X size={20} color="#64748b" />
              </TouchableOpacity>
            </View>

            <Text className="text-slate-500 text-xs mt-2.5 mb-4">
              {otpSent
                ? `Enter the verification code sent to ${getFullPhoneNumber()}`
                : authMode === "register"
                  ? "Enter your mobile number to get started with EverPride"
                  : "Sign in with your registered mobile number"}
            </Text>

            {errorMsg && (
              <View className="bg-rose-50 border border-rose-200 rounded-xl p-3 mb-4 flex-row items-center gap-2">
                <AlertCircle size={15} color="#e11d48" />
                <Text className="text-rose-700 text-xs font-semibold flex-1">{errorMsg}</Text>
              </View>
            )}

            {/* Already Registered Phone Prompt (when user arrived via Let's Begin / Register) */}
            {showExistingAccountPrompt && !otpSent ? (
              <View className="space-y-4">
                <View className="p-4 rounded-2xl bg-rose-50 border border-rose-200">
                  <View className="flex-row items-center gap-2 mb-1.5">
                    <Heart size={16} color="#e11d48" />
                    <Text className="text-rose-900 font-bold text-xs uppercase tracking-wider">
                      Account Already Exists
                    </Text>
                  </View>
                  <Text className="text-xs text-rose-900/90 leading-relaxed">
                    An account with mobile number{" "}
                    <Text className="font-bold text-slate-900 font-mono">
                      {getFullPhoneNumber()}
                    </Text>{" "}
                    is already registered with EverPride.
                  </Text>
                  <Text className="text-xs text-rose-950 font-bold mt-2">
                    Would you like to sign in to your existing account instead?
                  </Text>
                </View>

                <View className="pt-1 space-y-2">
                  <TouchableOpacity
                    onPress={() => handleSendOtp("login")}
                    disabled={busy}
                    className="w-full py-3.5 rounded-xl bg-rose-600 active:bg-rose-700 flex-row items-center justify-center gap-1.5 shadow-sm"
                  >
                    {busy ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <>
                        <Text className="text-white font-bold text-xs">
                          Sign In to Existing Account
                        </Text>
                        <ArrowRight size={14} color="#ffffff" />
                      </>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setShowExistingAccountPrompt(false)}
                    disabled={busy}
                    className="w-full py-2.5 rounded-xl bg-slate-100 active:bg-slate-200 items-center justify-center mt-2"
                  >
                    <Text className="text-slate-700 font-bold text-xs">
                      No, Change Phone Number
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : showNewAccountPrompt && !otpSent ? (
              <View className="space-y-4">
                <View className="p-4 rounded-2xl bg-amber-50 border border-amber-200">
                  <View className="flex-row items-center gap-2 mb-1.5">
                    <UserPlus size={16} color="#d97706" />
                    <Text className="text-amber-900 font-bold text-xs uppercase tracking-wider">
                      Account Not Found
                    </Text>
                  </View>
                  <Text className="text-xs text-amber-900/90 leading-relaxed">
                    We couldn't find an existing account registered with{" "}
                    <Text className="font-bold text-slate-900 font-mono">
                      {getFullPhoneNumber()}
                    </Text>
                    .
                  </Text>
                  <Text className="text-xs text-amber-950 font-bold mt-2">
                    Would you like to register and create a new account with this number?
                  </Text>
                </View>

                <View className="pt-1 space-y-2">
                  <TouchableOpacity
                    onPress={() => handleSendOtp("register")}
                    disabled={busy}
                    className="w-full py-3.5 rounded-xl bg-rose-600 active:bg-rose-700 flex-row items-center justify-center gap-1.5 shadow-sm"
                  >
                    {busy ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <>
                        <Text className="text-white font-bold text-xs">
                          Yes, Create New Account
                        </Text>
                        <ArrowRight size={14} color="#ffffff" />
                      </>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setShowNewAccountPrompt(false)}
                    disabled={busy}
                    className="w-full py-2.5 rounded-xl bg-slate-100 active:bg-slate-200 items-center justify-center mt-2"
                  >
                    <Text className="text-slate-700 font-bold text-xs">
                      No, Change Phone Number
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : !otpSent ? (
              <View>
                <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-1.5">
                  Mobile Number <Text className="text-rose-500">*</Text>
                </Text>
                <View className="flex-row gap-2">
                  {/* Country Code Picker Button */}
                  <TouchableOpacity
                    onPress={() => setCountryModalVisible(true)}
                    className="bg-slate-50 px-3 py-3 rounded-xl border border-slate-200 flex-row items-center gap-1.5 active:bg-slate-100"
                  >
                    <Image
                      source={{ uri: getCountryFlagUrl(selectedCountry.code) }}
                      className="w-5 h-3.5 rounded-[2px]"
                      contentFit="cover"
                    />
                    <Text className="text-slate-800 text-sm font-semibold font-mono">
                      {selectedCountry.dialCode}
                    </Text>
                    <ChevronDown size={14} color="#64748b" />
                  </TouchableOpacity>

                  {/* Phone Number Input */}
                  <View className="flex-1 relative justify-center">
                    <TextInput
                      value={phoneNumber}
                      onChangeText={(val) => setPhoneNumber(val.replace(/\D/g, ""))}
                      keyboardType="phone-pad"
                      placeholder="98765 43210"
                      placeholderTextColor="#94a3b8"
                      className="bg-slate-50 text-slate-900 px-4 py-3 rounded-xl border border-slate-200 text-sm font-mono font-medium"
                      autoFocus
                    />
                  </View>
                </View>

                <Text className="text-[11px] text-slate-400 mt-1.5">
                  We'll send a 6-digit verification code to confirm your number.
                </Text>

                <TouchableOpacity
                  onPress={() => handleSendOtp()}
                  disabled={busy}
                  className="mt-5 bg-rose-600 active:bg-rose-700 py-3.5 rounded-xl items-center flex-row justify-center shadow-xs"
                >
                  {busy ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <Text className="text-white font-bold text-sm mr-2">
                        Send OTP
                      </Text>
                      <ArrowRight size={16} color="#ffffff" />
                    </>
                  )}
                </TouchableOpacity>
              </View>
            ) : (
              <View>
                <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-1.5">
                  Verification Code (OTP)
                </Text>
                <View className="relative justify-center">
                  <TextInput
                    value={otp}
                    onChangeText={setOtp}
                    keyboardType="number-pad"
                    maxLength={6}
                    placeholder="Enter 6-digit code"
                    placeholderTextColor="#94a3b8"
                    className="bg-slate-50 text-slate-900 px-4 py-3 rounded-xl border border-slate-200 text-sm tracking-widest font-mono text-center font-medium"
                    autoFocus
                  />
                </View>

                <TouchableOpacity
                  onPress={handleLogin}
                  disabled={busy}
                  className="mt-5 bg-rose-600 active:bg-rose-700 py-3.5 rounded-xl items-center shadow-xs"
                >
                  {busy ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text className="text-white font-bold text-sm">
                      Verify & Continue
                    </Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    setOtpSent(false);
                    setOtp("");
                    setErrorMsg(null);
                  }}
                  className="mt-4 items-center py-1"
                >
                  <Text className="text-slate-500 text-xs hover:text-slate-800">
                    Change phone number
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            <Text className="text-slate-400 text-[11px] text-center mt-5">
              🔒 Private, discrete, & secure. No profiles shared without your consent.
            </Text>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ─────────────────────────────────────────────────────────────
          PICKER MODAL: Country Code
         ───────────────────────────────────────────────────────────── */}
      <Modal visible={countryModalVisible} transparent animationType="slide">
        <View className="flex-1 bg-black/60 justify-end">
          <View className="bg-white border-t border-slate-200 rounded-t-3xl p-5 max-h-[80%]">
            <View className="flex-row items-center justify-between pb-3 border-b border-slate-100">
              <Text className="text-slate-900 font-bold text-base">Select Country Code</Text>
              <TouchableOpacity onPress={() => setCountryModalVisible(false)}>
                <X size={20} color="#64748b" />
              </TouchableOpacity>
            </View>

            {/* Search box */}
            <View className="flex-row items-center bg-slate-50 rounded-xl px-3 py-2 my-3 border border-slate-200">
              <Search size={16} color="#94a3b8" />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search country or code..."
                placeholderTextColor="#94a3b8"
                className="flex-1 text-slate-800 text-xs ml-2 py-0"
              />
            </View>

            {/* Country list */}
            <ScrollView className="space-y-1">
              {filteredCountries.map((c: CountryData) => {
                const isSelected = selectedCountry.code === c.code;
                return (
                  <TouchableOpacity
                    key={`${c.code}-${c.dialCode}`}
                    onPress={() => {
                      setSelectedCountry(c);
                      setCountryModalVisible(false);
                      setSearchQuery("");
                    }}
                    className={`flex-row items-center justify-between p-3 rounded-xl ${isSelected ? "bg-rose-50 border border-rose-200" : "active:bg-slate-50"
                      }`}
                  >
                    <View className="flex-row items-center gap-2.5">
                      <Image
                        source={{ uri: getCountryFlagUrl(c.code) }}
                        className="w-5 h-3.5 rounded-[2px]"
                        contentFit="cover"
                      />
                      <Text className="text-slate-800 text-xs font-medium">{c.name}</Text>
                    </View>
                    <Text className="text-slate-600 font-mono text-xs font-bold">
                      {c.dialCode}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

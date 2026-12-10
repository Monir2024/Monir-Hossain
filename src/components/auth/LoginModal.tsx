import React, { useState, useEffect } from 'react';
import { StorageService } from '../../services/storage';
import { FirebaseSync } from '../../services/firebaseSync';
import { checkLoginLockout, evaluatePasswordStrength } from '../../utils/security';
import { exchangeFirebaseIdTokenForSession, setServerSessionToken } from '../../utils/authSession';
import { UserAccount } from '../../types/news';
import {
  Shield,
  ShieldCheck,
  Lock,
  Mail,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  KeyRound,
  Send,
  ExternalLink,
  Copy,
  Check,
  X,
} from 'lucide-react';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: UserAccount) => void;
  initialResetToken?: string | null;
  onResetTokenConsumed?: () => void;
}

type ModalStep = 'credentials' | 'verify_2fa' | 'forgot_password' | 'reset_password';

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  initialResetToken,
  onResetTokenConsumed,
}) => {
  const [step, setStep] = useState<ModalStep>('credentials');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // 2FA State
  const [pendingUser, setPendingUser] = useState<UserAccount | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [maskedEmail, setMaskedEmail] = useState('');
  const [deliveryMode, setDeliveryMode] = useState<'smtp' | 'resend' | 'sandbox_preview' | null>(null);
  const [previewCode, setPreviewCode] = useState<string | null>(null);
  const [otpExpiresSeconds, setOtpExpiresSeconds] = useState(0);
  const [resendCooldownSeconds, setResendCooldownSeconds] = useState(0);

  // Forgot Password & Reset State
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetTargetUser, setResetTargetUser] = useState<UserAccount | null>(null);
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [resetDeliveryMode, setResetDeliveryMode] = useState<'smtp' | 'resend' | 'sandbox_preview' | null>(null);
  const [resetMaskedEmail, setResetMaskedEmail] = useState('');
  const [resetExpiresSeconds, setResetExpiresSeconds] = useState(0);
  const [resetResendCooldown, setResetResendCooldown] = useState(0);
  const [previewResetUrl, setPreviewResetUrl] = useState<string | null>(null);
  const [previewResetToken, setPreviewResetToken] = useState<string | null>(null);
  const [copiedResetLink, setCopiedResetLink] = useState(false);

  const [activeResetToken, setActiveResetToken] = useState<string | null>(null);
  const [verifiedResetEmail, setVerifiedResetEmail] = useState<string | null>(null);
  const [isVerifyingResetLink, setIsVerifyingResetLink] = useState(false);
  const [newResetPassword, setNewResetPassword] = useState('');
  const [confirmResetPassword, setConfirmResetPassword] = useState('');
  const [showNewResetPassword, setShowNewResetPassword] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [lockedSeconds, setLockedSeconds] = useState<number>(0);

  const resetStrength = newResetPassword.trim() ? evaluatePasswordStrength(newResetPassword) : null;

  const parseApiJsonResponse = async (
    resp: Response
  ): Promise<{ isJson: boolean; data: any }> => {
    const contentType = resp.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { isJson: false, data: null };
    }
    try {
      const data = await resp.json();
      return { isJson: true, data };
    } catch {
      return { isJson: false, data: null };
    }
  };

  // Verify incoming reset link token whenever initialResetToken is supplied
  const verifyIncomingResetToken = async (token: string) => {
    setStep('reset_password');
    setActiveResetToken(token);
    setVerifiedResetEmail(null);
    setIsVerifyingResetLink(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    setNewResetPassword('');
    setConfirmResetPassword('');

    try {
      const resp = await fetch('/api/auth/password-reset/verify-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const parsed = await parseApiJsonResponse(resp);
      setIsVerifyingResetLink(false);

      if (!parsed.isJson) {
        setErrorMsg('এই স্ট্যাটিক হোস্টিংয়ে ব্যাকএন্ড API চালু নেই। অনুগ্রহ করে Google অ্যাকাউন্ট দিয়ে লগইন করুন।');
        setActiveResetToken(null);
        return;
      }

      const data = parsed.data;
      if (!resp.ok || !data?.success) {
        setErrorMsg(data?.error || 'পাসওয়ার্ড রিসেট লিংকটি অবৈধ বা মেয়াদোত্তীর্ণ।');
        setActiveResetToken(null);
        return;
      }

      setVerifiedResetEmail(data.email);
      setResetMaskedEmail(data.maskedEmail || data.email);
    } catch {
      setIsVerifyingResetLink(false);
      setErrorMsg('রিসেট লিংক যাচাই করতে সার্ভারের সাথে সংযোগ পাওয়া যায়নি।');
      setActiveResetToken(null);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      setStep('credentials');
      setPendingUser(null);
      setOtpCode('');
      setChallengeToken(null);
      setPreviewCode(null);
      setResetEmailSent(false);
      setPreviewResetUrl(null);
      setPreviewResetToken(null);
      setActiveResetToken(null);
      setVerifiedResetEmail(null);
      setNewResetPassword('');
      setConfirmResetPassword('');
      setErrorMsg(null);
      setSuccessMsg(null);
      return;
    }

    if (initialResetToken) {
      verifyIncomingResetToken(initialResetToken);
    }

    const status = checkLoginLockout();
    setLockedSeconds(status.locked ? status.remainingSeconds : 0);

    const timer = setInterval(() => {
      const next = checkLoginLockout();
      setLockedSeconds(next.locked ? next.remainingSeconds : 0);
      setOtpExpiresSeconds((prev) => (prev > 0 ? prev - 1 : 0));
      setResendCooldownSeconds((prev) => (prev > 0 ? prev - 1 : 0));
      setResetExpiresSeconds((prev) => (prev > 0 ? prev - 1 : 0));
      setResetResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen, initialResetToken]);

  if (!isOpen) return null;

  const requestTwoFactorCode = async (user: UserAccount, isResend = false) => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const response = await fetch('/api/auth/2fa/send-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: user.email,
          name: user.name,
          role: user.role,
          isResend,
        }),
      });

      const parsed = await parseApiJsonResponse(response);
      if (!parsed.isJson) {
        setErrorMsg(
          'এই হোস্টিং পরিবেশে ইমেইল ২FA সার্ভার API সক্রিয় পাওয়া যায়নি। অনুগ্রহ করে নিচের "Google অ্যাকাউন্ট দিয়ে লগইন" ব্যবহার করুন, অথবা Vercel/Node.js সার্ভারে API রাউট চালু করুন।'
        );
        setIsLoading(false);
        return false;
      }

      const data = parsed.data;
      if (!response.ok || !data?.success) {
        if (data?.cooldownSeconds) {
          setResendCooldownSeconds(data.cooldownSeconds);
        }
        setErrorMsg(data?.error || 'ইমেইলে ২FA যাচাইকরণ কোড পাঠানো যায়নি।');
        setIsLoading(false);
        return false;
      }

      setPendingUser(user);
      setChallengeToken(data.challengeToken);
      setMaskedEmail(data.maskedEmail || user.email);
      setDeliveryMode(data.deliveryMode || 'smtp');
      setPreviewCode(data.deliveryMode === 'sandbox_preview' ? data.previewCode || null : null);
      setOtpExpiresSeconds(data.expiresInSeconds || 300);
      setResendCooldownSeconds(data.cooldownSeconds || 45);
      setOtpCode('');
      setStep('verify_2fa');
      setSuccessMsg(
        data.deliveryMode === 'sandbox_preview'
          ? 'প্রিভিউ মোডে ৬ ডিজিটের ২FA কোড তৈরি হয়েছে।'
          : `আপনার নিবন্ধিত ইমেইল (${data.maskedEmail})-এ ৬ ডিজিটের ভেরিফিকেশন কোড পাঠানো হয়েছে।`
      );
      setIsLoading(false);
      return true;
    } catch {
      setErrorMsg('সার্ভারের সাথে সংযোগ স্থাপন করা যায়নি। Google অ্যাকাউন্ট দিয়ে লগইন চেষ্টা করুন অথবা পেজটি রিলোড দিন।');
      setIsLoading(false);
      return false;
    }
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (lockedSeconds > 0) {
      const mins = Math.floor(lockedSeconds / 60);
      const secs = lockedSeconds % 60;
      setErrorMsg(`নিরাপত্তার স্বার্থে লগইন ${mins}:${secs.toString().padStart(2, '0')} মিনিটের জন্য সাময়িক লক রয়েছে।`);
      return;
    }

    if (!identifier.trim() || !password.trim()) {
      setErrorMsg('মোবাইল নম্বর অথবা ইমেইল এবং পাসওয়ার্ড উভয়ই দেওয়া বাধ্যতামূলক।');
      return;
    }

    setIsLoading(true);

    setTimeout(async () => {
      const result = StorageService.verifyCredentialsForLogin(identifier, password);

      if (!result.success) {
        setIsLoading(false);
        if (result.lockedSeconds) {
          setLockedSeconds(result.lockedSeconds);
        }
        setErrorMsg(result.error || 'লগইন ব্যর্থ হয়েছে।');
        return;
      }

      if (result.requires2FA && result.pendingUser) {
        await requestTwoFactorCode(result.pendingUser, false);
        return;
      }

      if (result.user) {
        setIsLoading(false);
        setSuccessMsg(`স্বাগতম, ${result.user.name}!`);
        setTimeout(() => {
          onLoginSuccess(result.user!);
          onClose();
        }, 450);
      } else {
        setIsLoading(false);
        setErrorMsg('লগইন ব্যর্থ হয়েছে।');
      }
    }, 250);
  };

  const handleGoogleCloudSignIn = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsLoading(true);

    const res = await FirebaseSync.signInWithGoogle();
    if (!res.success || !res.firebaseUser) {
      setIsLoading(false);
      setErrorMsg(res.error || 'Google সাইন-ইন সম্পন্ন করা যায়নি।');
      return;
    }

    const resolvedEmail =
      res.firebaseUser.email ||
      res.firebaseUser.providerData?.find((p) => p?.email)?.email ||
      '';

    const authRes = StorageService.loginWithGoogleFirebase(
      resolvedEmail,
      res.firebaseUser.displayName,
      res.firebaseUser.photoURL
    );
    setIsLoading(false);

    if (!authRes.success || !authRes.user) {
      await FirebaseSync.signOutCloud();
      setErrorMsg(authRes.error || 'এই Google অ্যাকাউন্টটির অ্যাডমিন অনুমতি নেই।');
      return;
    }

    try {
      const idToken = await res.firebaseUser.getIdToken();
      await exchangeFirebaseIdTokenForSession(idToken);
    } catch {
      // Exchange retried automatically on protected requests
    }

    setSuccessMsg(`Google ক্লাউড যাচাই সম্পন্ন! স্বাগতম, ${authRes.user.name}!`);
    setTimeout(() => {
      onLoginSuccess(authRes.user!);
      onClose();
    }, 450);
  };

  const handleVerifyOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingUser || !challengeToken) {
      setErrorMsg('ভেরিফিকেশন সেশন পাওয়া যায়নি। অনুগ্রহ করে আবার লগইন করুন।');
      return;
    }

    const cleanCode = otpCode.replace(/\D/g, '').trim();
    if (cleanCode.length !== 6) {
      setErrorMsg('অনুগ্রহ করে ৬ ডিজিটের ভেরিফিকেশন কোডটি সঠিকভাবে লিখুন।');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const response = await fetch('/api/auth/2fa/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          challengeToken,
          code: cleanCode,
          email: pendingUser.email,
        }),
      });
      const parsed = await parseApiJsonResponse(response);
      const data = parsed.data;

      if (!parsed.isJson || !response.ok || !data?.success || !data?.verifiedToken) {
        setIsLoading(false);
        setErrorMsg(data?.error || 'ভেরিফিকেশন কোড সঠিক নয় বা সার্ভার সেশন পাওয়া যায়নি।');
        return;
      }

      if (data.sessionToken) {
        setServerSessionToken(data.sessionToken, data.expiresInSeconds || 12 * 3600);
      }

      const completeRes = StorageService.completeTwoFactorLogin(pendingUser.id, data.verifiedToken);
      setIsLoading(false);

      if (!completeRes.success || !completeRes.user) {
        setErrorMsg(completeRes.error || 'লগইন সম্পন্ন করতে সমস্যা হয়েছে।');
        return;
      }

      setSuccessMsg(`২FA যাচাইকরণ সফল! স্বাগতম, ${completeRes.user.name}!`);
      setTimeout(() => {
        onLoginSuccess(completeRes.user!);
        onClose();
      }, 450);
    } catch {
      setIsLoading(false);
      setErrorMsg('কোড যাচাই করার সময় নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    }
  };

  const sendPasswordResetEmail = async (targetUser: UserAccount, isResend = false) => {
    setIsLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const response = await fetch('/api/auth/password-reset/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: targetUser.email,
          name: targetUser.name,
          role: targetUser.role,
          appOrigin: window.location.origin,
          isResend,
        }),
      });
      const parsed = await parseApiJsonResponse(response);
      setIsLoading(false);

      if (!parsed.isJson) {
        setErrorMsg(
          'এই হোস্টিং পরিবেশে ইমেইল রিসেট ব্যাকএন্ড সার্ভার API চালু নেই, তাই এখান থেকে ইমেইল কোড/লিংক পাঠানো সম্ভব নয়। পাসওয়ার্ড ছাড়াই ঢুকতে নিচের "Google অ্যাকাউন্ট দিয়ে লগইন" বাটন ব্যবহার করুন।'
        );
        return;
      }

      const data = parsed.data;
      if (!response.ok || !data?.success) {
        if (data?.cooldownSeconds) {
          setResetResendCooldown(data.cooldownSeconds);
        }
        setErrorMsg(data?.error || 'পাসওয়ার্ড রিসেট লিংক পাঠানো যায়নি।');
        return;
      }

      setResetTargetUser(targetUser);
      setResetEmailSent(true);
      setResetDeliveryMode(data.deliveryMode || 'smtp');
      setResetMaskedEmail(data.maskedEmail || targetUser.email);
      setResetExpiresSeconds(data.expiresInSeconds || 900);
      setResetResendCooldown(data.cooldownSeconds || 45);
      setPreviewResetUrl(data.deliveryMode === 'sandbox_preview' ? data.previewResetUrl || null : null);
      setPreviewResetToken(data.deliveryMode === 'sandbox_preview' ? data.previewToken || null : null);

      setSuccessMsg(
        data.deliveryMode === 'sandbox_preview'
          ? 'প্রিভিউ মোডে নিরাপদ পাসওয়ার্ড রিসেট লিংক তৈরি হয়েছে।'
          : `আপনার নিবন্ধিত ইমেইল (${data.maskedEmail})-এ পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে।`
      );
    } catch {
      setIsLoading(false);
      setErrorMsg('সার্ভারের সাথে সংযোগ স্থাপন করা যায়নি। বিকল্প হিসেবে নিচের Google অ্যাকাউন্ট দিয়ে লগইন চেষ্টা করুন অথবা নতুন ট্যাবে পেজটি খুলুন।');
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const lookup = StorageService.findAccountForPasswordReset(resetIdentifier);
    if (!lookup.success || !lookup.user) {
      setErrorMsg(lookup.error || 'অ্যাকাউন্ট খুঁজে পাওয়া যায়নি।');
      return;
    }

    await sendPasswordResetEmail(lookup.user, false);
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!activeResetToken) {
      setErrorMsg('রিসেট টোকেন পাওয়া যায়নি। নতুন রিসেট লিংক অনুরোধ করুন।');
      return;
    }

    const strength = evaluatePasswordStrength(newResetPassword);
    if (!strength.valid) {
      setErrorMsg(strength.error || 'নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।');
      return;
    }

    if (newResetPassword.trim() !== confirmResetPassword.trim()) {
      setErrorMsg('নতুন পাসওয়ার্ড এবং কনফার্ম পাসওয়ার্ড মিলছে না।');
      return;
    }

    setIsLoading(true);
    try {
      const resp = await fetch('/api/auth/password-reset/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: activeResetToken }),
      });
      const parsed = await parseApiJsonResponse(resp);
      const data = parsed.data;

      if (!parsed.isJson || !resp.ok || !data?.success || !data?.verifiedResetProof) {
        setIsLoading(false);
        setErrorMsg(data?.error || 'রিসেট লিংকটি অবৈধ বা মেয়াদোত্তীর্ণ।');
        return;
      }

      const saveRes = StorageService.resetPasswordWithVerifiedToken(
        data.email,
        newResetPassword,
        data.verifiedResetProof
      );
      setIsLoading(false);

      if (!saveRes.success) {
        setErrorMsg(saveRes.error || 'পাসওয়ার্ড সংরক্ষণ করা যায়নি।');
        return;
      }

      onResetTokenConsumed?.();
      setActiveResetToken(null);
      setVerifiedResetEmail(null);
      setNewResetPassword('');
      setConfirmResetPassword('');
      setLockedSeconds(0);
      setIdentifier(data.email);
      setPassword('');
      setStep('credentials');
      setSuccessMsg('আপনার নতুন পাসওয়ার্ড সফলভাবে সেট হয়েছে! এই পেজে নতুন পাসওয়ার্ড দিয়ে লগইন করুন। অন্য ব্রাউজার বা লিংকে সিঙ্ক করতে চাইলে একবার Google দিয়ে লগইন করুন।');
    } catch {
      setIsLoading(false);
      setErrorMsg('পাসওয়ার্ড আপডেট করার সময় নেটওয়ার্ক সমস্যা হয়েছে।');
    }
  };

  const formatTimer = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const headerSubtitle: Record<ModalStep, string> = {
    credentials: 'সত্যের পথে, মানুষের সাথে। প্রধান সুপার অ্যাডমিন ও অনুমোদিত সকল স্টাফ সদস্যের নিরাপদ প্রবেশদ্বার।',
    verify_2fa: 'অ্যাডমিন প্যানেলে প্রবেশের আগে আপনার নিবন্ধিত ইমেইলে পাঠানো ৬ ডিজিটের নিরাপত্তা কোডটি যাচাই করুন।',
    forgot_password: 'আপনার নিবন্ধিত ইমেইলে একটি এককালীন পাসওয়ার্ড রিসেট লিংক পাঠানো হবে (মেয়াদ ১৫ মিনিট)।',
    reset_password: 'যাচাইকৃত অ্যাকাউন্টের জন্য একটি শক্তিশালী নতুন পাসওয়ার্ড নির্ধারণ করুন।',
  };

  const headerBadge: Record<ModalStep, string> = {
    credentials: 'Staff & Admin Portal',
    verify_2fa: 'Email 2FA',
    forgot_password: 'Password Recovery',
    reset_password: 'Reset Password',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl shadow-2xl border border-neutral-200 relative">
        {/* Top Header Banner */}
        <div className="bg-gradient-to-r from-[#09152E] via-[#0B2C6B] to-[#0F1E42] text-white p-6 relative border-b-2 border-[#E31E24] sticky top-0 z-10">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-blue-200 hover:text-white p-1 rounded-full hover:bg-blue-900/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2 mb-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#E31E24] animate-pulse"></span>
            <span className="text-[11px] font-mono tracking-widest uppercase text-blue-200">
              {step === 'verify_2fa'
                ? 'TWO-FACTOR EMAIL VERIFICATION'
                : step === 'forgot_password' || step === 'reset_password'
                ? 'SECURE PASSWORD RECOVERY'
                : 'SHOTTOBARTA24 SECURE GATEWAY'}
            </span>
          </div>

          <h2 className="font-serif-bn text-2xl font-black tracking-tight text-white flex items-center gap-2 flex-wrap">
            <span>সত্যবার্তা২৪</span>
            <span className="text-xs bg-[#E31E24] text-white px-2 py-0.5 rounded font-mono font-bold uppercase">
              {headerBadge[step]}
            </span>
          </h2>
          <p className="text-xs text-blue-100 mt-1 font-serif-bn">
            {headerSubtitle[step]}
          </p>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5">
          {lockedSeconds > 0 && step === 'credentials' && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold">
              <Lock className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>
                ব্রুট-ফোর্স সুরক্ষা সক্রিয়: অনুগ্রহ করে{' '}
                <span className="font-mono font-black text-red-700">
                  {formatTimer(lockedSeconds)}
                </span>{' '}
                মিনিট পর আবার চেষ্টা করুন।
              </span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs leading-relaxed space-y-2">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
              {typeof window !== 'undefined' &&
                window.self !== window.top &&
                (errorMsg.includes('পপ-আপ') || errorMsg.includes('সংযোগ') || errorMsg.includes('Google')) && (
                  <a
                    href={window.location.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0B2C6B] hover:underline bg-white border border-blue-200 px-2.5 py-1 rounded"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>নতুন ব্রাউজার ট্যাবে অ্যাপ খুলুন</span>
                  </a>
                )}
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold leading-relaxed">
              <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* STEP 1: CREDENTIALS */}
          {step === 'credentials' && (
            <>
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1.5 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-[#E31E24]" />
                      <span>স্টাফ আইডি / ইমেইল / মোবাইল নম্বর *</span>
                    </span>
                    <span className="text-[10px] bg-neutral-100 text-neutral-600 px-1.5 py-0.5 rounded font-semibold">
                      Staff & Admin
                    </span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="যেমন: editor@shottobarta24.com অথবা 017xxxxxxxx..."
                      required
                      autoFocus
                      className="w-full px-3 py-2.5 text-xs bg-neutral-50 border border-neutral-300 rounded-lg focus:bg-white focus:border-[#E31E24] focus:ring-1 focus:ring-[#E31E24] focus:outline-hidden transition-all font-mono"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="login-password-input"
                      className="text-xs font-bold text-neutral-700 flex items-center gap-1.5"
                    >
                      <Lock className="w-3.5 h-3.5 text-[#E31E24]" />
                      <span>গোপন পাসওয়ার্ড *</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setResetIdentifier(identifier.trim() || 'monir.lakshmipur34@gmail.com');
                        setResetEmailSent(false);
                        setPreviewResetUrl(null);
                        setPreviewResetToken(null);
                        setErrorMsg(null);
                        setSuccessMsg(null);
                        setStep('forgot_password');
                      }}
                      className="text-[11px] text-[#E31E24] hover:underline font-bold cursor-pointer"
                    >
                      পাসওয়ার্ড ভুলে গেছেন?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="login-password-input"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="সুপার অ্যাডমিন কর্তৃক প্রদত্ত পাসওয়ার্ড দিন..."
                      required
                      className="w-full pl-3 pr-9 py-2.5 text-xs bg-neutral-50 border border-neutral-300 rounded-lg focus:bg-white focus:border-[#E31E24] focus:ring-1 focus:ring-[#E31E24] focus:outline-hidden transition-all font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-3 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                      title={showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading || lockedSeconds > 0}
                  className="w-full flex items-center justify-center gap-2 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold py-3 rounded-lg shadow-md transition-all cursor-pointer disabled:opacity-60"
                >
                  <Shield className="w-4 h-4" />
                  <span>
                    {lockedSeconds > 0
                      ? `সাময়িক লকড (${formatTimer(lockedSeconds)})`
                      : isLoading
                      ? 'যাচাই করা হচ্ছে...'
                      : 'স্টাফ ও অ্যাডমিন লগইন করুন'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-neutral-200"></div>
                <span className="shrink-0 mx-3 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                  অথবা
                </span>
                <div className="flex-grow border-t border-neutral-200"></div>
              </div>

              <button
                type="button"
                disabled={isLoading}
                onClick={handleGoogleCloudSignIn}
                className="w-full flex items-center justify-center gap-2.5 bg-white hover:bg-neutral-50 text-neutral-800 border border-neutral-300 text-xs font-bold py-2.5 rounded-lg shadow-xs transition-all cursor-pointer disabled:opacity-60"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.37 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>Google অ্যাকাউন্ট দিয়ে লগইন ও Cloud DB সিঙ্ক</span>
              </button>

              <button
                type="button"
                disabled={isLoading}
                onClick={() => {
                  setResetIdentifier(identifier.trim() || 'monir.lakshmipur34@gmail.com');
                  setResetEmailSent(false);
                  setPreviewResetUrl(null);
                  setPreviewResetToken(null);
                  setErrorMsg(null);
                  setSuccessMsg(null);
                  setStep('forgot_password');
                }}
                className="w-full flex items-center justify-center gap-2 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold py-2.5 rounded-lg transition-all cursor-pointer disabled:opacity-60"
              >
                <KeyRound className="w-4 h-4 text-amber-700" />
                <span>পাসওয়ার্ড ভুলে গেছেন? নতুন পাসওয়ার্ড সেট করুন</span>
              </button>

              <div className="pt-4 border-t border-neutral-100 space-y-2">
                <div className="bg-neutral-50 p-3 rounded-lg border border-neutral-200 text-[11px] text-neutral-700 leading-relaxed">
                  <p className="font-bold text-neutral-900 flex items-center gap-1.5 mb-1 text-[#E31E24]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>২-স্তরীয় ইমেইল যাচাইকরণ (Email 2FA):</span>
                  </p>
                  <p className="text-neutral-600">
                    Super Admin এবং Admin অ্যাকাউন্টে লগইনের ক্ষেত্রে পাসওয়ার্ড যাচাইয়ের পর নিবন্ধিত ইমেইলে পাঠানো ৬ ডিজিটের নিরাপত্তা কোড প্রদান বাধ্যতামূলক।
                  </p>
                </div>

                <div className="flex items-center justify-center gap-1.5 flex-wrap text-[10px] text-neutral-500 pt-1">
                  <span className="font-semibold text-neutral-700">সমর্থিত পদবি:</span>
                  <span className="bg-red-50 text-[#E31E24] px-1.5 py-0.5 rounded font-bold">সুপার অ্যাডমিন</span>
                  <span>•</span>
                  <span className="bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded font-bold">অ্যাডমিন</span>
                  <span>•</span>
                  <span className="bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded font-bold">সম্পাদক</span>
                  <span>•</span>
                  <span className="bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded font-bold">প্রতিবেদক</span>
                  <span>•</span>
                  <span className="bg-purple-50 text-purple-700 px-1.5 py-0.5 rounded font-bold">কলামিস্ট</span>
                </div>
              </div>
            </>
          )}

          {/* STEP 2: EMAIL 2FA VERIFICATION */}
          {step === 'verify_2fa' && (
            <form onSubmit={handleVerifyOtpSubmit} className="space-y-4">
              <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-3.5 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-neutral-500 font-medium">অ্যাকাউন্ট:</span>
                  <span className="font-bold text-neutral-900">{pendingUser?.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-neutral-500 font-medium">নিবন্ধিত ইমেইল:</span>
                  <span className="font-mono font-bold text-[#E31E24]">{maskedEmail}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-neutral-500 font-medium">কোডের মেয়াদ বাকি:</span>
                  <span className={`font-mono font-bold ${otpExpiresSeconds <= 60 ? 'text-red-600' : 'text-emerald-700'}`}>
                    {otpExpiresSeconds > 0 ? formatTimer(otpExpiresSeconds) : 'মেয়াদোত্তীর্ণ'}
                  </span>
                </div>
              </div>

              {deliveryMode === 'sandbox_preview' && previewCode && (
                <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-900 flex items-center gap-1.5">
                      <KeyRound className="w-4 h-4 text-amber-700" />
                      <span>ইমেইল প্রিভিউ কোড (SMTP সেট করা নেই)</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setOtpCode(previewCode)}
                      className="text-[11px] bg-amber-200 hover:bg-amber-300 text-amber-950 font-bold px-2 py-0.5 rounded cursor-pointer transition-colors"
                    >
                      অটো-বসান
                    </button>
                  </div>
                  <div className="bg-white border border-amber-200 rounded-lg py-2 text-center font-mono text-xl font-black tracking-[0.35em] text-neutral-900 select-all">
                    {previewCode}
                  </div>
                  <p className="text-[10px] text-amber-800 leading-relaxed">
                    সরাসরি আসল ইমেইল ইনবক্সে কোড পেতে AI Studio-এর <strong>Secrets</strong>-এ <code className="font-mono bg-amber-100 px-1 rounded">GMAIL_USER</code> এবং <code className="font-mono bg-amber-100 px-1 rounded">GMAIL_APP_PASSWORD</code> যোগ করুন।
                  </p>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#E31E24]" />
                    <span>৬ ডিজিটের ২FA যাচাইকরণ কোড *</span>
                  </span>
                  <span className="text-[10px] text-neutral-500">সর্বোচ্চ ৫ বার চেষ্টা</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="••••••"
                  autoFocus
                  required
                  className="w-full py-3 px-4 text-center text-2xl font-mono font-black tracking-[0.5em] bg-neutral-50 border-2 border-neutral-300 rounded-xl focus:bg-white focus:border-[#E31E24] focus:outline-hidden transition-all"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading || otpCode.length !== 6 || otpExpiresSeconds === 0}
                className="w-full flex items-center justify-center gap-2 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold py-3 rounded-lg shadow-md transition-all cursor-pointer disabled:opacity-60"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{isLoading ? 'কোড যাচাই করা হচ্ছে...' : 'কোড যাচাই করে প্রবেশ করুন'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-between pt-2 border-t border-neutral-100 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStep('credentials');
                    setPendingUser(null);
                    setOtpCode('');
                    setPreviewCode(null);
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }}
                  className="flex items-center gap-1 text-neutral-600 hover:text-neutral-900 font-semibold cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>ফিরে যান</span>
                </button>

                <button
                  type="button"
                  disabled={isLoading || resendCooldownSeconds > 0}
                  onClick={() => pendingUser && requestTwoFactorCode(pendingUser, true)}
                  className="flex items-center gap-1 text-[#E31E24] hover:underline font-bold cursor-pointer disabled:text-neutral-400 disabled:no-underline"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>
                    {resendCooldownSeconds > 0
                      ? `পুনরায় পাঠান (${resendCooldownSeconds}s)`
                      : 'নতুন কোড পাঠান'}
                  </span>
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: FORGOT PASSWORD (SEND RESET LINK) */}
          {step === 'forgot_password' && (
            <div className="space-y-4">
              {!resetEmailSent ? (
                <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1.5 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-[#E31E24]" />
                      <span>নিবন্ধিত অ্যাডমিন ইমেইল বা আইডি *</span>
                    </label>
                    <input
                      type="text"
                      value={resetIdentifier}
                      onChange={(e) => setResetIdentifier(e.target.value)}
                      placeholder="যেমন: monir.lakshmipur34@gmail.com"
                      required
                      autoFocus
                      className="w-full px-3 py-2.5 text-xs bg-neutral-50 border border-neutral-300 rounded-lg focus:bg-white focus:border-[#E31E24] focus:ring-1 focus:ring-[#E31E24] focus:outline-hidden transition-all font-mono"
                    />
                    <p className="text-[10px] text-neutral-500 mt-1.5 leading-relaxed">
                      অ্যাকাউন্টের সাথে যুক্ত আপনার নিবন্ধিত ইমেইলে ১৫ মিনিট মেয়াদি একটি নিরাপদ পাসওয়ার্ড রিসেট লিংক পাঠানো হবে।
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full flex items-center justify-center gap-2 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold py-3 rounded-lg shadow-md transition-all cursor-pointer disabled:opacity-60"
                  >
                    <Send className="w-4 h-4" />
                    <span>{isLoading ? 'রিসেট লিংক পাঠানো হচ্ছে...' : 'ইমেইলে রিসেট লিংক পাঠান'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={handleGoogleCloudSignIn}
                    className="w-full flex items-center justify-center gap-2 bg-white hover:bg-neutral-50 text-neutral-800 border border-neutral-300 text-xs font-bold py-2.5 rounded-lg shadow-xs transition-all cursor-pointer disabled:opacity-60"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#0B2C6B]" />
                    <span>পাসওয়ার্ড ছাড়াই Google দিয়ে লগইন করুন</span>
                  </button>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-3.5 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-500 font-medium">অ্যাকাউন্ট:</span>
                      <span className="font-bold text-neutral-900">{resetTargetUser?.name}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-500 font-medium">নিবন্ধিত ইমেইল:</span>
                      <span className="font-mono font-bold text-[#E31E24]">{resetMaskedEmail}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-500 font-medium">লিংকের মেয়াদ বাকি:</span>
                      <span className="font-mono font-bold text-emerald-700">
                        {resetExpiresSeconds > 0 ? formatTimer(resetExpiresSeconds) : 'মেয়াদোত্তীর্ণ'}
                      </span>
                    </div>
                  </div>

                  {resetDeliveryMode === 'sandbox_preview' && previewResetUrl && previewResetToken && (
                    <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 text-xs space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-amber-900 flex items-center gap-1.5">
                          <KeyRound className="w-4 h-4 text-amber-700" />
                          <span>রিসেট লিংক প্রিভিউ (SMTP সেট করা নেই)</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(previewResetUrl);
                            setCopiedResetLink(true);
                            setTimeout(() => setCopiedResetLink(false), 2000);
                          }}
                          className="flex items-center gap-1 text-[11px] bg-amber-200 hover:bg-amber-300 text-amber-950 font-bold px-2 py-0.5 rounded cursor-pointer"
                        >
                          {copiedResetLink ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedResetLink ? 'কপি হয়েছে' : 'কপি'}</span>
                        </button>
                      </div>
                      <div className="bg-white border border-amber-200 rounded-lg p-2 font-mono text-[10px] text-neutral-700 break-all max-h-20 overflow-y-auto select-all">
                        {previewResetUrl}
                      </div>
                      <button
                        type="button"
                        onClick={() => verifyIncomingResetToken(previewResetToken)}
                        className="w-full flex items-center justify-center gap-1.5 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold py-2.5 rounded-lg cursor-pointer transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-[#E31E24]" />
                        <span>রিসেট লিংক খুলে নতুন পাসওয়ার্ড দিন</span>
                      </button>
                      <p className="text-[10px] text-amber-800 leading-relaxed">
                        আসল ইমেইল ইনবক্সে লিংক পেতে AI Studio-এর <strong>Secrets</strong>-এ <code className="font-mono bg-amber-100 px-1 rounded">GMAIL_USER</code> এবং <code className="font-mono bg-amber-100 px-1 rounded">GMAIL_APP_PASSWORD</code> যোগ করুন।
                      </p>
                    </div>
                  )}

                  {resetDeliveryMode !== 'sandbox_preview' && (
                    <p className="text-xs text-neutral-600 leading-relaxed bg-emerald-50/60 border border-emerald-200 p-3 rounded-lg">
                      আপনার ইমেইলের ইনবক্স (বা Spam ফোল্ডার) চেক করুন এবং সেখানে থাকা <strong>"নতুন পাসওয়ার্ড সেট করুন"</strong> বাটনে ক্লিক করুন।
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={isLoading || resetResendCooldown > 0}
                    onClick={() => resetTargetUser && sendPasswordResetEmail(resetTargetUser, true)}
                    className="w-full flex items-center justify-center gap-1.5 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>
                      {resetResendCooldown > 0
                        ? `পুনরায় পাঠান (${resetResendCooldown}s)`
                        : 'রিসেট লিংক পুনরায় পাঠান'}
                    </span>
                  </button>
                </div>
              )}

              <div className="pt-2 border-t border-neutral-100 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStep('credentials');
                    setResetEmailSent(false);
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }}
                  className="flex items-center gap-1 text-neutral-600 hover:text-neutral-900 font-semibold cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>লগইনে ফিরে যান</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: RESET PASSWORD (FROM EMAIL LINK) */}
          {step === 'reset_password' && (
            <div className="space-y-4">
              {isVerifyingResetLink ? (
                <div className="py-8 text-center space-y-2">
                  <RefreshCw className="w-6 h-6 text-[#E31E24] animate-spin mx-auto" />
                  <p className="text-xs font-semibold text-neutral-600">
                    পাসওয়ার্ড রিসেট লিংক যাচাই করা হচ্ছে...
                  </p>
                </div>
              ) : !verifiedResetEmail || !activeResetToken ? (
                <div className="space-y-3 text-center">
                  <p className="text-xs text-neutral-600">
                    নতুন পাসওয়ার্ড সেট করতে একটি নতুন পাসওয়ার্ড রিসেট লিংক অনুরোধ করুন।
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onResetTokenConsumed?.();
                      setErrorMsg(null);
                      setResetEmailSent(false);
                      setStep('forgot_password');
                    }}
                    className="w-full py-2.5 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold rounded-lg cursor-pointer"
                  >
                    নতুন রিসেট লিংক পাঠান
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetTokenConsumed?.();
                      setErrorMsg(null);
                      setStep('credentials');
                    }}
                    className="text-xs text-neutral-600 hover:underline font-semibold cursor-pointer"
                  >
                    লগইনে ফিরে যান
                  </button>
                </div>
              ) : (
                <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs flex items-center justify-between">
                    <span className="text-emerald-800 font-medium">যাচাইকৃত ইমেইল:</span>
                    <span className="font-mono font-bold text-emerald-900">{resetMaskedEmail}</span>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1.5">
                      নতুন পাসওয়ার্ড * (কমপক্ষে ৮ অক্ষর)
                    </label>
                    <div className="relative">
                      <input
                        type={showNewResetPassword ? 'text' : 'password'}
                        value={newResetPassword}
                        onChange={(e) => setNewResetPassword(e.target.value)}
                        placeholder="শক্তিশালী নতুন পাসওয়ার্ড লিখুন"
                        required
                        autoFocus
                        className="w-full pl-3 pr-9 py-2.5 text-xs bg-neutral-50 border border-neutral-300 rounded-lg focus:bg-white focus:border-[#E31E24] focus:outline-hidden font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewResetPassword(!showNewResetPassword)}
                        className="absolute right-3 top-3 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                      >
                        {showNewResetPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {resetStrength && (
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <span
                          className={`inline-block w-2 h-2 rounded-full ${
                            resetStrength.level === 'strong'
                              ? 'bg-emerald-500'
                              : resetStrength.level === 'medium'
                              ? 'bg-amber-500'
                              : 'bg-red-500'
                          }`}
                        />
                        <span
                          className={`text-[10px] font-semibold ${
                            resetStrength.level === 'strong'
                              ? 'text-emerald-700'
                              : resetStrength.level === 'medium'
                              ? 'text-amber-700'
                              : 'text-red-600'
                          }`}
                        >
                          {resetStrength.label}
                        </span>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1.5">
                      নতুন পাসওয়ার্ড নিশ্চিত করুন *
                    </label>
                    <input
                      type={showNewResetPassword ? 'text' : 'password'}
                      value={confirmResetPassword}
                      onChange={(e) => setConfirmResetPassword(e.target.value)}
                      placeholder="একই পাসওয়ার্ড পুনরায় লিখুন"
                      required
                      className="w-full px-3 py-2.5 text-xs bg-neutral-50 border border-neutral-300 rounded-lg focus:bg-white focus:border-[#E31E24] focus:outline-hidden font-mono"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full flex items-center justify-center gap-2 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold py-3 rounded-lg shadow-md transition-all cursor-pointer disabled:opacity-60"
                  >
                    <Lock className="w-4 h-4" />
                    <span>{isLoading ? 'সংরক্ষণ করা হচ্ছে...' : 'নতুন পাসওয়ার্ড সংরক্ষণ করুন'}</span>
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

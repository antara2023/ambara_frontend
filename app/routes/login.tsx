// Website visitor sign-in: Google (all devices) and Truecaller (Android phones with the Truecaller app).
// Admins sign in separately at /admin/login. Each method only shows when the backend has its keys set.
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { motion } from "motion/react";
import { Loader2, LogOut, Phone } from "lucide-react";
import type { Route } from "./+types/login";
import { envFromMatches, seo } from "~/lib/seo";
import { useAppDispatch, useAppSelector } from "~/store";
import { errorMessage, useAuthProvidersQuery, useGoogleSignInMutation } from "~/store/api";
import { userSignedIn, userSignedOut } from "~/store/userSlice";
import { Wordmark } from "~/components/layout/Logo";

export const meta: Route.MetaFunction = ({ matches }) =>
  seo({
    env: envFromMatches(matches),
    lang: "en",
    path: "/login",
    alternatePath: { en: "/login", hi: undefined },
    title: "Sign in",
    description: "Sign in to Ambara with Google or Truecaller.",
    noindex: true,
  });

// Google Identity Services (loaded from accounts.google.com on this page only)
type GoogleId = {
  initialize: (o: { client_id: string; callback: (r: { credential: string }) => void; ux_mode?: "popup"; auto_select?: boolean }) => void;
  renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
  disableAutoSelect: () => void;
};
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

const GSI_SRC = "https://accounts.google.com/gsi/client";
let gsiPromise: Promise<void> | null = null;
const loadGsi = () =>
  (gsiPromise ??= new Promise<void>((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve();
    const s = document.createElement("script");
    s.src = GSI_SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      gsiPromise = null;
      reject(new Error("Google sign-in could not load"));
    };
    document.head.appendChild(s);
  }));

/** Only same-site paths, so ?next= can never send someone to another website. */
const safeNext = (v: string | null) => (v && v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") ? v : "/");

const MESSAGES = { network: "Can't reach the server.", tooMany: "Too many attempts. Please try again later.", generic: "Sign in failed. Please try again." };
const POLL_MS = 2000;
const POLL_FOR_MS = 2 * 60_000;

export default function Login() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const { user, token, hydrated } = useAppSelector((s) => s.user);
  const { data: providers, isLoading: loadingProviders, isError: providersFailed } = useAuthProvidersQuery();
  const [googleSignIn, { isLoading: googleBusy }] = useGoogleSignInMutation();
  // const [truecallerStart] = useTruecallerStartMutation();
  // const [truecallerStatus] = useTruecallerStatusMutation();
  const [error, setError] = useState<string | null>(null);
  // const [truecallerBusy, setTruecallerBusy] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const googleBox = useRef<HTMLDivElement>(null);
  const pollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => setIsAndroid(/Android/i.test(navigator.userAgent)), []);
  useEffect(() => () => {
    if (pollTimer.current) clearTimeout(pollTimer.current);
  }, []);

  const finish = useCallback(
    (session: Parameters<typeof userSignedIn>[0]) => {
      dispatch(userSignedIn(session));
      navigate(next, { replace: true });
    },
    [dispatch, navigate, next],
  );

  // ---- Google
  const clientId = providers?.google?.clientId;
  const signedIn = hydrated && Boolean(token);
  useEffect(() => {
    if (!clientId || signedIn || !googleBox.current) return;
    let cancelled = false;
    loadGsi()
      .then(() => {
        if (cancelled || !googleBox.current || !window.google) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          ux_mode: "popup",
          callback: async ({ credential }) => {
            setError(null);
            const res = await googleSignIn({ credential });
            if ("data" in res && res.data) finish(res.data);
            else setError(errorMessage(res.error, MESSAGES));
          },
        });
        const width = Math.min(googleBox.current.offsetWidth || 320, 400);
        window.google.accounts.id.renderButton(googleBox.current, { theme: "outline", size: "large", shape: "pill", text: "continue_with", width });
      })
      .catch(() => !cancelled && setError("Google sign-in could not load. Check your connection or ad blocker."));
    return () => {
      cancelled = true;
    };
  }, [clientId, signedIn, googleSignIn, finish]);

  /*
  // ---- Truecaller: open the app, then ask the backend until Truecaller has reported back
  const startTruecaller = async () => {
    setError(null);
    setTruecallerBusy(true);
    const res = await truecallerStart({ lang: "en" });
    if (!("data" in res) || !res.data) {
      setTruecallerBusy(false);
      setError(errorMessage(res.error, MESSAGES));
      return;
    }
    const { nonce, pollSecret, url } = res.data;
    window.location.href = url;

    // If the page still has focus shortly after, the Truecaller app did not open (not installed)
    setTimeout(() => {
      if (document.hasFocus()) {
        setTruecallerBusy(false);
        setError("Truecaller app not found on this phone. Please continue with Google.");
        return;
      }
      const until = Date.now() + POLL_FOR_MS;
      const poll = async () => {
        const r = await truecallerStatus({ nonce, pollSecret });
        if ("data" in r && r.data) {
          if (r.data.status === "verified") return finish({ token: r.data.token, user: r.data.user });
          if (r.data.status === "rejected" || r.data.status === "failed") {
            setTruecallerBusy(false);
            setError(r.data.status === "rejected" ? "Truecaller sign-in was cancelled." : "Truecaller could not verify your number. Please try again.");
            return;
          }
        } else if ("error" in r && (r.error as { status?: unknown }).status === 404) {
          setTruecallerBusy(false);
          setError(errorMessage(r.error, MESSAGES));
          return;
        }
        if (Date.now() > until) {
          setTruecallerBusy(false);
          setError("Truecaller sign-in timed out. Please try again.");
          return;
        }
        pollTimer.current = setTimeout(poll, POLL_MS);
      };
      pollTimer.current = setTimeout(poll, POLL_MS);
    }, 700);
  };
  */

  const signOut = () => {
    window.google?.accounts.id.disableAutoSelect();
    dispatch(userSignedOut());
  };

  // const noMethods = !loadingProviders && !providers?.google && !(providers?.truecaller && isAndroid);
  const noMethods = !loadingProviders && !providers?.google;

  return (
    <section className="grid min-h-[70dvh] place-items-center px-4 py-16">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="panel w-full max-w-sm p-7"
      >
        <Wordmark />
        {!hydrated ? (
          <div className="skeleton mt-8 h-24 w-full" />
        ) : signedIn && user ? (
          <>
            <h1 className="mt-6 font-display text-2xl font-semibold">You're signed in</h1>
            <div className="mt-5 flex items-center gap-3">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt="" referrerPolicy="no-referrer" className="h-11 w-11 rounded-full border-2 border-fg object-cover" />
              ) : (
                <span className="grid h-11 w-11 place-items-center rounded-full border-2 border-fg bg-gold font-bold text-on-gold">{(user.name || "?").charAt(0).toUpperCase()}</span>
              )}
              <div className="min-w-0">
                <p className="truncate font-bold">{user.name || "Ambara user"}</p>
                <p className="truncate text-sm opacity-70">{user.email || user.phone}</p>
              </div>
            </div>
            <Link to={next} className="btn-primary mt-6 w-full">
              Continue
            </Link>
            <button type="button" onClick={signOut} className="btn-ghost mt-3 w-full">
              <LogOut size={18} /> Sign out
            </button>
          </>
        ) : (
          <>
            <h1 className="mt-6 font-display text-2xl font-semibold">Sign in</h1>
            <p className="mt-2 text-sm opacity-75">Save your charts and pick up where you left off.</p>
            <div className="mt-6 grid gap-3">
              {loadingProviders && <div className="skeleton h-11 w-full" />}
              {providers?.google && (
                <div className="relative min-h-11">
                  <div ref={googleBox} className="flex w-full justify-center" />
                  {googleBusy && (
                    <div className="absolute inset-0 grid place-items-center rounded-full bg-ink/70">
                      <Loader2 size={18} className="animate-spin" />
                    </div>
                  )}
                </div>
              )}
              {/*
              {providers?.truecaller && isAndroid && (
                <button type="button" onClick={startTruecaller} disabled={truecallerBusy} className="btn-primary w-full">
                  {truecallerBusy ? <Loader2 size={18} className="animate-spin" /> : <Phone size={18} />}
                  {truecallerBusy ? "Waiting for Truecaller…" : "Continue with Truecaller"}
                </button>
              )}
              */}
              {(noMethods || providersFailed) && <p className="text-sm opacity-75">{providersFailed ? MESSAGES.network : "Sign in is not available yet."}</p>}
            </div>
            {error && (
              <p role="alert" className="mt-4 text-sm font-semibold text-ember">
                {error}
              </p>
            )}
          </>
        )}
      </motion.div>
    </section>
  );
}

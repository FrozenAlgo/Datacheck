
"use client";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { registerUser, loginUser } from "@/lib/auth";

export default function RegisterPage() {
    const router = useRouter();
    const { clearWorkspace } = useWorkspace();
    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            await registerUser(fullName, email, password);
            await loginUser(email, password);

            clearWorkspace();

            router.push("/overview");
            router.refresh();
        } catch (err) {
            setError(err.message || "Unable to create your account.");
        } finally {
            setLoading(false);
        }
    }

    const inputClass =
        "w-full rounded-md border border-outline-variant bg-surface-container-low px-3 py-3 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none";

    return (
        <main className="flex min-h-screen flex-col justify-between bg-background p-4 text-on-background sm:p-6">
            <header className="mx-auto flex w-full max-w-7xl items-center justify-between">
                <Link href="/" className="flex items-center gap-2 text-on-surface">
                    <span className="flex h-8 w-8 items-center justify-center rounded-md border-2 border-primary text-primary">
                        ✓
                    </span>
                    <span className="font-headline text-lg font-semibold">
                        DataCheck
                    </span>
                </Link>
            </header>

            <section className="flex flex-1 items-center justify-center py-10">
                <div className="w-full max-w-md rounded-lg border border-outline-variant bg-surface-container-lowest p-6 shadow-sm sm:p-8">
                    <div className="mb-7 space-y-2">
                        <h1 className="font-headline text-2xl font-semibold text-on-surface">
                            Create your account
                        </h1>
                        <p className="text-sm text-on-surface-variant">
                            Start profiling CSV and Excel datasets in seconds—no Python required.
                        </p>
                    </div>

                    <div className="mb-6 flex items-center gap-3">
                        <div className="h-px flex-1 bg-outline-variant" />
                        <span className="text-xs text-on-surface-variant">
                            register with email
                        </span>
                        <div className="h-px flex-1 bg-outline-variant" />
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="space-y-2">
                            <label
                                htmlFor="fullName"
                                className="text-sm font-medium text-on-surface"
                            >
                                Full name
                            </label>
                            <input
                                id="fullName"
                                type="text"
                                required
                                minLength={2}
                                maxLength={150}
                                autoComplete="name"
                                placeholder="Your full name"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                className={inputClass}
                            />
                        </div>

                        <div className="space-y-2">
                            <label
                                htmlFor="email"
                                className="text-sm font-medium text-on-surface"
                            >
                                Work email
                            </label>
                            <input
                                id="email"
                                type="email"
                                required
                                autoComplete="email"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className={inputClass}
                            />
                        </div>

                        <div className="space-y-2">
                            <label
                                htmlFor="password"
                                className="text-sm font-medium text-on-surface"
                            >
                                Password
                            </label>

                            <div className="relative">
                                <input
                                    id="password"
                                    type={showPassword ? "text" : "password"}
                                    required
                                    minLength={8}
                                    maxLength={128}
                                    autoComplete="new-password"
                                    placeholder="At least 8 characters"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className={`${inputClass} pr-20`}
                                />

                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-primary hover:opacity-75"
                                >
                                    {showPassword ? "Hide" : "Show"}
                                </button>
                            </div>
                        </div>

                        {error && (
                            <div
                                role="alert"
                                className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-700"
                            >
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="flex w-full items-center justify-center rounded-md bg-primary px-4 py-3 text-sm font-semibold text-on-primary transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {loading ? "Creating account..." : "Create account"}
                        </button>
                    </form>

                    <p className="mt-7 text-center text-sm text-on-surface-variant">
                        Already have an account?{" "}
                        <Link
                            href="/login"
                            className="font-semibold text-primary hover:underline"
                        >
                            Sign in
                        </Link>
                    </p>
                </div>
            </section>

            <footer className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-3 text-xs text-on-surface-variant sm:flex-row">
                <p>DataCheck · Automated Data Quality & Cleaning</p>
                <p>Secure access to your workspace</p>
            </footer>
        </main>
    );
}


"use client";

import { useState } from "react";
import { useTheme } from "@/components/theme/ThemeProvider";
import { changePassword } from "@/lib/api";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handlePasswordChange(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const result = await changePassword(
        currentPassword,
        newPassword
      );

      setSuccess(result.message);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err.message || "Could not update password.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full px-3 py-2.5 rounded-md border border-outline-variant bg-surface text-on-surface text-[13px] outline-none focus:border-primary";

  return (
    <div className="flex flex-col gap-4 max-w-2xl">
      <section className="pb-3 border-b border-outline-variant">
        <h2 className="font-headline text-2xl font-semibold text-on-surface">
          Settings
        </h2>
        <p className="text-[14px] text-on-surface-variant mt-1">
          Manage your account and workspace preferences.
        </p>
      </section>

      <section className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-[var(--shadow-sm)] flex flex-col gap-4">
        <div>
          <h3 className="text-[15px] font-semibold text-on-surface">
            Account & Security
          </h3>
          <p className="text-[13px] text-on-surface-variant mt-0.5">
            Update your account password.
          </p>
        </div>

        <form onSubmit={handlePasswordChange} className="flex flex-col gap-3">
          <div>
            <label className="block text-[13px] font-medium text-on-surface mb-1.5">
              Current password
            </label>
            <input
              type="password"
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className={inputClass}
              placeholder="Enter current password"
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-on-surface mb-1.5">
              New password
            </label>
            <input
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={inputClass}
              placeholder="At least 8 characters"
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-on-surface mb-1.5">
              Confirm new password
            </label>
            <input
              type="password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={inputClass}
              placeholder="Enter new password again"
            />
          </div>

          {error && (
            <p className="text-[13px] text-error" role="alert">
              {error}
            </p>
          )}

          {success && (
            <p className="text-[13px] text-green-600" role="status">
              {success}
            </p>
          )}

          <div>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2.5 rounded-md bg-primary text-on-primary text-[13px] font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {loading ? "Updating..." : "Update password"}
            </button>
          </div>
        </form>
      </section>

      <section className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-[var(--shadow-sm)] flex flex-col gap-4">
        <div>
          <h3 className="text-[15px] font-semibold text-on-surface">
            Appearance
          </h3>
          <p className="text-[13px] text-on-surface-variant mt-0.5">
            Theme is stored in this browser only.
          </p>
        </div>

        <div className="flex gap-2">
          {["light", "dark"].map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setTheme(mode)}
              className={`px-4 py-2 rounded-md text-[13px] font-medium border transition-colors ${theme === mode
                ? "bg-primary-container text-on-primary-container border-primary-container"
                : "border-outline-variant text-on-surface-variant hover:bg-surface-container"
                }`}
            >
              {mode === "light" ? "Light" : "Dark"}
            </button>
          ))}
        </div>
      </section>

      <section className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant">
        <h3 className="text-[15px] font-semibold text-on-surface">API</h3>
        <p className="text-[13px] text-on-surface-variant mt-1">
          Backend default:{" "}
          <code className="font-mono text-[12px]">
            http://127.0.0.1:8000
          </code>
        </p>
        <p className="text-[13px] text-on-surface-variant mt-1">
          Override with{" "}
          <code className="font-mono text-[12px]">
            NEXT_PUBLIC_API_URL
          </code>.
        </p>
      </section>
    </div>
  );
}

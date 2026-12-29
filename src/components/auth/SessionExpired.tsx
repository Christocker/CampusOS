"use client";

import { useEffect } from "react";

export function SessionExpired() {
  useEffect(() => {
    window.location.href = "/signout";
  }, []);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <div className="glass max-w-sm p-8">
        <h2 className="text-[20px] font-bold">Session expired</h2>
        <p className="mt-2 text-sm text-muted">
          Redirecting to sign in...
        </p>
        <p className="mt-4 text-sm">
          <a href="/signout" className="font-medium text-tint underline">
            Sign in again
          </a>
        </p>
      </div>
    </div>
  );
}

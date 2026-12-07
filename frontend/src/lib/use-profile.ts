import { useEffect, useState } from "react";
import { apiFetch, ApiError } from "./api";
import type { Profile } from "./types";
import { useRequireAuth } from "./use-require-auth";

export function useProfile() {
  const session = useRequireAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!session) {
      return;
    }
    let active = true;
    void apiFetch<Profile>("/me")
      .then((data) => {
        if (active) {
          setProfile(data);
        }
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(
            caught instanceof ApiError ? caught.message : "โหลดข้อมูลผู้ใช้ไม่สำเร็จ",
          );
        }
      });
    return () => {
      active = false;
    };
  }, [session]);

  return { session, profile, error };
}

"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { importStarterNews } from "@/app/admin/articles/actions";

export function ImportNewsButton() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <Button
        type="button" variant="primary" size="md" loading={pending}
        onClick={() => startTransition(async () => {
          const res = await importStarterNews();
          setError(res.ok ? null : res.error ?? "ההעברה נכשלה.");
        })}
      >
        העברה לניהול
      </Button>
      {error && <p role="alert" className="mt-2 text-sm font-semibold text-danger-700">{error}</p>}
    </>
  );
}

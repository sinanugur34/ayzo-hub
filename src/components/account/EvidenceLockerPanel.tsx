"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

type LockerItem = {
  id: string;
  source_saved_analysis_id: string;
  snapshot: {
    analysis?: {
      network?: string;
      subjectType?: string;
      subjectValue?: string;
      title?: string | null;
    };
  };
  snapshot_sha256: string;
  verification?: "server-authenticated" | "legacy-unverified" | "integrity-mismatch" | "verification-unavailable" | "invalid-seal";
  locked_at: string;
};

export default function EvidenceLockerPanel() {
  const [
    items,
    setItems,
  ] =
    useState<LockerItem[]>(
      []
    );

  const [
    loading,
    setLoading,
  ] =
    useState(true);

  const [
    lockedOut,
    setLockedOut,
  ] =
    useState(false);

  const [
    error,
    setError,
  ] =
    useState("");

  const load =
    useCallback(async () => {
      setError("");

      try {
        const response =
          await fetch(
            "/api/account/evidence-locker",
            {
              cache:
                "no-store",
              credentials:
                "same-origin",
            }
          );

        const body =
          await response
            .json()
            .catch(
              () => null
            );

        if (
          response.status ===
          403
        ) {
          setItems([]);
          setLockedOut(
            true
          );
          return;
        }

        if (!response.ok) {
          setItems([]);
          setError(
            typeof body?.error ===
              "string"
              ? body.error
              : "Unable to load Evidence Locker."
          );
          return;
        }

        setLockedOut(
          false
        );

        setItems(
          Array.isArray(
            body?.items
          )
            ? body.items
            : []
        );
      } catch {
        setItems([]);
        setError(
          "Unable to load Evidence Locker."
        );
      } finally {
        setLoading(false);
      }
    }, []);

  useEffect(() => {
    let cancelled =
      false;

    void Promise.resolve().then(
      () => {
        if (!cancelled) {
          return load();
        }
      }
    );

    return () => {
      cancelled =
        true;
    };
  }, [load]);

  function downloadSnapshot(item: LockerItem) {
    // This is a readable record, not a publicly signed report or an exact-byte checksum file.
    const blob = new Blob([JSON.stringify({ snapshot: item.snapshot, snapshotSha256: item.snapshot_sha256, verificationAtRetrieval: item.verification ?? "verification-unavailable", lockedAt: item.locked_at }, null, 2) + "\n"], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ayzo-locker-${item.id}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function removeItem(
    itemId: string
  ) {
    if (
      !window.confirm(
        "Remove this snapshot from Evidence Locker? The underlying Saved Analysis will not be deleted."
      )
    ) {
      return;
    }

    const response =
      await fetch(
        `/api/account/evidence-locker?itemId=${encodeURIComponent(
          itemId
        )}`,
        {
          method:
            "DELETE",
          credentials:
            "same-origin",
        }
      );

    if (!response.ok) {
      setError(
        "Unable to remove locked evidence."
      );
      return;
    }

    await load();
  }

  return (
    <section className="mt-5 rounded-3xl border border-purple-500/20 bg-purple-500/5 p-6">
      <div className="text-xs font-medium tracking-[0.16em] text-purple-300">
        ADVANCED · EVIDENCE LOCKER
      </div>

      <h2 className="mt-2 text-xl font-semibold">
        Evidence Locker
      </h2>

      <p className="mt-2 text-xs leading-5 text-zinc-500">
        Preserve snapshots of important analyses and review their integrity and source status. A matching fingerprint alone does not authenticate evidence.
      </p>

      {loading ? (
        <div className="mt-5 text-sm text-zinc-600">
          Loading Evidence Locker...
        </div>
      ) : lockedOut ? (
        <div className="mt-5 rounded-2xl border border-purple-500/20 bg-black/20 p-5">
          <div className="text-sm font-medium text-zinc-200">
            AYZO Advanced required
          </div>

          <p className="mt-2 text-xs leading-5 text-zinc-600">
            Evidence Locker is available only with AYZO Advanced.
          </p>
        </div>
      ) : items.length ===
        0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-zinc-800 p-5 text-sm text-zinc-500">
          No locked evidence yet.
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {items.map(
            item => {
              const analysis =
                item.snapshot
                  ?.analysis;

              return (
                <div
                  key={
                    item.id
                  }
                  className="rounded-2xl border border-zinc-900 bg-black/30 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="break-all text-sm font-medium text-zinc-200">
                        {analysis
                          ?.title ||
                          analysis
                            ?.subjectValue ||
                          "Locked evidence"}
                      </div>

                      <div className="mt-2 text-[10px] uppercase tracking-[0.12em] text-zinc-600">
                        {analysis
                          ?.network ||
                          "unknown"}
                        {" · "}
                        {analysis
                          ?.subjectType ||
                          "evidence"}
                      </div>

                      <p className="mt-2 text-xs text-zinc-300">
                        {item.verification === "server-authenticated"
                          ? "Server-authenticated snapshot"
                          : item.verification === "legacy-unverified"
                            ? "Source not authenticated (legacy or client-submitted)"
                            : item.verification === "integrity-mismatch"
                              ? "Snapshot integrity mismatch"
                              : item.verification === "invalid-seal"
                                ? "Server seal invalid"
                                : "Source verification unavailable"}
                      </p>
                      <p className="mt-1 text-xs text-zinc-500">Locked: {item.locked_at}</p>
                      <div className="mt-3 break-all font-mono text-[10px] text-zinc-700">
                        SHA-256{" "}
                        {
                          item.snapshot_sha256
                        }
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3">
                    {item.verification === "server-authenticated" || item.verification === "legacy-unverified" ? (
                      <button type="button" onClick={() => downloadSnapshot(item)} className="text-xs text-violet-300">Download snapshot JSON</button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() =>
                        removeItem(
                          item.id
                        )
                      }
                      className="text-xs text-zinc-600 transition hover:text-rose-300"
                    >
                      Remove
                    </button>
                    </div>
                  </div>
                </div>
              );
            }
          )}
        </div>
      )}

      {error && (
        <div className="mt-4 text-xs text-rose-300">
          {error}
        </div>
      )}
    </section>
  );
}

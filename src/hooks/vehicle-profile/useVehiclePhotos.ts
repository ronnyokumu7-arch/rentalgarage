// src/hooks/vehicle-profile/useVehiclePhotos.ts
// A car's photos: load, add (several at once), remove, and pick the cover.
"use client";

import { useCallback, useEffect, useState } from "react";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";
import toast from "@/lib/notifications";
import { getApiErrorMessage } from "@/lib/api-error";
import { vehicleProfileApi, type VehiclePhoto } from "@/lib/api/vehicleProfile";

// 4 per car (2026-12-30; the server checks it too). A car that had more keeps
// them until some are removed.
export const MAX_PHOTOS = 4;

export function useVehiclePhotos(vehicleId: number) {
  const [photos, setPhotos] = useState<VehiclePhoto[] | null>(null);
  const [uploading, setUploading] = useState(0);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    let live = true;
    vehicleProfileApi
      .photos(vehicleId)
      .then((p) => live && setPhotos(p))
      .catch(() => live && setPhotos([]));
    return () => {
      live = false;
    };
  }, [vehicleId]);

  // Photos added elsewhere appear quietly; not while an upload or delete is running.
  const reread = useCallback(() => {
    vehicleProfileApi
      .photos(vehicleId)
      .then(setPhotos)
      .catch(() => undefined);
  }, [vehicleId]);
  useLiveRefresh(reread, uploading === 0 && busyId === null, ["vehicles"]);

  const add = useCallback(
    async (files: File[]) => {
      const room = MAX_PHOTOS - (photos?.length ?? 0);
      if (room <= 0) {
        toast.error(`A car can have up to ${MAX_PHOTOS} photos. Remove one to add another.`);
        return;
      }
      const chosen = files.slice(0, room);
      if (files.length > room)
        toast(`Only ${room} more photo${room === 1 ? "" : "s"} fit, so we added the first ${room}.`);
      for (const file of chosen) {
        setUploading((n) => n + 1);
        try {
          setPhotos(await vehicleProfileApi.addPhoto(vehicleId, file));
        } catch (err) {
          toast.error(getApiErrorMessage(err, `We couldn't add ${file.name}. Try again.`));
        } finally {
          setUploading((n) => n - 1);
        }
      }
    },
    [photos, vehicleId]
  );

  const change = async (photoId: number, work: () => Promise<VehiclePhoto[]>, done: string, failed: string) => {
    setBusyId(photoId);
    try {
      setPhotos(await work());
      toast.success(done);
    } catch (err) {
      toast.error(getApiErrorMessage(err, failed));
    } finally {
      setBusyId(null);
    }
  };

  return {
    photos,
    loading: photos === null,
    cover: photos?.[0] ?? null,
    uploading: uploading > 0,
    busyId,
    full: (photos?.length ?? 0) >= MAX_PHOTOS,
    add,
    remove: (id: number) =>
      change(
        id,
        () => vehicleProfileApi.removePhoto(vehicleId, id),
        "Photo removed.",
        "We couldn't remove the photo. Try again."
      ),
    setCover: (id: number) =>
      change(
        id,
        () => vehicleProfileApi.setCover(vehicleId, id),
        "Cover photo changed.",
        "We couldn't change the cover. Try again."
      ),
  };
}

export type VehiclePhotos = ReturnType<typeof useVehiclePhotos>;

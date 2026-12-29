// src/components/dashboard/mobile-carousel/MobileFleetStatusSlide.tsx
"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { CarProfile, Key, Wrench } from "@phosphor-icons/react/ssr";

export interface CarouselVehicle {
  id: number;
  status: string;
  make: string;
  model: string;
  plate_number: string;
  current_mileage: number;
  next_service_km: number | null;
  mileage_due: boolean;
}

interface MobileFleetStatusSlideProps {
  vehicles: CarouselVehicle[];
}

export default function MobileFleetStatusSlide({ vehicles }: MobileFleetStatusSlideProps) {
  const available = vehicles.filter((v) => v.status === "available").length;
  const rented = vehicles.filter((v) => v.status === "rented").length;
  const maintenance = vehicles.filter((v) => v.status === "maintenance").length;
  const total = vehicles.length;
  const operational = available + rented;
  const utilizationPct = total > 0 ? Math.round((rented / total) * 100) : 0;

  const tiles = [
    {
      id: "available",
      label: "Available",
      count: available,
      href: "/dashboard/fleet?status=available",
      icon: CarProfile,
      dot: "bg-success",
    },
    {
      id: "rented",
      label: "Rented",
      count: rented,
      href: "/dashboard/fleet?status=rented",
      icon: Key,
      dot: "bg-primary",
    },
    {
      id: "service",
      label: "In service",
      count: maintenance,
      href: "/dashboard/fleet?status=maintenance",
      icon: Wrench,
      dot: "bg-warning",
    },
  ];

  const [isDragging, setIsDragging] = useState(false);
  const pointerStart = useRef({ x: 0, y: 0 });

  const handlePointerDown = (e: React.PointerEvent) => {
    pointerStart.current = { x: e.clientX, y: e.clientY };
    setIsDragging(false);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (isDragging) return;
    const distX = Math.abs(e.clientX - pointerStart.current.x);
    const distY = Math.abs(e.clientY - pointerStart.current.y);
    if (distX > 10 || distY > 10) {
      setIsDragging(true);
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    if (isDragging) {
      e.preventDefault();
    }
  };

  return (
    <div className="p-4 flex flex-col flex-1 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between pr-16">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink-primary">Fleet Status</p>
          <p className="text-xs text-ink-muted mt-0.5 truncate">
            {operational} of {total} cars on the road
          </p>
        </div>
      </div>

      {/* Utilization bar */}
      <div>
        <div className="flex items-center justify-between text-xs font-medium text-ink-muted mb-1.5">
          <span>Rented out</span>
          <span className="tabular-nums font-semibold text-ink-primary">{utilizationPct}%</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-surface-hover overflow-hidden">
          <div
            style={{ width: `${utilizationPct}%` }}
            className="transition-[width] duration-500 h-full rounded-full bg-primary"
          />
        </div>
      </div>

      {/* Snap-scroll tiles */}
      <div className="-mr-4 flex-1">
        <div
          className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory scroll-smooth pr-4 pb-2"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {tiles.map((tile) => {
            const Icon = tile.icon;
            const unit = tile.count === 1 ? "car" : "cars";

            return (
              <Link
                key={tile.id}
                href={tile.href}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onClick={handleClick}
                className="snap-start flex-shrink-0 w-[62%] flex items-center gap-3 rounded-ui border border-surface-border bg-surface-sunken/60 p-3 transition-colors active:scale-[0.98] cursor-pointer hover:border-primary/30 group"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-ui bg-primary-muted text-primary-text">
                  <Icon size={18} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex flex-col justify-center">
                  <p className="font-display text-lg font-bold tracking-tight leading-none mb-1 text-ink-primary">
                    {tile.count} {unit}
                  </p>
                  <p className="flex items-center gap-1.5 truncate text-2xs font-medium text-ink-muted">
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${tile.dot}`} aria-hidden="true" />
                    {tile.label}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

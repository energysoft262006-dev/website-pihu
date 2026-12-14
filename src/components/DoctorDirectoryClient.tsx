"use client";

import React, { useMemo, useState } from "react";
import {
  CalendarClock,
  Clock,
  MapPin,
  Phone,
  Search,
  Stethoscope,
} from "lucide-react";
import { Badge, Card, Input, Select } from "@/components/ui/primitives";
import type { Doctor } from "@/types/clinic";

export function DoctorDirectoryClient({ doctors }: { doctors: Doctor[] }) {
  const [query, setQuery] = useState("");
  const [specialty, setSpecialty] = useState("ALL");
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const specialties = useMemo(() => {
    const set = new Set(doctors.map((d) => d.specialty));
    return ["ALL", ...Array.from(set).sort()];
  }, [doctors]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return doctors.filter((d) => {
      if (specialty !== "ALL" && d.specialty !== specialty) return false;
      if (onlyAvailable && !d.is_available) return false;
      if (!q) return true;
      return (
        d.full_name.toLowerCase().includes(q) ||
        d.specialty.toLowerCase().includes(q) ||
        d.qualification.toLowerCase().includes(q) ||
        d.room_number.toLowerCase().includes(q)
      );
    });
  }, [doctors, query, specialty, onlyAvailable]);

  return (
    <div className="space-y-6">
      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-12 md:items-center">
          <div className="relative md:col-span-6">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by doctor name, specialty, qualification, or room..."
              className="pl-9"
            />
          </div>
          <div className="md:col-span-3">
            <Select
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
            >
              {specialties.map((s) => (
                <option key={s} value={s}>
                  {s === "ALL" ? "All Specialties" : s}
                </option>
              ))}
            </Select>
          </div>
          <label className="md:col-span-3 flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#0E5FD8]"
            />
            <span>Available today only</span>
          </label>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card className="p-10 text-center space-y-2">
          <Stethoscope className="mx-auto h-8 w-8 text-slate-400" />
          <p className="text-base font-semibold text-[#0B1F3A]">
            No matching doctors found
          </p>
          <p className="text-sm text-slate-500">
            Try clearing your search or selecting &ldquo;All Specialties&rdquo;.
          </p>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((doc) => (
            <Card key={doc.id} className="flex flex-col justify-between p-6 space-y-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#0B1F3A]">
                      {doc.full_name}
                    </h2>
                    <p className="text-sm font-semibold text-[#0E5FD8]">
                      {doc.specialty}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {doc.qualification}
                    </p>
                  </div>
                  <Badge
                    className={
                      doc.is_available
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-slate-200 bg-slate-100 text-slate-600"
                    }
                  >
                    {doc.is_available ? "Available" : "By Slot"}
                  </Badge>
                </div>

                {doc.bio && (
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {doc.bio}
                  </p>
                )}

                <div className="space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-700">
                  <div className="flex items-start gap-2">
                    <Clock className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#0D9488]" />
                    <span>{doc.timings}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0D9488]" />
                    <span>
                      {doc.room_number} • Days: {doc.available_days.join(", ")}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-[#0D9488]" />
                    <span>{doc.contact_phone}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-1.5 text-[#0B1F3A] font-semibold">
                  <CalendarClock className="h-3.5 w-3.5 text-[#0E5FD8]" />
                  <span>Next: {doc.next_available_slot}</span>
                </div>
                <span className="font-bold text-[#0B1F3A]">
                  ₹{doc.consultation_fee}
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

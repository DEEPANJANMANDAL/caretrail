import { useEffect, useRef, useState } from 'react';
import type { PatientContext } from '../types.ts';

export function useScrollReveal<T extends HTMLElement = HTMLDivElement>(delayMs = 0) {
  const ref = useRef<T | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout> | null = null;

    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const revealWithDelay = () => {
      if (delayMs > 0) {
        timer = setTimeout(() => setIsVisible(true), delayMs);
      } else {
        setIsVisible(true);
      }
    };

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight - 20) {
      revealWithDelay();
      return () => {
        if (timer) clearTimeout(timer);
      };
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          revealWithDelay();
          observer.unobserve(el);
        }
      },
      { threshold: 0.01, rootMargin: '60px 0px 60px 0px' }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [delayMs]);

  return [ref, isVisible] as const;
}

export async function apiFetch<T = any>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export function exportAsJsonFile(filename: string, payload: unknown): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportVisitsAsCsv(memories: PatientContext['memories'] = []): void {
  const headers = ['Date', 'Hospital', 'Department', 'Doctor', 'Reason', 'Diagnosis', 'Medicines', 'Tests'];
  const rows = memories.map((m) => [
    m.visitDate,
    m.hospital,
    m.department,
    m.doctor,
    m.reason,
    m.diagnosis,
    (m.medicines || []).map((x) => `${x.name} (${x.status})`).join('; '),
    (m.tests || []).map((t) => `${t.name}: ${t.result}`).join('; ')
  ]);
  const csv = [headers, ...rows]
    .map((r) => r.map((cell) => `"${String(cell || '').replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'caretrail-visits-export.csv';
  a.click();
  URL.revokeObjectURL(url);
}

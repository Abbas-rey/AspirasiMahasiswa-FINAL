import React from 'react';
import { AspirationStatus, TargetLevel } from '@prisma/client';
import { STATUS_META, TARGET_LEVEL_LABELS } from '@/lib/constants';
import { formatDateTime } from '@/lib/utils';
import {
  Clock,
  RefreshCw,
  ArrowUpRight,
  CheckCircle2,
  MessageSquare,
  ShieldCheck,
  ArrowRightLeft,
  XCircle,
} from 'lucide-react';

export interface TimelineLogItem {
  id: string;
  status: AspirationStatus;
  note?: string | null;
  updated_by_name: string;
  changed_at: string | Date;
}

export interface TimelineResponseItem {
  id: string;
  response_text: string;
  responded_at: string | Date;
  responder_name?: string | null;
  responder?: {
    name: string;
    role?: string;
    scope_level?: string | null;
  } | null;
}

export interface TimelineDispositionItem {
  id: string;
  from_level: TargetLevel;
  to_level: TargetLevel;
  note: string;
  transferred_by_name: string;
  created_at: string | Date;
}

interface TimelineProps {
  logs: TimelineLogItem[];
  responses?: TimelineResponseItem[];
  dispositions?: TimelineDispositionItem[];
  currentStatus: AspirationStatus;
}

export function Timeline({
  logs,
  responses = [],
  dispositions = [],
  currentStatus,
}: TimelineProps) {
  const items: Array<{
    id: string;
    type: 'log' | 'response' | 'disposition';
    date: Date;
    status?: AspirationStatus;
    note?: string | null;
    author: string;
    subAuthor?: string;
    routeBadge?: string;
  }> = [];

  dispositions.forEach((disp) => {
    const fromLabel = TARGET_LEVEL_LABELS[disp.from_level]?.label || disp.from_level;
    const toLabel = TARGET_LEVEL_LABELS[disp.to_level]?.label || disp.to_level;
    items.push({
      id: `disp-${disp.id}`,
      type: 'disposition',
      date: new Date(disp.created_at),
      status: 'DIALIHKAN',
      note: disp.note,
      author: disp.transferred_by_name || 'Petugas Peninjau',
      subAuthor: 'Disposisi Lintas Ranah',
      routeBadge: `${fromLabel} -> ${toLabel}`,
    });
  });

  logs.forEach((log) => {
    // Avoid duplicate timeline cards if a DispositionLog already represents this transfer
    if (log.status === 'DIALIHKAN' && dispositions.length > 0) {
      const logTime = new Date(log.changed_at).getTime();
      const hasMatchingDisp = dispositions.some(
        (d) => Math.abs(new Date(d.created_at).getTime() - logTime) < 5000
      );
      if (hasMatchingDisp) return;
    }

    items.push({
      id: `log-${log.id}`,
      type: 'log',
      date: new Date(log.changed_at),
      status: log.status,
      note: log.note,
      author: log.updated_by_name || 'Petugas Peninjau',
      subAuthor: 'Pembaruan Status Laporan',
    });
  });

  responses.forEach((resp) => {
    const scopeLabel = resp.responder?.scope_level
      ? TARGET_LEVEL_LABELS[resp.responder.scope_level as TargetLevel]?.label || resp.responder.scope_level
      : null;
    items.push({
      id: `resp-${resp.id}`,
      type: 'response',
      date: new Date(resp.responded_at),
      note: resp.response_text,
      author: resp.responder?.name || resp.responder_name || 'Tanggapan Resmi Akademisi',
      subAuthor: scopeLabel ? `Unit ${scopeLabel}` : 'Tanggapan Resmi Pengelola',
    });
  });

  items.sort((a, b) => a.date.getTime() - b.date.getTime());

  const getStepIcon = (status?: AspirationStatus, type?: 'log' | 'response' | 'disposition') => {
    if (type === 'response') {
      return <MessageSquare size={12} strokeWidth={1.5} className="shrink-0" />;
    }
    if (type === 'disposition') {
      return <ArrowRightLeft size={12} strokeWidth={1.5} className="shrink-0" />;
    }
    switch (status) {
      case 'DITERIMA':
        return <Clock size={12} strokeWidth={1.5} className="shrink-0" />;
      case 'DIALIHKAN':
        return <ArrowRightLeft size={12} strokeWidth={1.5} className="shrink-0" />;
      case 'DIPROSES':
        return <RefreshCw size={12} strokeWidth={1.5} className="shrink-0" />;
      case 'DITINDAKLANJUTI':
        return <ArrowUpRight size={12} strokeWidth={1.5} className="shrink-0" />;
      case 'SELESAI':
        return <CheckCircle2 size={12} strokeWidth={1.5} className="shrink-0" />;
      case 'DITOLAK':
        return <XCircle size={12} strokeWidth={1.5} className="shrink-0" />;
      default:
        return <ShieldCheck size={12} strokeWidth={1.5} className="shrink-0" />;
    }
  };

  return (
    <div className="relative pl-6 space-y-4 before:absolute before:left-3 before:top-2 before:bottom-2 before:w-px before:bg-zinc-200">
      {items.map((item, idx) => {
        const isLatest = idx === items.length - 1;
        const meta = item.status ? STATUS_META[item.status] : null;
        const statusActive = isLatest && currentStatus === item.status;

        return (
          <div key={item.id} className="relative">
            {/* Dot / Icon */}
            <div
              className={`absolute -left-6 top-0 w-6 h-6 rounded-full flex items-center justify-center border-2 border-white ring-1 ${
                isLatest || statusActive
                  ? `${meta?.bgClass || 'bg-[#004A6B]'} ring-[#BFD8E3] text-white`
                  : 'bg-zinc-100 ring-zinc-200 text-zinc-600'
              }`}
            >
              {getStepIcon(item.status, item.type)}
            </div>

            {/* Content Card */}
            <div
              className={`p-3.5 rounded-lg border transition-colors ${
                isLatest
                  ? 'bg-white border-[#8CB9CC]/70'
                  : 'bg-zinc-50 border-zinc-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-1 mb-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-zinc-900">{item.author}</span>
                  {item.subAuthor && (
                    <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-600 border border-zinc-200">
                      {item.subAuthor}
                    </span>
                  )}
                </div>
                <span className="text-xs font-mono text-zinc-400 tabular-nums">
                  {formatDateTime(item.date)}
                </span>
              </div>

              {(item.status || item.routeBadge) && (
                <div className="mb-2 flex flex-wrap items-center gap-1.5">
                  {item.status && (
                    <span
                      className={`inline-flex items-center text-xs font-medium px-2 py-0.5 rounded border ${
                        meta?.badgeClass || 'bg-zinc-100 text-zinc-700 border-zinc-200'
                      }`}
                    >
                      Status: {meta?.label || item.status}
                    </span>
                  )}
                  {item.routeBadge && (
                    <span className="inline-flex items-center text-xs font-mono font-medium px-2 py-0.5 rounded bg-[#F0F7FA] text-[#004A6B] border border-[#BFD8E3]">
                      {item.routeBadge}
                    </span>
                  )}
                </div>
              )}

              {item.note && (
                <p className="text-xs text-zinc-700 leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                  {item.note}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

'use client';

/**
 * Leave Request List Component (Employee Portal)
 */

import { useState, useTransition } from 'react';
import type { LeaveRequest } from '@/types/erp';
import { cancelLeaveRequestAction } from '@/actions/erp/leave-requests';
import { toast } from '@/lib/toast';
import { confirmDialog } from '@/components/ui/ConfirmDialog';
import Spinner from '@/components/ui/Spinner';

interface LeaveRequestListProps {
  requests: LeaveRequest[];
  employeeId: number;
}

export default function LeaveRequestList({
  requests,
  employeeId,
}: LeaveRequestListProps) {
  const [cancelling, setCancelling] = useState<number | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'closed'>('all');
  const counts = {
    all: requests.length,
    pending: requests.filter((r) => r.status === 'pending').length,
    approved: requests.filter((r) => r.status === 'approved').length,
    closed: requests.filter((r) => r.status === 'rejected' || r.status === 'cancelled').length,
  };
  const visible = requests.filter((r) =>
    filter === 'all' ? true : filter === 'closed' ? r.status === 'rejected' || r.status === 'cancelled' : r.status === filter,
  );
  // Pending until the action and the refreshed list/balances it returns (it
  // revalidates /employee/leave) have both landed — no page reload needed.
  const [isPending, startTransition] = useTransition();

  const handleCancel = async (requestId: number) => {
    const confirmed = await confirmDialog({
      title: 'Cancel this leave request?',
      confirmLabel: 'Cancel request',
      cancelLabel: 'Keep it',
      tone: 'danger',
    });
    if (!confirmed) return;

    setCancelling(requestId);
    startTransition(async () => {
      try {
        const result = await cancelLeaveRequestAction(requestId, employeeId);
        if (result.success) {
          toast.success('Leave request cancelled');
        } else {
          toast.error(result.error || 'Failed to cancel request');
        }
      } catch (error) {
        console.error('Cancel leave request failed:', error);
        toast.error('Failed to cancel request');
      }
    });
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      pending: 'bg-yellow-500/20 text-yellow-500 border-yellow-500/30',
      approved: 'bg-green-500/20 text-green-500 border-green-500/30',
      rejected: 'bg-red-500/20 text-red-500 border-red-500/30',
      cancelled: 'bg-gray-500/20 text-gray-500 border-gray-500/30',
    };

    return badges[status as keyof typeof badges] || badges.pending;
  };

  const getLeaveTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      sick: 'Sick Leave',
      casual: 'Casual Leave',
      floater: 'Floater Leave',
      earned: 'Earned Leave',
      unpaid: 'Unpaid Leave',
      maternity: 'Maternity Leave',
      paternity: 'Paternity Leave',
      wfh: 'Work From Home',
      other: 'Other',
      emergency: 'Emergency Leave',
      // Legacy support
      annual: 'Casual Leave', // Migrated from annual
    };
    return labels[type] || type;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (requests.length === 0) {
    return (
      <div className='rounded-2xl border border-white/[0.07] bg-[#111118] p-8 text-center'>
        <p className='text-gray-400'>No leave requests yet</p>
        <p className='text-sm text-gray-500 mt-2'>
          Submit your first leave request using the form
        </p>
      </div>
    );
  }

  return (
    <div className='rounded-2xl border border-white/[0.07] bg-[#111118]'>
      <div className='flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] p-4 md:p-6'>
        <h2 className='text-[15px] font-semibold text-white'>Your requests</h2>
        <div className='-mx-1 flex gap-1 overflow-x-auto rounded-xl bg-black/40 p-1 text-xs [scrollbar-width:none]' role='tablist' aria-label='Filter requests'>
          {(['all', 'pending', 'approved', 'closed'] as const).map((f) => (
            <button
              key={f}
              type='button'
              role='tab'
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 font-medium capitalize transition-colors ${filter === f ? 'bg-white text-[#0a0a0f]' : 'text-white/55 hover:text-white'}`}
            >
              {f} <span className='opacity-60'>{counts[f]}</span>
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 && <p className='p-6 text-center text-sm text-white/45'>Nothing here.</p>}
      <div className='divide-y divide-white/[0.06]'>
        {visible.map((request) => (
          <div
            key={request.id}
            className='p-4 md:p-6'
          >
            <div className='mb-3 flex items-start justify-between gap-3'>
              <div>
                <div className='flex items-center gap-3 mb-2'>
                  <h3 className='font-semibold text-white'>
                    {getLeaveTypeLabel(request.leave_type)}
                  </h3>
                  <span
                    className={`px-2 py-0.5 text-[11px] font-medium capitalize rounded-full border ${getStatusBadge(
                      request.status,
                    )}`}
                  >
                    {request.status}
                  </span>
                </div>
                <p className='text-sm text-gray-400'>
                  {request.is_half_day
                    ? formatDate(request.start_date)
                    : `${formatDate(request.start_date)} - ${formatDate(request.end_date)}`}
                  <span className='ml-2 text-gray-500'>
                    {request.is_half_day
                      ? `(Half Day — ${request.half_day_period === 'first_half' ? 'Morning' : 'Afternoon'})`
                      : `(${request.total_days} day${request.total_days !== 1 ? 's' : ''})`}
                  </span>
                </p>
              </div>

              {/* Cancel Button */}
              {(request.status === 'pending' ||
                request.status === 'approved') && (
                <button
                  onClick={() => handleCancel(request.id)}
                  disabled={isPending}
                  aria-busy={(isPending && cancelling === request.id) || undefined}
                  className='inline-flex shrink-0 items-center gap-1.5 px-3 py-1.5 text-xs bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 rounded-full border border-rose-500/25 disabled:opacity-50 disabled:cursor-not-allowed transition-colors'
                >
                  {isPending && cancelling === request.id ? (
                    <>
                      <Spinner className='h-3.5 w-3.5' />
                      Cancelling…
                    </>
                  ) : (
                    'Cancel'
                  )}
                </button>
              )}
            </div>

            {/* Reason */}
            <p className='text-sm text-gray-300 mb-3'>{request.reason}</p>

            {/* Review Comments */}
            {request.review_comments && (
              <div className='mt-3 p-3 bg-gray-900/50 rounded border border-gray-700'>
                <p className='text-xs text-gray-400 mb-1'>Review Comments:</p>
                <p className='text-sm text-gray-300'>
                  {request.review_comments}
                </p>
                {request.reviewed_at && (
                  <p className='text-xs text-gray-500 mt-1'>
                    Reviewed on {formatDate(request.reviewed_at)}
                  </p>
                )}
              </div>
            )}

            {/* Where the request is: submitted → with manager → decided */}
            <ol className='mt-4 flex items-center gap-2 text-[11px]' aria-label='Request progress'>
              {[
                { label: `Submitted ${formatDate(request.created_at)}`, done: true, tone: 'bg-white/60' },
                { label: 'With manager', done: request.status !== 'pending', tone: request.status === 'pending' ? 'bg-amber-300 animate-pulse' : 'bg-white/60', current: request.status === 'pending' },
                {
                  label:
                    request.status === 'approved' ? 'Approved' : request.status === 'rejected' ? 'Rejected' : request.status === 'cancelled' ? 'Cancelled' : 'Decision',
                  done: request.status !== 'pending',
                  tone: request.status === 'approved' ? 'bg-emerald-400' : request.status === 'rejected' ? 'bg-rose-400' : request.status === 'cancelled' ? 'bg-white/40' : 'bg-white/15',
                },
              ].map((step, i) => (
                <li key={i} className='flex min-w-0 items-center gap-2'>
                  {i > 0 && <span aria-hidden className={`h-px w-4 shrink-0 sm:w-8 ${step.done || step.current ? 'bg-white/30' : 'bg-white/10'}`} />}
                  <span className={`h-2 w-2 shrink-0 rounded-full ${step.tone}`} aria-hidden />
                  <span className={`truncate ${step.done || step.current ? 'text-white/70' : 'text-white/35'}`}>{step.label}</span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </div>
  );
}

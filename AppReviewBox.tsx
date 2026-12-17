import React, { useState } from 'react';
import { Star, MessageSquarePlus, UserCheck, Stethoscope, Users } from 'lucide-react';
import { apiFetch, useScrollReveal } from '../utils/helpers.ts';
import type { PatientContext } from '../types.ts';

interface AppReviewBoxProps {
  patientId: string;
  reviews: PatientContext['reviews'];
  onRefresh: () => Promise<void> | void;
  onToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

const ROLES: Array<'Patient' | 'App User' | 'Doctor' | 'Caregiver'> = [
  'Patient',
  'App User',
  'Doctor',
  'Caregiver'
];

const QUICK_TAGS = [
  '30s Briefing Clear',
  'Allergy Clash Caught',
  'Easy Hospital Map',
  'Cloud Vault Helpful',
  'Bengali / Regional Easy'
];

export default function AppReviewBox({
  patientId,
  reviews = [],
  onRefresh,
  onToast
}: AppReviewBoxProps) {
  const [revealRef, visible] = useScrollReveal();
  const [reviewerRole, setReviewerRole] =
    useState<'Patient' | 'App User' | 'Doctor' | 'Caregiver'>('Patient');
  const [reviewerName, setReviewerName] = useState('');
  const [rating, setRating] = useState(5);
  const [selectedTags, setSelectedTags] = useState<string[]>(['30s Briefing Clear', 'Allergy Clash Caught']);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + (r.rating || 5), 0) / reviews.length).toFixed(1)
      : '5.0';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim() && selectedTags.length === 0) {
      onToast('Please pick a tag or write a brief review first', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch(`/api/patient/${patientId}/reviews`, {
        method: 'POST',
        body: JSON.stringify({
          reviewerRole,
          reviewerName: reviewerName.trim(),
          rating,
          tags: selectedTags,
          comment: comment.trim()
        })
      });
      setComment('');
      setReviewerName('');
      onToast(`Thank you! ${reviewerRole} review saved.`, 'success');
      await onRefresh();
    } catch (err) {
      onToast((err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      ref={revealRef}
      aria-label="Patient and User App Reviews"
      className={`reveal-section ${visible ? 'is-visible' : ''} neo-card neo-card-yellow overflow-hidden no-print`}
    >
      <div className="bg-amber-300 px-5 sm:px-6 py-4 border-b-2 border-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-black uppercase tracking-tight text-slate-950 flex items-center gap-2">
            <Star className="h-5 w-5 fill-slate-950 text-slate-950" />
            Patient & User App Reviews
          </h2>
          <p className="text-xs font-bold text-slate-900">
            Patients, family caregivers, clinicians & app users can rate CareTrail usability below
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-xl border-2 border-slate-950 bg-white px-3.5 py-1.5 shadow-[2px_2px_0px_#0f172a]">
          <span className="text-lg font-black text-slate-950 tabular-nums">{avgRating}</span>
          <span className="text-amber-500 font-black">★★★★★</span>
          <span className="text-xs font-bold text-slate-600 tabular-nums">
            ({reviews.length} reviews)
          </span>
        </div>
      </div>

      <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Submit Review Form */}
        <form onSubmit={handleSubmit} className="neo-card-sm bg-white p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-black uppercase text-slate-950 flex items-center gap-1.5">
              <MessageSquarePlus className="h-4 w-4 text-indigo-700" />
              Leave Your Review
            </p>
            <span className="text-[11px] font-bold text-slate-500">I am a:</span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {ROLES.map((role) => (
              <button
                type="button"
                key={role}
                onClick={() => setReviewerRole(role)}
                className={`rounded-xl border-2 border-slate-950 px-3 py-1.5 text-xs font-black transition-all ${
                  reviewerRole === role
                    ? 'bg-indigo-400 text-slate-950 shadow-[2px_2px_0px_#0f172a]'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {role}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  type="button"
                  key={n}
                  aria-label={`Rate ${n} stars`}
                  onClick={() => setRating(n)}
                  className={`p-1 transition-transform hover:scale-110 ${
                    n <= rating ? 'text-amber-500' : 'text-slate-300'
                  }`}
                >
                  <Star className="h-6 w-6 fill-current" />
                </button>
              ))}
              <span className="ml-1.5 text-xs font-black text-slate-900 tabular-nums">{rating}/5</span>
            </div>

            <input
              type="text"
              aria-label="Your name (optional)"
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              placeholder="Your name (optional)"
              className="rounded-xl border-2 border-slate-950 bg-slate-50 px-3 py-1.5 text-xs font-semibold focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_TAGS.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <button
                  type="button"
                  key={tag}
                  onClick={() =>
                    setSelectedTags(
                      active ? selectedTags.filter((x) => x !== tag) : [...selectedTags, tag]
                    )
                  }
                  className={`rounded-lg border border-slate-950 px-2.5 py-1 text-[11px] font-bold ${
                    active ? 'bg-emerald-300 text-slate-950' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>

          <div className="flex gap-2">
            <label htmlFor="bottom-review-comment" className="sr-only">
              Write your review
            </label>
            <input
              id="bottom-review-comment"
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={`Share your ${reviewerRole.toLowerCase()} experience with CareTrail...`}
              className="flex-1 rounded-xl border-2 border-slate-950 bg-slate-50 px-3 py-2 text-xs font-semibold focus:bg-white"
            />
            <button
              type="submit"
              disabled={submitting}
              className="neo-btn rounded-xl px-4 py-2 text-xs font-black btn-capture shrink-0"
            >
              {submitting ? 'Saving...' : 'Post Review'}
            </button>
          </div>
        </form>

        {/* Live Community Feed of Patient & User Reviews */}
        <div className="space-y-2.5">
          <p className="text-xs font-black uppercase text-slate-950">
            Verified Patient & User Feedback
          </p>
          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {reviews.map((rev) => {
              const role = rev.reviewerRole || 'Patient';
              return (
                <div key={rev.id} className="neo-card-sm bg-white p-3.5 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md border border-slate-950 px-2 py-0.5 text-[10px] font-black ${
                          role === 'Doctor'
                            ? 'bg-indigo-200 text-indigo-950'
                            : role === 'Caregiver'
                            ? 'bg-emerald-200 text-emerald-950'
                            : role === 'App User'
                            ? 'bg-sky-200 text-sky-950'
                            : 'bg-pink-200 text-pink-950'
                        }`}
                      >
                        {role === 'Doctor' ? (
                          <Stethoscope className="h-3 w-3" />
                        ) : role === 'Caregiver' ? (
                          <Users className="h-3 w-3" />
                        ) : (
                          <UserCheck className="h-3 w-3" />
                        )}
                        {role}
                      </span>
                      <span className="text-xs font-extrabold text-slate-950">
                        {rev.reviewerName || 'CareTrail Member'}
                      </span>
                    </div>
                    <span className="text-xs font-black text-amber-500">
                      {'★'.repeat(rev.rating)}
                      <span className="text-slate-400 font-mono text-[10px] ml-1.5">
                        {rev.createdAt}
                      </span>
                    </span>
                  </div>

                  {rev.comment && (
                    <p className="text-xs font-medium text-slate-800 leading-relaxed">
                      {rev.comment}
                    </p>
                  )}

                  {rev.tags && rev.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {rev.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-950"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import { useState } from "react";
import {
  BookIcon,
  BookOpenIcon,
  CalendarIcon,
  ChartBarIcon,
  ClipboardCheckIcon,
  FolderDocIcon,
  SearchIcon,
  TargetIcon,
} from "@/components/icons/EduSparkIcons";

const PREVIEW_TABS = [
  { key: "library", label: "Exam Prep Library", icon: BookOpenIcon },
  { key: "support", label: "Early Support", icon: ChartBarIcon },
  { key: "planner", label: "Study Planner", icon: CalendarIcon },
];

export default function ProductShowcase() {
  const [activeTab, setActiveTab] = useState("library");

  return (
    <div className="overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-sm ring-1 ring-primary/5">
      {/* Window chrome */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-surface px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-indigo-brand/30" aria-hidden="true" />
          <span className="h-2.5 w-2.5 rounded-full bg-accent/40" aria-hidden="true" />
          <span className="h-2.5 w-2.5 rounded-full bg-primary/25" aria-hidden="true" />
          <span className="ml-2 text-xs font-semibold text-primary">
            EduSpark Workspace Preview
          </span>
        </div>
        <span className="rounded-full border border-indigo-brand/20 bg-lavender/80 px-2.5 py-0.5 text-[11px] font-medium text-indigo-brand">
          Interactive UI Preview
        </span>
      </div>

      {/* Switcher tabs */}
      <div
        role="tablist"
        aria-label="Product module preview switcher"
        className="grid grid-cols-3 border-b border-border-subtle bg-white"
      >
        {PREVIEW_TABS.map((tab) => {
          const Icon = tab.icon;
          const selected = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.key)}
              className={
                selected
                  ? "flex items-center justify-center gap-1.5 border-b-2 border-indigo-brand bg-lavender/35 px-3 py-2.5 text-xs font-semibold text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-brand"
                  : "flex items-center justify-center gap-1.5 border-b-2 border-transparent px-3 py-2.5 text-xs font-medium text-text-muted transition-colors hover:bg-surface hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-brand"
              }
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Body */}
      <div className="p-4 sm:p-5">
        {activeTab === "library" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface/70 px-3 py-2">
              <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-primary">
                <span className="rounded-md bg-white px-2 py-0.5 shadow-2xs ring-1 ring-border-subtle">
                  CMREC
                </span>
                <span className="text-text-subtle">→</span>
                <span className="rounded-md bg-white px-2 py-0.5 shadow-2xs ring-1 ring-border-subtle">
                  B.Tech · CSE / ECE / CSM / CSD
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-xs text-text-subtle">
                <SearchIcon className="h-3.5 w-3.5" />
                <span>Filter by unit & topic</span>
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-12">
              <div className="space-y-1.5 rounded-xl border border-border-subtle bg-surface/50 p-3 sm:col-span-5">
                <p className="text-[11px] font-semibold tracking-wider text-text-subtle uppercase">
                  Academic Structure
                </p>
                {[
                  { label: "Year & Semester Scope", active: true },
                  { label: "Subject Catalogue", active: false },
                  { label: "Unit-Wise Topics", active: false },
                ].map((node) => (
                  <div
                    key={node.label}
                    className={
                      node.active
                        ? "flex items-center gap-2 rounded-lg bg-primary px-2.5 py-1.5 text-xs font-medium text-white"
                        : "flex items-center gap-2 rounded-lg bg-white px-2.5 py-1.5 text-xs font-medium text-text-muted ring-1 ring-border-subtle"
                    }
                  >
                    <BookIcon className="h-3.5 w-3.5" />
                    <span>{node.label}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 sm:col-span-7">
                {[
                  { title: "Official Syllabus Units", tag: "Structured" },
                  { title: "Previous Year Questions", tag: "Topic Tagged" },
                  { title: "Important Questions & Notes", tag: "Reviewed" },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-white px-3 py-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-lavender text-indigo-brand">
                        <FolderDocIcon className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-primary">{item.title}</p>
                        <p className="text-[11px] text-text-subtle">
                          Awaiting institution-approved upload
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-surface px-2 py-0.5 text-[10px] font-semibold text-text-muted">
                      {item.tag}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {activeTab === "support" ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TargetIcon className="h-4 w-4 text-indigo-brand" />
                <p className="text-xs font-semibold text-primary">
                  Topic Readiness Signals (Sample Layout)
                </p>
              </div>
              <span className="text-[11px] text-text-subtle">Updates as you practice</span>
            </div>

            <div className="space-y-2.5 rounded-xl border border-border-subtle bg-surface/50 p-3.5">
              {[
                { label: "Core Foundations", level: "Strong", width: "w-4/5", bar: "bg-primary" },
                { label: "Applied Problem Sets", level: "Reviewing", width: "w-3/5", bar: "bg-indigo-brand" },
                { label: "Weak Topic Priority", level: "Needs Focus", width: "w-2/5", bar: "bg-accent" },
              ].map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-primary">{row.label}</span>
                    <span className="text-[11px] font-semibold text-indigo-brand">{row.level}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white ring-1 ring-border-subtle">
                    <div className={`h-full rounded-full ${row.width} ${row.bar}`} />
                  </div>
                </div>
              ))}
            </div>

            <p className="text-xs text-text-muted">
              Highlights weak units early so revision stays targeted before exams.
            </p>
          </div>
        ) : null}

        {activeTab === "planner" ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardCheckIcon className="h-4 w-4 text-indigo-brand" />
                <p className="text-xs font-semibold text-primary">
                  Weekly Revision Schedule (Sample Layout)
                </p>
              </div>
              <span className="text-[11px] text-text-subtle">Personal tasks</span>
            </div>

            <div className="space-y-2">
              {[
                { task: "Review priority unit concepts", day: "Today", done: true },
                { task: "Practice important exam questions", day: "Tomorrow", done: false },
                { task: "Revisit flagged weak topic notes", day: "This Week", done: false },
              ].map((entry) => (
                <div
                  key={entry.task}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-white px-3 py-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className={
                        entry.done
                          ? "flex h-4 w-4 items-center justify-center rounded border border-indigo-brand bg-indigo-brand text-[10px] font-bold text-white"
                          : "h-4 w-4 rounded border border-border-subtle bg-surface"
                      }
                    >
                      {entry.done ? "✓" : ""}
                    </span>
                    <span
                      className={
                        entry.done
                          ? "text-xs font-medium text-text-subtle line-through"
                          : "text-xs font-medium text-primary"
                      }
                    >
                      {entry.task}
                    </span>
                  </div>
                  <span className="rounded-full bg-lavender/70 px-2 py-0.5 text-[10px] font-semibold text-primary">
                    {entry.day}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

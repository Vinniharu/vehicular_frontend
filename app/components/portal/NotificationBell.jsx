"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { getStaffNotifications, markStaffNotificationsSeen } from "@/lib/api";

const POLL_MS = 60000;

function timeAgo(iso) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

/**
 * The bell on the staff, admin and support dashboards. Alerts (jobs waiting
 * for an agent, agent messages, payout problems) land here instead of email.
 * appBase is where an application opens: "/staff" or "/support".
 */
export default function NotificationBell({ appBase = "/staff", buttonClassName = "" }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const boxRef = useRef(null);
  const openRef = useRef(false);
  openRef.current = open;

  const load = useCallback(async () => {
    const res = await getStaffNotifications();
    if (res?.data) {
      setItems(res.data.items || []);
      // While the panel is open everything in it counts as seen.
      setUnread(openRef.current ? 0 : res.data.unread_count || 0);
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, POLL_MS);
    window.addEventListener("focus", load);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", load);
    };
  }, [load]);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next && unread > 0) {
      setUnread(0); // items keep their "new" dot until the next refresh
      markStaffNotificationsSeen();
    }
  };

  const hrefFor = (n) => (n.application_id ? `${appBase}/applications/${n.application_id}` : n.link || null);

  return (
    <div className="relative" ref={boxRef}>
      <button
        type="button"
        onClick={toggle}
        aria-label={unread ? `Notifications, ${unread} new` : "Notifications"}
        className={`cx-focus relative flex h-10 w-10 items-center justify-center rounded-full ${buttonClassName}`}
      >
        <Bell className="h-5 w-5" aria-hidden />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1 text-[10.5px] font-bold text-white">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-16 z-50 overflow-hidden sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[380px] rounded-xl border border-slate-200 bg-white text-slate-800 shadow-xl">
          <p className="border-b border-slate-100 px-4 py-3 text-[14px] font-semibold">Notifications</p>
          <div className="max-h-[70vh] overflow-y-auto">
            {items.length === 0 ? (
              <p className="px-4 py-8 text-center text-[13px] text-slate-500">Nothing yet.</p>
            ) : (
              items.map((n) => {
                const href = hrefFor(n);
                const inner = (
                  <>
                    <div className="flex items-start gap-2">
                      {n.unread && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-red-500" aria-label="New" />}
                      <p className="min-w-0 flex-1 text-[13.5px] font-semibold leading-snug">{n.title}</p>
                      <span className="shrink-0 text-[11.5px] text-slate-400">{timeAgo(n.created_at)}</span>
                    </div>
                    {n.body && <p className="mt-1 line-clamp-3 text-[12.5px] leading-snug text-slate-600">{n.body}</p>}
                    {href && <p className="mt-1 text-[12px] font-semibold text-emerald-700">{n.application_id ? `Open application #${n.application_id}` : "Open"}</p>}
                  </>
                );
                return href ? (
                  <Link key={n.id} href={href} onClick={() => setOpen(false)} className="block border-b border-slate-100 px-4 py-3 hover:bg-slate-50">
                    {inner}
                  </Link>
                ) : (
                  <div key={n.id} className="border-b border-slate-100 px-4 py-3">{inner}</div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

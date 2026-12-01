"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatMoney } from "../../lib/money";
import { supabase, useSession, SETUP_MESSAGE } from "../../lib/supabase";

function formatDate(iso) {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function HistoryPage() {
  const { session, loading } = useSession();
  const [splits, setSplits] = useState(null); // null = not loaded yet
  const [error, setError] = useState("");

  useEffect(() => {
    if (!session) return;
    supabase
      .from("splits")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(`Couldn't load history: ${error.message}`);
        else setSplits(data);
      });
  }, [session]);

  async function deleteSplit(id) {
    const { error } = await supabase.from("splits").delete().eq("id", id);
    if (error) setError(`Couldn't delete: ${error.message}`);
    else setSplits((current) => current.filter((s) => s.id !== id));
  }

  let body;
  if (!supabase) {
    body = <p className="notice notice-error">{SETUP_MESSAGE}</p>;
  } else if (loading) {
    body = <p className="notice">Loading…</p>;
  } else if (!session) {
    body = (
      <p className="notice">
        <Link href="/login">Log in</Link> to see your saved splits.
      </p>
    );
  } else if (error) {
    body = <p className="notice notice-error">{error}</p>;
  } else if (splits === null) {
    body = <p className="notice">Loading…</p>;
  } else if (splits.length === 0) {
    body = (
      <p className="notice">
        No saved splits yet. <Link href="/">Split a bill</Link> and press “Save to history”.
      </p>
    );
  } else {
    body = (
      <ul className="history">
        {splits.map((s) => (
          <li key={s.id} className="history-item">
            <div className="history-head">
              <div>
                <div className="history-title">{s.label || "Untitled bill"}</div>
                <div className="history-date">{formatDate(s.created_at)}</div>
              </div>
              <div className="history-total">{formatMoney(s.total_cents)}</div>
            </div>
            <div className="history-breakdown">
              Subtotal {formatMoney(s.subtotal_cents)} · Tax {formatMoney(s.tax_cents)} · Tip{" "}
              {Number(s.tip_percent)}% ({formatMoney(s.tip_cents)})
            </div>
            <ul className="history-people">
              {s.people.map((p, i) => (
                <li key={i}>
                  <span>{p.name}</span>
                  <span>{formatMoney(p.share_cents)}</span>
                </li>
              ))}
            </ul>
            <button type="button" className="delete-btn" onClick={() => deleteSplit(s.id)}>
              Delete
            </button>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="card">
      <header className="header">
        <div>
          <h1>History</h1>
          <p>Your saved splits, newest first.</p>
        </div>
      </header>
      <section className="section">{body}</section>
    </div>
  );
}

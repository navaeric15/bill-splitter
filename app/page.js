"use client";

import { useState } from "react";
import Link from "next/link";
import { formatMoney } from "../lib/money";
import { supabase, useSession, SETUP_MESSAGE } from "../lib/supabase";

const TIP_PRESETS = [0, 15, 18, 20, 25];

function toCents(value) {
  const n = parseFloat(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0;
}

// Split a total in cents evenly, handing leftover pennies to the first people
// so the shares always add up exactly to the total.
function splitEvenly(totalCents, count) {
  if (count <= 0) return [];
  const base = Math.floor(totalCents / count);
  const remainder = totalCents - base * count;
  return Array.from({ length: count }, (_, i) => base + (i < remainder ? 1 : 0));
}

let nextId = 3;

export default function Home() {
  const { session } = useSession();
  const [label, setLabel] = useState("");
  const [saveState, setSaveState] = useState({ status: "idle", message: "" });
  const [subtotal, setSubtotal] = useState("");
  const [tax, setTax] = useState("");
  const [tipPercent, setTipPercent] = useState(18);
  const [people, setPeople] = useState([
    { id: 1, name: "" },
    { id: 2, name: "" },
  ]);

  const subtotalCents = toCents(subtotal);
  const taxCents = toCents(tax);
  const tipCents = Math.round((subtotalCents * (Number(tipPercent) || 0)) / 100);
  const totalCents = subtotalCents + taxCents + tipCents;
  const shares = splitEvenly(totalCents, people.length);

  // Any edit after saving means the next save is a new split.
  function edited(setter) {
    return (value) => {
      setter(value);
      if (saveState.status !== "idle") setSaveState({ status: "idle", message: "" });
    };
  }

  async function saveSplit() {
    if (!supabase) {
      setSaveState({ status: "error", message: SETUP_MESSAGE });
      return;
    }
    setSaveState({ status: "saving", message: "" });
    const { error } = await supabase.from("splits").insert({
      label: label.trim() || null,
      subtotal_cents: subtotalCents,
      tax_cents: taxCents,
      tip_percent: Number(tipPercent) || 0,
      tip_cents: tipCents,
      total_cents: totalCents,
      people: people.map((p, i) => ({
        name: p.name.trim() || `Person ${i + 1}`,
        share_cents: shares[i],
      })),
    });
    setSaveState(
      error
        ? { status: "error", message: `Couldn't save: ${error.message}` }
        : { status: "saved", message: "Saved to your history." }
    );
  }

  function addPerson() {
    edited(setPeople)([...people, { id: nextId++, name: "" }]);
  }

  function removePerson(id) {
    if (people.length > 1) edited(setPeople)(people.filter((p) => p.id !== id));
  }

  function renamePerson(id, name) {
    edited(setPeople)(people.map((p) => (p.id === id ? { ...p, name } : p)));
  }

  function reset() {
    setLabel("");
    setSaveState({ status: "idle", message: "" });
    setSubtotal("");
    setTax("");
    setTipPercent(18);
    setPeople([
      { id: nextId++, name: "" },
      { id: nextId++, name: "" },
    ]);
  }

  return (
    <div className="card">
      <header className="header">
        <div>
          <h1>Bill Splitter</h1>
          <p>Enter the bill, pick a tip, and see what everyone owes.</p>
        </div>
      </header>

      <section className="section">
        <h2>The bill</h2>
        <label className="field">
          <span>What was it for? (optional)</span>
          <input
            type="text"
            placeholder="e.g. Friday pizza"
            maxLength={80}
            value={label}
            onChange={(e) => edited(setLabel)(e.target.value)}
          />
        </label>
        <div className="grid">
          <label className="field">
            <span>Subtotal</span>
            <div className="money-input">
              <span>$</span>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={subtotal}
                onChange={(e) => edited(setSubtotal)(e.target.value)}
              />
            </div>
          </label>
          <label className="field">
            <span>Tax</span>
            <div className="money-input">
              <span>$</span>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={tax}
                onChange={(e) => edited(setTax)(e.target.value)}
              />
            </div>
          </label>
        </div>

        <div className="field">
          <span>Tip (on subtotal)</span>
          <div className="tip-row">
            {TIP_PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                className={`chip ${Number(tipPercent) === p ? "chip-active" : ""}`}
                onClick={() => edited(setTipPercent)(p)}
              >
                {p}%
              </button>
            ))}
            <div className="custom-tip">
              <input
                type="number"
                min="0"
                step="1"
                aria-label="Custom tip percent"
                value={tipPercent}
                onChange={(e) => edited(setTipPercent)(e.target.value)}
              />
              <span>%</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>People ({people.length})</h2>
          <button type="button" className="link-btn" onClick={addPerson}>
            + Add person
          </button>
        </div>
        <ul className="people">
          {people.map((p, i) => (
            <li key={p.id} className="person">
              <input
                type="text"
                placeholder={`Person ${i + 1}`}
                value={p.name}
                onChange={(e) => renamePerson(p.id, e.target.value)}
              />
              <span className="share">{formatMoney(shares[i] ?? 0)}</span>
              <button
                type="button"
                className="remove"
                aria-label={`Remove ${p.name || `person ${i + 1}`}`}
                onClick={() => removePerson(p.id)}
                disabled={people.length === 1}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="summary">
        <div className="row">
          <span>Subtotal</span>
          <span>{formatMoney(subtotalCents)}</span>
        </div>
        <div className="row">
          <span>Tax</span>
          <span>{formatMoney(taxCents)}</span>
        </div>
        <div className="row">
          <span>Tip ({Number(tipPercent) || 0}%)</span>
          <span>{formatMoney(tipCents)}</span>
        </div>
        <div className="row total">
          <span>Total</span>
          <span>{formatMoney(totalCents)}</span>
        </div>
        <div className="row each">
          <span>Each person pays</span>
          <span>
            {formatMoney(shares[0] ?? 0)}
            {shares.length > 1 && shares[0] !== shares[shares.length - 1] && (
              <small> (some pay 1¢ less)</small>
            )}
          </span>
        </div>
      </section>

      <div className="save-area">
        {session ? (
          <button
            type="button"
            className="primary"
            onClick={saveSplit}
            disabled={totalCents === 0 || saveState.status === "saving" || saveState.status === "saved"}
          >
            {saveState.status === "saving"
              ? "Saving…"
              : saveState.status === "saved"
                ? "Saved ✓"
                : "Save to history"}
          </button>
        ) : (
          <p className="notice">
            <Link href="/login">Log in</Link> to save this split to your history.
          </p>
        )}
        {saveState.message && (
          <p className={`notice ${saveState.status === "error" ? "notice-error" : "notice-success"}`}>
            {saveState.message}{" "}
            {saveState.status === "saved" && <Link href="/history">View history →</Link>}
          </p>
        )}
      </div>

      <button type="button" className="reset" onClick={reset}>
        Start over
      </button>
    </div>
  );
}

'use client';

import { useState } from 'react';
import { FaCircleCheck, FaHandshake } from 'react-icons/fa6';
import { INVESTOR_PHASES, PLEDGE_AMOUNTS } from './merakiRanchData';

export default function MerakiInvestorsSection() {
  const [selectedAmount, setSelectedAmount] = useState(PLEDGE_AMOUNTS[1] ?? '$5,000');
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [note, setNote] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !contact.trim()) return;
    setSubmitted(true);
  };

  return (
    <section
      id="investors"
      className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950/30 border border-emerald-500/30 p-7 sm:p-10 space-y-8 shadow-2xl"
    >
      <div className="max-w-3xl mx-auto text-center space-y-3">
        <span className="text-xs font-extrabold uppercase tracking-widest text-cyan-400 inline-flex items-center justify-center gap-2">
          <FaHandshake /> Section 03 • Calling for Investors
        </span>
        <h2 className="text-2xl sm:text-4xl font-black text-white">
          Invest in Meraki Ranch From Day One
        </h2>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          Meraki Ranch has not launched yet—right now we have the land in Kagera with bananas
          planted, and we do not yet have the animals or funding in place. We are calling for
          investors to partner with us as we start small by planting several avocado trees this
          year, bring in chickens, cows, and pigs, add machines to process chicken waste so pigs
          can feed from there, build a circular economy, and sink a borehole.
        </p>
      </div>

      {/* Step-by-Step Rollout Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {INVESTOR_PHASES.map((phase) => (
          <div
            key={phase.step}
            className="rounded-2xl bg-slate-950/90 border border-slate-800 p-4 space-y-1.5"
          >
            <div className="text-[11px] font-black text-emerald-400">{phase.step}</div>
            <div className="text-xs font-extrabold text-white">{phase.title}</div>
            <p className="text-[11px] text-slate-300 leading-relaxed">{phase.detail}</p>
          </div>
        ))}
      </div>

      {/* Pledge Amounts + Pledge Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-3">
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
            Select Indicative Pledge Amount
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {PLEDGE_AMOUNTS.map((amt) => {
              const active = selectedAmount === amt;
              return (
                <button
                  key={amt}
                  type="button"
                  onClick={() => {
                    setSelectedAmount(amt);
                    setSubmitted(false);
                  }}
                  className={`py-3 px-4 rounded-2xl text-sm font-black border transition cursor-pointer ${
                    active
                      ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                      : 'bg-slate-950 text-slate-200 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {amt}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Your pledge registers interest for early-stage discussion around land scaling,
            avocados, livestock/poultry, waste-to-feed/biogas circularity, and borehole/solar
            infrastructure.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-2xl bg-slate-950 border border-slate-800 p-5 space-y-3.5"
        >
          {submitted ? (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-4 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-300">
                <FaCircleCheck /> Investor Pledge Noted
              </div>
              <p className="text-slate-200 leading-relaxed">
                Thank you, <strong>{name}</strong>. Your pledge of{' '}
                <strong>{selectedAmount}</strong> for Meraki Ranch has been recorded on screen for
                follow-up.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 font-bold cursor-pointer"
              >
                Update Pledge
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-300">
                    Investor Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name or organization"
                    className="w-full rounded-xl bg-slate-900 border border-slate-800 focus:border-emerald-400 focus:outline-none px-3 py-2 text-xs text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-300">
                    Email or Phone
                  </label>
                  <input
                    type="text"
                    required
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="Email or phone number"
                    className="w-full rounded-xl bg-slate-900 border border-slate-800 focus:border-emerald-400 focus:outline-none px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-300">
                  Pledge Notes
                </label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Preferred stage, partnership ideas, or questions..."
                  className="w-full rounded-xl bg-slate-900 border border-slate-800 focus:border-emerald-400 focus:outline-none px-3 py-2 text-xs text-white"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold transition cursor-pointer"
              >
                Pledge {selectedAmount} to Meraki Ranch
              </button>
            </>
          )}
        </form>
      </div>
    </section>
  );
}
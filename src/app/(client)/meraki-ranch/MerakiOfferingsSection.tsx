'use client';

import { useState } from 'react';
import { FaLayerGroup, FaRecycle, FaSeedling, FaCow } from 'react-icons/fa6';
import { RANCH_TOPICS, RanchTopicItem } from './merakiRanchData';

type GroupFilter = 'All' | RanchTopicItem['group'];

const GROUPS: GroupFilter[] = [
  'All',
  'Crops & Feed',
  'Animals & Poultry',
  'Circular & Utilities',
];

export default function MerakiOfferingsSection() {
  const [selectedGroup, setSelectedGroup] = useState<GroupFilter>('All');
  const [selectedTopicId, setSelectedTopicId] = useState<string>(RANCH_TOPICS[0].id);

  const visibleTopics =
    selectedGroup === 'All'
      ? RANCH_TOPICS
      : RANCH_TOPICS.filter((item) => item.group === selectedGroup);

  const activeTopic =
    visibleTopics.find((t) => t.id === selectedTopicId) ?? visibleTopics[0];

  return (
    <section
      id="offerings"
      className="rounded-3xl bg-slate-900/85 border border-slate-800 p-7 sm:p-10 space-y-6 shadow-xl"
    >
      <div className="border-b border-slate-800 pb-5 space-y-4">
        <div className="max-w-3xl mx-auto text-center">
          <span className="text-xs font-extrabold uppercase tracking-widest text-lime-400 inline-flex items-center justify-center gap-2">
            <FaLayerGroup /> Section 02 • What We Deal With
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-white mt-1">
            Ranch Categories &amp; Circular Operations
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Click any item below to inspect what Meraki Ranch covers across crops, feeds,
            animals, poultry, waste processing, water, and solar/biodigester systems.
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          {GROUPS.map((group) => {
            const active = selectedGroup === group;
            return (
              <button
                key={group}
                type="button"
                onClick={() => {
                  setSelectedGroup(group);
                  const nextList =
                    group === 'All'
                      ? RANCH_TOPICS
                      : RANCH_TOPICS.filter((i) => i.group === group);
                  if (nextList[0]) setSelectedTopicId(nextList[0].id);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                  active
                    ? 'bg-lime-400 text-slate-950 border-lime-300'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                {group}
              </button>
            );
          })}
        </div>
      </div>

      {/* Clickable Toggles Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {visibleTopics.map((topic) => {
          const isSelected = activeTopic?.id === topic.id;
          const Icon =
            topic.group === 'Crops & Feed'
              ? FaSeedling
              : topic.group === 'Animals & Poultry'
              ? FaCow
              : FaRecycle;

          return (
            <button
              key={topic.id}
              type="button"
              onClick={() => setSelectedTopicId(topic.id)}
              className={`text-left rounded-2xl p-4 border transition cursor-pointer space-y-1.5 ${
                isSelected
                  ? 'bg-slate-800/90 border-emerald-400 ring-1 ring-emerald-400/60'
                  : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-emerald-300">
                <span className="inline-flex items-center gap-1.5">
                  <Icon className="text-xs" /> {topic.group}
                </span>
                <span className="text-[10px] uppercase text-slate-400">
                  {isSelected ? 'Selected' : 'Click'}
                </span>
              </div>
              <div className="text-sm font-extrabold text-white">{topic.name}</div>
              <p className="text-xs text-slate-400 line-clamp-2">{topic.summary}</p>
            </button>
          );
        })}
      </div>

      {/* Selected Item Detail Box */}
      {activeTopic && (
        <div className="rounded-2xl bg-slate-950 border border-emerald-500/30 p-5 space-y-2">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400">
            {activeTopic.group} &bull; {activeTopic.name}
          </div>
          <p className="text-sm font-semibold text-white">{activeTopic.summary}</p>
          <p className="text-xs text-slate-300 leading-relaxed">{activeTopic.roleInRanch}</p>
        </div>
      )}
    </section>
  );
}
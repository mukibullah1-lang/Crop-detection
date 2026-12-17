import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Bot,
  Cpu,
  Database,
  Leaf,
  ScanLine,
  ShieldCheck,
  Sprout,
} from 'lucide-react';
import dashboardHero from '../assets/images/dashboard-hero.jpg';
import Logo from '../components/Logo';

export default function AboutPage() {
  const pillars = [
    {
      icon: ScanLine,
      title: 'Universal Vision AI Diagnostics',
      desc: 'Analyzes real uploaded crop photos across 20+ crop groups and any unidentified plant species—reporting symptoms, causes, organic remedies, fertilizers, and irrigation plans.',
    },
    {
      icon: Bot,
      title: 'TITANS AI & Agronomy Assistant',
      desc: 'Dual conversational intelligence: a general-purpose AI chatbot for agriculture, math, science, and engineering, plus a scan-grounded Agronomy Assistant.',
    },
    {
      icon: Database,
      title: 'Secure MySQL Farm Memory',
      desc: 'Every scan, diagnostic report, field note, feedback item, and chat thread is stored in titans_agriculture with strict per-user data isolation.',
    },
    {
      icon: ShieldCheck,
      title: 'Honest Uncertainty & Non-Plant Guard',
      desc: 'Never fabricates fake predictions. Clearly flags non-plant uploads and surfaces diagnostic uncertainty whenever lighting or symptoms are ambiguous.',
    },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-5xl mx-auto space-y-6">
      <div className="relative rounded-3xl overflow-hidden border border-emerald-200 shadow-soft">
        <img src={dashboardHero} alt="TITANS Smart Agriculture" className="w-full h-64 object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-950/95 via-forest-900/75 to-forest-900/35" />
        <div className="absolute inset-0 p-6 sm:p-10 flex flex-col justify-end text-white space-y-2">
          <Logo light size="lg" />
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight pt-1">
            One Intelligence. Every Crop. Smarter Farming.
          </h1>
          <p className="text-sm sm:text-base text-emerald-100/90 max-w-2xl">
            TITANS is a full-stack smart agriculture platform combining React, Tailwind CSS, Python Flask, MySQL, and Grok / Vision AI to empower modern growers and agronomy students.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {pillars.map((p) => {
          const Icon = p.icon;
          return (
            <div key={p.title} className="bg-white rounded-3xl p-6 border border-emerald-100 shadow-card space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-extrabold text-forest-900">{p.title}</h2>
              <p className="text-sm text-forest-700/85 leading-relaxed">{p.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="bg-forest-900 text-white rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-sun-200 text-xs font-bold uppercase tracking-wider">
            <Cpu className="w-4 h-4" />
            Technology Stack
          </div>
          <h2 className="text-xl font-extrabold">Built for Real-World Field &amp; Lab Use</h2>
          <p className="text-xs sm:text-sm text-emerald-100/85 max-w-2xl">
            Frontend: React 18, Vite, Tailwind CSS, Framer Motion, Recharts, Lucide Icons • Backend: Python Flask REST API with JWT Auth &amp; Pillow preprocessing • Database: MySQL (titans_agriculture) • AI: Grok &amp; Vision AI.
          </p>
        </div>
        <div className="flex gap-3 shrink-0">
          <Link
            to="/detect"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-forest-950 font-bold text-sm"
          >
            <Sprout className="w-4 h-4" />
            Scan a Crop
          </Link>
          <Link
            to="/knowledge"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-sm"
          >
            <Leaf className="w-4 h-4 text-sun-200" />
            Crop Library
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

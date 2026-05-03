"use client";
import React, { useState } from 'react';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { MessageSquareWarning, MapPin, CheckCircle2, Clock } from 'lucide-react';
import { useGovernance } from '@/hooks/useCityData';

const COLORS = ['#3b82f6', '#f59e0b', '#ef4444', '#10b981', '#8b5cf6'];

export default function GovernanceTab({ citySlug }: { citySlug: string }) {
  const { complaints, submitComplaint } = useGovernance(citySlug);
  
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ category: 'roads', description: '', lat: 19.0760, lng: 72.8777 });

  const stats = [
    { name: 'Roads', value: complaints.filter(c => c.category === 'roads').length },
    { name: 'Water', value: complaints.filter(c => c.category === 'water').length },
    { name: 'Electricity', value: complaints.filter(c => c.category === 'electricity').length },
    { name: 'Garbage', value: complaints.filter(c => c.category === 'garbage').length },
    { name: 'Other', value: complaints.filter(c => c.category === 'other').length }
  ].filter(s => s.value > 0);

  // Simulated Analytics
  const trend = [
    { month: 'Jan', count: 45 }, { month: 'Feb', count: 52 },
    { month: 'Mar', count: 38 }, { month: 'Apr', count: 65 }
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitComplaint(form);
    setShowForm(false);
    setForm({ category: 'roads', description: '', lat: 19.0760, lng: 72.8777 });
  };

  return (
    <div className="absolute inset-0 flex pointer-events-none z-10 pt-20">
      <div className="w-[420px] h-full bg-black/80 backdrop-blur-xl border-r border-gray-800/80 p-4 flex flex-col gap-4 overflow-y-auto pointer-events-auto custom-scrollbar shadow-2xl">
        
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-[#111] border border-gray-800 rounded-xl p-3 shadow-sm h-36 flex flex-col">
            <h2 className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-2">Category Volume</h2>
            <div className="flex-1 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={stats} innerRadius={25} outerRadius={40} dataKey="value" stroke="none">
                    {stats.map((e, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', borderColor: '#333', borderRadius: '8px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="bg-[#111] border border-gray-800 rounded-xl p-3 shadow-sm h-36 flex flex-col">
            <h2 className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-2">Monthly Trend</h2>
            <div className="flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trend} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                  <XAxis dataKey="month" tick={{ fill: '#888', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{fill: '#222'}} contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', borderColor: '#333', borderRadius: '8px' }} />
                  <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="bg-[#111] border border-gray-800 rounded-xl p-4 flex justify-between items-center shadow-sm">
          <div>
            <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-1">Ward Satisfaction</div>
            <div className="text-2xl font-bold text-green-400 font-mono">82<span className="text-sm ml-0.5">%</span></div>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-1">SLA Resolution Rate</div>
            <div className="text-2xl font-bold text-blue-400 font-mono">94<span className="text-sm ml-0.5">%</span></div>
          </div>
        </div>

        {/* 311 Feed */}
        <div className="bg-[#111] border border-gray-800 rounded-xl p-4 flex-1 flex flex-col shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-gray-400 text-xs font-bold tracking-widest uppercase flex items-center gap-2">
              <MessageSquareWarning size={14} className="text-orange-400"/> 311 Live Operations Feed
            </h2>
            <button onClick={() => setShowForm(!showForm)} className="text-[10px] font-bold uppercase tracking-wider bg-blue-600 text-white px-3 py-1.5 rounded-md hover:bg-blue-500 transition-colors shadow-sm">
              {showForm ? 'Cancel' : '+ Submit'}
            </button>
          </div>

          {showForm && (
            <form onSubmit={handleSubmit} className="mb-4 bg-gray-900/50 p-3 rounded-xl border border-gray-700 shadow-inner">
              <div className="text-[10px] text-gray-400 font-bold uppercase mb-2">Issue Category</div>
              <select className="w-full bg-black border border-gray-700 text-white text-xs p-2.5 rounded-lg mb-3 outline-none focus:border-blue-500 transition-colors" value={form.category} onChange={e => setForm({...form, category: e.target.value})}>
                <option value="roads">Road Maintenance</option>
                <option value="water">Water Supply Leak</option>
                <option value="electricity">Power Disruption</option>
                <option value="garbage">Sanitation / Garbage</option>
                <option value="other">Other Incident</option>
              </select>
              <div className="text-[10px] text-gray-400 font-bold uppercase mb-2">Description</div>
              <textarea placeholder="Describe the severity and location..." required className="w-full bg-black border border-gray-700 text-white text-xs p-2.5 rounded-lg mb-3 h-20 outline-none focus:border-blue-500 transition-colors resize-none" value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
              <button type="submit" className="w-full bg-green-600 hover:bg-green-500 text-white text-xs py-2.5 rounded-lg font-bold tracking-widest uppercase transition-colors shadow-sm">Process Submission</button>
            </form>
          )}

          <div className="flex-1 overflow-auto custom-scrollbar space-y-2.5 pr-1">
            {complaints.map(c => (
              <div key={c.id} className="bg-black/40 p-3.5 rounded-xl border border-gray-800 hover:border-gray-700 hover:bg-gray-800/30 transition-all group">
                <div className="flex justify-between items-start mb-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-blue-400 bg-blue-900/20 border border-blue-900/50 px-2 py-0.5 rounded shadow-sm">{c.category}</span>
                  <span className="text-[10px] text-gray-500 font-mono">{new Date(c.created_at).toLocaleDateString()}</span>
                </div>
                <p className="text-xs text-gray-300 mb-3 leading-relaxed group-hover:text-white transition-colors">{c.description}</p>
                <div className="flex justify-between items-center border-t border-gray-800/50 pt-2.5">
                  <div className="flex items-center gap-1.5 text-[10px] text-gray-500 font-mono font-bold bg-black px-1.5 py-0.5 rounded">
                    <MapPin size={10} className="text-gray-400"/> {c.lat.toFixed(3)}, {c.lng.toFixed(3)}
                  </div>
                  <div className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider ${c.status === 'resolved' ? 'text-green-500' : c.status === 'open' ? 'text-orange-500' : 'text-yellow-500'}`}>
                    {c.status === 'resolved' ? <CheckCircle2 size={12}/> : <Clock size={12}/>} {c.status}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}

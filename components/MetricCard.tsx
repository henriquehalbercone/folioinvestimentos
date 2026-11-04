'use client';
import { AreaChart, Area, ResponsiveContainer } from 'recharts';
import { ArrowUpRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
interface Props { label:string; value:string; change:string; note:string; icon:LucideIcon; points:number[]; primary?:boolean; tone?:'positive'|'negative' }
export default function MetricCard({label,value,change,note,icon:Icon,points,primary,tone='positive'}:Props){
 return <div className={`panel metric-card ${primary?'metric-primary':''}`}><div className="metric-top"><span className="metric-label">{label}</span><span className="metric-icon"><Icon size={16}/></span></div><div className="metric-value num">{value}</div><div className="metric-bottom"><div><span className={`metric-change ${tone}`}><ArrowUpRight size={14}/>{change}</span><div className="metric-note">{note}</div></div><div className="sparkline" aria-hidden="true"><ResponsiveContainer width="100%" height="100%"><AreaChart data={points.map(value=>({value}))}><Area type="monotone" dataKey="value" stroke={primary?'#7367dc':'#35aa8a'} fill={primary?'#f1efff':'#edf9f4'} strokeWidth={1.8} isAnimationActive={false}/></AreaChart></ResponsiveContainer></div></div></div>;
}

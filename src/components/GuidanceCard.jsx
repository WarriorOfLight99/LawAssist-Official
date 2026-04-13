import React, { useState } from 'react';
import { AlertTriangle, Phone, Globe, Mail, FileText, CheckCircle, Download, ExternalLink, ChevronDown, ChevronUp, Volume2, Share2, MapPin, Shield, Briefcase, Calendar } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import EmailPreview from './EmailPreview';
import { generatePDF } from '../lib/pdfGenerator';
import { speakWithSarvam } from '../lib/sarvam';
import EDaakhilModal from './EDaakhilModal';
import { generateICS } from '../lib/icsGenerator';

export default function GuidanceCard({ data }) {
    const [isEmailOpen, setIsEmailOpen] = useState(false);
    const [isExpanded, setIsExpanded] = useState(true);
    const [isEDaakhilOpen, setIsEDaakhilOpen] = useState(false);

    if (!data) return null;

    const handleDownloadPDF = async () => {
        if (data.draft_letter) {
            const doc = await generatePDF(data.draft_letter);
            doc.save('Complaint_Letter.pdf');
        }
    };

    // Helper to render bold text
    const renderText = (text) => {
        if (!text) return null;
        const parts = text.split(/(\*\*.*?\*\*)/g);
        return parts.map((part, index) => {
            if (part.startsWith('**') && part.endsWith('**')) {
                return <strong key={index} className="text-white">{part.slice(2, -2)}</strong>;
            }
            return part;
        });
    };

    return (
        <div className="w-full max-w-3xl mx-auto space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-700">

            {/* Main Guidance Card */}
            <div className="glass-card rounded-2xl overflow-hidden border border-white/10">

                {/* Header */}
                <div className="p-5 bg-white/5 border-b border-white/10 flex justify-between items-start cursor-pointer" onClick={() => setIsExpanded(!isExpanded)}>
                    <div className="flex gap-3">
                        <div className="mt-1 p-2 rounded-lg bg-saffron/10 text-saffron">
                            <AlertTriangle size={20} />
                        </div>
                        <div>
                            <h3 className="text-lg font-semibold text-white">Consumer Guidance</h3>
                            <p className="text-sm text-gray-400 mt-1 leading-relaxed max-w-xl">
                                {renderText(data.analysis)}
                            </p>
                        </div>
                    </div>
                    <button className="text-gray-500 hover:text-white transition-colors">
                        {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                    </button>
                </div>

                <AnimatePresence>
                    {isExpanded && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                        >
                            <div className="p-5 grid gap-6 md:grid-cols-2">

                                {/* Immediate Steps */}
                                <div className="space-y-3">
                                    <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wider flex items-center gap-2">
                                        <CheckCircle size={14} /> Immediate Actions
                                    </h4>
                                    <ul className="space-y-2">
                                        {data.immediate_steps?.map((step, idx) => (
                                            <li key={idx} className="flex items-start gap-2 text-sm text-gray-300 bg-white/5 p-2 rounded-lg border border-white/5">
                                                <span className="text-neonBlue font-bold text-xs mt-0.5">{idx + 1}.</span>
                                                {renderText(step)}
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                {/* Authority & Contacts */}
                                <div className="space-y-4">
                                    {data.authority && data.authority.name && (
                                        <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20">
                                            <h4 className="text-xs font-medium text-blue-400 uppercase mb-2">Authority</h4>
                                            <div className="flex items-center justify-between">
                                                <span className="font-medium text-white">{data.authority.name}</span>
                                                <div className="flex gap-2">
                                                    {data.authority.website && (
                                                        <a href={data.authority.website} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors" title="Official Website">
                                                            <Globe size={16} />
                                                        </a>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {data.contacts?.length > 0 && (
                                        <div className="grid grid-cols-1 gap-2">
                                            {data.contacts.map((contact, idx) => (
                                                <a key={idx} href={`tel:${contact.number}`} className="flex items-center justify-between p-3 rounded-xl bg-green-500/10 border border-green-500/20 hover:bg-green-500/20 transition-colors group">
                                                    <div className="flex items-center gap-3">
                                                        <Phone size={16} className="text-green-400" />
                                                        <span className="text-sm text-gray-300">{contact.label}</span>
                                                    </div>
                                                    <span className="text-sm font-mono font-medium text-green-400 group-hover:scale-105 transition-transform">{contact.number}</span>
                                                </a>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Documents Required */}
                                <div className="md:col-span-2 space-y-3 pt-2 border-t border-white/10">
                                    <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wider flex items-center gap-2">
                                        <FileText size={14} /> Required Documents
                                    </h4>
                                    <div className="flex flex-wrap gap-2">
                                        {data.documents_required?.map((doc, idx) => (
                                            <span key={idx} className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-gray-300">
                                                {doc}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                            </div>

                            {/* Actions Footer */}
                            <div className="p-4 bg-black/20 border-t border-white/10 grid grid-cols-2 md:flex md:flex-wrap gap-3">
                                {/* Listen Button */}
                                <button
                                    onClick={() => speakWithSarvam(data.analysis)}
                                    className="w-full md:flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-sm font-medium border border-white/10 transition-all flex items-center justify-center gap-2"
                                >
                                    <Volume2 size={16} />
                                    Listen
                                </button>

                                {/* WhatsApp Share Button */}
                                <button
                                    onClick={() => {
                                        const text = `🏛️ *LawAssist Legal Guidance*\n\n` +
                                            `*Analysis:*\n${data.analysis}\n\n` +
                                            `*Immediate Steps:*\n${data.immediate_steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}\n\n` +
                                            `*Authority:*\n${data.authority?.name || 'N/A'}\n\n` +
                                            `_Generated by LawAssist AI_`;
                                        const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
                                        window.open(url, '_blank');
                                    }}
                                    className="w-full md:flex-1 py-2.5 rounded-xl bg-[#25D366]/20 hover:bg-[#25D366]/30 text-[#25D366] text-sm font-medium border border-[#25D366]/30 transition-all flex items-center justify-center gap-2"
                                >
                                    <Share2 size={16} />
                                    Share
                                </button>

                                {/* Dynamic Location Button */}
                                {(() => {
                                    // For RTI (or if draft exists), show Post Office (for IPO)
                                    if (data.type === 'rti' || data.rti_draft) {
                                        return (
                                            <button
                                                onClick={() => window.open('https://www.google.com/maps/search/Post+Office+near+me', '_blank')}
                                                className="col-span-2 md:col-span-1 md:flex-1 py-2.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-400 text-sm font-medium border border-red-500/30 transition-all flex items-center justify-center gap-2"
                                            >
                                                <MapPin size={16} />
                                                Find Post Office
                                            </button>
                                        );
                                    }

                                    const text = (data.analysis + " " + (data.immediate_steps || []).join(" ")).toLowerCase();
                                    let location = null;

                                    // Ombudsman Logic
                                    if (text.includes("bank") || text.includes("rbi") || text.includes("transaction")) return (
                                        <button
                                            onClick={() => window.open('https://cms.rbi.org.in/', '_blank')}
                                            className="col-span-2 md:col-span-1 md:flex-1 py-2.5 rounded-xl bg-green-600/20 hover:bg-green-600/30 text-green-400 text-sm font-medium border border-green-600/30 transition-all flex items-center justify-center gap-2"
                                        >
                                            <Shield size={16} />
                                            RBI Ombudsman
                                        </button>
                                    );
                                    else if (text.includes("insurance") || text.includes("policy") || text.includes("claim") || text.includes("bima")) return (
                                        <button
                                            onClick={() => window.open('https://www.cioins.co.in/', '_blank')}
                                            className="col-span-2 md:col-span-1 md:flex-1 py-2.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 text-sm font-medium border border-blue-600/30 transition-all flex items-center justify-center gap-2"
                                        >
                                            <Shield size={16} />
                                            Insurance Ombudsman
                                        </button>
                                    );
                                    else if (text.includes("sebi") || text.includes("stock") || text.includes("share")) return (
                                        <button
                                            onClick={() => window.open('https://scores.gov.in/', '_blank')}
                                            className="col-span-2 md:col-span-1 md:flex-1 py-2.5 rounded-xl bg-yellow-600/20 hover:bg-yellow-600/30 text-yellow-400 text-sm font-medium border border-yellow-600/30 transition-all flex items-center justify-center gap-2"
                                        >
                                            <Shield size={16} />
                                            SEBI SCORES
                                        </button>
                                    );

                                    // Strict Police Check (English + Hindi)
                                    else if (text.includes("police station") || text.includes("file fir") || text.includes("cyber crime") || text.includes("thana") || text.includes("police")) {
                                        if (text.includes("cyber")) location = { label: "Cyber Cell", query: "Cyber Crime Cell near me" };
                                        else location = { label: "Find Police", query: "Police Station near me" };
                                    }
                                    else if (text.includes("mamlatdar") || text.includes("tehsildar")) location = { label: "Mamlatdar", query: "Mamlatdar office near me" };

                                    // Lawyer Logic (English + Hindi)
                                    else if (text.includes("lawyer") || text.includes("advocate") || text.includes("notice") || text.includes("sue") || text.includes("vakil")) location = { label: "Find Lawyer", query: "Consumer Court Lawyers near me" };

                                    // Default to Court if nothing else matches but context implies it
                                    else if (text.includes("court") || text.includes("commission") || text.includes("forum") || text.includes("consumer") || text.includes("adalat") || text.includes("aayog")) location = { label: "Find Court", query: "Consumer Court near me" };

                                    if (location) {
                                        return (
                                            <button
                                                onClick={() => window.open(`https://www.google.com/maps/search/${encodeURIComponent(location.query)}`, '_blank')}
                                                className="col-span-2 md:col-span-1 md:flex-1 py-2.5 rounded-xl bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 text-sm font-medium border border-blue-500/30 transition-all flex items-center justify-center gap-2"
                                            >
                                                <MapPin size={16} />
                                                {location.label}
                                            </button>
                                        );
                                    }
                                    return null;
                                })()}

                                {/* Hearing Reminder Button (English + Hindi) */}
                                {(() => {
                                    const text = (data.analysis + " " + (data.immediate_steps || []).join(" ")).toLowerCase();
                                    // Broader check for hearing context including Hindi keywords
                                    if (text.includes("hearing") || text.includes("date") || text.includes("next date") || (text.includes("court") && text.includes("date")) ||
                                        text.includes("sunwai") || text.includes("tareekh") || text.includes("peshi")) {
                                        return (
                                            <button
                                                onClick={() => {
                                                    const blob = generateICS("Court Hearing", "Reminder for your consumer court hearing. Check documents.", new Date());
                                                    const url = window.URL.createObjectURL(blob);
                                                    const a = document.createElement('a');
                                                    a.href = url;
                                                    a.download = 'Hearing_Reminder.ics';
                                                    a.click();
                                                }}
                                                className="col-span-2 md:col-span-1 md:flex-1 py-2.5 rounded-xl bg-pink-500/20 hover:bg-pink-500/30 text-pink-400 text-sm font-medium border border-pink-500/30 transition-all flex items-center justify-center gap-2"
                                            >
                                                <Calendar size={16} />
                                                Set Reminder
                                            </button>
                                        );
                                    }
                                    return null;
                                })()}

                                {/* e-Jagriti Button (for Complaints) */}
                                {(() => {
                                    const text = (data.analysis + " " + (data.immediate_steps || []).join(" ")).toLowerCase();
                                    const isHearing = text.includes("hearing") || text.includes("date") || text.includes("next date") || text.includes("sunwai") || text.includes("tareekh") || text.includes("peshi");
                                    const isOmbudsman = text.includes("bank") || text.includes("rbi") || text.includes("transaction") || text.includes("insurance") || text.includes("policy") || text.includes("claim") || text.includes("sebi") || text.includes("stock") || text.includes("share");
                                    const isLawyer = text.includes("lawyer") || text.includes("advocate") || text.includes("notice") || text.includes("sue") || text.includes("vakil");

                                    // Only show if NOT a hearing, NOT an ombudsman case, and NOT explicitly seeking a lawyer
                                    if (!isHearing && !isOmbudsman && !isLawyer && (data.type === 'complaint' || data.type === 'assistance')) {
                                        return (
                                            <button
                                                onClick={() => setIsEDaakhilOpen(true)}
                                                className="col-span-2 md:col-span-1 md:flex-1 py-2.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-400 text-sm font-medium border border-purple-500/30 transition-all flex items-center justify-center gap-2"
                                            >
                                                <Globe size={16} />
                                                File on e-Jagriti
                                            </button>
                                        );
                                    }
                                    return null;
                                })()}

                                {data.draft_letter && (
                                    <button
                                        onClick={handleDownloadPDF}
                                        className="col-span-2 md:col-span-1 md:flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-sm font-medium border border-white/10 transition-all flex items-center justify-center gap-2"
                                    >
                                        <Download size={16} />
                                        Download Letter
                                    </button>
                                )}

                                {data.rti_draft && (
                                    <button
                                        onClick={async () => {
                                            const doc = await generatePDF(data.rti_draft);
                                            doc.save('RTI_Application.pdf');
                                        }}
                                        className="col-span-2 md:col-span-1 md:flex-1 py-2.5 rounded-xl bg-orange-500/20 hover:bg-orange-500/30 text-orange-400 text-sm font-medium border border-orange-500/30 transition-all flex items-center justify-center gap-2"
                                    >
                                        <FileText size={16} />
                                        Download RTI
                                    </button>
                                )}

                                {data.email_draft && (
                                    <button
                                        onClick={() => setIsEmailOpen(true)}
                                        className="col-span-2 md:col-span-1 md:flex-1 py-2.5 rounded-xl bg-gradient-to-r from-neonBlue to-blue-600 text-white text-sm font-medium shadow-lg shadow-neonBlue/20 hover:shadow-neonBlue/30 transition-all flex items-center justify-center gap-2"
                                    >
                                        <Mail size={16} />
                                        Send Email
                                    </button>
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <EDaakhilModal isOpen={isEDaakhilOpen} onClose={() => setIsEDaakhilOpen(false)} />
            </div>

            {/* Email Preview Modal */}
            <EmailPreview
                isOpen={isEmailOpen}
                onClose={() => setIsEmailOpen(false)}
                draft={data.draft_letter || ""}
                emailDraft={data.email_draft}
                recipient={data.authority?.email}
            />
        </div>
    );
}

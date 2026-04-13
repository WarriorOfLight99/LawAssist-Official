import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ExternalLink, FileText, UserCheck, Upload, CreditCard } from 'lucide-react';

export default function EDaakhilModal({ isOpen, onClose }) {
    if (!isOpen) return null;

    const steps = [
        {
            icon: <UserCheck size={20} className="text-neonBlue" />,
            title: "Register",
            desc: "Create an account on the e-Jagriti portal using your email and mobile number."
        },
        {
            icon: <FileText size={20} className="text-purple-400" />,
            title: "Draft Complaint",
            desc: "Use LawAssist to draft your complaint letter, then copy the details into the portal."
        },
        {
            icon: <Upload size={20} className="text-green-400" />,
            title: "Upload Docs",
            desc: "Upload your invoice, warranty card, and the complaint letter as evidence."
        },
        {
            icon: <CreditCard size={20} className="text-saffron" />,
            title: "Pay Fee",
            desc: "Pay the nominal court fee online (if applicable) to submit your case."
        }
    ];

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                />

                <motion.div
                    initial={{ scale: 0.9, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.9, opacity: 0, y: 20 }}
                    className="relative w-full max-w-lg bg-[#0a0a0a] border border-white/10 rounded-2xl shadow-2xl overflow-hidden"
                >
                    {/* Header */}
                    <div className="p-6 border-b border-white/10 flex justify-between items-center bg-gradient-to-r from-white/5 to-transparent">
                        <h2 className="text-xl font-bold text-white flex items-center gap-2">
                            <img src="https://edaakhil.nic.in/edaakhil/images/emblem-dark.png" alt="Gov" className="h-6 opacity-80" onError={(e) => e.target.style.display = 'none'} />
                            e-Jagriti Guide
                        </h2>
                        <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors text-gray-400 hover:text-white">
                            <X size={20} />
                        </button>
                    </div>

                    {/* Body */}
                    <div className="p-6 space-y-6">
                        <p className="text-gray-300 text-sm leading-relaxed">
                            **e-Jagriti** (formerly e-Daakhil) is the official government portal for filing consumer complaints online without visiting the court.
                        </p>

                        <div className="grid grid-cols-1 gap-4">
                            {steps.map((step, idx) => (
                                <div key={idx} className="flex items-start gap-4 p-3 rounded-xl bg-white/5 border border-white/5 hover:border-white/10 transition-colors">
                                    <div className="p-2 rounded-lg bg-black/40 border border-white/5">
                                        {step.icon}
                                    </div>
                                    <div>
                                        <h3 className="text-white font-medium text-sm">{step.title}</h3>
                                        <p className="text-gray-400 text-xs mt-1">{step.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="p-6 border-t border-white/10 bg-black/20 flex gap-3">
                        <button
                            onClick={onClose}
                            className="flex-1 py-3 rounded-xl border border-white/10 text-gray-300 hover:bg-white/5 transition-all text-sm font-medium"
                        >
                            Close
                        </button>
                        <button
                            onClick={() => window.open('https://e-jagriti.gov.in/', '_blank')}
                            className="flex-1 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white shadow-lg shadow-blue-500/20 transition-all text-sm font-medium flex items-center justify-center gap-2"
                        >
                            Visit Portal <ExternalLink size={16} />
                        </button>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}

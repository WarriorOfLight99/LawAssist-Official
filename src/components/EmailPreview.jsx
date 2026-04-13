import React from 'react';
import { X, Mail, Download, ExternalLink, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { generatePDF } from '../lib/pdfGenerator';

export default function EmailPreview({ isOpen, onClose, draft, emailDraft, recipient = "consumer.court@example.gov.in" }) {
    if (!isOpen) return null;

    const subject = emailDraft?.subject || "Formal Complaint regarding Consumer Rights Issue";
    const body = emailDraft?.body || draft.replace(/<[^>]*>/g, ''); // Strip HTML tags for email body

    const handleSendEmail = async () => {
        // 1. Trigger PDF Download
        try {
            const doc = await generatePDF(draft);
            doc.save('Complaint_Letter.pdf');
        } catch (e) {
            console.error("Error generating PDF for email:", e);
        }

        // 2. Open Email Client
        const mailtoLink = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        window.location.href = mailtoLink;

        // 3. Close modal after a short delay
        setTimeout(onClose, 2000);
    };

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            >
                <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    className="bg-[#0A0A0A] border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
                >
                    {/* Header */}
                    <div className="p-4 border-b border-white/10 flex items-center justify-between bg-white/5">
                        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                            <Mail size={20} className="text-neonBlue" />
                            Send via Email
                        </h3>
                        <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
                            <X size={20} />
                        </button>
                    </div>

                    {/* Content */}
                    <div className="p-6 space-y-6 overflow-y-auto custom-scrollbar">

                        {/* Step 1: Review */}
                        <div className="space-y-4">
                            <div className="space-y-1">
                                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">To</label>
                                <div className="p-3 rounded-lg bg-white/5 border border-white/10 text-gray-300 text-sm">
                                    {recipient}
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Subject</label>
                                <div className="p-3 rounded-lg bg-white/5 border border-white/10 text-white text-sm font-medium">
                                    {subject}
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Attachment</label>
                                <div className="p-3 rounded-lg bg-neonBlue/10 border border-neonBlue/20 flex items-center gap-3">
                                    <div className="w-8 h-8 rounded bg-neonBlue/20 flex items-center justify-center text-neonBlue">
                                        <Download size={16} />
                                    </div>
                                    <div className="flex-1">
                                        <p className="text-sm font-medium text-white">Complaint_Letter.pdf</p>
                                        <p className="text-xs text-neonBlue">Will be downloaded automatically</p>
                                    </div>
                                    <Check size={16} className="text-neonBlue" />
                                </div>
                            </div>
                        </div>

                        {/* Instructions */}
                        <div className="p-4 rounded-xl bg-saffron/10 border border-saffron/20">
                            <h4 className="text-saffron font-medium mb-2 flex items-center gap-2">
                                <ExternalLink size={16} />
                                Next Steps
                            </h4>
                            <ol className="list-decimal list-inside text-sm text-gray-300 space-y-1 ml-1">
                                <li>Click <strong>Open Email App</strong> below.</li>
                                <li>The PDF will download to your device.</li>
                                <li>Your email app will open with the text ready.</li>
                                <li><strong>Attach the downloaded PDF</strong> to the email manually.</li>
                            </ol>
                        </div>

                    </div>

                    {/* Footer */}
                    <div className="p-4 border-t border-white/10 bg-white/5">
                        <button
                            onClick={handleSendEmail}
                            className="w-full py-3 rounded-xl bg-gradient-to-r from-neonBlue to-blue-600 text-white font-medium shadow-lg shadow-neonBlue/20 hover:shadow-neonBlue/40 hover:scale-[1.02] transition-all duration-200 flex items-center justify-center gap-2"
                        >
                            Open Email App & Download PDF
                            <ExternalLink size={18} />
                        </button>
                    </div>

                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import KnowledgeBaseManager from '../components/KnowledgeBaseManager';
import { LogOut, Activity, Server, Shield, Key, UserPlus, Trash2, Save, AlertTriangle, TrendingUp, SearchX, Sliders } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function AdminDashboard() {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('overview');
    const [health, setHealth] = useState({ status: 'checking', message: 'Connecting...' });

    // Admin Management State
    const [admins, setAdmins] = useState([]);
    const [newAdminUser, setNewAdminUser] = useState('');
    const [newAdminPass, setNewAdminPass] = useState('');

    // Settings State
    const [apiKey, setApiKey] = useState('');
    const [sarvamApiKey, setSarvamApiKey] = useState('');

    // Advanced Config State
    const [geminiModel, setGeminiModel] = useState('gemini-2.5-flash');
    const [geminiTemp, setGeminiTemp] = useState(0.7);
    const [sarvamSpeaker, setSarvamSpeaker] = useState('anushka');
    const [sarvamPace, setSarvamPace] = useState(1.0);
    const [sarvamPitch, setSarvamPitch] = useState(0);
    const [sarvamLanguage, setSarvamLanguage] = useState('hi-IN');

    const [isSaving, setIsSaving] = useState(false);

    // Analytics State
    const [failedQueries, setFailedQueries] = useState([]);
    const [trends, setTrends] = useState([]);

    useEffect(() => {
        checkHealth();
        if (activeTab === 'admins') fetchAdmins();
        if (activeTab === 'settings') fetchSettings();
        if (activeTab === 'overview') {
            fetchFailedQueries();
            fetchTrends();
        }
    }, [activeTab]);

    const checkHealth = async () => {
        try {
            const start = Date.now();
            const { error } = await supabase.from('documents').select('count', { count: 'exact', head: true });
            const latency = Date.now() - start;

            if (error) throw error;
            setHealth({ status: 'online', message: `Operational (${latency}ms)` });
        } catch (err) {
            setHealth({ status: 'offline', message: 'Database Connection Failed' });
        }
    };

    const fetchAdmins = async () => {
        const { data } = await supabase.from('admins').select('*');
        if (data) setAdmins(data);
    };

    const fetchFailedQueries = async () => {
        const { data } = await supabase
            .from('failed_queries')
            .select('*')
            .order('timestamp', { ascending: false })
            .limit(5);
        if (data) setFailedQueries(data);
    };

    const fetchTrends = async () => {
        const { data } = await supabase
            .from('query_logs')
            .select('query_text')
            .order('timestamp', { ascending: false })
            .limit(50);

        if (data) {
            const words = data.map(d => d.query_text.toLowerCase()).join(' ').split(/\s+/);
            const stopWords = ['what', 'is', 'the', 'how', 'to', 'in', 'of', 'for', 'a', 'an', 'and', 'or', 'i', 'my', 'me'];
            const counts = {};
            words.forEach(w => {
                if (w.length > 3 && !stopWords.includes(w)) {
                    counts[w] = (counts[w] || 0) + 1;
                }
            });

            const sortedTrends = Object.entries(counts)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 6)
                .map(([tag, count]) => ({ tag, count }));

            setTrends(sortedTrends);
        }
    };

    const addAdmin = async () => {
        if (!newAdminUser || !newAdminPass) return;
        const { error } = await supabase.from('admins').insert({ username: newAdminUser, password: newAdminPass });
        if (!error) {
            setNewAdminUser('');
            setNewAdminPass('');
            fetchAdmins();
        } else {
            alert('Error adding admin: ' + error.message);
        }
    };

    const deleteAdmin = async (id) => {
        if (window.confirm('Are you sure?')) {
            await supabase.from('admins').delete().eq('id', id);
            fetchAdmins();
        }
    };

    const fetchSettings = async () => {
        const { data } = await supabase.from('settings').select('*');
        if (data) {
            const settings = data.reduce((acc, curr) => ({ ...acc, [curr.key]: curr.value }), {});
            if (settings.gemini_api_key) setApiKey(settings.gemini_api_key);
            if (settings.sarvam_api_key) setSarvamApiKey(settings.sarvam_api_key);
            if (settings.gemini_model) setGeminiModel(settings.gemini_model);
            if (settings.gemini_temp) setGeminiTemp(Number(settings.gemini_temp));
            if (settings.sarvam_speaker) setSarvamSpeaker(settings.sarvam_speaker);
            if (settings.sarvam_pace) setSarvamPace(Number(settings.sarvam_pace));
            if (settings.sarvam_pitch) setSarvamPitch(Number(settings.sarvam_pitch));
            if (settings.sarvam_language) setSarvamLanguage(settings.sarvam_language);
        }
    };

    const saveSettings = async () => {
        setIsSaving(true);
        const updates = [
            { key: 'gemini_api_key', value: apiKey },
            { key: 'sarvam_api_key', value: sarvamApiKey },
            { key: 'gemini_model', value: geminiModel },
            { key: 'gemini_temp', value: String(geminiTemp) },
            { key: 'sarvam_speaker', value: sarvamSpeaker },
            { key: 'sarvam_pace', value: String(sarvamPace) },
            { key: 'sarvam_pitch', value: String(sarvamPitch) },
            { key: 'sarvam_language', value: sarvamLanguage },
        ];

        const { error } = await supabase.from('settings').upsert(updates, { onConflict: 'key' });

        setIsSaving(false);
        if (error) alert('Error saving settings: ' + error.message);
        else alert('Settings saved!');
    };

    const handleLogout = () => {
        localStorage.removeItem('isAdmin');
        navigate('/admin/login');
    };

    return (
        <div className="min-h-screen bg-deepBlack text-white font-sans flex">
            {/* Sidebar */}
            <div className="w-64 border-r border-white/10 bg-black/40 backdrop-blur-xl flex flex-col">
                <div className="p-6 border-b border-white/10">
                    <div className="flex items-center gap-2">
                        <Shield className="text-neonBlue" size={24} />
                        <h1 className="text-lg font-bold tracking-wider">LAW<span className="text-neonBlue">ASSIST</span></h1>
                    </div>
                </div>

                <nav className="flex-1 p-4 space-y-2">
                    <button
                        onClick={() => setActiveTab('overview')}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'overview' ? 'bg-neonBlue/20 text-neonBlue border border-neonBlue/30' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}
                    >
                        <Activity size={20} /> Overview
                    </button>
                    <button
                        onClick={() => setActiveTab('admins')}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'admins' ? 'bg-neonBlue/20 text-neonBlue border border-neonBlue/30' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}
                    >
                        <UserPlus size={20} /> Manage Admins
                    </button>
                    <button
                        onClick={() => setActiveTab('settings')}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'settings' ? 'bg-neonBlue/20 text-neonBlue border border-neonBlue/30' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}
                    >
                        <Sliders size={20} /> Configuration
                    </button>
                </nav>

                <div className="p-4 border-t border-white/10">
                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-4 py-3 rounded-xl text-red-400 hover:bg-red-500/10 transition-colors"
                    >
                        <LogOut size={20} /> Logout
                    </button>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 p-8 overflow-y-auto">

                {activeTab === 'overview' && (
                    <div className="space-y-8">
                        {/* Stats Row */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="bg-white/5 border border-white/10 p-6 rounded-2xl">
                                <div className="flex items-center gap-4 mb-4">
                                    <div className={`p-3 rounded-lg ${health.status === 'online' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                                        <Activity size={24} />
                                    </div>
                                    <div>
                                        <h3 className="text-gray-400 text-sm">System Status</h3>
                                        <p className="text-xl font-bold text-white capitalize">{health.status}</p>
                                    </div>
                                </div>
                                <div className="text-xs text-gray-400">{health.message}</div>
                            </div>

                            <div className="bg-white/5 border border-white/10 p-6 rounded-2xl">
                                <div className="flex items-center gap-4 mb-4">
                                    <div className="p-3 bg-blue-500/20 rounded-lg text-blue-400">
                                        <Server size={24} />
                                    </div>
                                    <div>
                                        <h3 className="text-gray-400 text-sm">Database Connection</h3>
                                        <p className="text-xl font-bold text-white">Supabase</p>
                                    </div>
                                </div>
                                <div className="text-xs text-green-400">Connected to project</div>
                            </div>
                        </div>

                        {/* Knowledge Base */}
                        <div className="h-[500px]">
                            <KnowledgeBaseManager isOpen={true} inline={true} />
                        </div>

                        {/* New Features Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Failed Query Inspector (Real) */}
                            <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                                <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                                    <SearchX className="text-red-400" size={20} /> Failed Query Inspector
                                </h3>
                                <div className="space-y-3">
                                    {failedQueries.length === 0 ? (
                                        <p className="text-gray-500 text-sm text-center py-4">No failed queries recorded yet.</p>
                                    ) : (
                                        failedQueries.map((item) => (
                                            <div key={item.id} className="p-3 bg-black/30 rounded-lg border border-white/5">
                                                <p className="text-sm text-white font-medium">"{item.query_text}"</p>
                                                <p className="text-xs text-red-400 mt-1">Reason: {item.reason}</p>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>

                            {/* Legal Trend Watch (Real) */}
                            <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                                <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                                    <TrendingUp className="text-green-400" size={20} /> Legal Trend Watch
                                </h3>
                                <div className="flex flex-wrap gap-2">
                                    {trends.length === 0 ? (
                                        <p className="text-gray-500 text-sm text-center w-full py-4">No trends data available yet.</p>
                                    ) : (
                                        trends.map((t, i) => (
                                            <span key={i} className="px-3 py-1 rounded-full bg-white/10 text-xs text-gray-300 border border-white/5">
                                                #{t.tag}
                                            </span>
                                        ))
                                    )}
                                </div>
                                {trends.length > 0 && (
                                    <div className="mt-6 h-32 flex items-end justify-between gap-2">
                                        {trends.map((t, i) => {
                                            const max = Math.max(...trends.map(tr => tr.count));
                                            const height = (t.count / max) * 100;
                                            return (
                                                <div key={i} className="w-full bg-neonBlue/20 rounded-t-lg relative group" title={`${t.count} queries`}>
                                                    <div
                                                        className="absolute bottom-0 left-0 right-0 bg-neonBlue rounded-t-lg transition-all duration-500 group-hover:bg-blue-400"
                                                        style={{ height: `${height}%` }}
                                                    ></div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'admins' && (
                    <div className="max-w-2xl mx-auto space-y-8">
                        <h2 className="text-2xl font-bold text-white">Manage Administrators</h2>

                        {/* Add Admin Form */}
                        <div className="bg-white/5 border border-white/10 p-6 rounded-2xl">
                            <h3 className="text-lg font-bold text-white mb-4">Add New Admin</h3>
                            <div className="flex gap-4">
                                <input
                                    type="text"
                                    placeholder="Username"
                                    value={newAdminUser}
                                    onChange={(e) => setNewAdminUser(e.target.value)}
                                    className="flex-1 bg-black/30 border border-white/10 rounded-lg px-4 py-2 text-white focus:border-neonBlue outline-none"
                                />
                                <input
                                    type="password"
                                    placeholder="Password"
                                    value={newAdminPass}
                                    onChange={(e) => setNewAdminPass(e.target.value)}
                                    className="flex-1 bg-black/30 border border-white/10 rounded-lg px-4 py-2 text-white focus:border-neonBlue outline-none"
                                />
                                <button
                                    onClick={addAdmin}
                                    className="bg-neonBlue hover:bg-blue-600 text-white px-6 py-2 rounded-lg font-bold transition-colors"
                                >
                                    Add
                                </button>
                            </div>
                        </div>

                        {/* Admin List */}
                        <div className="space-y-4">
                            {admins.map(admin => (
                                <div key={admin.id} className="bg-white/5 border border-white/10 p-4 rounded-xl flex justify-between items-center">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center font-bold text-lg">
                                            {admin.username[0].toUpperCase()}
                                        </div>
                                        <div>
                                            <p className="font-bold text-white">{admin.username}</p>
                                            <p className="text-xs text-gray-400">ID: {admin.id.slice(0, 8)}...</p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => deleteAdmin(admin.id)}
                                        className="text-red-400 hover:text-red-300 p-2 hover:bg-red-500/10 rounded-lg transition-colors"
                                    >
                                        <Trash2 size={20} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {activeTab === 'settings' && (
                    <div className="max-w-2xl mx-auto space-y-8">
                        <h2 className="text-2xl font-bold text-white">System Configuration</h2>

                        <div className="bg-white/5 border border-white/10 p-6 rounded-2xl space-y-8">
                            <div className="flex items-center gap-3 text-yellow-400 bg-yellow-500/10 p-4 rounded-xl border border-yellow-500/20">
                                <AlertTriangle size={24} />
                                <p className="text-sm">Warning: Changes here affect the live application immediately.</p>
                            </div>

                            {/* API Keys Section */}
                            <div className="space-y-4">
                                <h3 className="text-lg font-bold text-neonBlue border-b border-white/10 pb-2">API Credentials</h3>
                                <div>
                                    <label className="block text-gray-400 text-sm mb-2">Gemini API Key</label>
                                    <div className="relative">
                                        <Key className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                                        <input
                                            type="password"
                                            value={apiKey}
                                            onChange={(e) => setApiKey(e.target.value)}
                                            className="w-full bg-black/30 border border-white/10 rounded-lg py-3 pl-10 pr-4 text-white focus:outline-none focus:border-neonBlue transition-colors font-mono"
                                            placeholder="Enter Gemini API key"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-gray-400 text-sm mb-2">Sarvam API Key</label>
                                    <div className="relative">
                                        <Key className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                                        <input
                                            type="password"
                                            value={sarvamApiKey}
                                            onChange={(e) => setSarvamApiKey(e.target.value)}
                                            className="w-full bg-black/30 border border-white/10 rounded-lg py-3 pl-10 pr-4 text-white focus:outline-none focus:border-neonBlue transition-colors font-mono"
                                            placeholder="Enter Sarvam API key"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Gemini Config Section */}
                            <div className="space-y-4">
                                <h3 className="text-lg font-bold text-neonBlue border-b border-white/10 pb-2">Gemini Model Settings</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-gray-400 text-sm mb-2">Model Name</label>
                                        <input
                                            type="text"
                                            value={geminiModel}
                                            onChange={(e) => setGeminiModel(e.target.value)}
                                            className="w-full bg-black/30 border border-white/10 rounded-lg py-3 px-4 text-white focus:outline-none focus:border-neonBlue transition-colors"
                                            placeholder="e.g., gemini-2.0-flash"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-gray-400 text-sm mb-2">Temperature (0.0 - 1.0)</label>
                                        <input
                                            type="number"
                                            step="0.1"
                                            min="0"
                                            max="1"
                                            value={geminiTemp}
                                            onChange={(e) => setGeminiTemp(e.target.value)}
                                            className="w-full bg-black/30 border border-white/10 rounded-lg py-3 px-4 text-white focus:outline-none focus:border-neonBlue transition-colors"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Sarvam Config Section */}
                            <div className="space-y-4">
                                <h3 className="text-lg font-bold text-neonBlue border-b border-white/10 pb-2">Sarvam Voice Settings</h3>
                                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                    <div>
                                        <label className="block text-gray-400 text-sm mb-2">Language</label>
                                        <select
                                            value={sarvamLanguage}
                                            onChange={(e) => setSarvamLanguage(e.target.value)}
                                            className="w-full bg-black/30 border border-white/10 rounded-lg py-3 px-4 text-white focus:outline-none focus:border-neonBlue transition-colors appearance-none"
                                        >
                                            <option value="en-IN">English (India)</option>
                                            <option value="hi-IN">Hindi</option>
                                            <option value="bn-IN">Bengali</option>
                                            <option value="te-IN">Telugu</option>
                                            <option value="ta-IN">Tamil</option>
                                            <option value="mr-IN">Marathi</option>
                                            <option value="gu-IN">Gujarati</option>
                                            <option value="kn-IN">Kannada</option>
                                            <option value="ml-IN">Malayalam</option>
                                            <option value="pa-IN">Punjabi</option>
                                            <option value="or-IN">Odia</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-gray-400 text-sm mb-2">Speaker ID</label>
                                        <input
                                            type="text"
                                            value={sarvamSpeaker}
                                            onChange={(e) => setSarvamSpeaker(e.target.value)}
                                            className="w-full bg-black/30 border border-white/10 rounded-lg py-3 px-4 text-white focus:outline-none focus:border-neonBlue transition-colors"
                                            placeholder="e.g., anushka"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-gray-400 text-sm mb-2">Pace (0.5 - 2.0)</label>
                                        <input
                                            type="number"
                                            step="0.1"
                                            min="0.5"
                                            max="2.0"
                                            value={sarvamPace}
                                            onChange={(e) => setSarvamPace(e.target.value)}
                                            className="w-full bg-black/30 border border-white/10 rounded-lg py-3 px-4 text-white focus:outline-none focus:border-neonBlue transition-colors"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-gray-400 text-sm mb-2">Pitch (-10 to 10)</label>
                                        <input
                                            type="number"
                                            step="1"
                                            min="-10"
                                            max="10"
                                            value={sarvamPitch}
                                            onChange={(e) => setSarvamPitch(e.target.value)}
                                            className="w-full bg-black/30 border border-white/10 rounded-lg py-3 px-4 text-white focus:outline-none focus:border-neonBlue transition-colors"
                                        />
                                    </div>
                                </div>
                            </div>

                            <button
                                onClick={saveSettings}
                                disabled={isSaving}
                                className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-lg transition-all flex items-center justify-center gap-2 mt-6"
                            >
                                {isSaving ? 'Saving...' : <><Save size={20} /> Save Configuration</>}
                            </button>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
}

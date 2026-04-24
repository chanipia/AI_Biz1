import React, { useState, useEffect, useRef } from 'react';
import {
    Shield, Upload, FileCheck, AlertTriangle, ChevronRight,
    LayoutDashboard, Settings, LogOut, CheckCircle2,
    Search, Bell, Filter, Download, ExternalLink, Activity,
    Database, Cpu, Globe, Lock, Loader2, X, AlertCircle,
    Mic, Copy
} from 'lucide-react';
import { analyzeRegulationDoc, transcribeAudio } from './services/gemini';

const AUDIO_EXTENSIONS = ['m4a', 'mp3', 'mp4', 'wav', 'webm', 'ogg', 'aac', 'flac'];
const isAudioFile = (file: File): boolean => {
    if (file.type && file.type.startsWith('audio/')) return true;
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    return AUDIO_EXTENSIONS.includes(ext);
};

// --- Global Components ---
const StatCard = ({ title, value, icon, color, trend }) => (
    <div className="glass-morphism p-6 flex flex-col gap-4 border-b-2 border-primary-500/20 hover:border-primary-500 transition-all duration-500 group shadow-2xl shadow-black/20">
        <div className="flex justify-between items-center">
            <div className={`p-4 rounded-2xl bg-${color}-500/10 text-${color}-400 group-hover:bg-${color}-500 group-hover:text-white transition-all duration-500`}>
                {React.cloneElement(icon, { size: 28 })}
            </div>
            {trend && <span className="text-[11px] font-black text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full tracking-wider shadow-inner">{trend}</span>}
        </div>
        <div>
            <p className="text-emerald-500/50 text-[10px] font-black uppercase tracking-[0.2em] mb-1">{title}</p>
            <h3 className="text-4xl font-black tracking-tighter text-white">{value}</h3>
        </div>
    </div>
);

const ConnectionBadge = ({ status }) => (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/40 border border-white/5">
        <div className={`w-2 h-2 rounded-full animate-pulse ${status === 'online' ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : 'bg-red-500'}`}></div>
        <span className="text-[10px] font-bold text-emerald-400/80 uppercase tracking-tighter">Server Connected</span>
    </div>
);

// --- Simple Result View ---
const AnalysisResultOverlay = ({ data, onClose }) => (
    <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in duration-300">
        <div className="glass-morphism w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col border border-white/10 shadow-[0_0_50px_rgba(16,185,129,0.2)]">
            <div className="p-8 border-b border-white/5 flex justify-between items-center bg-white/5">
                <div className="flex items-center gap-4">
                    <div className="bg-primary-600 p-2 rounded-xl"><FileCheck className="text-white" /></div>
                    <h2 className="text-2xl font-black italic tracking-tight text-white">AI Compliance Diagnosis</h2>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors"><X size={24} className="text-emerald-500" /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-10 space-y-10 custom-scrollbar">
                <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="glass-morphism p-8 border border-white/5 flex flex-col items-center justify-center text-center">
                        <p className="text-xs font-black text-emerald-500/40 uppercase mb-4">Risk Level</p>
                        <div className="text-5xl font-black text-primary-400 mb-2">{data.riskScore}%</div>
                        <div className="px-4 py-1.5 bg-emerald-500/10 text-emerald-400 rounded-full text-xs font-black uppercase">{data.tier || 'Standard AI'}</div>
                    </div>
                    <div className="glass-morphism p-8 border border-white/5 space-y-4">
                        <p className="text-xs font-black text-emerald-500/40 uppercase">Executive Summary</p>
                        <p className="text-lg font-bold leading-relaxed text-emerald-100">{data.summary}</p>
                    </div>
                </section>

                <section>
                    <h3 className="text-xl font-black mb-6 flex items-center gap-2">
                        <AlertCircle size={20} className="text-primary-500" /> 핵심 체크리스트
                    </h3>
                    <div className="space-y-4">
                        {data.checklist && data.checklist.map((item, i) => (
                            <div key={i} className="glass-morphism p-6 border border-white/5 flex items-start gap-5 hover:bg-white/5 transition-all">
                                <div className={`mt-1 h-2 w-2 rounded-full shrink-0 ${item.status === '위반' ? 'bg-red-500 shadow-[0_0_10px_red]' : 'bg-emerald-500 shadow-[0_0_10px_#10b981]'}`}></div>
                                <div className="flex-1">
                                    <div className="flex justify-between mb-1">
                                        <span className="font-bold text-white text-lg">{item.item}</span>
                                        <span className={`text-[10px] font-black px-2 py-0.5 rounded ${item.risk === 'High' ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'}`}>{item.risk} RISK</span>
                                    </div>
                                    <p className="text-sm text-emerald-100/40 leading-relaxed font-medium">{item.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </div>

            <div className="p-8 bg-black/40 border-t border-white/5 flex justify-end gap-4">
                <button onClick={onClose} className="px-8 py-3 rounded-xl font-black text-emerald-500 hover:text-white transition-colors">닫기</button>
                <button className="bg-primary-600 hover:bg-primary-500 text-white px-10 py-3 rounded-xl font-black shadow-xl shadow-primary-900/40 transition-all flex items-center gap-2">
                    <Download size={18} /> 정식 PDF 리포트 다운로드
                </button>
            </div>
        </div>
    </div>
);

// --- Transcript View ---
const TranscriptOverlay = ({ fileName, transcript, isAnalyzing, onAnalyze, onClose }) => {
    const [copied, setCopied] = useState(false);
    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(transcript);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch (e) {
            console.error(e);
        }
    };
    return (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in duration-300">
            <div className="glass-morphism w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col border border-white/10 shadow-[0_0_50px_rgba(16,185,129,0.2)]">
                <div className="p-8 border-b border-white/5 flex justify-between items-center bg-white/5">
                    <div className="flex items-center gap-4">
                        <div className="bg-primary-600 p-2 rounded-xl"><Mic className="text-white" /></div>
                        <div>
                            <h2 className="text-2xl font-black italic tracking-tight text-white">Audio Transcript</h2>
                            <p className="text-[10px] font-black text-emerald-500/40 uppercase tracking-widest mt-1 truncate max-w-md">{fileName}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors"><X size={24} className="text-emerald-500" /></button>
                </div>

                <div className="flex-1 overflow-y-auto p-10 custom-scrollbar">
                    <pre className="whitespace-pre-wrap break-words text-emerald-100 leading-relaxed font-sans text-base">{transcript}</pre>
                </div>

                <div className="p-8 bg-black/40 border-t border-white/5 flex flex-wrap justify-end gap-4">
                    <button onClick={handleCopy} className="px-6 py-3 rounded-xl font-black text-emerald-400 hover:text-white hover:bg-white/5 transition-colors flex items-center gap-2 border border-white/5">
                        <Copy size={18} /> {copied ? '복사됨' : '전사 복사'}
                    </button>
                    <button onClick={onClose} className="px-6 py-3 rounded-xl font-black text-emerald-500 hover:text-white transition-colors">닫기</button>
                    <button
                        onClick={onAnalyze}
                        disabled={isAnalyzing}
                        className="bg-primary-600 hover:bg-primary-500 disabled:bg-white/10 text-white px-8 py-3 rounded-xl font-black shadow-xl shadow-primary-900/40 transition-all flex items-center gap-2"
                    >
                        {isAnalyzing ? <Loader2 size={18} className="animate-spin" /> : <FileCheck size={18} />}
                        {isAnalyzing ? '분석 중...' : '이 전사로 규제 분석'}
                    </button>
                </div>
            </div>
        </div>
    );
};

// --- Main App Root ---
export default function App() {
    const [activeTab, setActiveTab] = useState('dashboard');
    const [init, setInit] = useState(false);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [isTranscribing, setIsTranscribing] = useState(false);
    const [analysisResult, setAnalysisResult] = useState(null);
    const [transcript, setTranscript] = useState<{ fileName: string; text: string } | null>(null);
    const fileInputRef = useRef(null);

    useEffect(() => {
        setTimeout(() => setInit(true), 500);
    }, []);

    const handleFileUpload = async (event) => {
        const file = event.target.files[0];
        event.target.value = '';
        if (!file) return;

        if (isAudioFile(file)) {
            setIsTranscribing(true);
            try {
                const text = await transcribeAudio(file);
                setTranscript({ fileName: file.name, text });
            } catch (error) {
                alert("오디오 전사 중 오류가 발생했습니다. API 키 설정을 확인해 주세요.");
                console.error(error);
            } finally {
                setIsTranscribing(false);
            }
            return;
        }

        setIsAnalyzing(true);

        // 이 예제에서는 텍스트 파일이나 모의 텍스트를 처리합니다.
        // 실제 운영시에는 pdfjs-dist 등으로 PDF 텍스트를 추출합니다.
        const mockText = `
      본 시스템은 자율주행 드론을 활용한 도심지 안면 인식 보안 서비스입니다.
      생체 정보를 실시간으로 수집하여 클라우드 서버에 전송하며,
      잠재적 범죄 도주자를 자동으로 식별하여 추적하는 기능을 포함합니다.
      사용자의 명시적 동의 없이 공공장소에서 상시 모니터링을 수행합니다.
    `;

        try {
            // 실제 API 호출 (Gemini 서비스 연동)
            const result = await analyzeRegulationDoc(file.name + " " + mockText);
            setAnalysisResult(result);
        } catch (error) {
            alert("AI 분석 중 오류가 발생했습니다. API 키 설정을 확인해 주세요.");
            console.error(error);
        } finally {
            setIsAnalyzing(false);
        }
    };

    const handleAnalyzeTranscript = async () => {
        if (!transcript) return;
        setIsAnalyzing(true);
        try {
            const result = await analyzeRegulationDoc(transcript.text);
            setAnalysisResult(result);
            setTranscript(null);
        } catch (error) {
            alert("AI 분석 중 오류가 발생했습니다. API 키 설정을 확인해 주세요.");
            console.error(error);
        } finally {
            setIsAnalyzing(false);
        }
    };

    if (!init) return <div className="min-h-screen bg-[#022c22] flex flex-col items-center justify-center gap-8">
        <div className="w-16 h-16 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="font-black text-emerald-400 uppercase tracking-[0.5em] text-sm italic">Initializing Unicorn Guard...</p>
    </div>;

    return (
        <div className="min-h-screen bg-[#022c22] text-[#ecfdf5] flex font-sans selection:bg-primary-500/40 tracking-tight overflow-hidden">

            {analysisResult && <AnalysisResultOverlay data={analysisResult} onClose={() => setAnalysisResult(null)} />}
            {transcript && (
                <TranscriptOverlay
                    fileName={transcript.fileName}
                    transcript={transcript.text}
                    isAnalyzing={isAnalyzing}
                    onAnalyze={handleAnalyzeTranscript}
                    onClose={() => setTranscript(null)}
                />
            )}

            <nav className="w-80 bg-black/40 backdrop-blur-3xl border-r border-white/5 flex flex-col shadow-3xl z-50">
                <div className="p-10 pb-16">
                    <div className="flex items-center gap-4 group cursor-pointer hover:scale-[1.02] transition-transform duration-500">
                        <div className="bg-primary-600 p-3.5 rounded-[22px] shadow-3xl shadow-primary-900/60 rotate-2 group-hover:rotate-0 transition-all duration-500">
                            <Shield size={32} className="text-white fill-white/10" />
                        </div>
                        <div>
                            <h1 className="text-3xl font-black tracking-tighter bg-gradient-to-r from-white to-emerald-400 bg-clip-text text-transparent italic">Unicorn Guard</h1>
                            <p className="text-[10px] font-bold text-emerald-500/40 tracking-[0.4em] uppercase ml-1">AI Compliance v.2.6</p>
                        </div>
                    </div>
                </div>

                <div className="flex-1 px-6 space-y-4">
                    <NavItem active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} icon={<LayoutDashboard />} label="대시보드" />
                    <NavItem active={activeTab === 'reports'} onClick={() => setActiveTab('reports')} icon={<FileCheck />} label="분석 리포트" />
                    <NavItem active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} icon={<Settings />} label="설정 센터" />
                </div>

                <div className="p-6 mt-auto">
                    <div className="glass-morphism p-6 mb-6 border border-emerald-500/10 group cursor-default">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-[20px] bg-gradient-to-br from-primary-400 to-primary-800 shadow-2xl flex items-center justify-center font-black text-lg">HG</div>
                            <div className="overflow-hidden text-white">
                                <p className="font-black text-base truncate">홍길동 님</p>
                                <p className="text-[10px] text-emerald-500/50 font-black uppercase tracking-widest truncate">Unicorn Candidate</p>
                            </div>
                        </div>
                    </div>
                    <button className="w-full flex items-center justify-center gap-3 px-8 py-5 text-red-400/50 hover:text-red-400 transition-all rounded-[24px] hover:bg-red-500/5 font-black text-sm border border-transparent hover:border-red-500/10">
                        <LogOut size={22} />
                        <span className="tracking-widest uppercase italic">Exit System</span>
                    </button>
                </div>
            </nav>

            <div className="flex-1 flex flex-col h-screen overflow-y-auto custom-scrollbar">
                <header className="sticky top-0 z-40 px-16 py-8 flex justify-between items-center backdrop-blur-2xl bg-[#022c22]/10 pointer-events-none">
                    <div className="pointer-events-auto">
                        <div className="flex items-center gap-3 px-5 py-2.5 rounded-2xl bg-black/40 border border-white/5 shadow-inner group hover:border-emerald-500/30 transition-all">
                            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_15px_#10b981]"></div>
                            <span className="text-[11px] font-black text-emerald-400 uppercase tracking-widest italic group-hover:text-white transition-colors">Server Operational Status: ACTIVE</span>
                        </div>
                    </div>
                    <div className="flex items-center gap-8 pointer-events-auto">
                        <div className="hidden lg:flex items-center gap-2 group">
                            <Bell size={20} className="text-emerald-500/50 group-hover:text-primary-400 transition-colors" />
                            <span className="text-xs font-black text-emerald-500/30 group-hover:text-emerald-200 transition-all text-white">3 ALERTS</span>
                        </div>
                        <div className="h-10 w-[1px] bg-white/5 hidden lg:block"></div>
                        <div className="text-right">
                            <p className="text-[10px] font-black text-emerald-500/20 uppercase tracking-[0.3em] mb-1">System Time</p>
                            <p className="text-sm font-black text-emerald-100 italic">{new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}</p>
                        </div>
                    </div>
                </header>

                <main className="flex-1 px-16 pb-20 max-w-7xl">
                    {activeTab === 'dashboard' && (
                        <div className="space-y-12 animate-in fade-in slide-in-from-bottom-6 duration-1000">
                            <section className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                <StatCard title="Total Analysis" value="142" icon={<Database />} color="blue" trend="+24.1%" />
                                <StatCard title="Compliance" value="98.4%" icon={<CheckCircle2 />} color="emerald" trend="Optimal" />
                                <StatCard title="Risk Points" value="0" icon={<AlertTriangle />} color="red" trend="Safe" />
                            </section>

                            <section className="glass-morphism p-16 relative overflow-hidden group border border-white/5">
                                <div className="absolute inset-0 bg-gradient-to-br from-primary-600/5 to-transparent opacity-50"></div>
                                <div className="relative z-10 flex flex-col items-center text-center">
                                    <div className={`w-24 h-24 bg-primary-600/20 rounded-[32px] flex items-center justify-center text-primary-400 mb-8 shadow-3xl shadow-primary-900/40 group-hover:scale-110 group-hover:rotate-3 transition-all duration-700 ${(isAnalyzing || isTranscribing) ? 'animate-bounce' : ''}`}>
                                        {(isAnalyzing || isTranscribing) ? <Loader2 size={48} className="animate-spin" /> : <Upload size={48} />}
                                    </div>
                                    <h3 className="text-3xl font-black mb-4 tracking-tight text-white">
                                        {isTranscribing
                                            ? "AI가 오디오를 전사 중입니다..."
                                            : isAnalyzing
                                                ? "AI 인공지능이 문서를 해독 중입니다..."
                                                : "문서 분석 엔진 가동 (AI Mode)"}
                                    </h3>
                                    <p className="text-emerald-100/40 max-w-lg mx-auto mb-10 text-lg font-light leading-relaxed">
                                        AI Act 준수 여부를 <span className="text-primary-400 font-bold">Gemini 1.5 Pro</span>가 정밀 분석합니다.<br />
                                        PDF 문서 또는 음성 파일(m4a, mp3, wav 등)을 업로드하여 즉시 결과를 확인하세요.
                                    </p>

                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        className="hidden"
                                        accept=".pdf,.txt,.docx,.m4a,.mp3,.mp4,.wav,.webm,.ogg,.aac,.flac,audio/*"
                                        onChange={handleFileUpload}
                                    />

                                    <div className="flex flex-wrap justify-center gap-6">
                                        <button
                                            onClick={() => fileInputRef.current.click()}
                                            disabled={isAnalyzing || isTranscribing}
                                            className="bg-primary-600 hover:bg-primary-500 disabled:bg-white/10 text-white px-12 py-5 rounded-2xl font-black text-lg transition-all shadow-2xl shadow-primary-900/60 hover:-translate-y-1 active:translate-y-0"
                                        >
                                            {isTranscribing ? "전사 중..." : isAnalyzing ? "분석 중..." : "문서 · 음성 업로드"}
                                        </button>
                                        <button className="bg-white/5 hover:bg-white/10 text-emerald-100 px-12 py-5 rounded-2xl font-black text-lg transition-all border border-white/5 hover:border-white/10">
                                            샘플 결과 보기
                                        </button>
                                    </div>
                                </div>
                            </section>

                            <RecentReports />
                        </div>
                    )}
                    {/* ... (기타 페이지 유지) ... */}
                </main>
            </div>
        </div>
    );
}

const RecentReports = () => (
    <section>
        <div className="flex items-center gap-3 mb-8">
            <Activity size={20} className="text-primary-500" />
            <h4 className="text-xl font-black tracking-tight uppercase text-white">실시간 분석 리포트 현황</h4>
        </div>
        <div className="grid grid-cols-1 gap-6 text-white">
            {[1, 2, 3].map(i => (
                <div key={i} className="glass-morphism p-8 flex flex-col md:flex-row items-center justify-between gap-8 group hover:bg-white/5 transition-all border border-white/5">
                    <div className="flex items-center gap-6">
                        <div className="w-16 h-16 bg-black/40 rounded-2xl flex items-center justify-center text-primary-400 group-hover:scale-110 transition-transform shadow-xl">
                            <Shield size={32} />
                        </div>
                        <div>
                            <h5 className="font-black text-xl mb-1 group-hover:translate-x-1 transition-transform">Alpha_System_Audit_v{i}.pdf</h5>
                            <p className="text-xs font-bold text-emerald-500/40 tracking-widest">2026.02.05 · KR_GOV_UNICORN_BRIDGE · CONFIRMED</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-10 w-full md:w-auto">
                        <div className="text-right">
                            <p className="text-[10px] font-black text-emerald-500/30 uppercase mb-2 tracking-widest">Compliance Score</p>
                            <div className="flex items-center gap-4">
                                <span className="text-2xl font-black text-primary-400 italic">96.%</span>
                                <div className="w-32 h-2 bg-white/5 rounded-full overflow-hidden shadow-inner">
                                    <div className="w-[96%] h-full bg-gradient-to-r from-emerald-600 to-emerald-400 shadow-[0_0_15px_#10b981]"></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    </section>
);

function NavItem({ active, onClick, icon, label }) {
    return (
        <button
            onClick={onClick}
            className={`w-full flex items-center gap-4 px-8 py-5 rounded-[26px] transition-all duration-700 relative group font-black text-base italic tracking-tight ${active
                    ? 'bg-primary-600 text-white shadow-[0_30px_60px_-15px_rgba(5,150,105,0.4)] translate-x-2'
                    : 'text-emerald-500/30 hover:text-emerald-300 hover:bg-white/5'
                }`}
        >
            <span className={`${active ? "opacity-100 scale-110" : "opacity-30 group-hover:opacity-100 transition-all"} duration-500`}>
                {React.cloneElement(icon, { size: 24 })}
            </span>
            <span>{label}</span>
            {active && <div className="absolute left-3 w-1.5 h-6 bg-white rounded-full shadow-[0_0_15px_white] animate-in slide-in-from-left duration-500"></div>}
        </button>
    );
}

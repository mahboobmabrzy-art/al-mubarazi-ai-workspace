import React, { useState } from 'react';
import { GITHUB_REPO_FILES } from '../data/githubRepositoryFiles';
import { GitHubFile } from '../types';
import {
  GitBranch,
  Copy,
  Check,
  Terminal,
  FileCode,
  Download,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Cpu,
  Layers,
  Sparkles
} from 'lucide-react';

export const GitHubAutomationHub: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<GitHubFile>(GITHUB_REPO_FILES[0]);
  const [copiedFile, setCopiedFile] = useState(false);
  const [copiedCommands, setCopiedCommands] = useState(false);
  const [githubUsername, setGithubUsername] = useState('mahboobmabrzy');
  const [repoName, setRepoName] = useState('almubarazi-whatsapp-agent');

  const handleCopyFileContent = () => {
    navigator.clipboard.writeText(selectedFile.content);
    setCopiedFile(true);
    setTimeout(() => setCopiedFile(false), 2000);
  };

  const gitCommands = `# 1. الانتقال إلى مجلد المشروع وتهيئة مستودع Git
cd ${repoName}
git init

# 2. إنشاء وتجهيز ملفات البيئة
cat << 'EOF' > .gitignore
venv/
__pycache__/
.env
*.log
EOF

# 3. إضافة جميع الملفات وتسجيل أول Commit
git add .
git commit -m "الإصدار الأول: وكيل المبرزي للبصريات والسمعيات (WhatsApp Cloud API + OCR + CI/CD)"

# 4. ربط المستودع الجديد بحساب GitHub
git branch -M main
git remote add origin https://github.com/${githubUsername}/${repoName}.git

# 5. رفع الكود إلى GitHub
git push -u origin main`;

  const handleCopyCommands = () => {
    navigator.clipboard.writeText(gitCommands);
    setCopiedCommands(true);
    setTimeout(() => setCopiedCommands(false), 2000);
  };

  const handleDownloadAllAsZipScript = () => {
    // Generate a single executable shell script that creates all files locally
    let scriptContent = `#!/bin/bash\n# مولد ملفات مشروع وكيل المبرزي للبصريات والسمعيات تلقائياً\nmkdir -p ${repoName}/.github/workflows\ncd ${repoName}\n\n`;

    GITHUB_REPO_FILES.forEach((f) => {
      scriptContent += `cat << 'EOF' > ${f.path}\n${f.content}\nEOF\n\n`;
    });

    scriptContent += `echo "✅ تم إنشاء كافة ملفات وكيل المبرزي بنجاح!"\n`;

    const blob = new Blob([scriptContent], { type: 'text/x-sh' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `setup_${repoName}.sh`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="py-6 px-4 max-w-7xl mx-auto space-y-8">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-teal-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <GitBranch className="w-3.5 h-3.5" />
            مركز التطوير والتثبيت على GitHub وأتمتة النشر السحابي (CI/CD)
          </div>
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-white tracking-tight">
            مستودع GitHub الجاهز والأتمتة السحابية لوكيل المبرزي
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            كود بايثون متكامل (Flask + Meta Cloud API + OCR + صوت) جاهز للرفع المباشر إلى حسابك على GitHub، مع حاوية Docker وأتمتة GitHub Actions للتشغيل 24/7 دون توقف.
          </p>
        </div>

        <button
          onClick={handleDownloadAllAsZipScript}
          className="px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center gap-2 transition-colors shadow-sm shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>تنزيل سكربت التوليد التلقائي (.sh)</span>
        </button>
      </div>

      {/* GitHub Repository Quick Settings */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-5">
        <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3 flex items-center gap-2">
          <Terminal className="w-4 h-4 text-teal-400" />
          تخصيص بيانات مستودع GitHub الخاص بك:
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block text-slate-400 mb-1">اسم المستخدم على GitHub (Username):</label>
            <input
              type="text"
              value={githubUsername}
              onChange={(e) => setGithubUsername(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono-numbers focus:outline-none focus:border-teal-500"
              placeholder="username"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">اسم المستودع (Repository Name):</label>
            <input
              type="text"
              value={repoName}
              onChange={(e) => setRepoName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono-numbers focus:outline-none focus:border-teal-500"
              placeholder="almubarazi-whatsapp-agent"
            />
          </div>
        </div>
      </div>

      {/* Step-by-Step Terminal Commands */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-rose-500"></div>
            <div className="w-3 h-3 rounded-full bg-amber-500"></div>
            <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
            <span className="text-xs font-mono-numbers text-slate-400 mr-2">
              أوامر الطرفية (Terminal Commands) لتثبيت المشروع في GitHub خطوة بخطوة
            </span>
          </div>
          <button
            onClick={handleCopyCommands}
            className="px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors shadow-sm"
          >
            {copiedCommands ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>تم النسخ!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>نسخ الأوامر كاملة</span>
              </>
            )}
          </button>
        </div>

        <pre className="p-4 bg-slate-950 rounded-2xl border border-slate-800 text-xs font-mono-numbers text-emerald-300 overflow-x-auto leading-relaxed text-left dir-ltr">
          {gitCommands}
        </pre>
      </div>

      {/* Interactive File Browser & Code Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left File List */}
        <div className="lg:col-span-4 bg-slate-900/90 border border-slate-800 rounded-3xl p-4 space-y-2">
          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider px-2 py-1">
            ملفات مستودع الإنتاج ({GITHUB_REPO_FILES.length}):
          </h3>
          <div className="space-y-1">
            {GITHUB_REPO_FILES.map((file) => (
              <button
                key={file.name}
                onClick={() => setSelectedFile(file)}
                className={`w-full text-right p-3 rounded-xl transition-all flex items-start gap-2.5 ${
                  selectedFile.name === file.name
                    ? 'bg-teal-500/10 border border-teal-500 text-white'
                    : 'bg-slate-950/60 border border-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <FileCode className={`w-4 h-4 shrink-0 mt-0.5 ${selectedFile.name === file.name ? 'text-teal-400' : 'text-slate-500'}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-numbers font-semibold text-xs text-slate-200">
                      {file.name}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono-numbers uppercase">
                      {file.language}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                    {file.description}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right Code Viewer */}
        <div className="lg:col-span-8 bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono-numbers font-bold text-sm text-teal-300">
                  {selectedFile.path}
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                  {selectedFile.language}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {selectedFile.description}
              </p>
            </div>

            <button
              onClick={handleCopyFileContent}
              className="px-3.5 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors shadow-sm"
            >
              {copiedFile ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>تم النسخ!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>نسخ محتوى الملف</span>
                </>
              )}
            </button>
          </div>

          <pre className="p-4 bg-slate-950 rounded-2xl border border-slate-800 text-xs font-mono-numbers text-slate-200 overflow-x-auto leading-relaxed max-h-[520px] text-left dir-ltr">
            {selectedFile.content}
          </pre>
        </div>

      </div>

      {/* CI/CD & Cloud Deployment Pipelines */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6">
        <h3 className="font-display font-bold text-base text-white mb-4 flex items-center gap-2">
          <Cpu className="w-5 h-5 text-teal-400" />
          كيف تعمل الأتمتة السحابية 24/7 بمجرد رفع الكود إلى GitHub؟
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
          
          <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800">
            <div className="w-7 h-7 rounded-lg bg-teal-500/20 text-teal-400 font-bold flex items-center justify-center mb-2">
              1
            </div>
            <span className="font-bold text-white block mb-1">رفع الكود إلى GitHub</span>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              عند تشغيل <code>git push origin main</code> يتم تفعيل أتمتة GitHub Actions فوراً.
            </p>
          </div>

          <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 font-bold flex items-center justify-center mb-2">
              2
            </div>
            <span className="font-bold text-white block mb-1">فحص الكود (CI Test)</span>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              فحص ملفات بايثون ومحرك Tesseract OCR للتأكد من عدم وجود أخطاء في الـ Webhook.
            </p>
          </div>

          <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800">
            <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 font-bold flex items-center justify-center mb-2">
              3
            </div>
            <span className="font-bold text-white block mb-1">النشر التلقائي السحابي</span>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              يتم سحب التحديث فوراً في منصة الاستضافة (Render أو Railway) وتشغيل الحاوية السحابية.
            </p>
          </div>

          <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800">
            <div className="w-7 h-7 rounded-lg bg-teal-500/20 text-teal-400 font-bold flex items-center justify-center mb-2">
              4
            </div>
            <span className="font-bold text-white block mb-1">استقبال رسائل WhatsApp</span>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              يرتبط الـ Webhook برقم المركز وتصل الردود للعملاء وموظفي فروع صنعاء بلحظات.
            </p>
          </div>

        </div>
      </div>

    </div>
  );
};

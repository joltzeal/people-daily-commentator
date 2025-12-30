'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { Copy, Trash2, ArrowRightLeft, Check, AlertCircle, ShieldCheck, AlertTriangle, MessageSquare } from 'lucide-react';

/**
 * 编码模式定义
 */
type CodecMode = 'encode' | 'decode';

/**
 * 8个核心表情映射表
 * 索引 0-7 对应二进制 000-111
 */
const EMOJI_LIST: string[] = ["[赞]", "[玫瑰]", "[鼓掌]", "[爱心]", "[666]", "[一起加油]", "[给力]", "[强]"];
const REVERSE_MAP: Record<string, number> = EMOJI_LIST.reduce((acc, cur, i) => ({ ...acc, [cur]: i }), {});

const App: React.FC = () => {
  const [input, setInput] = useState<string>('');
  const [output, setOutput] = useState<string>('');
  const [mode, setMode] = useState<CodecMode>('encode');
  const [copied, setCopied] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [showDisclaimer, setShowDisclaimer] = useState<boolean>(true);

  const MAX_CHAR_LIMIT = 750;

  // 用户提供的超长免责声明内容
  const DISCLAIMER_TEXT = `本人表达观点仅字面含义，非引战，非水军，非反串，仅为个人感想无任何衍生含义内容不代表任何其他团体个人，无任何隐喻，暗示，反串，碰瓷，蹭热度等想法。本人家庭和睦安康、无任何心理或精神疾病，智力为正常水平。观点及言论仅代表我个人一点浅薄的看法，非专业学术内容仅为个人bb空间，部分内容仅为猜测不代表实际，与本人所在群体、父母亲朋、所在省市地区无关。如有不同观点欢迎礼貌讨论感谢指正。本言论不含有对任何群体的歧视，不含有任何挑起对立的含义。本人认知范围浅薄，无专业团队，内容偏个人想法，如有误会歧义欢迎指正。内容如有雷同纯属巧合。如有疑惑欢迎私信质疑本人一一回复，因私信评论较多时间有限短期未回复不代表无视。未回复也可能是手滑没看到。本人使用字体为免费开源字体无任何恶意侵权行为，内容中如出现他人均已模糊处理，如有侵权请证明关联性作者会尽快处理。本人的表达能力一般，面部表情管理较差，如表情过于欠揍绝非恶意鄙视某个人、团体、群体的含义，评论区网发意见绝非本人想法，不代表本人意思，如有点赞到您不认可的内容纯属手滑，绝非故意针对你个人，你所在群体、团体、组织。本人神经天马行空，常常脱离常识，如有歧义欢迎指正。本人为地球人。热爱地球文化文明，绝无任何反人类倾向，本人承诺未向三体发送过地球坐标，未向任何外星人、异次元文明、其它宇宙、平行宇宙透露过地球信息，本人个人性别为男性，坚定支持男女平等，男女两字的排序不分前后，本人用词较为网络通用口语，绝无任何恶意，绝无任何将严肃话题娱乐化的意图。本人承诺热爱小动物，如把人比喻成狗仅通俗调侃，绝无任何践踏人类人格、尊严、人权等意图，绝无岐视动物的意图。本人素质为平均素质，发表言论不具备任何专业性，仅供参考。本人对自己发表内容会负所有责任。评论中如有不良言论，建议自行拉黑或举报处理，绝非我视而不见置之不理或认可不良内容。内容如有雷同纯属巧合。这是我的免责声明。`;

  /**
   * 复制功能实现
   */
  const handleCopy = async (): Promise<void> => {
    if (!output || (mode === 'encode' && output.length > MAX_CHAR_LIMIT)) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(output);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = output;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("复制失败:", err);
    }
  };

  /**
   * 清空输入输出
   */
  const clearAll = (): void => {
    setInput('');
    setOutput('');
    setError('');
  };

  /**
   * 编解码核心逻辑
   */
  const processText = useCallback((): void => {
    setError('');
    if (!input.trim()) {
      setOutput('');
      return;
    }

    try {
      if (mode === 'encode') {
        const encoder = new TextEncoder();
        const bytes = encoder.encode(input);
        
        let bitStream = "";
        bytes.forEach(b => {
          bitStream += b.toString(2).padStart(8, '0');
        });

        const paddingNeeded = bitStream.length % 3 === 0 ? 0 : 3 - (bitStream.length % 3);
        bitStream += "0".repeat(paddingNeeded);

        const result: string[] = [];
        for (let i = 0; i < bitStream.length; i += 3) {
          const index = parseInt(bitStream.substring(i, i + 3), 2);
          result.push(EMOJI_LIST[index]);
        }
        
        const finalOutput = result.join(' ');
        
        if (finalOutput.length > MAX_CHAR_LIMIT) {
          setError('超出有效评论字符限制');
        }
        setOutput(finalOutput);
        
      } else {
        const tokens = input.match(/\[.*?\]/g) || [];
        if (tokens.length === 0) {
          throw new Error("未检测到有效的表情编码序列");
        }

        let bitStream = "";
        tokens.forEach(token => {
          const val = REVERSE_MAP[token];
          if (val !== undefined) {
            bitStream += val.toString(2).padStart(3, '0');
          }
        });

        const byteCount = Math.floor(bitStream.length / 8);
        const bytes = new Uint8Array(byteCount);
        for (let i = 0; i < byteCount; i++) {
          bytes[i] = parseInt(bitStream.substring(i * 8, i * 8 + 8), 2);
        }

        const decoder = new TextDecoder();
        setOutput(decoder.decode(bytes));
      }
    } catch (err: any) {
      setError(err.message || "处理失败，请检查输入格式");
      setOutput('');
    }
  }, [input, mode]);

  useEffect(() => {
    const timer = setTimeout(processText, 200);
    return () => clearTimeout(timer);
  }, [input, mode, processText]);

  return (
    <div className="min-h-screen bg-neutral-100 text-neutral-900 font-sans selection:bg-red-100 selection:text-red-900">
      
      {/* 全屏免责声明弹窗 */}
      {showDisclaimer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-300">
            <div className="bg-red-700 p-4 md:p-5 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck size={20} className="md:w-5 md:h-5" />
                <h2 className="font-black tracking-widest text-base md:text-lg">合规告知与免责声明</h2>
              </div>
              <AlertTriangle size={18} className="text-yellow-400 animate-pulse" />
            </div>
            <div className="p-6 md:p-8">
              <div className="max-h-[45vh] md:max-h-[50vh] overflow-y-auto pr-2 mb-6 md:mb-8 text-xs md:text-sm leading-relaxed text-neutral-500 bg-neutral-50 p-4 md:p-5 rounded-2xl border border-neutral-100 italic font-medium">
                {DISCLAIMER_TEXT}
              </div>
              <button
                onClick={() => setShowDisclaimer(false)}
                className="w-full py-3.5 md:py-4 bg-red-700 hover:bg-red-800 text-white font-black rounded-2xl transition-all shadow-xl active:scale-95 flex items-center justify-center gap-2 text-base md:text-lg tracking-widest"
              >
                本人完全同意并遵守
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-2xl mx-auto px-4 py-8 md:py-16">
        {/* 页眉区域 */}
        <header className="mb-8 md:mb-12 text-center space-y-3 md:space-y-4">
          <div className="inline-block bg-red-700 text-white px-4 py-1.5 text-[9px] md:text-[10px] font-black tracking-[0.4em] rounded shadow-md uppercase">
            Restricted Content Terminal
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-7xl font-black tracking-tighter text-red-700 drop-shadow-sm italic">
            人日评论员
          </h1>
          <p className="text-neutral-400 text-[10px] font-bold tracking-[0.3em] flex items-center justify-center gap-2">
            <MessageSquare size={12} className="text-red-600" /> V2.1.1-TS STABLE / INTERNAL
          </p>
        </header>

        {/* 主界面卡片 */}
        <main className="bg-white rounded-[2rem] md:rounded-[2.5rem] shadow-[0_40px_80px_rgba(0,0,0,0.15)] border border-neutral-200 overflow-hidden transition-all">
          {/* Tab 切换逻辑 */}
          <div className="flex bg-neutral-50 border-b border-neutral-100 p-1.5 md:p-2">
            <button
              onClick={() => setMode('encode')}
              className={`flex-1 py-3.5 md:py-4 text-[10px] md:text-xs font-black rounded-xl md:rounded-2xl transition-all tracking-widest ${mode === 'encode' ? 'bg-white text-red-700 shadow-md md:shadow-lg' : 'text-neutral-400 hover:text-neutral-600 active:scale-95'}`}
            >
              观点编码 (ENCODE)
            </button>
            <button
              onClick={() => setMode('decode')}
              className={`flex-1 py-3.5 md:py-4 text-[10px] md:text-xs font-black rounded-xl md:rounded-2xl transition-all tracking-widest ${mode === 'decode' ? 'bg-white text-neutral-800 shadow-md md:shadow-lg' : 'text-neutral-400 hover:text-neutral-600 active:scale-95'}`}
            >
              序列解码 (DECODE)
            </button>
          </div>

          <div className="p-5 md:p-12 space-y-8 md:space-y-10">
            {/* 输入框区域 */}
            <div className="relative group">
              <div className="flex justify-between items-center mb-3 px-1">
                <label className="text-[9px] md:text-[10px] font-black uppercase tracking-[0.3em] text-neutral-300 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-red-600 rounded-full animate-ping"></span>
                  {mode === 'encode' ? '等待输入核心观点' : '等待输入加密序列'}
                </label>
              </div>
              <textarea
                value={input}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setInput(e.target.value)}
                placeholder={mode === 'encode' ? "在此处键入您的观点..." : "[赞] [玫瑰] [鼓掌] ..."}
                className="w-full h-32 md:h-52 p-5 md:p-7 bg-neutral-50 border border-neutral-200 rounded-[1.5rem] md:rounded-[2rem] focus:ring-8 focus:ring-red-700/5 focus:border-red-700 outline-none transition-all resize-none text-base md:text-2xl leading-relaxed placeholder:text-neutral-200 shadow-inner font-medium"
              />
              <button 
                onClick={clearAll}
                className="absolute right-4 bottom-4 md:right-6 md:bottom-6 p-2.5 md:p-3 bg-white shadow-xl border border-neutral-100 rounded-full text-neutral-300 hover:text-red-600 hover:scale-110 active:scale-90 transition-all z-10"
              >
                <Trash2 size={20} className="md:w-[22px] md:h-[22px]" />
              </button>
            </div>

            {/* 视觉转换指示器 - 优化移动端定位防止遮挡 */}
            <div className="flex justify-center -my-4 md:-my-10 relative z-10">
              <div className="bg-white p-2.5 md:p-4 rounded-full border border-neutral-100 shadow-2xl text-red-700 group cursor-default">
                <ArrowRightLeft size={18} className="md:w-6 md:h-6 group-hover:rotate-180 transition-transform duration-700" />
              </div>
            </div>

            {/* 输出结果区域 */}
            <div className="relative pt-4 md:pt-0">
              <div className="flex flex-wrap justify-between items-center gap-3 mb-4 px-1">
                <label className="text-[9px] md:text-[10px] font-black uppercase tracking-[0.3em] text-neutral-300">
                  生成结果预览
                </label>
                <div className="flex items-center gap-2 md:gap-4 ml-auto">
                   {mode === 'encode' && output && (
                    <span className={`text-[9px] md:text-[10px] font-black px-2.5 py-1 md:px-3 md:py-1.5 rounded-full shadow-sm transition-all ${output.length > MAX_CHAR_LIMIT ? 'bg-red-600 text-white animate-pulse' : 'bg-neutral-100 text-neutral-400 border border-neutral-200'}`}>
                      {output.length} / {MAX_CHAR_LIMIT}
                    </span>
                  )}
                  {output && (
                    <button
                      onClick={handleCopy}
                      disabled={mode === 'encode' && output.length > MAX_CHAR_LIMIT}
                      className={`flex items-center gap-2 px-4 py-2 md:px-6 md:py-2.5 rounded-full text-[10px] md:text-xs font-black transition-all shadow-xl active:scale-95 ${copied ? 'bg-green-600 text-white' : (mode === 'encode' && output.length > MAX_CHAR_LIMIT ? 'bg-neutral-100 text-neutral-300 cursor-not-allowed shadow-none' : 'bg-red-700 text-white hover:bg-red-800 hover:-translate-y-1')}`}
                    >
                      {copied ? <Check size={16} /> : <Copy size={16} />}
                      {copied ? '已复制' : '复制全文'}
                    </button>
                  )}
                </div>
              </div>

              <div className={`w-full min-h-[140px] md:min-h-[180px] p-6 md:p-8 rounded-[1.5rem] md:rounded-[2rem] border-2 transition-all shadow-inner flex flex-col justify-center ${error ? 'bg-red-50 border-red-200' : 'bg-neutral-50 border-neutral-100'}`}>
                {error && (
                  <div className="flex items-center gap-2 md:gap-3 text-red-700 mb-4 md:mb-5 animate-in slide-in-from-top-4 duration-500">
                    <AlertCircle size={18} className="md:w-5 md:h-5" />
                    <span className="text-[10px] md:text-xs font-black tracking-widest uppercase">{error}</span>
                  </div>
                )}
                <p className={`break-words text-base md:text-2xl font-bold leading-relaxed tracking-tight ${error === '超出有效评论字符限制' ? 'text-neutral-200 blur-sm select-none' : 'text-neutral-800'}`}>
                  {output || <span className="text-neutral-200 italic font-normal">TERMINAL READY...</span>}
                </p>
              </div>
            </div>
          </div>
        </main>

        {/* 页脚操作项 */}
        <footer className="mt-12 md:mt-16 flex flex-col items-center gap-6 md:gap-8 text-center">
          <button 
            onClick={() => setShowDisclaimer(true)}
            className="group text-[9px] md:text-[10px] font-black text-neutral-300 hover:text-red-700 transition-all uppercase tracking-[0.4em] flex items-center gap-2 py-2 px-4 border border-transparent hover:border-neutral-200 rounded-full"
          >
            <ShieldCheck size={12} className="md:w-3.5 md:h-3.5 group-hover:rotate-12 transition-transform" /> 重新检阅免责条款
          </button>
          
          <div className="flex items-center gap-4 md:gap-6 opacity-10">
            <div className="w-16 md:w-20 h-px bg-black"></div>
            <div className="w-2.5 h-2.5 md:w-3 md:h-3 bg-red-700 rotate-45"></div>
            <div className="w-16 md:w-20 h-px bg-black"></div>
          </div>
          
          <div className="space-y-1">
            <p className="text-[8px] md:text-[9px] text-neutral-300 font-mono tracking-[0.5em] uppercase font-bold">Encrypted Communication Protocol</p>
            <p className="text-[8px] md:text-[9px] text-neutral-200 font-mono">NON-PUBLIC ACCESS ONLY</p>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default App;